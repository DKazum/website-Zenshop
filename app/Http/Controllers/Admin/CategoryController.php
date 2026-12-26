<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class CategoryController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('q', ''));

        $query = Category::query()
            ->withCount('products')
            ->orderBy('id');

        if ($search !== '') {
            $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search);
            $query->where(function ($sub) use ($escaped): void {
                $sub->where('name', 'like', "%{$escaped}%")
                    ->orWhere('slug', 'like', "%{$escaped}%");
            });
        }

        $categories = $query->get()->map(fn (Category $cat): array => [
            'id' => $cat->id,
            'name' => $cat->name,
            'slug' => $cat->slug,
            'description' => $cat->description ?? '',
            'attribute_schema' => $cat->attribute_schema ?? [],
            'attribute_schema_json' => ! empty($cat->attribute_schema)
                ? json_encode($cat->attribute_schema, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE)
                : '',
            'is_active' => (bool) $cat->is_active,
            'products_count' => (int) $cat->products_count,
            'created_at' => $cat->created_at?->format('d/m/Y'),
        ])->values();

        return Inertia::render('Admin/Categories/Index', [
            'categories' => $categories,
            'stats' => [
                'total' => Category::count(),
                'active' => Category::where('is_active', true)->count(),
                'hidden' => Category::where('is_active', false)->count(),
            ],
            'filters' => [
                'q' => $search,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $payload = $this->validateCategory($request);

        Category::create($payload);

        return back()->with('success', "Đã tạo danh mục \"{$payload['name']}\" thành công.");
    }

    public function update(Request $request, Category $category): RedirectResponse
    {
        $payload = $this->validateCategory($request, $category);

        $category->update($payload);

        return back()->with('success', "Đã cập nhật danh mục \"{$category->name}\".");
    }

    public function toggleActive(Category $category): RedirectResponse
    {
        $category->update([
            'is_active' => ! $category->is_active,
        ]);

        $statusLabel = $category->is_active ? 'hiển thị' : 'đã ẩn';

        return back()->with('success', "Danh mục \"{$category->name}\" đã chuyển sang {$statusLabel}.");
    }

    public function destroy(Category $category): RedirectResponse
    {
        if ($category->products()->exists()) {
            return back()->with(
                'error',
                "Không thể xóa danh mục \"{$category->name}\" vì đang có sản phẩm thuộc danh mục này."
            );
        }

        $name = $category->name;
        $category->delete();

        return back()->with('success', "Đã xóa danh mục \"{$name}\".");
    }

    /**
     * @return array<string, mixed>
     */
    private function validateCategory(Request $request, ?Category $category = null): array
    {
        $ignoreId = $category?->id;
        $rawName = trim((string) $request->input('name', ''));
        $rawSlug = trim((string) $request->input('slug', ''));
        $resolvedSlug = Str::slug($rawSlug !== '' ? $rawSlug : $rawName);

        $request->merge([
            'name' => $rawName,
            'slug' => $resolvedSlug,
        ]);

        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('categories', 'name')->ignore($ignoreId),
            ],
            'slug' => [
                'required',
                'string',
                'max:255',
                Rule::unique('categories', 'slug')->ignore($ignoreId),
            ],
            'description' => ['nullable', 'string', 'max:1000'],
            'attribute_schema_json' => ['nullable', 'string'],
            'is_active' => ['nullable', 'boolean'],
        ], [
            'name.required' => 'Vui lòng nhập tên danh mục.',
            'name.unique' => 'Tên danh mục này đã tồn tại.',
            'slug.required' => 'Slug danh mục không hợp lệ.',
            'slug.unique' => 'Slug danh mục này đã tồn tại, vui lòng chỉnh lại.',
        ]);

        $schema = null;
        $rawJson = trim((string) ($validated['attribute_schema_json'] ?? ''));

        if ($rawJson !== '') {
            $decoded = json_decode($rawJson, true);

            if (json_last_error() !== JSON_ERROR_NONE || ! is_array($decoded)) {
                throw ValidationException::withMessages([
                    'attribute_schema_json' => 'Cú pháp JSON không hợp lệ. Vui lòng nhập mảng JSON đúng chuẩn (VD: [{"key":"socket","label":"Socket","type":"text"}]).',
                ]);
            }

            $schema = array_values($decoded);
        }

        return [
            'name' => $validated['name'],
            'slug' => $validated['slug'],
            'description' => trim((string) ($validated['description'] ?? '')) ?: null,
            'attribute_schema' => $schema,
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ];
    }
}
