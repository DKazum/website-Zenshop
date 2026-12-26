<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Banner;
use App\Models\Blog;
use App\Models\Coupon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PromotionController extends Controller
{
    public function index(): Response
    {
        $coupons = Coupon::query()
            ->latest('id')
            ->get()
            ->map(fn (Coupon $c): array => [
                'id' => $c->id,
                'code' => $c->code,
                'discount_type' => $c->discount_type,
                'discount_value' => (float) $c->discount_value,
                'min_order_amount' => (float) $c->min_order_amount,
                'max_usage' => (int) $c->max_usage,
                'used_count' => (int) $c->used_count,
                'start_date' => $c->start_date?->format('d/m/Y H:i'),
                'end_date' => $c->end_date?->format('d/m/Y H:i'),
                'is_active' => (bool) $c->is_active,
            ])
            ->values();

        $banners = Banner::query()
            ->with('coupon:id,code')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get()
            ->map(fn (Banner $b): array => [
                'id' => $b->id,
                'title' => $b->title,
                'image_url' => $b->image_url,
                'link_url' => $b->target_url,
                'target_url' => $b->target_url,
                'coupon_id' => $b->coupon_id,
                'coupon_code' => $b->coupon?->code,
                'sort_order' => (int) $b->sort_order,
                'is_active' => (bool) $b->is_active,
            ])
            ->values();

        $publishedBlogs = Blog::query()
            ->where('is_active', true)
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->get(['id', 'title', 'slug', 'published_at'])
            ->map(fn (Blog $blog): array => [
                'id' => $blog->id,
                'title' => $blog->title,
                'slug' => $blog->slug,
                'url' => '/blogs/'.$blog->slug,
            ])
            ->values();

        return Inertia::render('Admin/Promotions/Index', [
            'coupons' => $coupons,
            'banners' => $banners,
            'publishedBlogs' => $publishedBlogs,
        ]);
    }

    public function storeCoupon(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:50', 'unique:coupons,code'],
            'discount_type' => ['required', 'in:fixed,percent'],
            'discount_value' => ['required', 'numeric', 'min:1'],
            'min_order_amount' => ['nullable', 'numeric', 'min:0'],
            'max_usage' => ['required', 'integer', 'min:1'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after:start_date'],
            'is_active' => ['nullable', 'boolean'],
        ], [
            'code.required' => 'Vui lòng nhập mã giảm giá.',
            'code.unique' => 'Mã giảm giá này đã tồn tại.',
            'end_date.after' => 'Ngày kết thúc phải sau ngày bắt đầu.',
        ]);

        if ($validated['discount_type'] === 'percent' && (float) $validated['discount_value'] > 100) {
            return back()->withErrors(['discount_value' => 'Giảm theo phần trăm không được vượt quá 100%.']);
        }

        $coupon = Coupon::create([
            'code' => Str::upper(trim($validated['code'])),
            'discount_type' => $validated['discount_type'],
            'discount_value' => (float) $validated['discount_value'],
            'min_order_amount' => (float) ($validated['min_order_amount'] ?? 0),
            'max_usage' => (int) $validated['max_usage'],
            'used_count' => 0,
            'start_date' => $validated['start_date'],
            'end_date' => $validated['end_date'],
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        return back()->with('success', "Đã tạo mã giảm giá {$coupon->code}.");
    }

    public function toggleCoupon(Coupon $coupon): RedirectResponse
    {
        $coupon->update(['is_active' => ! $coupon->is_active]);

        return back()->with('success', "Đã cập nhật trạng thái mã {$coupon->code}.");
    }

    public function destroyCoupon(Coupon $coupon): RedirectResponse
    {
        $code = $coupon->code;
        $coupon->delete();

        return back()->with('success', "Đã xóa mã giảm giá {$code}.");
    }

    public function storeBanner(Request $request): RedirectResponse
    {
        $validated = $this->validateBanner($request, isCreating: true);
        $imageUrl = $this->resolveBannerImage($request, $validated['image_url'] ?? null);
        $resolvedLink = $this->resolveBannerLink($request, $validated);

        Banner::create([
            'title' => trim($validated['title']),
            'image_url' => $imageUrl,
            'target_url' => $resolvedLink,
            'coupon_id' => ! empty($validated['coupon_id']) ? (int) $validated['coupon_id'] : null,
            'sort_order' => (int) ($validated['sort_order'] ?? 0),
            'is_active' => (bool) ($validated['is_active'] ?? true),
        ]);

        return back()->with('success', 'Đã thêm banner mới thành công.');
    }

    public function updateBanner(Request $request, Banner $banner): RedirectResponse
    {
        $validated = $this->validateBanner($request, isCreating: false);
        $imageUrl = $this->resolveBannerImage(
            $request,
            $validated['image_url'] ?? null,
            $banner->image_url
        );
        $resolvedLink = $this->resolveBannerLink($request, $validated);

        $banner->update([
            'title' => trim($validated['title']),
            'image_url' => $imageUrl,
            'target_url' => $resolvedLink,
            'coupon_id' => ! empty($validated['coupon_id']) ? (int) $validated['coupon_id'] : null,
            'sort_order' => (int) ($validated['sort_order'] ?? $banner->sort_order),
            'is_active' => (bool) ($validated['is_active'] ?? $banner->is_active),
        ]);

        return back()->with('success', "Đã cập nhật banner \"{$banner->title}\".");
    }

    public function toggleBanner(Banner $banner): RedirectResponse
    {
        $banner->update(['is_active' => ! $banner->is_active]);

        return back()->with('success', 'Đã cập nhật trạng thái banner.');
    }

    public function updateBannerOrder(Request $request, Banner $banner): RedirectResponse
    {
        $validated = $request->validate([
            'sort_order' => ['required', 'integer', 'min:0', 'max:999'],
        ]);

        $banner->update(['sort_order' => (int) $validated['sort_order']]);

        return back()->with('success', 'Đã cập nhật thứ tự hiển thị banner.');
    }

    public function destroyBanner(Banner $banner): RedirectResponse
    {
        $this->deleteLocalBannerFile($banner->image_url);
        $banner->delete();

        return back()->with('success', 'Đã xóa banner và dọn tệp ảnh liên quan.');
    }

    /**
     * @return array<string, mixed>
     */
    private function validateBanner(Request $request, bool $isCreating): array
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'image_file' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'image_url' => ['nullable', 'string', 'max:500'],
            'link_url' => ['nullable', 'string', 'max:500'],
            'target_url' => ['nullable', 'string', 'max:500'],
            'coupon_id' => ['nullable', 'integer', 'exists:coupons,id'],
            'sort_order' => ['nullable', 'integer', 'min:0', 'max:999'],
            'is_active' => ['nullable', 'boolean'],
        ], [
            'title.required' => 'Vui lòng nhập tiêu đề ngắn cho banner.',
            'image_file.mimes' => 'Ảnh tải lên phải thuộc định dạng JPG, JPEG, PNG hoặc WEBP.',
            'image_file.max' => 'Dung lượng ảnh banner tối đa 5MB.',
        ]);

        $hasFile = $request->hasFile('image_file');
        $hasUrl = trim((string) ($validated['image_url'] ?? '')) !== '';

        if ($isCreating && ! $hasFile && ! $hasUrl) {
            throw ValidationException::withMessages([
                'image_url' => 'Vui lòng tải lên tệp ảnh banner hoặc nhập đường dẫn URL ảnh.',
            ]);
        }

        return $validated;
    }

    /**
     * @param  array<string, mixed>  $validated
     */
    private function resolveBannerLink(Request $request, array $validated): ?string
    {
        $raw = $request->has('link_url')
            ? (string) ($validated['link_url'] ?? '')
            : (string) ($validated['target_url'] ?? '');

        $trimmed = trim($raw);

        return $trimmed !== '' ? $trimmed : null;
    }

    private function resolveBannerImage(Request $request, ?string $inputUrl, ?string $existingUrl = null): string
    {
        if ($request->hasFile('image_file')) {
            $path = $request->file('image_file')->store('banners', 'public');
            $newUrl = '/storage/'.$path;

            if ($existingUrl && $existingUrl !== $newUrl) {
                $this->deleteLocalBannerFile($existingUrl);
            }

            return $newUrl;
        }

        $trimmed = trim((string) ($inputUrl ?? ''));
        if ($trimmed !== '') {
            if ($existingUrl && $existingUrl !== $trimmed) {
                $this->deleteLocalBannerFile($existingUrl);
            }

            return $trimmed;
        }

        return (string) $existingUrl;
    }

    private function deleteLocalBannerFile(?string $imageUrl): void
    {
        if (! $imageUrl) {
            return;
        }

        $normalized = ltrim($imageUrl, '/');
        if (! str_starts_with($normalized, 'storage/banners/')) {
            return;
        }

        $filename = basename(substr($normalized, strlen('storage/banners/')));
        if ($filename === '' || $filename === '.' || $filename === '..') {
            return;
        }

        $relativePath = 'banners/'.$filename;
        if (Storage::disk('public')->exists($relativePath)) {
            Storage::disk('public')->delete($relativePath);
        }
    }
}
