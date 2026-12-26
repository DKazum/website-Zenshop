<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Warranty;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class WarrantyService
{
    /**
     * Complete dispatch for an order and activate electronic warranties for all scanned serials.
     */
    public function completeDispatchAndActivateWarranties(Order $order): Order
    {
        return DB::transaction(function () use ($order): Order {
            $lockedOrder = Order::with(['orderItems.productVariant.product', 'orderItems.productSerials'])
                ->where('id', $order->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedOrder->status !== 'confirmed') {
                throw ValidationException::withMessages([
                    'order' => 'Đơn hàng phải ở trạng thái Chờ xuất kho (confirmed) mới có thể hoàn tất xuất kho.',
                ]);
            }

            foreach ($lockedOrder->orderItems as $item) {
                $scanned = $item->productSerials->count();
                if ($scanned !== (int) $item->quantity) {
                    throw ValidationException::withMessages([
                        'order' => "Sản phẩm \"{$item->product_name}\" mới quét {$scanned}/{$item->quantity} Serial.",
                    ]);
                }
            }

            $today = now()->startOfDay();

            foreach ($lockedOrder->orderItems as $item) {
                $warrantyMonths = (int) ($item->productVariant?->product?->warranty_months ?? 12);

                foreach ($item->productSerials as $serial) {
                    if (Warranty::where('product_serial_id', $serial->id)->exists()) {
                        continue;
                    }

                    Warranty::create([
                        'product_serial_id' => $serial->id,
                        'order_id' => $lockedOrder->id,
                        'serial_number' => $serial->serial_number,
                        'customer_phone' => $lockedOrder->receiver_phone,
                        'product_name' => $item->product_name,
                        'activated_at' => $today->toDateString(),
                        'expires_at' => $today->copy()->addMonths($warrantyMonths)->toDateString(),
                        'status' => 'active',
                        'warranty_history' => [
                            [
                                'date' => $today->format('d/m/Y'),
                                'note' => "Kích hoạt bảo hành điện tử ({$warrantyMonths} tháng) theo đơn {$lockedOrder->order_code}",
                                'status' => 'Đang hoạt động',
                            ],
                        ],
                    ]);
                }
            }

            $lockedOrder->update([
                'status' => 'completed',
            ]);

            return $lockedOrder->fresh();
        });
    }
}
