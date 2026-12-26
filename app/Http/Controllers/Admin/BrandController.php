<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class BrandController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('q', ''));

        $query = Brand::query()
            ->withCount('products')
            ->orderBy('name');

        if ($search !== '') {
            $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search);
            $query->where(function ($sub) use ($escaped): void {
                $sub->where('name', 'like', "%{$escaped}%")
                    ->orWhere('slug', 'like', "%{$escaped}%");
            });
        }

        $brands = $query->get()->map(fn (Brand $brand): array => [
            'id' => $brand->id,
            'name' => $brand->name,
            'slug' => $brand->slug,
            'logo_url' => $brand->logo_url ?? '',
            'is_active' => (bool) $brand->is_active,
            'products_count' => (int) $brand->products_count,
            'created_at' => $brand->created_at?->format('d/m/Y'),
        ])->values();

        return Inertia::render('Admin/Brands/Index', [
            'brands' => $brands,
            'stats' => [
                'total' => Brand::count(),
                'active' => Brand::where('is_active', true)->count(),
                'hidden' => Brand::where('is_active', false)->count(),
            ],
            'filters' => [
                'q' => $search,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateBrand($request);
        $logoUrl = $this->resolveLogo($request, $validated['logo_url'] ?? null);

        Brand::create([
            'name' => $validated['name'],
            'slug' => $validated['slug'],
            'logo_url' => $logoUrl,
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        return back()->with('success', "Đã thêm thương hiệu \"{$validated['name']}\" thành công.");
    }

    public function update(Request $request, Brand $brand): RedirectResponse
    {
        $validated = $this->validateBrand($request, $brand);
        $logoUrl = $this->resolveLogo($request, $validated['logo_url'] ?? null, $brand->logo_url);

        $brand->update([
            'name' => $validated['name'],
            'slug' => $validated['slug'],
            'logo_url' => $logoUrl,
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        return back()->with('success', "Đã cập nhật thương hiệu \"{$brand->name}\".");
    }

    public function toggleActive(Brand $brand): RedirectResponse
    {
        $brand->update([
            'is_active' => ! $brand->is_active,
        ]);

        $statusLabel = $brand->is_active ? 'hiển thị' : 'đang ẩn';

        return back()->with('success', "Thương hiệu \"{$brand->name}\" đã chuyển sang {$statusLabel}.");
    }

    public function destroy(Brand $brand): RedirectResponse
    {
        if ($brand->products()->exists()) {
            return back()->with(
                'error',
                "Không thể xóa thương hiệu \"{$brand->name}\" vì đang có sản phẩm thuộc thương hiệu này."
            );
        }

        $name = $brand->name;
        $brand->delete();

        return back()->with('success', "Đã xóa thương hiệu \"{$name}\".");
    }

    /**
     * @return array<string, mixed>
     */
    private function validateBrand(Request $request, ?Brand $brand = null): array
    {
        $ignoreId = $brand?->id;
        $rawName = trim((string) $request->input('name', ''));
        $rawSlug = trim((string) $request->input('slug', ''));
        $resolvedSlug = Str::slug($rawSlug !== '' ? $rawSlug : $rawName);

        $request->merge([
            'name' => $rawName,
            'slug' => $resolvedSlug,
        ]);

        return $request->validate([
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('brands', 'name')->ignore($ignoreId),
            ],
            'slug' => [
                'required',
                'string',
                'max:255',
                Rule::unique('brands', 'slug')->ignore($ignoreId),
            ],
            'logo_url' => ['nullable', 'string', 'max:500'],
            'logo_file' => ['nullable', 'image', 'max:4096'],
            'is_active' => ['nullable', 'boolean'],
        ], [
            'name.required' => 'Vui lòng nhập tên thương hiệu.',
            'name.unique' => 'Tên thương hiệu này đã tồn tại.',
            'slug.required' => 'Slug thương hiệu không hợp lệ.',
            'slug.unique' => 'Slug thương hiệu này đã tồn tại.',
            'logo_file.image' => 'Tệp logo phải là hình ảnh hợp lệ.',
            'logo_file.max' => 'Ảnh logo tối đa 4MB.',
        ]);
    }

    private function resolveLogo(Request $request, ?string $url, ?string $fallback = null): ?string
    {
        if ($request->hasFile('logo_file')) {
            $path = $request->file('logo_file')->store('brands', 'public');

            return '/storage/'.$path;
        }

        $trimmed = trim((string) ($url ?? ''));
        if ($trimmed !== '') {
            return $trimmed;
        }

        return $fallback;
    }
}
