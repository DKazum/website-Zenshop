import { Head, Link, router } from '@inertiajs/react';
import {
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
    Eye,
    EyeOff,
    MessageSquare,
    Search,
    Star,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import StatCard from '@/Components/Admin/StatCard';
import FallbackImage from '@/Components/Client/FallbackImage';
import AdminLayout from '@/Layouts/AdminLayout';

function StarRow({ rating = 5 }) {
    return (
        <div className="inline-flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((star) => (
                <Star
                    key={star}
                    className={`w-3.5 h-3.5 ${
                        star <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-200'
                    }`}
                />
            ))}
        </div>
    );
}

export default function AdminReviewsIndex({
    reviews,
    stats = {},
    filters = {},
}) {
    const items = reviews?.data ?? [];
    const links = reviews?.links ?? [];

    const [search, setSearch] = useState(filters.q ?? '');
    const [ratingFilter, setRatingFilter] = useState(filters.rating ?? 'all');
    const [visibilityFilter, setVisibilityFilter] = useState(
        filters.visibility ?? 'all',
    );

    const applyFilters = (
        nextRating = ratingFilter,
        nextVisibility = visibilityFilter,
        nextSearch = search,
    ) => {
        const params = {};
        if (nextSearch.trim()) {
            params.q = nextSearch.trim();
        }
        if (nextRating && nextRating !== 'all') {
            params.rating = nextRating;
        }
        if (nextVisibility && nextVisibility !== 'all') {
            params.visibility = nextVisibility;
        }
        router.get('/admin/reviews', params, { preserveState: true });
    };

    const handleToggle = (review) => {
        router.patch(
            `/admin/reviews/${review.id}/toggle`,
            {},
            { preserveScroll: true },
        );
    };

    const handleDelete = (review) => {
        if (
            !window.confirm(
                `Xác nhận xóa đánh giá của "${review.user_name}" trên sản phẩm "${review.product_name}"?`,
            )
        ) {
            return;
        }
        router.delete(`/admin/reviews/${review.id}`, { preserveScroll: true });
    };

    return (
        <AdminLayout title="Quản lý đánh giá" breadcrumb={['Đánh giá']}>
            <Head title="Quản lý đánh giá & bình luận - Zenshop Admin" />

            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-extrabold text-zen-navy">
                        Quản lý Đánh giá &amp; Bình luận sản phẩm
                    </h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        Theo dõi phản hồi khách hàng, ẩn/hiện bình luận không phù hợp hoặc xóa spam.
                    </p>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                        label="Tổng đánh giá"
                        value={stats.total ?? 0}
                        icon={MessageSquare}
                        tone="navy"
                    />
                    <StatCard
                        label="Điểm trung bình"
                        value={`${stats.average ?? 0} / 5 ★`}
                        icon={Star}
                        tone="cyan"
                    />
                    <StatCard
                        label="Đang hiển thị"
                        value={stats.visible ?? 0}
                        icon={CheckCircle2}
                        tone="emerald"
                    />
                    <StatCard
                        label="Đang tạm ẩn"
                        value={stats.hidden ?? 0}
                        icon={EyeOff}
                        tone="amber"
                    />
                </div>

                {/* Bộ lọc */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col lg:flex-row gap-3">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilters(ratingFilter, visibilityFilter, search);
                        }}
                        className="flex-1 flex gap-2"
                    >
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Tìm theo tên sản phẩm, khách hàng hoặc nội dung..."
                                className="w-full pl-10 rounded-xl border-slate-200 bg-slate-50 py-2 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                            />
                        </div>
                        <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-zen-navy hover:bg-zen-navy-light text-white text-sm font-semibold transition"
                        >
                            Tìm
                        </button>
                    </form>

                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            value={ratingFilter}
                            onChange={(e) => {
                                const val = e.target.value;
                                setRatingFilter(val);
                                applyFilters(val, visibilityFilter, search);
                            }}
                            className="rounded-xl border-slate-200 bg-slate-50 py-2 text-xs font-bold text-slate-700 focus:border-zen-cyan focus:ring-zen-cyan"
                        >
                            <option value="all">Tất cả số sao</option>
                            <option value="5">5 sao (Tuyệt vời)</option>
                            <option value="4">4 sao (Hài lòng)</option>
                            <option value="3">3 sao (Bình thường)</option>
                            <option value="2">2 sao (Chưa tốt)</option>
                            <option value="1">1 sao (Rất tệ)</option>
                        </select>

                        <select
                            value={visibilityFilter}
                            onChange={(e) => {
                                const val = e.target.value;
                                setVisibilityFilter(val);
                                applyFilters(ratingFilter, val, search);
                            }}
                            className="rounded-xl border-slate-200 bg-slate-50 py-2 text-xs font-bold text-slate-700 focus:border-zen-cyan focus:ring-zen-cyan"
                        >
                            <option value="all">Mọi trạng thái</option>
                            <option value="visible">Đang hiển thị</option>
                            <option value="hidden">Đang tạm ẩn</option>
                        </select>
                    </div>
                </div>

                {/* Bảng danh sách */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                                    <th className="py-3.5 px-4">Sản phẩm</th>
                                    <th className="py-3.5 px-4">Khách hàng</th>
                                    <th className="py-3.5 px-4">Đánh giá</th>
                                    <th className="py-3.5 px-4">Nội dung bình luận</th>
                                    <th className="py-3.5 px-4">Ngày gửi</th>
                                    <th className="py-3.5 px-4 text-center">Hiển thị</th>
                                    <th className="py-3.5 px-4 text-right">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {items.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="py-12 text-center text-slate-500"
                                        >
                                            Không tìm thấy đánh giá nào phù hợp.
                                        </td>
                                    </tr>
                                ) : (
                                    items.map((review) => (
                                        <tr
                                            key={review.id}
                                            className="hover:bg-slate-50/80 transition"
                                        >
                                            <td className="py-3.5 px-4">
                                                <div className="flex items-center gap-3 max-w-[230px]">
                                                    <FallbackImage
                                                        src={review.product_thumbnail}
                                                        alt={review.product_name}
                                                        className="w-11 h-11 rounded-lg object-contain border border-slate-200 bg-slate-50 p-1 shrink-0"
                                                        fallbackClassName="w-11 h-11 rounded-lg border border-slate-200 shrink-0"
                                                        iconClassName="w-4 h-4 text-slate-400"
                                                        fallbackLabel=""
                                                    />
                                                    <div className="min-w-0">
                                                        {review.product_slug ? (
                                                            <Link
                                                                href={`/products/${review.product_slug}`}
                                                                className="font-bold text-zen-navy hover:text-zen-cyan line-clamp-2 text-xs"
                                                            >
                                                                {review.product_name}
                                                            </Link>
                                                        ) : (
                                                            <p className="font-bold text-slate-600 text-xs">
                                                                {review.product_name}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                <p className="font-bold text-zen-navy text-xs">
                                                    {review.user_name}
                                                </p>
                                                {review.user_email && (
                                                    <p className="text-[11px] text-slate-400">
                                                        {review.user_email}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                <div className="flex flex-col gap-0.5">
                                                    <StarRow rating={review.rating} />
                                                    <span className="text-[11px] font-bold text-slate-600">
                                                        {review.rating}/5 sao
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 max-w-sm">
                                                <p className="text-xs text-slate-700 leading-relaxed line-clamp-3">
                                                    {review.comment}
                                                </p>
                                            </td>
                                            <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                                                {review.created_at}
                                            </td>
                                            <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                                <span
                                                    className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                                                        review.is_visible
                                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                            : 'bg-slate-100 text-slate-500 border border-slate-200'
                                                    }`}
                                                >
                                                    {review.is_visible ? 'Đang hiện' : 'Đang ẩn'}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-1.5">
                                                    {review.product_slug && (
                                                        <Link
                                                            href={`/products/${review.product_slug}#product-reviews`}
                                                            title="Xem trên trang sản phẩm"
                                                            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:border-zen-cyan hover:text-zen-cyan transition"
                                                        >
                                                            <ExternalLink className="w-4 h-4" />
                                                        </Link>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggle(review)}
                                                        title={
                                                            review.is_visible
                                                                ? 'Ẩn đánh giá'
                                                                : 'Hiện đánh giá'
                                                        }
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:border-amber-400 hover:text-amber-700 transition"
                                                    >
                                                        {review.is_visible ? (
                                                            <>
                                                                <EyeOff className="w-3.5 h-3.5" />
                                                                <span>Ẩn</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Eye className="w-3.5 h-3.5" />
                                                                <span>Hiện</span>
                                                            </>
                                                        )}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(review)}
                                                        title="Xóa đánh giá"
                                                        className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:border-red-300 hover:text-red-600 hover:bg-red-50 transition"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {reviews?.last_page > 1 && (
                        <div className="p-4 border-t border-slate-100 flex flex-wrap items-center justify-center gap-1.5">
                            {links.map((link, idx) => {
                                const isPrev = idx === 0;
                                const isNext = idx === links.length - 1;
                                const label = isPrev ? (
                                    <ChevronLeft className="w-4 h-4" />
                                ) : isNext ? (
                                    <ChevronRight className="w-4 h-4" />
                                ) : (
                                    link.label
                                );

                                if (!link.url) {
                                    return (
                                        <span
                                            key={`${idx}-${link.label}`}
                                            className="min-w-[34px] h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-300 text-xs font-semibold flex items-center justify-center"
                                        >
                                            {label}
                                        </span>
                                    );
                                }

                                return (
                                    <Link
                                        key={`${idx}-${link.label}`}
                                        href={link.url}
                                        className={`min-w-[34px] h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center justify-center transition ${
                                            link.active
                                                ? 'bg-zen-cyan border-zen-cyan text-white'
                                                : 'bg-white border-slate-200 text-slate-700 hover:border-zen-cyan'
                                        }`}
                                    >
                                        {label}
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </AdminLayout>
    );
}
