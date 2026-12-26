<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\InventoryReceipt;
use App\Models\ProductVariant;
use App\Services\InventoryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class InventoryReceiptController extends Controller
{
    public function index(): Response
    {
        $variants = ProductVariant::query()
            ->with('product:id,name')
            ->orderBy('id')
            ->get()
            ->map(fn (ProductVariant $v): array => [
                'id' => $v->id,
                'sku' => $v->sku,
                'product_name' => $v->product?->name ?? 'Sản phẩm',
                'variant_name' => $v->variant_name,
                'stock_quantity' => (int) $v->stock_quantity,
                'price' => (float) $v->price,
            ])
            ->values();

        $receipts = InventoryReceipt::query()
            ->with([
                'warehouseUser:id,name',
                'receiptDetails.productVariant.product:id,name',
            ])
            ->latest('id')
            ->paginate(10);

        $receipts->through(fn (InventoryReceipt $receipt): array => [
            'id' => $receipt->id,
            'receipt_code' => $receipt->receipt_code,
            'warehouse_user_name' => $receipt->warehouseUser?->name ?? '—',
            'total_imported' => (int) $receipt->total_imported,
            'total_value' => (float) $receipt->receiptDetails->sum(
                fn ($d) => $d->quantity * (float) $d->unit_price
            ),
            'note' => $receipt->note,
            'created_at' => $receipt->created_at?->format('d/m/Y H:i'),
            'details' => $receipt->receiptDetails->map(fn ($detail): array => [
                'id' => $detail->id,
                'sku' => $detail->productVariant?->sku ?? '—',
                'product_name' => $detail->productVariant?->product?->name ?? '—',
                'variant_name' => $detail->productVariant?->variant_name ?? '',
                'quantity' => (int) $detail->quantity,
                'unit_price' => (float) $detail->unit_price,
            ])->values()->all(),
        ]);

        return Inertia::render('Admin/Inventory/Index', [
            'variants' => $variants,
            'receipts' => $receipts,
            'suggestedCode' => 'PN-'.now()->format('Ymd').'-'.strtoupper(Str::random(4)),
        ]);
    }

    public function store(Request $request, InventoryService $inventoryService): RedirectResponse
    {
        $validated = $request->validate([
            'receipt_code' => ['nullable', 'string', 'max:50', 'unique:inventory_receipts,receipt_code'],
            'note' => ['nullable', 'string', 'max:1000'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_variant_id' => ['required', 'integer', 'exists:product_variants,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1', 'max:100000'],
            'items.*.unit_price' => ['required', 'numeric', 'min:0'],
        ], [
            'receipt_code.unique' => 'Mã phiếu nhập đã tồn tại.',
            'items.required' => 'Vui lòng thêm ít nhất 1 dòng sản phẩm nhập kho.',
            'items.*.product_variant_id.required' => 'Vui lòng chọn biến thể sản phẩm.',
            'items.*.quantity.min' => 'Số lượng nhập phải lớn hơn 0.',
            'items.*.unit_price.min' => 'Đơn giá nhập không hợp lệ.',
        ]);

        $receipt = $inventoryService->createReceipt(
            $request->user()->id,
            $validated['items'],
            $validated['note'] ?? null,
            $validated['receipt_code'] ?? null
        );

        return back()->with('success', "Đã lập phiếu nhập {$receipt->receipt_code} và cộng tồn kho thành công.");
    }
}
