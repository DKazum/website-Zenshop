<?php

namespace App\Services;

use App\Models\InventoryReceipt;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\ProductSerial;
use App\Models\ProductVariant;
use App\Models\ReceiptDetail;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class InventoryService
{
    /**
     * Create a batch inventory receipt and directly increment variant stock quantities (no serial scanning on import).
     *
     * @param  array<int, array{product_variant_id: int, quantity: int, unit_price: float}>  $items
     */
    public function createReceipt(int $warehouseUserId, array $items, ?string $note = null, ?string $receiptCode = null): InventoryReceipt
    {
        return DB::transaction(function () use ($warehouseUserId, $items, $note, $receiptCode): InventoryReceipt {
            $code = trim((string) ($receiptCode ?? ''));
            if ($code === '') {
                $code = $this->generateUniqueReceiptCode();
            }

            $totalImported = collect($items)->sum(fn ($item) => (int) $item['quantity']);

            $receipt = InventoryReceipt::create([
                'receipt_code' => $code,
                'warehouse_user_id' => $warehouseUserId,
                'total_imported' => $totalImported,
                'note' => $note,
            ]);

            foreach ($items as $entry) {
                $variant = ProductVariant::query()
                    ->where('id', (int) $entry['product_variant_id'])
                    ->lockForUpdate()
                    ->firstOrFail();

                $quantity = (int) $entry['quantity'];
                $unitPrice = (float) $entry['unit_price'];

                ReceiptDetail::create([
                    'inventory_receipt_id' => $receipt->id,
                    'product_variant_id' => $variant->id,
                    'quantity' => $quantity,
                    'unit_price' => $unitPrice,
                ]);

                $variant->increment('stock_quantity', $quantity);
            }

            return $receipt->load('receiptDetails.productVariant.product', 'warehouseUser');
        });
    }

    /**
     * Scan/assign a unique serial number to an order item during dispatch.
     */
    public function scanSerialForOrderItem(Order $order, OrderItem $orderItem, string $serialNumber): ProductSerial
    {
        $cleanSerial = trim($serialNumber);

        return DB::transaction(function () use ($order, $orderItem, $cleanSerial): ProductSerial {
            $lockedOrder = Order::where('id', $order->id)->lockForUpdate()->firstOrFail();

            if ($lockedOrder->status !== 'confirmed') {
                throw ValidationException::withMessages([
                    'serial_number' => 'Chỉ có thể quét Serial cho đơn hàng đang ở trạng thái Chờ xuất kho (confirmed).',
                ]);
            }

            $lockedItem = OrderItem::query()
                ->where('id', $orderItem->id)
                ->where('order_id', $lockedOrder->id)
                ->lockForUpdate()
                ->firstOrFail();

            $scannedCount = ProductSerial::where('order_item_id', $lockedItem->id)->count();
            if ($scannedCount >= $lockedItem->quantity) {
                throw ValidationException::withMessages([
                    'serial_number' => "Dòng \"{$lockedItem->product_name}\" đã quét đủ {$lockedItem->quantity} Serial.",
                ]);
            }

            if (ProductSerial::where('serial_number', $cleanSerial)->exists()) {
                throw ValidationException::withMessages([
                    'serial_number' => "Mã Serial \"{$cleanSerial}\" đã tồn tại trong hệ thống.",
                ]);
            }

            return ProductSerial::create([
                'product_variant_id' => $lockedItem->product_variant_id,
                'order_item_id' => $lockedItem->id,
                'serial_number' => $cleanSerial,
                'status' => 'sold',
            ]);
        });
    }

    private function generateUniqueReceiptCode(): string
    {
        $prefix = 'PN-'.now()->format('Ymd').'-';

        do {
            $code = $prefix.strtoupper(Str::random(4));
        } while (InventoryReceipt::where('receipt_code', $code)->exists());

        return $code;
    }
}
