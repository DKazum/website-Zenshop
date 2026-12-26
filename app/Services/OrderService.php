<?php

namespace App\Services;

use App\Http\Controllers\Client\CartController;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ProductSerial;
use App\Models\ProductVariant;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class OrderService
{
    public static function cartCacheKey(string $orderCode): string
    {
        return "sepay_order_cart:{$orderCode}";
    }

    /**
     * Create a temporary unpaid SePay order from the active cart.
     * Validates stock & coupon availability, WITHOUT deducting stock,
     * WITHOUT incrementing coupon used_count, and WITHOUT clearing the cart yet.
     *
     * @param  array{
     *   receiver_name: string,
     *   receiver_phone: string,
     *   receiver_email?: ?string,
     *   pickup_address: string,
     *   note?: ?string,
     *   payment_method?: string,
     *   coupon_code?: ?string
     * }  $payload
     */
    public function createFromCart(Request $request, Cart $cart, array $payload): Order
    {
        $order = DB::transaction(function () use ($request, $cart, $payload): Order {
            $lockedCart = Cart::with('cartItems')
                ->where('id', $cart->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedCart->cartItems->isEmpty()) {
                throw ValidationException::withMessages([
                    'cart' => 'Giỏ hàng của bạn đang trống.',
                ]);
            }

            $subtotal = 0.0;
            $preparedItems = [];

            foreach ($lockedCart->cartItems as $cartItem) {
                $variant = ProductVariant::with('product')
                    ->where('id', $cartItem->product_variant_id)
                    ->lockForUpdate()
                    ->first();

                if (! $variant || ! $variant->product || ! $variant->product->is_active) {
                    throw ValidationException::withMessages([
                        'cart' => 'Một sản phẩm trong giỏ hiện không còn kinh doanh.',
                    ]);
                }

                if ($variant->stock_quantity < $cartItem->quantity) {
                    throw ValidationException::withMessages([
                        'cart' => "Sản phẩm \"{$variant->product->name}\" chỉ còn {$variant->stock_quantity} sản phẩm trong kho.",
                    ]);
                }

                $unitPrice = ($variant->sale_price !== null && (float) $variant->sale_price > 0)
                    ? (float) $variant->sale_price
                    : (float) $variant->price;

                $lineSubtotal = round($unitPrice * $cartItem->quantity, 2);
                $subtotal += $lineSubtotal;

                $preparedItems[] = [
                    'variant' => $variant,
                    'product_name' => $variant->product->name,
                    'quantity' => (int) $cartItem->quantity,
                    'unit_price' => $unitPrice,
                    'subtotal' => $lineSubtotal,
                ];
            }

            // Validate coupon eligibility WITHOUT incrementing used_count yet
            $couponId = null;
            $discountAmount = 0.0;
            $couponCode = trim((string) ($payload['coupon_code'] ?? ''));

            if ($couponCode !== '') {
                $lockedCoupon = Coupon::query()
                    ->whereRaw('UPPER(code) = ?', [Str::upper($couponCode)])
                    ->lockForUpdate()
                    ->first();

                $couponEval = CartController::evaluateCoupon($lockedCoupon, $subtotal);

                if (! $couponEval['valid']) {
                    throw ValidationException::withMessages([
                        'coupon_code' => $couponEval['error'],
                    ]);
                }

                $couponId = $lockedCoupon->id;
                $discountAmount = $couponEval['discount_amount'];
            }

            $totalAmount = max(0.0, round($subtotal - $discountAmount, 2));

            $pickupLine = 'Nhận tại cửa hàng: '.trim($payload['pickup_address']);
            $extraNote = trim((string) ($payload['note'] ?? ''));
            $combinedNote = $extraNote !== '' ? "{$pickupLine}\nGhi chú: {$extraNote}" : $pickupLine;

            $receiverEmail = trim((string) ($payload['receiver_email'] ?? ''));
            if ($receiverEmail === '' && $request->user()) {
                $receiverEmail = (string) ($request->user()->email ?? '');
            }

            $order = Order::create([
                'order_code' => $this->generateUniqueOrderCode(),
                'user_id' => $request->user()?->id,
                'coupon_id' => $couponId,
                'receiver_name' => trim($payload['receiver_name']),
                'receiver_phone' => trim($payload['receiver_phone']),
                'receiver_email' => $receiverEmail,
                'discount_amount' => $discountAmount,
                'total_amount' => $totalAmount,
                'payment_method' => 'sepay',
                'payment_status' => 'unpaid',
                'status' => 'pending',
                'note' => $combinedNote,
            ]);

            foreach ($preparedItems as $item) {
                OrderItem::create([
                    'order_id' => $order->id,
                    'product_variant_id' => $item['variant']->id,
                    'product_name' => $item['product_name'],
                    'quantity' => $item['quantity'],
                    'unit_price' => $item['unit_price'],
                    'subtotal' => $item['subtotal'],
                ]);
            }

            return $order;
        });

        // Remember originating cart ID (supports both logged-in users and guest session carts when IPN arrives)
        Cache::put(self::cartCacheKey($order->order_code), (int) $cart->id, now()->addHours(24));

        return $order;
    }

    /**
     * Finalize an unpaid SePay order upon verified payment (IPN ORDER_PAID or 0đ order).
     * Must be called inside a DB::transaction() with $lockedOrder locked via lockForUpdate().
     * Deducts variant stock, increments coupon used_count, clears customer cart, and marks order paid.
     */
    public function finalizeSepayPaidOrder(Order $lockedOrder, string $resolvedTransId): void
    {
        if ($lockedOrder->payment_status === 'paid') {
            return;
        }

        $items = $lockedOrder->relationLoaded('orderItems')
            ? $lockedOrder->orderItems->sortBy('product_variant_id')
            : $lockedOrder->orderItems()->orderBy('product_variant_id')->get();

        foreach ($items as $item) {
            $variant = ProductVariant::query()
                ->where('id', $item->product_variant_id)
                ->lockForUpdate()
                ->first();

            if (! $variant) {
                continue;
            }

            $currentStock = (int) $variant->stock_quantity;
            $requiredQty = (int) $item->quantity;

            if ($currentStock < $requiredQty) {
                Log::warning('SePay IPN stock shortfall while finalizing paid order', [
                    'order_code' => $lockedOrder->order_code,
                    'product_variant_id' => $variant->id,
                    'available_stock' => $currentStock,
                    'required_quantity' => $requiredQty,
                ]);
                $variant->update(['stock_quantity' => 0]);
            } else {
                $variant->decrement('stock_quantity', $requiredQty);
            }
        }

        if ($lockedOrder->coupon_id) {
            $coupon = Coupon::query()
                ->where('id', $lockedOrder->coupon_id)
                ->lockForUpdate()
                ->first();

            if ($coupon) {
                $coupon->increment('used_count');
            }
        }

        $cartIds = [];
        if ($lockedOrder->user_id !== null) {
            $userCartIds = Cart::query()
                ->where('user_id', $lockedOrder->user_id)
                ->pluck('id')
                ->map(fn ($id) => (int) $id)
                ->all();
            $cartIds = array_merge($cartIds, $userCartIds);
        }

        $cachedCartId = Cache::pull(self::cartCacheKey($lockedOrder->order_code));
        if ($cachedCartId) {
            $cartIds[] = (int) $cachedCartId;
        }

        $cartIds = array_values(array_unique(array_filter($cartIds)));
        if (! empty($cartIds)) {
            CartItem::query()->whereIn('cart_id', $cartIds)->delete();
        }

        $lockedOrder->update([
            'payment_method' => 'sepay',
            'payment_status' => 'paid',
            'sepay_trans_id' => $resolvedTransId,
            'paid_at' => now(),
        ]);
    }

    /**
     * Finalize a 0-VND order atomically inside a locked transaction.
     */
    public function finalizeZeroAmountOrder(Order $order): Order
    {
        return DB::transaction(function () use ($order): Order {
            $lockedOrder = Order::with('orderItems')
                ->where('id', $order->id)
                ->lockForUpdate()
                ->firstOrFail();

            $this->finalizeSepayPaidOrder($lockedOrder, 'ZERO-AMOUNT-'.$lockedOrder->order_code);

            return $lockedOrder->fresh();
        });
    }

    /**
     * Build a display snapshot for the "ĐẶT HÀNG KHÔNG THÀNH CÔNG" screen and delete the temporary unpaid SePay order.
     * Returns null if the order was already marked 'paid' (e.g. concurrent IPN arrived first).
     *
     * @return array<string, mixed>|null
     */
    public function buildSnapshotAndDeleteUnpaidTempOrder(
        Order $order,
        string $storeAddress,
        string $reason = 'cancel'
    ): ?array {
        $snapshot = DB::transaction(function () use ($order, $storeAddress, $reason): ?array {
            $lockedOrder = Order::with(['orderItems.productVariant.product', 'coupon'])
                ->where('id', $order->id)
                ->lockForUpdate()
                ->first();

            if (! $lockedOrder || $lockedOrder->payment_status === 'paid') {
                return null;
            }

            $items = [];
            $rebuyItems = [];
            $merchandiseSubtotal = 0.0;
            $totalQuantity = 0;

            foreach ($lockedOrder->orderItems as $orderItem) {
                $variant = $orderItem->productVariant;
                $product = $variant?->product;
                $qty = (int) $orderItem->quantity;
                $unitPrice = (float) $orderItem->unit_price;
                $lineSubtotal = (float) $orderItem->subtotal;
                $originalPrice = $variant ? (float) $variant->price : $unitPrice;

                $merchandiseSubtotal += $lineSubtotal;
                $totalQuantity += $qty;

                $items[] = [
                    'product_id' => $product?->id,
                    'product_variant_id' => (int) $orderItem->product_variant_id,
                    'product_name' => $orderItem->product_name,
                    'product_slug' => $product?->slug,
                    'variant_name' => $variant?->variant_name ?? '',
                    'sku' => $variant?->sku ?? '',
                    'image_url' => $variant?->image_url ?: $product?->thumbnail,
                    'unit_price' => $unitPrice,
                    'original_price' => $originalPrice,
                    'quantity' => $qty,
                    'subtotal' => $lineSubtotal,
                ];

                $rebuyItems[] = [
                    'product_id' => $product?->id,
                    'product_variant_id' => (int) $orderItem->product_variant_id,
                    'quantity' => $qty,
                ];
            }

            $rawNote = trim((string) ($lockedOrder->note ?? ''));
            $customerNote = '';
            if (preg_match('/Ghi chú:\s*(.+)$/su', $rawNote, $matches)) {
                $customerNote = trim($matches[1]);
            }

            $discountAmount = (float) $lockedOrder->discount_amount;
            $totalAmount = (float) $lockedOrder->total_amount;

            $builtSnapshot = [
                'order_code' => $lockedOrder->order_code,
                'created_at' => $lockedOrder->created_at?->format('d/m/Y H:i'),
                'reason' => $reason,
                'receiver_name' => $lockedOrder->receiver_name,
                'receiver_phone' => $lockedOrder->receiver_phone,
                'receiver_email' => $lockedOrder->receiver_email,
                'pickup_address' => $storeAddress,
                'customer_note' => $customerNote,
                'payment_method' => 'sepay',
                'payment_method_label' => 'Chuyển khoản ngân hàng (VietQR - SePay)',
                'coupon_code' => $lockedOrder->coupon?->code,
                'total_quantity' => $totalQuantity,
                'merchandise_subtotal' => round($merchandiseSubtotal, 2),
                'discount_amount' => round($discountAmount, 2),
                'total_amount' => round($totalAmount, 2),
                'payable_amount' => round($totalAmount, 2),
                'items' => $items,
                'rebuy_items' => $rebuyItems,
            ];

            $orderItemIds = $lockedOrder->orderItems->pluck('id')->all();
            if (! empty($orderItemIds)) {
                ProductSerial::whereIn('order_item_id', $orderItemIds)->update([
                    'order_item_id' => null,
                    'status' => 'in_stock',
                ]);
            }

            $lockedOrder->warranties()->delete();
            $lockedOrder->orderItems()->delete();
            $lockedOrder->delete();

            return $builtSnapshot;
        });

        if ($snapshot !== null) {
            Cache::forget(self::cartCacheKey((string) $snapshot['order_code']));
        }

        return $snapshot;
    }

    private function generateUniqueOrderCode(): string
    {
        $prefix = 'ZEN-'.now()->format('Ymd').'-';

        do {
            $code = $prefix.strtoupper(Str::random(4));
        } while (Order::where('order_code', $code)->exists());

        return $code;
    }
}
