<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ProductReview;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ReviewController extends Controller
{
    public function index(Request $request): Response
    {
        $search = trim((string) $request->query('q', ''));
        $rating = (string) $request->query('rating', 'all');
        $visibility = (string) $request->query('visibility', 'all');

        $query = ProductReview::query()
            ->with([
                'product:id,name,slug,thumbnail',
                'user:id,name,email',
            ])
            ->orderByDesc('id');

        if ($search !== '') {
            $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search);
            $query->where(function ($sub) use ($escaped): void {
                $sub->where('comment', 'like', "%{$escaped}%")
                    ->orWhereHas('product', fn ($pq) => $pq->where('name', 'like', "%{$escaped}%"))
                    ->orWhereHas('user', fn ($uq) => $uq->where('name', 'like', "%{$escaped}%"));
            });
        }

        if ($rating !== '' && $rating !== 'all' && in_array((int) $rating, [1, 2, 3, 4, 5], true)) {
            $query->where('rating', (int) $rating);
        }

        if ($visibility === 'visible') {
            $query->where('is_visible', true);
        } elseif ($visibility === 'hidden') {
            $query->where('is_visible', false);
        }

        $reviews = $query->paginate(12)->withQueryString();
        $reviews->through(fn (ProductReview $review): array => [
            'id' => $review->id,
            'rating' => (int) $review->rating,
            'comment' => $review->comment,
            'is_visible' => (bool) $review->is_visible,
            'created_at' => $review->created_at?->format('d/m/Y H:i'),
            'product_id' => $review->product_id,
            'product_name' => $review->product?->name ?? 'Sản phẩm đã xóa',
            'product_slug' => $review->product?->slug,
            'product_thumbnail' => $review->product?->thumbnail,
            'user_name' => $review->user?->name ?? 'Khách hàng',
            'user_email' => $review->user?->email ?? '',
        ]);

        $totalCount = ProductReview::count();
        $avgRating = $totalCount > 0
            ? round((float) ProductReview::avg('rating'), 1)
            : 0.0;

        return Inertia::render('Admin/Reviews/Index', [
            'reviews' => $reviews,
            'stats' => [
                'total' => $totalCount,
                'visible' => ProductReview::where('is_visible', true)->count(),
                'hidden' => ProductReview::where('is_visible', false)->count(),
                'average' => $avgRating,
            ],
            'filters' => [
                'q' => $search,
                'rating' => $rating,
                'visibility' => $visibility,
            ],
        ]);
    }

    public function toggleVisibility(ProductReview $review): RedirectResponse
    {
        $review->update([
            'is_visible' => ! $review->is_visible,
        ]);

        $stateLabel = $review->is_visible ? 'hiển thị công khai' : 'tạm ẩn';

        return back()->with('success', "Đã chuyển đánh giá sang trạng thái {$stateLabel}.");
    }

    public function destroy(ProductReview $review): RedirectResponse
    {
        $review->delete();

        return back()->with('success', 'Đã xóa đánh giá sản phẩm.');
    }
}
