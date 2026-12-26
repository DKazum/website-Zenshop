<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\Product;
use App\Models\ProductReview;
use App\Models\ProductVariant;
use App\Support\ProductFormatter;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function index(Request $request): Response
    {
        $categories = Category::query()
            ->where('is_active', true)
            ->orderBy('id')
            ->get(['id', 'name', 'slug', 'attribute_schema']);

        $brands = Brand::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'slug']);

        $search = trim((string) $request->query('q', ''));
        $categorySlug = trim((string) $request->query('category', ''));
        $sort = (string) $request->query('sort', 'newest');
        if (! in_array($sort, ['newest', 'price_asc', 'price_desc'], true)) {
            $sort = 'newest';
        }

        $rawBrand = $request->query('brand');
        $brandSlugs = collect(is_array($rawBrand) ? $rawBrand : explode(',', (string) $rawBrand))
            ->map(fn ($s) => trim((string) $s))
            ->filter()
            ->unique()
            ->values()
            ->all();

        $minPriceRaw = $request->query('min_price', '');
        $maxPriceRaw = $request->query('max_price', '');
        $minPrice = is_numeric($minPriceRaw) ? (float) $minPriceRaw : null;
        $maxPrice = is_numeric($maxPriceRaw) ? (float) $maxPriceRaw : null;

        $activeCategory = $categorySlug !== ''
            ? $categories->firstWhere('slug', $categorySlug)
            : null;

        $query = Product::query()
            ->with(['category:id,name,slug', 'brand:id,name,slug', 'variants'])
            ->where('products.is_active', true);

        if ($search !== '') {
            $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search);
            $query->where(function ($sub) use ($escaped): void {
                $sub->where('products.name', 'like', "%{$escaped}%")
                    ->orWhereHas('variants', fn ($vq) => $vq->where('sku', 'like', "%{$escaped}%"));
            });
        }

        if ($activeCategory) {
            $query->where('products.category_id', $activeCategory->id);
        }

        if (! empty($brandSlugs)) {
            $query->whereHas('brand', fn ($bq) => $bq->whereIn('slug', $brandSlugs));
        }

        if ($minPrice !== null || $maxPrice !== null) {
            $query->whereHas('variants', function ($vq) use ($minPrice, $maxPrice): void {
                if ($minPrice !== null) {
                    $vq->whereRaw('COALESCE(sale_price, price) >= ?', [$minPrice]);
                }
                if ($maxPrice !== null) {
                    $vq->whereRaw('COALESCE(sale_price, price) <= ?', [$maxPrice]);
                }
            });
        }

        // Dynamic JSON specifications filtering validated strictly against active category's attribute_schema
        $dynamicAttributes = [];
        $activeSpecs = [];

        if ($activeCategory && is_array($activeCategory->attribute_schema)) {
            $schemaFields = collect($activeCategory->attribute_schema)
                ->filter(fn ($field) => is_array($field) && ! empty($field['key']) && preg_match('/^[a-zA-Z0-9_]+$/', (string) $field['key']))
                ->values();

            $categorySpecsList = Product::query()
                ->where('category_id', $activeCategory->id)
                ->where('is_active', true)
                ->pluck('specifications');

            foreach ($schemaFields as $field) {
                $key = (string) $field['key'];
                $declaredOptions = is_array($field['options'] ?? null) ? $field['options'] : [];

                $existingValues = $categorySpecsList
                    ->map(fn ($specs) => is_array($specs) ? ($specs[$key] ?? null) : null)
                    ->filter(fn ($v) => $v !== null && $v !== '')
                    ->map(fn ($v) => (string) $v)
                    ->all();

                $mergedOptions = collect(array_merge($declaredOptions, $existingValues))
                    ->map(fn ($v) => (string) $v)
                    ->unique()
                    ->sort(SORT_NATURAL | SORT_FLAG_CASE)
                    ->values()
                    ->all();

                $dynamicAttributes[] = [
                    'key' => $key,
                    'label' => $field['label'] ?? $key,
                    'type' => $field['type'] ?? 'text',
                    'options' => $mergedOptions,
                ];
            }

            $allowedFieldsByKey = $schemaFields->keyBy('key');
            $rawSpecs = $request->query('specs', []);

            if (is_array($rawSpecs)) {
                foreach ($rawSpecs as $specKey => $specValue) {
                    if (! is_string($specKey) || ! $allowedFieldsByKey->has($specKey)) {
                        continue;
                    }
                    $valStr = trim((string) $specValue);
                    if ($valStr === '') {
                        continue;
                    }

                    $fieldDef = $allowedFieldsByKey->get($specKey);
                    $typedVal = ($fieldDef['type'] ?? 'text') === 'number' && is_numeric($valStr)
                        ? (str_contains($valStr, '.') ? (float) $valStr : (int) $valStr)
                        : $valStr;

                    $query->where('specifications->'.$specKey, $typedVal);
                    $activeSpecs[$specKey] = $valStr;
                }
            }
        }

        if ($sort === 'price_asc' || $sort === 'price_desc') {
            $direction = $sort === 'price_asc' ? 'asc' : 'desc';
            $query->addSelect([
                'effective_min_price' => ProductVariant::query()
                    ->selectRaw('MIN(COALESCE(sale_price, price))')
                    ->whereColumn('product_id', 'products.id'),
            ])
                ->orderBy('effective_min_price', $direction)
                ->orderByDesc('products.id');
        } else {
            $query->orderByDesc('products.id');
        }

        $paginated = $query->paginate(12)->withQueryString();
        $paginated->through(fn (Product $product): array => ProductFormatter::card($product));

        return Inertia::render('Client/Products/Index', [
            'products' => $paginated,
            'categories' => $categories->map(fn (Category $cat): array => [
                'id' => $cat->id,
                'name' => $cat->name,
                'slug' => $cat->slug,
            ])->values(),
            'brands' => $brands,
            'activeCategory' => $activeCategory ? [
                'id' => $activeCategory->id,
                'name' => $activeCategory->name,
                'slug' => $activeCategory->slug,
            ] : null,
            'dynamicAttributes' => $dynamicAttributes,
            'filters' => [
                'q' => $search,
                'category' => $activeCategory?->slug ?? '',
                'brands' => $brandSlugs,
                'min_price' => $minPrice !== null ? (string) $minPriceRaw : '',
                'max_price' => $maxPrice !== null ? (string) $maxPriceRaw : '',
                'sort' => $sort,
                'specs' => $activeSpecs,
            ],
        ]);
    }

    public function show(Request $request, string $slug): Response
    {
        $product = Product::query()
            ->with([
                'category:id,name,slug,attribute_schema',
                'brand:id,name,slug,logo_url',
                'variants' => fn ($q) => $q->orderBy('id'),
            ])
            ->where('slug', $slug)
            ->where('is_active', true)
            ->firstOrFail();

        $coupons = Coupon::query()
            ->where('is_active', true)
            ->where('start_date', '<=', now())
            ->where('end_date', '>=', now())
            ->whereColumn('used_count', '<', 'max_usage')
            ->orderByDesc('discount_value')
            ->take(4)
            ->get()
            ->map(fn (Coupon $coupon): array => [
                'id' => $coupon->id,
                'code' => $coupon->code,
                'discount_type' => $coupon->discount_type,
                'discount_value' => (float) $coupon->discount_value,
                'min_order_amount' => (float) $coupon->min_order_amount,
                'end_date' => $coupon->end_date?->format('d/m/Y'),
            ])
            ->values();

        $relatedProducts = ProductFormatter::cardCollection(
            Product::query()
                ->with(['category:id,name,slug', 'brand:id,name,slug', 'variants'])
                ->where('is_active', true)
                ->where('category_id', $product->category_id)
                ->where('id', '!=', $product->id)
                ->orderByDesc('id')
                ->take(4)
                ->get()
        );

        // Visible reviews + single-query verified buyer lookup
        $visibleReviews = ProductReview::query()
            ->with('user:id,name')
            ->where('product_id', $product->id)
            ->where('is_visible', true)
            ->orderByDesc('id')
            ->get();

        $reviewerIds = $visibleReviews->pluck('user_id')->filter()->unique()->values();
        $verifiedLookup = [];

        if ($reviewerIds->isNotEmpty()) {
            $verifiedUserIds = Order::query()
                ->whereIn('user_id', $reviewerIds)
                ->where('status', 'completed')
                ->whereHas('orderItems.productVariant', function ($q) use ($product): void {
                    $q->where('product_id', $product->id);
                })
                ->pluck('user_id')
                ->unique()
                ->all();

            $verifiedLookup = array_flip($verifiedUserIds);
        }

        $starCounts = [5 => 0, 4 => 0, 3 => 0, 2 => 0, 1 => 0];
        foreach ($visibleReviews as $rev) {
            $r = max(1, min(5, (int) $rev->rating));
            $starCounts[$r]++;
        }

        $totalReviews = $visibleReviews->count();
        $averageRating = $totalReviews > 0
            ? round((float) $visibleReviews->avg('rating'), 1)
            : 0.0;

        $currentUser = $request->user();
        $myReviewModel = $currentUser
            ? ProductReview::query()
                ->where('product_id', $product->id)
                ->where('user_id', $currentUser->id)
                ->first()
            : null;

        return Inertia::render('Client/Products/Show', [
            'product' => [
                'id' => $product->id,
                'name' => $product->name,
                'slug' => $product->slug,
                'thumbnail' => $product->thumbnail,
                'description' => $product->description,
                'warranty_months' => (int) $product->warranty_months,
                'specifications' => $product->specifications ?? [],
                'category' => $product->category ? [
                    'id' => $product->category->id,
                    'name' => $product->category->name,
                    'slug' => $product->category->slug,
                    'attribute_schema' => $product->category->attribute_schema ?? [],
                ] : null,
                'brand' => $product->brand ? [
                    'id' => $product->brand->id,
                    'name' => $product->brand->name,
                    'slug' => $product->brand->slug,
                ] : null,
                'variants' => $product->variants->map(
                    fn (ProductVariant $variant): array => ProductFormatter::variant($variant)
                )->values()->all(),
            ],
            'coupons' => $coupons,
            'relatedProducts' => $relatedProducts,
            'reviews' => $visibleReviews->map(fn (ProductReview $rev): array => [
                'id' => $rev->id,
                'user_id' => $rev->user_id,
                'user_name' => $rev->user?->name ?? 'Khách hàng Zenshop',
                'rating' => (int) $rev->rating,
                'comment' => $rev->comment,
                'created_at' => $rev->created_at?->format('d/m/Y H:i'),
                'is_verified_purchase' => isset($verifiedLookup[$rev->user_id]),
            ])->values()->all(),
            'reviewSummary' => [
                'total' => $totalReviews,
                'average' => $averageRating,
                'counts' => $starCounts,
            ],
            'myReview' => $myReviewModel ? [
                'id' => $myReviewModel->id,
                'rating' => (int) $myReviewModel->rating,
                'comment' => $myReviewModel->comment,
                'is_visible' => (bool) $myReviewModel->is_visible,
            ] : null,
        ]);
    }
}
