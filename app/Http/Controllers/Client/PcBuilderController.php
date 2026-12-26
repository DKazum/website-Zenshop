<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\ProductVariant;
use App\Services\PcBuilderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PcBuilderController extends Controller
{
    public function index(): Response
    {
        $categoriesBySlug = Category::query()
            ->whereIn('slug', PcBuilderService::SLOT_SLUGS)
            ->where('is_active', true)
            ->get(['id', 'name', 'slug'])
            ->keyBy('slug');

        $slots = collect(PcBuilderService::SLOT_SLUGS)->map(function (string $slug) use ($categoriesBySlug): array {
            $category = $categoriesBySlug->get($slug);

            return [
                'slug' => $slug,
                'name' => $category?->name ?? strtoupper($slug),
            ];
        })->values()->all();

        $variants = ProductVariant::query()
            ->with(['product.category:id,name,slug', 'product.brand:id,name,slug'])
            ->whereHas('product', function ($pq): void {
                $pq->where('is_active', true)
                    ->whereHas('category', fn ($cq) => $cq->whereIn('slug', PcBuilderService::SLOT_SLUGS));
            })
            ->orderBy('id')
            ->get();

        $componentsBySlot = [];
        foreach (PcBuilderService::SLOT_SLUGS as $slug) {
            $componentsBySlot[$slug] = [];
        }

        foreach ($variants as $variant) {
            $product = $variant->product;
            $slotSlug = strtolower((string) ($product?->category?->slug ?? ''));
            if (! isset($componentsBySlot[$slotSlug])) {
                continue;
            }

            $price = (float) $variant->price;
            $salePrice = $variant->sale_price !== null ? (float) $variant->sale_price : null;
            $effectivePrice = ($salePrice !== null && $salePrice > 0 && $salePrice < $price)
                ? $salePrice
                : $price;

            $componentsBySlot[$slotSlug][] = [
                'id' => $variant->id,
                'product_id' => $product->id,
                'product_name' => $product->name,
                'product_slug' => $product->slug,
                'variant_name' => $variant->variant_name,
                'sku' => $variant->sku,
                'brand_name' => $product->brand?->name ?? '',
                'category_slug' => $slotSlug,
                'thumbnail' => $variant->image_url ?: $product->thumbnail,
                'specifications' => $product->specifications ?? [],
                'price' => $price,
                'sale_price' => $salePrice,
                'effective_price' => $effectivePrice,
                'stock_quantity' => (int) $variant->stock_quantity,
            ];
        }

        return Inertia::render('Client/PcBuilder/Index', [
            'slots' => $slots,
            'componentsBySlot' => $componentsBySlot,
        ]);
    }

    public function checkCompatibility(Request $request, PcBuilderService $service): JsonResponse
    {
        $validated = $request->validate([
            'variant_ids' => ['nullable', 'array'],
            'variant_ids.*' => ['nullable', 'integer', 'exists:product_variants,id'],
        ]);

        $result = $service->checkCompatibility($validated['variant_ids'] ?? []);

        return response()->json($result);
    }

    public function addToCart(Request $request): RedirectResponse|JsonResponse
    {
        $validated = $request->validate([
            'variant_ids' => ['required', 'array', 'min:1'],
            'variant_ids.*' => ['required', 'integer', 'exists:product_variants,id'],
        ], [
            'variant_ids.required' => 'Vui lòng chọn ít nhất một linh kiện để thêm vào giỏ hàng.',
            'variant_ids.min' => 'Vui lòng chọn ít nhất một linh kiện để thêm vào giỏ hàng.',
        ]);

        $ids = collect($validated['variant_ids'])
            ->map(fn ($id) => (int) $id)
            ->unique()
            ->values()
            ->all();

        $variants = ProductVariant::query()
            ->with('product')
            ->whereIn('id', $ids)
            ->get();

        $items = $variants->map(fn (ProductVariant $variant): array => [
            'variant' => $variant,
            'quantity' => 1,
        ])->values()->all();

        CartController::addItemsToCart($request, $items);

        $count = count($items);
        $message = "Đã thêm {$count} linh kiện cấu hình PC vào giỏ hàng.";

        if ($request->expectsJson() && ! $request->header('X-Inertia')) {
            return response()->json(['message' => $message], 200);
        }

        return back()->with('success', $message);
    }
}
