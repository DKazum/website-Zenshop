<?php

namespace App\Http\Middleware;

use App\Http\Controllers\Client\CartController;
use App\Models\Brand;
use App\Models\Category;
use App\Models\StoreInfo;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $memoizedCart = null;
        $getCartSummary = function () use ($request, &$memoizedCart): array {
            return $memoizedCart ??= $this->resolveCartSummary($request);
        };

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $request->user(),
            ],
            'storeInfo' => fn () => StoreInfo::query()->orderBy('id')->first(),
            'navCategories' => fn () => Category::query()
                ->where('is_active', true)
                ->orderBy('id')
                ->get(['id', 'name', 'slug']),
            'navBrands' => fn () => Brand::query()
                ->where('is_active', true)
                ->orderBy('id')
                ->get(['id', 'name', 'slug', 'logo_url']),
            'cartCount' => fn () => (int) ($getCartSummary()['count'] ?? 0),
            'cartSummary' => fn () => $getCartSummary(),
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
    }

    /**
     * Resolve the active user or guest session cart summary for the Mini Cart.
     *
     * @return array{count: int, total: float, items: array<int, array<string, mixed>>}
     */
    private function resolveCartSummary(Request $request): array
    {
        $cart = CartController::findCurrentCart($request, withItems: true);

        if (! $cart) {
            return [
                'count' => 0,
                'total' => 0.0,
                'items' => [],
            ];
        }

        $items = $cart->cartItems;

        $count = (int) $items->sum('quantity');
        $total = (float) $items->sum(fn ($item) => $item->quantity * (float) $item->unit_price);

        $recentItems = $items->take(3)->map(function ($item): array {
            $variant = $item->productVariant;
            $product = $variant?->product;

            return [
                'id' => $item->id,
                'product_variant_id' => $item->product_variant_id,
                'product_name' => $product?->name ?? 'Sản phẩm',
                'product_slug' => $product?->slug,
                'variant_name' => $variant?->variant_name ?? '',
                'image_url' => $variant?->image_url ?: $product?->thumbnail,
                'quantity' => (int) $item->quantity,
                'unit_price' => (float) $item->unit_price,
            ];
        })->values()->all();

        return [
            'count' => $count,
            'total' => $total,
            'items' => $recentItems,
        ];
    }
}
