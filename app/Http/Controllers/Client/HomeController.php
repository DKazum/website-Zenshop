<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\Banner;
use App\Models\Coupon;
use App\Models\Product;
use App\Support\ProductFormatter;
use Inertia\Inertia;
use Inertia\Response;

class HomeController extends Controller
{
    public function index(): Response
    {
        $banners = Banner::query()
            ->with('coupon:id,code,discount_type,discount_value')
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->map(fn (Banner $banner): array => [
                'id' => $banner->id,
                'title' => $banner->title,
                'image_url' => $banner->image_url,
                'link_url' => $banner->target_url,
                'target_url' => $banner->target_url,
                'coupon' => $banner->coupon ? [
                    'code' => $banner->coupon->code,
                    'discount_type' => $banner->coupon->discount_type,
                    'discount_value' => (float) $banner->coupon->discount_value,
                ] : null,
            ])
            ->values();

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

        $flashSaleProducts = ProductFormatter::cardCollection(
            Product::query()
                ->with(['category:id,name,slug', 'brand:id,name,slug', 'variants'])
                ->where('is_active', true)
                ->whereHas('variants', fn ($q) => $q
                    ->whereNotNull('sale_price')
                    ->whereColumn('sale_price', '<', 'price'))
                ->orderBy('id')
                ->take(4)
                ->get()
        );

        $laptopProducts = ProductFormatter::cardCollection(
            Product::query()
                ->with(['category:id,name,slug', 'brand:id,name,slug', 'variants'])
                ->where('is_active', true)
                ->whereHas('category', fn ($q) => $q->where('slug', 'laptop'))
                ->orderBy('id')
                ->get()
        );

        $pcPartSlugs = ['cpu', 'mainboard', 'ram', 'vga', 'ssd', 'psu'];

        $pcPartProducts = ProductFormatter::cardCollection(
            Product::query()
                ->with(['category:id,name,slug', 'brand:id,name,slug', 'variants'])
                ->where('is_active', true)
                ->whereHas('category', fn ($q) => $q->whereIn('slug', $pcPartSlugs))
                ->orderBy('id')
                ->get()
        );

        return Inertia::render('Client/Home', [
            'banners' => $banners,
            'coupons' => $coupons,
            'flashSaleProducts' => $flashSaleProducts,
            'laptopProducts' => $laptopProducts,
            'pcPartProducts' => $pcPartProducts,
        ]);
    }
}
