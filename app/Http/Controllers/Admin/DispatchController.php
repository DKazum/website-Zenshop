<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ProductSerial;
use App\Services\InventoryService;
use App\Services\WarrantyService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DispatchController extends Controller
{
    public function index(): Response
    {
        $pendingOrders = Order::query()
            ->excludeUnpaidSepay()
            ->with(['orderItems.productSerials'])
            ->where('status', 'confirmed')
            ->latest('id')
            ->get()
            ->map(function (Order $order): array {
                $totalRequired = (int) $order->orderItems->sum('quantity');
                $totalScanned = (int) $order->orderItems->sum(fn ($i) => $i->productSerials->count());

                return [
                    'id' => $order->id,
                    'order_code' => $order->order_code,
                    'receiver_name' => $order->receiver_name,
                    'receiver_phone' => $order->receiver_phone,
                    'total_amount' => (float) $order->total_amount,
                    'total_required' => $totalRequired,
                    'total_scanned' => $totalScanned,
                    'created_at' => $order->created_at?->format('d/m/Y H:i'),
                ];
            })
            ->values();

        $completedOrders = Order::query()
            ->excludeUnpaidSepay()
            ->withCount('warranties')
            ->where('status', 'completed')
            ->latest('updated_at')
            ->take(10)
            ->get()
            ->map(fn (Order $order): array => [
                'id' => $order->id,
                'order_code' => $order->order_code,
                'receiver_name' => $order->receiver_name,
                'receiver_phone' => $order->receiver_phone,
                'warranties_count' => (int) $order->warranties_count,
                'completed_at' => $order->updated_at?->format('d/m/Y H:i'),
            ])
            ->values();

        return Inertia::render('Admin/Dispatch/Index', [
            'pendingOrders' => $pendingOrders,
            'completedOrders' => $completedOrders,
        ]);
    }

    public function show(Order $order): Response
    {
        if ($order->payment_method === 'sepay' && $order->payment_status !== 'paid') {
            abort(404);
        }

        $order->load(['orderItems.productSerials', 'orderItems.productVariant.product']);

        $items = $order->orderItems->map(function (OrderItem $item): array {
            $serials = $item->productSerials->map(fn (ProductSerial $s): array => [
                'id' => $s->id,
                'serial_number' => $s->serial_number,
                'status' => $s->status,
            ])->values()->all();

            return [
                'id' => $item->id,
                'product_name' => $item->product_name,
                'variant_name' => $item->productVariant?->variant_name ?? '',
                'sku' => $item->productVariant?->sku ?? '—',
                'warranty_months' => (int) ($item->productVariant?->product?->warranty_months ?? 12),
                'quantity' => (int) $item->quantity,
                'scanned_count' => count($serials),
                'serials' => $serials,
            ];
        })->values()->all();

        $totalRequired = collect($items)->sum('quantity');
        $totalScanned = collect($items)->sum('scanned_count');

        return Inertia::render('Admin/Dispatch/Show', [
            'order' => [
                'id' => $order->id,
                'order_code' => $order->order_code,
                'receiver_name' => $order->receiver_name,
                'receiver_phone' => $order->receiver_phone,
                'receiver_email' => $order->receiver_email,
                'payment_method' => $order->payment_method,
                'payment_status' => $order->payment_status,
                'status' => $order->status,
                'total_amount' => (float) $order->total_amount,
                'note' => $order->note,
                'created_at' => $order->created_at?->format('d/m/Y H:i'),
            ],
            'items' => $items,
            'summary' => [
                'total_required' => $totalRequired,
                'total_scanned' => $totalScanned,
                'ready_to_complete' => $order->status === 'confirmed'
                    && $totalRequired > 0
                    && $totalScanned === $totalRequired,
            ],
        ]);
    }

    public function scanSerial(
        Request $request,
        Order $order,
        InventoryService $inventoryService
    ): RedirectResponse {
        $validated = $request->validate([
            'order_item_id' => ['required', 'integer', 'exists:order_items,id'],
            'serial_number' => ['required', 'string', 'max:100'],
        ], [
            'serial_number.required' => 'Vui lòng nhập hoặc quét mã Serial/IMEI.',
        ]);

        $orderItem = OrderItem::where('id', (int) $validated['order_item_id'])
            ->where('order_id', $order->id)
            ->firstOrFail();

        $serial = $inventoryService->scanSerialForOrderItem(
            $order,
            $orderItem,
            $validated['serial_number']
        );

        return back()->with('success', "Đã gắn Serial {$serial->serial_number} vào sản phẩm.");
    }

    public function removeSerial(Order $order, ProductSerial $productSerial): RedirectResponse
    {
        DB::transaction(function () use ($order, $productSerial): void {
            $lockedOrder = Order::where('id', $order->id)->lockForUpdate()->firstOrFail();

            if ($lockedOrder->status !== 'confirmed') {
                abort(400, 'Chỉ có thể gỡ Serial khi đơn hàng chưa hoàn tất xuất kho.');
            }

            if ($productSerial->orderItem?->order_id !== $lockedOrder->id) {
                abort(403, 'Serial không thuộc đơn hàng này.');
            }

            $productSerial->delete();
        });

        return back()->with('success', 'Đã gỡ mã Serial.');
    }

    public function complete(Order $order, WarrantyService $warrantyService): RedirectResponse
    {
        $completedOrder = $warrantyService->completeDispatchAndActivateWarranties($order);

        return redirect('/admin/dispatch')
            ->with('success', "Đã hoàn tất xuất kho đơn {$completedOrder->order_code} và kích hoạt bảo hành điện tử!");
    }
}
