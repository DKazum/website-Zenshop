<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Coupon;
use App\Models\ProductVariant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class CartController extends Controller
{
    public function index(Request $request): Response
    {
        $details = self::buildCartDetails($request);

        return Inertia::render('Client/Cart/Index', $details);
    }

    public function quickAdd(Request $request): RedirectResponse|JsonResponse
    {
        $validated = $request->validate([
            'product_variant_id' => ['required', 'integer', 'exists:product_variants,id'],
            'quantity' => ['nullable', 'integer', 'min:1', 'max:99'],
            'redirect_to_cart' => ['nullable', 'boolean'],
        ]);

        $quantity = (int) ($validated['quantity'] ?? 1);
        $variant = ProductVariant::with('product')->findOrFail($validated['product_variant_id']);

        self::addItemsToCart($request, [
            ['variant' => $variant, 'quantity' => $quantity],
        ]);

        $message = "Đã thêm \"{$variant->product->name}\" vào giỏ hàng.";

        if ($request->expectsJson() && ! $request->header('X-Inertia')) {
            return response()->json(['message' => $message], 200);
        }

        if (! empty($validated['redirect_to_cart'])) {
            return redirect('/cart')->with('success', $message);
        }

        return back()->with('success', $message);
    }

    public function updateItem(Request $request, CartItem $cartItem): RedirectResponse
    {
        $cart = self::findCurrentCart($request);
        if (! $cart || $cartItem->cart_id !== $cart->id) {
            abort(403, 'Bạn không có quyền chỉnh sửa giỏ hàng này.');
        }

        $validated = $request->validate([
            'quantity' => ['required', 'integer', 'min:1', 'max:99'],
        ]);

        $quantity = (int) $validated['quantity'];
        $variant = ProductVariant::with('product')->findOrFail($cartItem->product_variant_id);

        if ($quantity > $variant->stock_quantity) {
            throw ValidationException::withMessages([
                'quantity' => "Sản phẩm \"{$variant->product->name}\" chỉ còn {$variant->stock_quantity} sản phẩm trong kho.",
            ]);
        }

        $unitPrice = ($variant->sale_price !== null && (float) $variant->sale_price > 0)
            ? $variant->sale_price
            : $variant->price;

        $cartItem->update([
            'quantity' => $quantity,
            'unit_price' => $unitPrice,
        ]);

        return back()->with('success', 'Đã cập nhật số lượng sản phẩm.');
    }

    public function removeItem(Request $request, CartItem $cartItem): RedirectResponse
    {
        $cart = self::findCurrentCart($request);
        if (! $cart || $cartItem->cart_id !== $cart->id) {
            abort(403, 'Bạn không có quyền xóa sản phẩm này.');
        }

        $cartItem->delete();

        return back()->with('success', 'Đã xóa sản phẩm khỏi giỏ hàng.');
    }

    public function applyCoupon(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'code' => ['nullable', 'string', 'max:50'],
        ]);

        $code = trim((string) ($validated['code'] ?? ''));

        if ($code === '') {
            $request->session()->forget('applied_coupon_code');

            return back()->with('success', 'Đã gỡ mã giảm giá.');
        }

        $cart = self::findCurrentCart($request, withItems: true);
        if (! $cart || $cart->cartItems->isEmpty()) {
            throw ValidationException::withMessages([
                'code' => 'Giỏ hàng đang trống, không thể áp dụng mã giảm giá.',
            ]);
        }

        $subtotal = self::computeCartSubtotal($cart);
        $coupon = Coupon::whereRaw('UPPER(code) = ?', [Str::upper($code)])->first();
        $evaluation = self::evaluateCoupon($coupon, $subtotal);

        if (! $evaluation['valid']) {
            throw ValidationException::withMessages([
                'code' => $evaluation['error'],
            ]);
        }

        $request->session()->put('applied_coupon_code', $coupon->code);

        return back()->with('success', "Đã áp dụng mã giảm giá {$coupon->code}.");
    }

    public function removeCoupon(Request $request): RedirectResponse
    {
        $request->session()->forget('applied_coupon_code');

        return back()->with('success', 'Đã gỡ mã giảm giá.');
    }

    public static function findCurrentCart(Request $request, bool $withItems = false): ?Cart
    {
        $query = Cart::query();

        if ($request->user()) {
            $query->where('user_id', $request->user()->id);
        } else {
            $query->whereNull('user_id')
                ->where('session_id', $request->session()->getId());
        }

        if ($withItems) {
            $query->with(['cartItems' => fn ($q) => $q->latest('id')->with('productVariant.product')]);
        }

        return $query->first();
    }

    public static function computeCartSubtotal(Cart $cart): float
    {
        return (float) $cart->cartItems->sum(function (CartItem $item): float {
            $variant = $item->productVariant;
            $unitPrice = $variant
                ? (($variant->sale_price !== null && (float) $variant->sale_price > 0)
                    ? (float) $variant->sale_price
                    : (float) $variant->price)
                : (float) $item->unit_price;

            return $unitPrice * $item->quantity;
        });
    }

    /**
     * Validate coupon eligibility and compute discount amount.
     *
     * @return array{valid: bool, error: ?string, discount_amount: float}
     */
    public static function evaluateCoupon(?Coupon $coupon, float $subtotal): array
    {
        if (! $coupon) {
            return ['valid' => false, 'error' => 'Mã giảm giá không tồn tại.', 'discount_amount' => 0.0];
        }

        if ($coupon->is_active !== true) {
            return ['valid' => false, 'error' => 'Mã giảm giá hiện đang tạm ngưng.', 'discount_amount' => 0.0];
        }

        $now = now();
        if (($coupon->start_date && $coupon->start_date->gt($now)) || ($coupon->end_date && $coupon->end_date->lt($now))) {
            return ['valid' => false, 'error' => 'Mã giảm giá đã hết hạn hoặc chưa đến thời gian áp dụng.', 'discount_amount' => 0.0];
        }

        if ($coupon->used_count >= $coupon->max_usage) {
            return ['valid' => false, 'error' => 'Mã giảm giá đã hết lượt sử dụng.', 'discount_amount' => 0.0];
        }

        if ($subtotal < (float) $coupon->min_order_amount) {
            $minFormatted = number_format((float) $coupon->min_order_amount, 0, ',', '.').'đ';

            return ['valid' => false, 'error' => "Đơn hàng cần đạt tối thiểu {$minFormatted} để áp dụng mã này.", 'discount_amount' => 0.0];
        }

        $discountAmount = $coupon->discount_type === 'percent'
            ? round($subtotal * ((float) $coupon->discount_value / 100), 2)
            : (float) $coupon->discount_value;

        return [
            'valid' => true,
            'error' => null,
            'discount_amount' => min($discountAmount, $subtotal),
        ];
    }

    /**
     * Build full cart DTOs and coupon totals for Cart & Checkout pages.
     *
     * @return array<string, mixed>
     */
    public static function buildCartDetails(Request $request): array
    {
        $cart = self::findCurrentCart($request, withItems: true);

        if (! $cart || $cart->cartItems->isEmpty()) {
            $request->session()->forget('applied_coupon_code');

            return [
                'cartItems' => [],
                'subtotal' => 0.0,
                'appliedCoupon' => null,
                'discountAmount' => 0.0,
                'total' => 0.0,
            ];
        }

        $cartItems = [];
        $subtotal = 0.0;

        foreach ($cart->cartItems as $item) {
            $variant = $item->productVariant;
            $product = $variant?->product;
            $unitPrice = $variant
                ? (($variant->sale_price !== null && (float) $variant->sale_price > 0)
                    ? (float) $variant->sale_price
                    : (float) $variant->price)
                : (float) $item->unit_price;
            $lineSubtotal = round($unitPrice * $item->quantity, 2);
            $subtotal += $lineSubtotal;

            $cartItems[] = [
                'id' => $item->id,
                'product_variant_id' => $item->product_variant_id,
                'product_name' => $product?->name ?? 'Sản phẩm',
                'product_slug' => $product?->slug,
                'variant_name' => $variant?->variant_name ?? '',
                'sku' => $variant?->sku ?? '',
                'image_url' => $variant?->image_url ?: $product?->thumbnail,
                'quantity' => (int) $item->quantity,
                'stock_quantity' => (int) ($variant?->stock_quantity ?? 0),
                'unit_price' => $unitPrice,
                'subtotal' => $lineSubtotal,
            ];
        }

        $appliedCoupon = null;
        $discountAmount = 0.0;
        $sessionCode = $request->session()->get('applied_coupon_code');

        if ($sessionCode) {
            $coupon = Coupon::whereRaw('UPPER(code) = ?', [Str::upper((string) $sessionCode)])->first();
            $eval = self::evaluateCoupon($coupon, $subtotal);

            if ($eval['valid'] && $coupon) {
                $discountAmount = $eval['discount_amount'];
                $appliedCoupon = [
                    'id' => $coupon->id,
                    'code' => $coupon->code,
                    'discount_type' => $coupon->discount_type,
                    'discount_value' => (float) $coupon->discount_value,
                    'min_order_amount' => (float) $coupon->min_order_amount,
                ];
            } else {
                $request->session()->forget('applied_coupon_code');
            }
        }

        return [
            'cartItems' => $cartItems,
            'subtotal' => round($subtotal, 2),
            'appliedCoupon' => $appliedCoupon,
            'discountAmount' => round($discountAmount, 2),
            'total' => max(0.0, round($subtotal - $discountAmount, 2)),
        ];
    }

    /**
     * Add one or more product variants into the active user/guest cart atomically.
     *
     * @param  array<int, array{variant: ProductVariant, quantity: int}>  $items
     */
    public static function addItemsToCart(Request $request, array $items): void
    {
        DB::transaction(function () use ($request, $items): void {
            $user = $request->user();

            $cart = $user
                ? Cart::firstOrCreate(['user_id' => $user->id])
                : Cart::firstOrCreate([
                    'user_id' => null,
                    'session_id' => $request->session()->getId(),
                ]);

            foreach ($items as $entry) {
                $variantId = $entry['variant']->id;
                $quantity = (int) $entry['quantity'];

                $variant = ProductVariant::with('product')
                    ->where('id', $variantId)
                    ->lockForUpdate()
                    ->firstOrFail();

                if (! $variant->product || ! $variant->product->is_active || $variant->stock_quantity < 1) {
                    $name = $variant->product?->name ?? $variant->sku;
                    throw ValidationException::withMessages([
                        'product_variant_id' => "Sản phẩm \"{$name}\" hiện đã tạm hết hàng.",
                    ]);
                }

                $existingItem = CartItem::query()
                    ->where('cart_id', $cart->id)
                    ->where('product_variant_id', $variant->id)
                    ->lockForUpdate()
                    ->first();

                $nextQuantity = ($existingItem?->quantity ?? 0) + $quantity;

                if ($nextQuantity > $variant->stock_quantity) {
                    $name = $variant->product->name;
                    throw ValidationException::withMessages([
                        'quantity' => "Số lượng \"{$name}\" trong giỏ vượt quá tồn kho hiện có ({$variant->stock_quantity}).",
                    ]);
                }

                $unitPrice = $variant->sale_price !== null && (float) $variant->sale_price > 0
                    ? $variant->sale_price
                    : $variant->price;

                if ($existingItem) {
                    $existingItem->update([
                        'quantity' => $nextQuantity,
                        'unit_price' => $unitPrice,
                    ]);
                } else {
                    CartItem::create([
                        'cart_id' => $cart->id,
                        'product_variant_id' => $variant->id,
                        'quantity' => $quantity,
                        'unit_price' => $unitPrice,
                    ]);
                }
            }
        });
    }
}
