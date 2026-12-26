<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductReview;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    public function store(Request $request, Product $product): RedirectResponse
    {
        if (! $product->is_active) {
            abort(404);
        }

        $validated = $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'comment' => ['required', 'string', 'min:3', 'max:1500'],
        ], [
            'rating.required' => 'Vui lòng chọn mức đánh giá từ 1 đến 5 sao.',
            'rating.min' => 'Số sao đánh giá tối thiểu là 1.',
            'rating.max' => 'Số sao đánh giá tối đa là 5.',
            'comment.required' => 'Vui lòng nhập nội dung nhận xét sản phẩm.',
            'comment.min' => 'Nội dung nhận xét cần tối thiểu 3 ký tự.',
            'comment.max' => 'Nội dung nhận xét tối đa 1500 ký tự.',
        ]);

        $userId = $request->user()->id;

        $existing = ProductReview::query()
            ->where('product_id', $product->id)
            ->where('user_id', $userId)
            ->first();

        if ($existing) {
            $existing->update([
                'rating' => (int) $validated['rating'],
                'comment' => trim($validated['comment']),
                'is_visible' => true,
            ]);

            return back()->with('success', 'Đã cập nhật đánh giá của bạn cho sản phẩm này.');
        }

        ProductReview::create([
            'product_id' => $product->id,
            'user_id' => $userId,
            'rating' => (int) $validated['rating'],
            'comment' => trim($validated['comment']),
            'is_visible' => true,
        ]);

        return back()->with('success', 'Cảm ơn bạn đã gửi đánh giá sản phẩm!');
    }

    public function destroy(Request $request, ProductReview $review): RedirectResponse
    {
        if ((int) $review->user_id !== (int) $request->user()->id) {
            abort(403, 'Bạn chỉ có thể xóa đánh giá của chính mình.');
        }

        $review->delete();

        return back()->with('success', 'Đã xóa đánh giá của bạn.');
    }
}
