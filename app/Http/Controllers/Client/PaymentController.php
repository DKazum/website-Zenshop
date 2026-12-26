<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\CartItem;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\ProductVariant;
use App\Services\OrderService;
use App\Services\SePayService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class PaymentController extends Controller
{
    private const FAILED_ORDER_FLASH_KEY = 'sepay_failed_order';

    /**
     * Render auto-submitting POST form page (or JSON payload) to redirect browser to SePay QR Checkout without CORS.
     */
    public function pay(
        Request $request,
        string $orderCode,
        SePayService $sePayService,
        OrderService $orderService
    ): Response|RedirectResponse|JsonResponse {
        $order = Order::with('orderItems')->where('order_code', $orderCode)->firstOrFail();
        $this->authorizeOrderAccess($request, $order);

        if ($order->status === 'cancelled') {
            return redirect('/cart')
                ->with('error', 'Đơn hàng này đã bị hủy, không thể thực hiện thanh toán.');
        }

        if ($order->payment_status === 'paid') {
            $request->session()->forget('applied_coupon_code');

            return redirect()->route('orders.show', ['orderCode' => $order->order_code])
                ->with('success', "Đơn hàng {$order->order_code} đã được thanh toán thành công.");
        }

        if ((int) round((float) $order->total_amount) <= 0) {
            $order = $orderService->finalizeZeroAmountOrder($order);
            $request->session()->forget('applied_coupon_code');

            return redirect()->route('orders.show', ['orderCode' => $order->order_code])
                ->with('success', "Đơn hàng {$order->order_code} đã hoàn tất xác nhận.");
        }

        $request->session()->put('last_sepay_order_code', $order->order_code);
        $checkoutPayload = $sePayService->buildCheckoutPayload($order);

        if ($request->expectsJson() && ! $request->header('X-Inertia')) {
            return response()->json([
                'order_code' => $order->order_code,
                ...$checkoutPayload,
            ]);
        }

        return Inertia::render('Client/Checkout/SepayRedirect', [
            'order' => [
                'order_code' => $order->order_code,
                'total_amount' => (float) $order->total_amount,
                'receiver_name' => $order->receiver_name,
            ],
            ...$checkoutPayload,
        ]);
    }

    /**
     * JSON endpoint to retrieve signed checkoutUrl & formFields for active temporary order.
     */
    public function initJson(
        Request $request,
        string $orderCode,
        SePayService $sePayService
    ): JsonResponse {
        $order = Order::where('order_code', $orderCode)->firstOrFail();
        $this->authorizeOrderAccess($request, $order);

        if ($order->status === 'cancelled') {
            return response()->json([
                'message' => 'Đơn hàng này đã bị hủy, không thể thanh toán.',
            ], 422);
        }

        if ($order->payment_status === 'paid') {
            return response()->json([
                'already_paid' => true,
                'redirect_url' => route('orders.show', ['orderCode' => $order->order_code]),
                'message' => 'Đơn hàng này đã được thanh toán.',
            ]);
        }

        $request->session()->put('last_sepay_order_code', $order->order_code);
        $checkoutPayload = $sePayService->buildCheckoutPayload($order);

        return response()->json([
            'order_code' => $order->order_code,
            ...$checkoutPayload,
        ]);
    }

    /**
     * Handle user browser return from SePay success_url.
     * NOTE: Official paid status, stock deduction, voucher increment & cart clear are performed strictly via verified IPN.
     */
    public function returnSuccess(Request $request): RedirectResponse
    {
        $order = $this->resolveReturningOrder($request);
        if (! $order) {
            return redirect('/account?tab=orders')
                ->with('error', 'Không tìm thấy thông tin đơn hàng vừa thanh toán.');
        }

        $request->session()->forget('applied_coupon_code');

        if ($order->payment_status === 'paid') {
            return redirect()->route('orders.show', [
                'orderCode' => $order->order_code,
                'payment_result' => 'success',
            ])->with('success', "Thanh toán đơn hàng {$order->order_code} qua VietQR - SePay thành công!");
        }

        return redirect()->route('orders.show', [
            'orderCode' => $order->order_code,
            'payment_result' => 'syncing',
        ])->with('success', "Đã tiếp nhận giao dịch từ SePay cho đơn {$order->order_code}. Hệ thống đang đồng bộ xác nhận thanh toán tự động.");
    }

    /**
     * Handle user browser return from SePay error_url: snapshot to Flash Session, delete unpaid temp order, show Failed screen.
     */
    public function returnError(Request $request, OrderService $orderService): RedirectResponse
    {
        return $this->handleFailedOrCancelledReturn($request, $orderService, 'error');
    }

    /**
     * Handle user browser return from SePay cancel_url: snapshot to Flash Session, delete unpaid temp order, show Failed screen.
     */
    public function returnCancel(Request $request, OrderService $orderService): RedirectResponse
    {
        return $this->handleFailedOrCancelledReturn($request, $orderService, 'cancel');
    }

    /**
     * Render CellphoneS-style "ĐẶT HÀNG KHÔNG THÀNH CÔNG" screen from Flash Session snapshot.
     */
    public function failed(Request $request): Response|RedirectResponse
    {
        $failedOrder = $request->session()->get(self::FAILED_ORDER_FLASH_KEY);

        if (! is_array($failedOrder) || empty($failedOrder['order_code'])) {
            return redirect('/cart');
        }

        // Keep flash snapshot alive if the customer refreshes F5 on this page; expires automatically when navigating elsewhere
        $request->session()->keep([self::FAILED_ORDER_FLASH_KEY]);

        return Inertia::render('Client/Checkout/Failed', [
            'failedOrder' => $failedOrder,
        ]);
    }

    /**
     * Handle "MUA LẠI" action from the Failed Order page:
     * Sync exact items & quantities back into the active cart WITHOUT doubling existing cart items, then navigate to Checkout/Cart.
     */
    public function rebuy(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_variant_id' => ['required', 'integer', 'exists:product_variants,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:99'],
            'coupon_code' => ['nullable', 'string', 'max:50'],
        ]);

        // Deduplicate variant IDs cleanly without doubling
        $requestedMap = [];
        foreach ($validated['items'] as $entry) {
            $vid = (int) $entry['product_variant_id'];
            $qty = (int) $entry['quantity'];
            $requestedMap[$vid] = max($requestedMap[$vid] ?? 0, $qty);
        }

        $skippedProducts = [];
        $stockAdjusted = false;

        $cart = DB::transaction(function () use ($request, $requestedMap, &$skippedProducts, &$stockAdjusted): Cart {
            $user = $request->user();

            $activeCart = $user
                ? Cart::firstOrCreate(['user_id' => $user->id])
                : Cart::firstOrCreate([
                    'user_id' => null,
                    'session_id' => $request->session()->getId(),
                ]);

            foreach ($requestedMap as $variantId => $requestedQty) {
                $variant = ProductVariant::with('product')
                    ->where('id', $variantId)
                    ->lockForUpdate()
                    ->first();

                $existingItem = CartItem::query()
                    ->where('cart_id', $activeCart->id)
                    ->where('product_variant_id', $variantId)
                    ->lockForUpdate()
                    ->first();

                if (! $variant || ! $variant->product || ! $variant->product->is_active || (int) $variant->stock_quantity < 1) {
                    $skippedProducts[] = $variant?->product?->name ?? "SKU #{$variantId}";
                    if ($existingItem) {
                        $existingItem->delete();
                    }

                    continue;
                }

                $targetQty = min($requestedQty, (int) $variant->stock_quantity);
                if ($targetQty < $requestedQty) {
                    $stockAdjusted = true;
                }

                $unitPrice = ($variant->sale_price !== null && (float) $variant->sale_price > 0)
                    ? $variant->sale_price
                    : $variant->price;

                // Đặt chính xác số lượng của đơn vừa hủy, KHÔNG cộng dồn gây nhân đôi số lượng nếu giỏ hàng vẫn đang giữ sẵn
                if ($existingItem) {
                    $existingItem->update([
                        'quantity' => $targetQty,
                        'unit_price' => $unitPrice,
                    ]);
                } else {
                    CartItem::create([
                        'cart_id' => $activeCart->id,
                        'product_variant_id' => $variant->id,
                        'quantity' => $targetQty,
                        'unit_price' => $unitPrice,
                    ]);
                }
            }

            return $activeCart->load('cartItems.productVariant');
        });

        if ($cart->cartItems->isEmpty()) {
            return redirect('/cart')->with(
                'error',
                'Sản phẩm trong đơn vừa hủy hiện đã tạm hết hàng.'
            );
        }

        // Restore coupon code in session if still valid and not set
        $couponCode = trim((string) ($validated['coupon_code'] ?? ''));
        if ($couponCode !== '' && ! $request->session()->has('applied_coupon_code')) {
            $subtotal = CartController::computeCartSubtotal($cart);
            $coupon = Coupon::whereRaw('UPPER(code) = ?', [Str::upper($couponCode)])->first();
            $eval = CartController::evaluateCoupon($coupon, $subtotal);
            if ($eval['valid'] && $coupon) {
                $request->session()->put('applied_coupon_code', $coupon->code);
            }
        }

        if (! empty($skippedProducts) || $stockAdjusted) {
            return redirect('/cart')->with(
                'error',
                'Một số sản phẩm đã thay đổi tồn kho. Vui lòng kiểm tra lại giỏ hàng trước khi thanh toán.'
            );
        }

        return redirect('/checkout');
    }

    /**
     * Handle server-to-server SePay Payment Gateway IPN webhook (POST /api/sepay/ipn).
     */
    public function ipn(
        Request $request,
        SePayService $sePayService,
        OrderService $orderService
    ): JsonResponse {
        $payload = $request->all();

        Log::info('SePay IPN incoming request', [
            'ip' => $request->ip(),
            'has_secret_header' => $request->hasHeader('X-Secret-Key') || $request->hasHeader('Authorization'),
            'payload' => $payload,
        ]);

        if (! $sePayService->verifyIpnRequest($request)) {
            Log::warning('SePay IPN unauthorized: invalid or missing X-Secret-Key', [
                'ip' => $request->ip(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Unauthorized',
            ], 401);
        }

        $notificationType = strtoupper(trim((string) ($payload['notification_type'] ?? '')));
        if ($notificationType !== 'ORDER_PAID') {
            Log::info('SePay IPN ignored: notification_type is not ORDER_PAID', [
                'notification_type' => $notificationType,
            ]);

            return response()->json([
                'success' => true,
            ], 200);
        }

        $invoiceNumber = trim((string) (
            data_get($payload, 'order.order_invoice_number')
            ?? data_get($payload, 'order_invoice_number')
            ?? ''
        ));

        $paidAmountRaw = data_get($payload, 'order.order_amount')
            ?? data_get($payload, 'transaction.transaction_amount')
            ?? data_get($payload, 'order_amount');

        $transactionId = trim((string) (
            data_get($payload, 'transaction.transaction_id')
            ?? data_get($payload, 'transaction.id')
            ?? data_get($payload, 'order.order_id')
            ?? data_get($payload, 'order.id')
            ?? ''
        ));

        if ($invoiceNumber === '' || $paidAmountRaw === null || ! is_numeric($paidAmountRaw)) {
            Log::warning('SePay IPN invalid payload: missing order_invoice_number or order_amount', [
                'invoice_number' => $invoiceNumber,
                'order_amount' => $paidAmountRaw,
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Invalid payload',
            ], 400);
        }

        return DB::transaction(function () use ($invoiceNumber, $paidAmountRaw, $transactionId, $orderService): JsonResponse {
            $order = Order::with('orderItems')
                ->where('order_code', $invoiceNumber)
                ->lockForUpdate()
                ->first();

            if (! $order) {
                Log::warning('SePay IPN order not found', [
                    'order_invoice_number' => $invoiceNumber,
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Order not found',
                ], 404);
            }

            // Idempotency: ignore duplicate IPNs if order is already marked paid
            if ($order->payment_status === 'paid') {
                Log::info('SePay IPN duplicate ignored: order already paid', [
                    'order_code' => $order->order_code,
                    'sepay_trans_id' => $order->sepay_trans_id,
                ]);

                return response()->json([
                    'success' => true,
                ], 200);
            }

            $expectedVnd = (int) round((float) $order->total_amount);
            $paidVnd = (int) round((float) $paidAmountRaw);

            if ($paidVnd !== $expectedVnd) {
                Log::error('SePay IPN amount mismatch', [
                    'order_code' => $order->order_code,
                    'expected_amount' => $expectedVnd,
                    'received_amount' => $paidVnd,
                ]);

                return response()->json([
                    'success' => false,
                    'message' => 'Amount mismatch',
                ], 400);
            }

            $resolvedTransId = $transactionId !== ''
                ? Str::limit($transactionId, 100, '')
                : 'SEPAY-'.now()->format('YmdHis');

            // Chính thức đổi sang paid, trừ tồn kho, tăng used_count voucher và xóa giỏ hàng khách
            $orderService->finalizeSepayPaidOrder($order, $resolvedTransId);

            Log::info('SePay IPN order marked paid, stock/voucher/cart finalized successfully', [
                'order_code' => $order->order_code,
                'sepay_trans_id' => $resolvedTransId,
                'paid_amount' => $paidVnd,
            ]);

            return response()->json([
                'success' => true,
            ], 200);
        });
    }

    private function handleFailedOrCancelledReturn(
        Request $request,
        OrderService $orderService,
        string $reason
    ): RedirectResponse {
        $order = $this->resolveReturningOrder($request);

        if (! $order) {
            if ($request->session()->has(self::FAILED_ORDER_FLASH_KEY)) {
                $request->session()->keep([self::FAILED_ORDER_FLASH_KEY]);

                return redirect()->route('payment.sepay.failed');
            }

            return redirect('/cart');
        }

        if ($order->payment_status === 'paid') {
            $request->session()->forget('applied_coupon_code');

            return redirect()->route('orders.show', [
                'orderCode' => $order->order_code,
                'payment_result' => 'success',
            ]);
        }

        $storeAddress = CheckoutController::resolveStoreAddress();
        $deletedCode = $order->order_code;

        $snapshot = $orderService->buildSnapshotAndDeleteUnpaidTempOrder($order, $storeAddress, $reason);

        if ($snapshot === null) {
            // Concurrent IPN marked order paid right before lock
            $request->session()->forget('applied_coupon_code');

            return redirect()->route('orders.show', [
                'orderCode' => $deletedCode,
                'payment_result' => 'success',
            ]);
        }

        $placedCodes = array_values(array_filter(
            (array) $request->session()->get('placed_order_codes', []),
            fn ($code) => $code !== $deletedCode
        ));
        $request->session()->put('placed_order_codes', $placedCodes);

        if ($request->session()->get('last_sepay_order_code') === $deletedCode) {
            $request->session()->forget('last_sepay_order_code');
        }

        $request->session()->flash(self::FAILED_ORDER_FLASH_KEY, $snapshot);

        return redirect()->route('payment.sepay.failed');
    }

    private function resolveReturningOrder(Request $request): ?Order
    {
        $orderCode = trim((string) (
            $request->query('order_code')
            ?: $request->query('order_invoice_number')
            ?: $request->session()->get('last_sepay_order_code', '')
        ));

        if ($orderCode === '') {
            return null;
        }

        $order = Order::where('order_code', $orderCode)->first();
        if (! $order) {
            return null;
        }

        $this->authorizeOrderAccess($request, $order);

        return $order;
    }

    private function authorizeOrderAccess(Request $request, Order $order): void
    {
        $user = $request->user();

        if ($order->user_id !== null) {
            if (! $user || (int) $order->user_id !== (int) $user->id) {
                abort(403, 'Bạn không có quyền truy cập đơn hàng này.');
            }

            return;
        }

        $placedCodes = $request->session()->get('placed_order_codes', []);
        if (in_array($order->order_code, $placedCodes, true)) {
            return;
        }

        abort(403, 'Bạn không có quyền truy cập đơn hàng này.');
    }
}
