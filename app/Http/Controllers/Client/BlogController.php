<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\Blog;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class BlogController extends Controller
{
    public function index(Request $request): Response
    {
        $baseQuery = Blog::query()
            ->with('author:id,name')
            ->where('is_active', true)
            ->orderByDesc('published_at')
            ->orderByDesc('id');

        $featured = (clone $baseQuery)->first();

        $listQuery = (clone $baseQuery);
        if ($featured) {
            $listQuery->where('id', '!=', $featured->id);
        }

        $blogs = $listQuery->paginate(9)->withQueryString();
        $blogs->through(fn (Blog $blog): array => $this->formatBlog($blog));

        return Inertia::render('Client/Blogs/Index', [
            'featuredBlog' => $featured && (int) $request->query('page', 1) === 1
                ? $this->formatBlog($featured)
                : null,
            'blogs' => $blogs,
        ]);
    }

    public function show(string $slug): Response
    {
        $blog = Blog::query()
            ->with('author:id,name')
            ->where('slug', $slug)
            ->where('is_active', true)
            ->firstOrFail();

        $relatedBlogs = Blog::query()
            ->with('author:id,name')
            ->where('is_active', true)
            ->where('id', '!=', $blog->id)
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->take(3)
            ->get()
            ->map(fn (Blog $item): array => $this->formatBlog($item))
            ->values()
            ->all();

        $safeHtml = strip_tags(
            (string) $blog->content,
            '<p><br><h2><h3><h4><ul><ol><li><strong><b><em><i><a><img><blockquote><code><pre>'
        );

        return Inertia::render('Client/Blogs/Show', [
            'blog' => [
                ...$this->formatBlog($blog),
                'content' => $safeHtml,
            ],
            'relatedBlogs' => $relatedBlogs,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function formatBlog(Blog $blog): array
    {
        $plainText = trim(preg_replace('/\s+/', ' ', strip_tags((string) $blog->content)) ?? '');

        return [
            'id' => $blog->id,
            'title' => $blog->title,
            'slug' => $blog->slug,
            'thumbnail' => $blog->thumbnail,
            'excerpt' => Str::limit($plainText, 165),
            'author_name' => $blog->author?->name ?? 'Zenshop Tech',
            'published_at' => ($blog->published_at ?? $blog->created_at)?->format('d/m/Y'),
        ];
    }
}
