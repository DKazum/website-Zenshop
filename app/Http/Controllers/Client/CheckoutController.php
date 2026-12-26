<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\StoreInfo;
use App\Services\OrderService;
use App\Services\SePayService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CheckoutController extends Controller
{
    private const FALLBACK_STORE_ADDRESS = '123 Nguyễn Văn Linh, Quận 7, TP.HCM';

    public function index(Request $request): Response|RedirectResponse
    {
        $details = CartController::buildCartDetails($request);

        if (empty($details['cartItems'])) {
            return redirect('/cart')->with('error', 'Giỏ hàng của bạn đang trống.');
        }

        return Inertia::render('Client/Checkout/Index', [
            ...$details,
            'storeAddress' => self::resolveStoreAddress(),
        ]);
    }

    public function store(
        Request $request,
        OrderService $orderService,
        SePayService $sePayService
    ): RedirectResponse|JsonResponse {
        $validated = $request->validate([
            'receiver_name' => ['required', 'string', 'max:100'],
            'receiver_phone' => ['required', 'string', 'max:15', 'regex:/^[0-9+\-\s]{8,15}$/'],
            'receiver_email' => ['nullable', 'email', 'max:150'],
            'note' => ['nullable', 'string', 'max:500'],
            'agree_terms' => ['sometimes', 'accepted'],
        ], [
            'receiver_name.required' => 'Vui lòng nhập họ và tên người nhận.',
            'receiver_phone.required' => 'Vui lòng nhập số điện thoại.',
            'receiver_phone.regex' => 'Số điện thoại không đúng định dạng.',
            'receiver_email.email' => 'Email nhận thông báo không đúng định dạng.',
            'agree_terms.accepted' => 'Vui lòng đồng ý Điều khoản mua hàng và Chính sách bảo mật của Zenshop.',
        ]);

        $cart = CartController::findCurrentCart($request, withItems: true);

        if (! $cart || $cart->cartItems->isEmpty()) {
            if ($request->expectsJson() && ! $request->header('X-Inertia')) {
                return response()->json([
                    'message' => 'Giỏ hàng của bạn đang trống.',
                    'errors' => ['cart' => ['Giỏ hàng của bạn đang trống.']],
                ], 422);
            }

            return redirect('/cart')->with('error', 'Giỏ hàng của bạn đang trống.');
        }

        $storeAddress = self::resolveStoreAddress();

        $order = $orderService->createFromCart($request, $cart, [
            'receiver_name' => $validated['receiver_name'],
            'receiver_phone' => $validated['receiver_phone'],
            'receiver_email' => $validated['receiver_email'] ?? '',
            'pickup_address' => $storeAddress,
            'note' => $validated['note'] ?? null,
            'payment_method' => 'sepay',
            'coupon_code' => $request->session()->get('applied_coupon_code'),
        ]);

        $placedCodes = $request->session()->get('placed_order_codes', []);
        $placedCodes[] = $order->order_code;
        $request->session()->put('placed_order_codes', array_values(array_unique($placedCodes)));
        $request->session()->put('last_sepay_order_code', $order->order_code);

        if ((int) round((float) $order->total_amount) <= 0) {
            $order = $orderService->finalizeZeroAmountOrder($order);
            $request->session()->forget('applied_coupon_code');

            if ($request->expectsJson() && ! $request->header('X-Inertia')) {
                return response()->json([
                    'order_code' => $order->order_code,
                    'already_paid' => true,
                    'redirect_url' => route('orders.show', ['orderCode' => $order->order_code]),
                ]);
            }

            return redirect()->route('orders.show', ['orderCode' => $order->order_code]);
        }

        if ($request->expectsJson() && ! $request->header('X-Inertia')) {
            $checkoutPayload = $sePayService->buildCheckoutPayload($order);

            return response()->json([
                'order_code' => $order->order_code,
                'redirect_url' => route('payment.sepay.pay', ['orderCode' => $order->order_code]),
                ...$checkoutPayload,
            ]);
        }

        return redirect()->route('payment.sepay.pay', ['orderCode' => $order->order_code]);
    }

    public function success(Request $request, string $orderCode): Response|RedirectResponse
    {
        $order = Order::with(['orderItems', 'coupon:id,code'])
            ->where('order_code', $orderCode)
            ->firstOrFail();

        $this->authorizeOrderAccess($request, $order);

        $paymentResult = (string) $request->query('payment_result', '');

        // Không hiển thị đơn tạm SePay chưa thanh toán trong trang chi tiết đơn (trừ màn hình đồng bộ IPN vừa trả về từ success_url)
        if ($order->payment_method === 'sepay' && $order->payment_status !== 'paid' && $paymentResult !== 'syncing') {
            return redirect('/cart');
        }

        if ($order->payment_status === 'paid') {
            $request->session()->forget('applied_coupon_code');
        }

        return Inertia::render('Client/Checkout/Success', [
            'order' => $this->formatOrder($order),
            'storeAddress' => self::resolveStoreAddress(),
            'paymentResult' => $paymentResult,
        ]);
    }

    public static function resolveStoreAddress(): string
    {
        $address = trim((string) (StoreInfo::query()->orderBy('id')->value('address') ?? ''));

        return $address !== '' ? $address : self::FALLBACK_STORE_ADDRESS;
    }

    private function authorizeOrderAccess(Request $request, Order $order): void
    {
        $user = $request->user();

        if ($order->user_id !== null) {
            if (! $user || (int) $order->user_id !== (int) $user->id) {
                abort(403, 'Bạn không có quyền xem đơn hàng này.');
            }

            return;
        }

        $placedCodes = $request->session()->get('placed_order_codes', []);
        if (in_array($order->order_code, $placedCodes, true)) {
            return;
        }

        abort(403, 'Bạn không có quyền xem đơn hàng này.');
    }

    /**
     * @return array<string, mixed>
     */
    private function formatOrder(Order $order): array
    {
        return [
            'id' => $order->id,
            'order_code' => $order->order_code,
            'receiver_name' => $order->receiver_name,
            'receiver_phone' => $order->receiver_phone,
            'receiver_email' => $order->receiver_email,
            'discount_amount' => (float) $order->discount_amount,
            'total_amount' => (float) $order->total_amount,
            'payment_method' => $order->payment_method,
            'payment_status' => $order->payment_status,
            'sepay_trans_id' => $order->sepay_trans_id,
            'paid_at' => $order->paid_at?->format('d/m/Y H:i:s'),
            'status' => $order->status,
            'cancel_reason' => $order->cancel_reason,
            'note' => $order->note,
            'coupon_code' => $order->relationLoaded('coupon') ? $order->coupon?->code : null,
            'created_at' => $order->created_at?->format('d/m/Y H:i'),
            'items' => $order->orderItems->map(fn ($item): array => [
                'id' => $item->id,
                'product_name' => $item->product_name,
                'quantity' => (int) $item->quantity,
                'unit_price' => (float) $item->unit_price,
                'subtotal' => (float) $item->subtotal,
            ])->values()->all(),
        ];
    }
}
