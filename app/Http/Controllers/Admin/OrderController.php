<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\ProductVariant;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class OrderController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('q', ''));
        $status = (string) $request->query('status', 'all');

        $query = Order::query()
            ->excludeUnpaidSepay()
            ->with(['orderItems', 'coupon:id,code', 'user:id,name'])
            ->latest('id');

        if ($search !== '') {
            $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search);
            $query->where(function ($sub) use ($escaped): void {
                $sub->where('order_code', 'like', "%{$escaped}%")
                    ->orWhere('receiver_phone', 'like', "%{$escaped}%")
                    ->orWhere('receiver_name', 'like', "%{$escaped}%");
            });
        }

        if ($status !== '' && $status !== 'all') {
            $query->where('status', $status);
        }

        $orders = $query->paginate(12)->withQueryString();
        $orders->through(fn (Order $order): array => [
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
            'coupon_code' => $order->coupon?->code,
            'created_at' => $order->created_at?->format('d/m/Y H:i'),
            'items' => $order->orderItems->map(fn ($item): array => [
                'id' => $item->id,
                'product_name' => $item->product_name,
                'quantity' => (int) $item->quantity,
                'unit_price' => (float) $item->unit_price,
                'subtotal' => (float) $item->subtotal,
            ])->values()->all(),
        ]);

        return Inertia::render('Admin/Orders/Index', [
            'orders' => $orders,
            'stats' => [
                'total' => Order::query()->excludeUnpaidSepay()->count(),
                'pending' => Order::query()->excludeUnpaidSepay()->where('status', 'pending')->count(),
                'confirmed' => Order::query()->excludeUnpaidSepay()->where('status', 'confirmed')->count(),
            ],
            'filters' => [
                'q' => $search,
                'status' => $status,
            ],
        ]);
    }

    public function approve(Order $order): RedirectResponse
    {
        $approved = false;

        DB::transaction(function () use ($order, &$approved): void {
            $lockedOrder = Order::where('id', $order->id)->lockForUpdate()->firstOrFail();

            if ($lockedOrder->payment_method === 'sepay' && $lockedOrder->payment_status !== 'paid') {
                return;
            }

            if ($lockedOrder->status === 'pending') {
                $lockedOrder->update(['status' => 'confirmed']);
                $approved = true;
            }
        });

        if (! $approved) {
            return back()->with('error', 'Chỉ có thể duyệt đơn hàng đang ở trạng thái Chờ duyệt.');
        }

        return back()->with('success', "Đã duyệt đơn hàng {$order->order_code}. Đơn đã chuyển sang Chờ xuất kho.");
    }

    public function cancel(Request $request, Order $order): RedirectResponse
    {
        $validated = $request->validate([
            'cancel_reason' => ['required', 'string', 'max:255'],
        ], [
            'cancel_reason.required' => 'Vui lòng nhập lý do hủy đơn hàng.',
        ]);

        $cancelled = false;

        DB::transaction(function () use ($order, $validated, &$cancelled): void {
            $lockedOrder = Order::with('orderItems')
                ->where('id', $order->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (! in_array($lockedOrder->status, ['pending', 'confirmed'], true)) {
                return;
            }

            if ($lockedOrder->payment_method === 'sepay' && $lockedOrder->payment_status !== 'paid') {
                return;
            }

            foreach ($lockedOrder->orderItems as $item) {
                ProductVariant::where('id', $item->product_variant_id)
                    ->lockForUpdate()
                    ->increment('stock_quantity', $item->quantity);
            }

            if ($lockedOrder->coupon_id) {
                $coupon = Coupon::where('id', $lockedOrder->coupon_id)
                    ->lockForUpdate()
                    ->first();

                if ($coupon && $coupon->used_count > 0) {
                    $coupon->decrement('used_count');
                }
            }

            $lockedOrder->update([
                'status' => 'cancelled',
                'cancel_reason' => trim($validated['cancel_reason']),
            ]);

            $cancelled = true;
        });

        if (! $cancelled) {
            return back()->with('error', 'Không thể hủy đơn hàng đã hoàn tất hoặc đã hủy trước đó.');
        }

        return back()->with('success', "Đã hủy đơn {$order->order_code} và hoàn lại tồn kho.");
    }
}
