<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Blog;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class BlogController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('q', ''));
        $status = (string) $request->query('status', 'all');

        $query = Blog::query()
            ->with('author:id,name')
            ->orderByDesc('id');

        if ($search !== '') {
            $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search);
            $query->where(function ($sub) use ($escaped): void {
                $sub->where('title', 'like', "%{$escaped}%")
                    ->orWhere('slug', 'like', "%{$escaped}%");
            });
        }

        if ($status === 'active') {
            $query->where('is_active', true);
        } elseif ($status === 'hidden') {
            $query->where('is_active', false);
        }

        $blogs = $query->paginate(10)->withQueryString();
        $blogs->through(function (Blog $blog): array {
            $plainText = trim(preg_replace('/\s+/', ' ', strip_tags((string) $blog->content)) ?? '');

            return [
                'id' => $blog->id,
                'title' => $blog->title,
                'slug' => $blog->slug,
                'thumbnail' => $blog->thumbnail,
                'content' => $blog->content,
                'excerpt' => Str::limit($plainText, 120),
                'author_name' => $blog->author?->name ?? 'Zenshop Admin',
                'is_active' => (bool) $blog->is_active,
                'published_at_display' => ($blog->published_at ?? $blog->created_at)?->format('d/m/Y H:i'),
                'published_at_input' => $blog->published_at?->format('Y-m-d\TH:i') ?? '',
            ];
        });

        return Inertia::render('Admin/Blogs/Index', [
            'blogs' => $blogs,
            'stats' => [
                'total' => Blog::count(),
                'active' => Blog::where('is_active', true)->count(),
                'hidden' => Blog::where('is_active', false)->count(),
            ],
            'filters' => [
                'q' => $search,
                'status' => $status,
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $this->validateBlog($request);
        $thumbnail = $this->resolveThumbnail($request, $validated['thumbnail_url'] ?? null);

        Blog::create([
            'author_id' => $request->user()->id,
            'title' => $validated['title'],
            'slug' => $validated['slug'],
            'thumbnail' => $thumbnail,
            'content' => $validated['content'],
            'is_active' => (bool) ($validated['is_active'] ?? true),
            'published_at' => ! empty($validated['published_at'])
                ? $validated['published_at']
                : now(),
        ]);

        return back()->with('success', 'Đã đăng bài viết tin tức mới thành công.');
    }

    public function update(Request $request, Blog $blog): RedirectResponse
    {
        $validated = $this->validateBlog($request, $blog);
        $thumbnail = $this->resolveThumbnail(
            $request,
            $validated['thumbnail_url'] ?? null,
            $blog->thumbnail
        );

        $blog->update([
            'title' => $validated['title'],
            'slug' => $validated['slug'],
            'thumbnail' => $thumbnail,
            'content' => $validated['content'],
            'is_active' => (bool) ($validated['is_active'] ?? true),
            'published_at' => ! empty($validated['published_at'])
                ? $validated['published_at']
                : ($blog->published_at ?? now()),
        ]);

        return back()->with('success', "Đã cập nhật bài viết \"{$blog->title}\".");
    }

    public function toggleActive(Blog $blog): RedirectResponse
    {
        $blog->update([
            'is_active' => ! $blog->is_active,
        ]);

        $statusText = $blog->is_active ? 'hiển thị' : 'đang ẩn';

        return back()->with('success', "Đã chuyển bài viết sang trạng thái {$statusText}.");
    }

    public function destroy(Blog $blog): RedirectResponse
    {
        $title = $blog->title;
        $blog->delete();

        return back()->with('success', "Đã xóa bài viết \"{$title}\".");
    }

    /**
     * @return array<string, mixed>
     */
    private function validateBlog(Request $request, ?Blog $blog = null): array
    {
        $ignoreId = $blog?->id;
        $rawTitle = trim((string) $request->input('title', ''));
        $rawSlug = trim((string) $request->input('slug', ''));
        $resolvedSlug = Str::slug($rawSlug !== '' ? $rawSlug : $rawTitle);

        $request->merge([
            'title' => $rawTitle,
            'slug' => $resolvedSlug,
        ]);

        return $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'slug' => [
                'required',
                'string',
                'max:255',
                Rule::unique('blogs', 'slug')->ignore($ignoreId),
            ],
            'content' => ['required', 'string'],
            'thumbnail_url' => ['nullable', 'string', 'max:500'],
            'thumbnail_file' => ['nullable', 'image', 'max:4096'],
            'published_at' => ['nullable', 'date'],
            'is_active' => ['nullable', 'boolean'],
        ], [
            'title.required' => 'Vui lòng nhập tiêu đề bài viết.',
            'slug.required' => 'Slug bài viết không hợp lệ.',
            'slug.unique' => 'Đường dẫn slug này đã tồn tại, vui lòng chỉnh lại.',
            'content.required' => 'Vui lòng nhập nội dung bài viết.',
            'thumbnail_file.image' => 'Tệp tải lên phải là định dạng hình ảnh.',
            'thumbnail_file.max' => 'Ảnh đại diện tối đa 4MB.',
        ]);
    }

    private function resolveThumbnail(Request $request, ?string $url, ?string $fallback = null): ?string
    {
        if ($request->hasFile('thumbnail_file')) {
            $path = $request->file('thumbnail_file')->store('blogs', 'public');

            return '/storage/'.$path;
        }

        $trimmed = trim((string) ($url ?? ''));
        if ($trimmed !== '') {
            return $trimmed;
        }

        return $fallback;
    }
}
