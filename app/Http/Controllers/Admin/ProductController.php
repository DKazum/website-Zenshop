<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductVariant;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ProductController extends Controller
{
    public function index(Request $request): Response
    {
        $categories = Category::query()
            ->orderBy('id')
            ->get(['id', 'name', 'slug']);

        $search = trim((string) $request->query('q', ''));
        $categoryId = $request->query('category_id', '');

        $query = Product::query()
            ->with([
                'category:id,name,slug',
                'brand:id,name,slug',
                'variants' => fn ($q) => $q->orderBy('id'),
            ])
            ->orderByDesc('id');

        if ($search !== '') {
            $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search);
            $query->where(function ($sub) use ($escaped): void {
                $sub->where('name', 'like', "%{$escaped}%")
                    ->orWhereHas('variants', fn ($vq) => $vq->where('sku', 'like', "%{$escaped}%"));
            });
        }

        if ($categoryId !== '' && is_numeric($categoryId)) {
            $query->where('category_id', (int) $categoryId);
        }

        $products = $query->paginate(12)->withQueryString();
        $products->through(function (Product $product): array {
            $primaryVariant = $product->variants->first();
            $totalStock = (int) $product->variants->sum('stock_quantity');

            return [
                'id' => $product->id,
                'name' => $product->name,
                'slug' => $product->slug,
                'thumbnail' => $product->thumbnail,
                'is_active' => (bool) $product->is_active,
                'category_name' => $product->category?->name ?? '—',
                'brand_name' => $product->brand?->name ?? '—',
                'primary_sku' => $primaryVariant?->sku ?? '—',
                'variants_count' => $product->variants->count(),
                'price' => (float) ($primaryVariant?->price ?? 0),
                'sale_price' => $primaryVariant?->sale_price !== null ? (float) $primaryVariant->sale_price : null,
                'total_stock' => $totalStock,
            ];
        });

        return Inertia::render('Admin/Products/Index', [
            'products' => $products,
            'categories' => $categories,
            'stats' => [
                'total' => Product::count(),
                'active' => Product::where('is_active', true)->count(),
                'hidden' => Product::where('is_active', false)->count(),
            ],
            'filters' => [
                'q' => $search,
                'category_id' => $categoryId,
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Admin/Products/Create', [
            'categories' => Category::orderBy('id')->get(['id', 'name', 'slug', 'attribute_schema']),
            'brands' => Brand::orderBy('name')->get(['id', 'name', 'slug']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateProductPayload($request);

        $thumbnail = $this->resolveThumbnail($request, $validated['thumbnail_url'] ?? null);
        $category = Category::findOrFail($validated['category_id']);
        $specifications = $this->sanitizeSpecifications($category, $validated['specifications'] ?? []);

        DB::transaction(function () use ($validated, $thumbnail, $specifications): void {
            $product = Product::create([
                'category_id' => $validated['category_id'],
                'brand_id' => $validated['brand_id'],
                'name' => trim($validated['name']),
                'slug' => $this->generateUniqueSlug($validated['name']),
                'thumbnail' => $thumbnail,
                'specifications' => $specifications,
                'warranty_months' => (int) $validated['warranty_months'],
                'description' => $validated['description'] ?? null,
                'is_active' => (bool) ($validated['is_active'] ?? true),
            ]);

            foreach ($validated['variants'] as $variantData) {
                ProductVariant::create([
                    'product_id' => $product->id,
                    'sku' => trim($variantData['sku']),
                    'variant_name' => trim($variantData['variant_name']),
                    'price' => (float) $variantData['price'],
                    'sale_price' => ($variantData['sale_price'] !== null && $variantData['sale_price'] !== '')
                        ? (float) $variantData['sale_price']
                        : null,
                    'stock_quantity' => (int) $variantData['stock_quantity'],
                    'image_url' => $thumbnail,
                ]);
            }
        });

        return redirect('/admin/products')->with('success', 'Đã thêm sản phẩm mới thành công.');
    }

    public function edit(Product $product): Response
    {
        $product->load(['variants' => fn ($q) => $q->orderBy('id')]);

        return Inertia::render('Admin/Products/Edit', [
            'product' => [
                'id' => $product->id,
                'category_id' => $product->category_id,
                'brand_id' => $product->brand_id,
                'name' => $product->name,
                'slug' => $product->slug,
                'thumbnail' => $product->thumbnail,
                'specifications' => $product->specifications ?? [],
                'warranty_months' => (int) $product->warranty_months,
                'description' => $product->description ?? '',
                'is_active' => (bool) $product->is_active,
                'variants' => $product->variants->map(fn (ProductVariant $v): array => [
                    'id' => $v->id,
                    'sku' => $v->sku,
                    'variant_name' => $v->variant_name,
                    'price' => (float) $v->price,
                    'sale_price' => $v->sale_price !== null ? (float) $v->sale_price : '',
                    'stock_quantity' => (int) $v->stock_quantity,
                ])->values()->all(),
            ],
            'categories' => Category::orderBy('id')->get(['id', 'name', 'slug', 'attribute_schema']),
            'brands' => Brand::orderBy('name')->get(['id', 'name', 'slug']),
        ]);
    }

    public function update(Request $request, Product $product): RedirectResponse
    {
        $validated = $this->validateProductPayload($request, $product);

        $thumbnail = $this->resolveThumbnail($request, $validated['thumbnail_url'] ?? null, $product->thumbnail);
        $category = Category::findOrFail($validated['category_id']);
        $specifications = $this->sanitizeSpecifications($category, $validated['specifications'] ?? []);

        DB::transaction(function () use ($product, $validated, $thumbnail, $specifications): void {
            $product->update([
                'category_id' => $validated['category_id'],
                'brand_id' => $validated['brand_id'],
                'name' => trim($validated['name']),
                'slug' => $product->name !== trim($validated['name'])
                    ? $this->generateUniqueSlug($validated['name'], $product->id)
                    : $product->slug,
                'thumbnail' => $thumbnail,
                'specifications' => $specifications,
                'warranty_months' => (int) $validated['warranty_months'],
                'description' => $validated['description'] ?? null,
                'is_active' => (bool) ($validated['is_active'] ?? true),
            ]);

            $submittedIds = collect($validated['variants'])
                ->pluck('id')
                ->filter(fn ($id) => is_numeric($id))
                ->map(fn ($id) => (int) $id)
                ->all();

            $existingVariants = $product->variants()->get()->keyBy('id');

            foreach ($existingVariants as $existingId => $existingVariant) {
                if (! in_array($existingId, $submittedIds, true)) {
                    $hasReferences = $existingVariant->orderItems()->exists()
                        || $existingVariant->receiptDetails()->exists()
                        || $existingVariant->productSerials()->exists();

                    if ($hasReferences) {
                        throw ValidationException::withMessages([
                            'variants' => "Không thể xóa biến thể SKU \"{$existingVariant->sku}\" vì đã có lịch sử nhập kho hoặc đơn hàng.",
                        ]);
                    }

                    $existingVariant->delete();
                }
            }

            foreach ($validated['variants'] as $variantData) {
                $payload = [
                    'sku' => trim($variantData['sku']),
                    'variant_name' => trim($variantData['variant_name']),
                    'price' => (float) $variantData['price'],
                    'sale_price' => ($variantData['sale_price'] !== null && $variantData['sale_price'] !== '')
                        ? (float) $variantData['sale_price']
                        : null,
                    'stock_quantity' => (int) $variantData['stock_quantity'],
                    'image_url' => $thumbnail,
                ];

                $variantId = isset($variantData['id']) && is_numeric($variantData['id'])
                    ? (int) $variantData['id']
                    : null;

                if ($variantId && $existingVariants->has($variantId)) {
                    $existingVariants->get($variantId)->update($payload);
                } else {
                    ProductVariant::create([
                        'product_id' => $product->id,
                        ...$payload,
                    ]);
                }
            }
        });

        return redirect('/admin/products')->with('success', "Đã cập nhật sản phẩm \"{$product->name}\".");
    }

    public function toggleActive(Product $product): RedirectResponse
    {
        $product->update([
            'is_active' => ! $product->is_active,
        ]);

        $statusText = $product->is_active ? 'mở bán' : 'ẩn';

        return back()->with('success', "Đã chuyển sản phẩm \"{$product->name}\" sang trạng thái {$statusText}.");
    }

    /**
     * @return array<string, mixed>
     */
    private function validateProductPayload(Request $request, ?Product $product = null): array
    {
        $productId = $product?->id;

        $rules = [
            'name' => ['required', 'string', 'max:255', Rule::unique('products', 'name')->ignore($productId)],
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'brand_id' => ['required', 'integer', 'exists:brands,id'],
            'warranty_months' => ['required', 'integer', 'min:1', 'max:120'],
            'description' => ['nullable', 'string'],
            'is_active' => ['nullable', 'boolean'],
            'thumbnail_url' => ['nullable', 'string', 'max:500'],
            'thumbnail_file' => ['nullable', 'image', 'max:4096'],
            'specifications' => ['nullable', 'array'],
            'variants' => ['required', 'array', 'min:1'],
            'variants.*.id' => ['nullable', 'integer'],
            'variants.*.variant_name' => ['required', 'string', 'max:150'],
            'variants.*.price' => ['required', 'numeric', 'min:0'],
            'variants.*.sale_price' => ['nullable', 'numeric', 'min:0'],
            'variants.*.stock_quantity' => ['required', 'integer', 'min:0'],
        ];

        // Validate SKU uniqueness per row while ignoring its own variant ID on edit
        $variantsInput = $request->input('variants', []);
        if (is_array($variantsInput)) {
            foreach ($variantsInput as $idx => $v) {
                $variantId = isset($v['id']) && is_numeric($v['id']) ? (int) $v['id'] : null;
                $rules["variants.{$idx}.sku"] = [
                    'required',
                    'string',
                    'max:255',
                    'distinct',
                    Rule::unique('product_variants', 'sku')->ignore($variantId),
                ];
            }
        }

        $validated = $request->validate($rules, [
            'name.required' => 'Vui lòng nhập tên sản phẩm.',
            'name.unique' => 'Tên sản phẩm này đã tồn tại.',
            'category_id.required' => 'Vui lòng chọn danh mục.',
            'brand_id.required' => 'Vui lòng chọn thương hiệu.',
            'variants.required' => 'Sản phẩm phải có ít nhất 1 biến thể (SKU).',
            'variants.min' => 'Sản phẩm phải có ít nhất 1 biến thể (SKU).',
            'variants.*.sku.required' => 'Vui lòng nhập mã SKU.',
            'variants.*.sku.unique' => 'Mã SKU này đã tồn tại trên hệ thống.',
            'variants.*.sku.distinct' => 'Các biến thể trong cùng sản phẩm không được trùng SKU.',
        ]);

        // Ensure sale_price is strictly less than price when provided
        foreach ($validated['variants'] as $idx => $v) {
            if ($v['sale_price'] !== null && $v['sale_price'] !== '' && (float) $v['sale_price'] >= (float) $v['price']) {
                throw ValidationException::withMessages([
                    "variants.{$idx}.sale_price" => 'Giá khuyến mãi phải nhỏ hơn giá gốc.',
                ]);
            }
        }

        return $validated;
    }

    private function resolveThumbnail(Request $request, ?string $url, ?string $fallback = null): string
    {
        if ($request->hasFile('thumbnail_file')) {
            $path = $request->file('thumbnail_file')->store('products', 'public');

            return '/storage/'.$path;
        }

        $trimmed = trim((string) ($url ?? ''));
        if ($trimmed !== '') {
            return $trimmed;
        }

        return $fallback ?: 'https://placehold.co/600x600/0F2137/F1F5F9?text=Zenshop';
    }

    /**
     * @param  array<string, mixed>  $rawSpecs
     * @return array<string, mixed>
     */
    private function sanitizeSpecifications(Category $category, array $rawSpecs): array
    {
        $schema = is_array($category->attribute_schema) ? $category->attribute_schema : [];
        $schemaByKey = collect($schema)->keyBy('key');
        $clean = [];

        foreach ($rawSpecs as $key => $val) {
            if (! is_string($key) || $val === null || trim((string) $val) === '') {
                continue;
            }
            $field = $schemaByKey->get($key);
            $valStr = trim((string) $val);

            if ($field && ($field['type'] ?? 'text') === 'number' && is_numeric($valStr)) {
                $clean[$key] = str_contains($valStr, '.') ? (float) $valStr : (int) $valStr;
            } else {
                $clean[$key] = $valStr;
            }
        }

        return $clean;
    }

    private function generateUniqueSlug(string $name, ?int $ignoreId = null): string
    {
        $base = Str::slug($name);
        $slug = $base;
        $counter = 2;

        while (
            Product::where('slug', $slug)
                ->when($ignoreId, fn ($q) => $q->where('id', '!=', $ignoreId))
                ->exists()
        ) {
            $slug = "{$base}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}
