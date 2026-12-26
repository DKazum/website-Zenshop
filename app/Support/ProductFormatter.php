<?php

namespace App\Support;

use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Support\Collection;

class ProductFormatter
{
    /**
     * Format a single Product model into a card-ready DTO array.
     *
     * @return array<string, mixed>
     */
    public static function card(Product $product): array
    {
        $variants = $product->variants;
        $totalStock = (int) $variants->sum('stock_quantity');
        $primaryVariant = $variants->firstWhere('stock_quantity', '>', 0) ?? $variants->first();

        return [
            'id' => $product->id,
            'name' => $product->name,
            'slug' => $product->slug,
            'thumbnail' => $product->thumbnail,
            'specifications' => $product->specifications ?? [],
            'total_stock' => $totalStock,
            'category' => $product->category ? [
                'id' => $product->category->id,
                'name' => $product->category->name,
                'slug' => $product->category->slug,
            ] : null,
            'brand' => $product->brand ? [
                'id' => $product->brand->id,
                'name' => $product->brand->name,
                'slug' => $product->brand->slug,
            ] : null,
            'default_variant' => $primaryVariant ? self::variant($primaryVariant) : null,
        ];
    }

    /**
     * Format a collection of Product models into card-ready DTO arrays.
     *
     * @param  Collection<int, Product>  $products
     * @return array<int, array<string, mixed>>
     */
    public static function cardCollection(Collection $products): array
    {
        return $products->map(fn (Product $product): array => self::card($product))
            ->values()
            ->all();
    }

    /**
     * Format a single ProductVariant model into a DTO array.
     *
     * @return array<string, mixed>
     */
    public static function variant(ProductVariant $variant): array
    {
        return [
            'id' => $variant->id,
            'sku' => $variant->sku,
            'variant_name' => $variant->variant_name,
            'price' => (float) $variant->price,
            'sale_price' => $variant->sale_price !== null ? (float) $variant->sale_price : null,
            'stock_quantity' => (int) $variant->stock_quantity,
            'image_url' => $variant->image_url,
        ];
    }
}
