import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    Edit3,
    ExternalLink,
    Eye,
    EyeOff,
    Image as ImageIcon,
    Link2,
    Newspaper,
    Plus,
    Save,
    Tag,
    Trash2,
    Upload,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import FallbackImage from '@/Components/Client/FallbackImage';
import AdminLayout from '@/Layouts/AdminLayout';
import { formatVnd } from '@/Utils/format';

export default function AdminPromotionsIndex({
    coupons = [],
    banners = [],
    publishedBlogs = [],
}) {
    const [activeTab, setActiveTab] = useState('banners');
    const [editingBanner, setEditingBanner] = useState(null);
    const [filePreviewUrl, setFilePreviewUrl] = useState(null);
    const fileInputRef = useRef(null);
    const bannerFormCardRef = useRef(null);

    const couponForm = useForm({
        code: '',
        discount_type: 'fixed',
        discount_value: '',
        min_order_amount: 0,
        max_usage: 100,
        start_date: new Date().toISOString().slice(0, 16),
        end_date: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 16),
        is_active: true,
    });

    const bannerForm = useForm({
        title: '',
        image_file: null,
        image_url: '',
        link_url: '',
        coupon_id: '',
        sort_order: banners.length + 1,
        is_active: true,
    });

    useEffect(() => {
        if (!bannerForm.data.image_file) {
            setFilePreviewUrl(null);
            return;
        }
        const objectUrl = URL.createObjectURL(bannerForm.data.image_file);
        setFilePreviewUrl(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [bannerForm.data.image_file]);

    const blogByUrl = useMemo(() => {
        const map = new Map();
        publishedBlogs.forEach((b) => {
            map.set(b.url, b);
        });
        return map;
    }, [publishedBlogs]);

    const selectedBlogUrl = useMemo(() => {
        const trimmed = (bannerForm.data.link_url || '').trim();
        return blogByUrl.has(trimmed) ? trimmed : '';
    }, [bannerForm.data.link_url, blogByUrl]);

    const activePreviewSrc = filePreviewUrl || (bannerForm.data.image_url || '').trim();

    const resetBannerForm = (nextOrder = banners.length + 1) => {
        setEditingBanner(null);
        bannerForm.clearErrors();
        bannerForm.setData({
            title: '',
            image_file: null,
            image_url: '',
            link_url: '',
            coupon_id: '',
            sort_order: nextOrder,
            is_active: true,
        });
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const startEditBanner = (b) => {
        setEditingBanner(b);
        bannerForm.clearErrors();
        bannerForm.setData({
            title: b.title ?? '',
            image_file: null,
            image_url: b.image_url ?? '',
            link_url: b.link_url ?? b.target_url ?? '',
            coupon_id: b.coupon_id ?? '',
            sort_order: b.sort_order ?? 0,
            is_active: Boolean(b.is_active),
        });
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
        bannerFormCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const handleSelectBlogLink = (e) => {
        const chosenUrl = e.target.value;
        bannerForm.setData((prev) => {
            const matchedBlog = blogByUrl.get(chosenUrl);
            const nextTitle =
                !prev.title.trim() && matchedBlog ? matchedBlog.title : prev.title;
            return {
                ...prev,
                link_url: chosenUrl,
                title: nextTitle,
            };
        });
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0] ?? null;
        bannerForm.setData('image_file', file);
    };

    const handleClearSelectedFile = () => {
        bannerForm.setData('image_file', null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleCouponSubmit = (e) => {
        e.preventDefault();
        couponForm.post('/admin/promotions/coupons', {
            preserveScroll: true,
            onSuccess: () => couponForm.reset('code', 'discount_value'),
        });
    };

    const handleBannerSubmit = (e) => {
        e.preventDefault();
        const endpoint = editingBanner
            ? `/admin/promotions/banners/${editingBanner.id}`
            : '/admin/promotions/banners';

        bannerForm.post(endpoint, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                resetBannerForm(editingBanner ? banners.length + 1 : banners.length + 2);
            },
        });
    };

    const handleDeleteBanner = (b) => {
        if (!window.confirm(`Xác nhận xóa banner "${b.title}"?`)) {
            return;
        }
        router.delete(`/admin/promotions/banners/${b.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                if (editingBanner?.id === b.id) {
                    resetBannerForm(Math.max(1, banners.length));
                }
            },
        });
    };

    return (
        <AdminLayout title="Khuyến mãi & Banner" breadcrumb={['Khuyến mãi & Banner']}>
            <Head title="Khuyến mãi & Banner - Zenshop Admin" />

            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-extrabold text-zen-navy">
                            Khuyến mãi &amp; Banner
                        </h1>
                        <p className="text-sm text-slate-500 mt-0.5">
                            Quản lý Hero Banner trang chủ liên kết bài Tin tức / Khuyến mãi và hệ thống mã giảm giá.
                        </p>
                    </div>

                    <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 shadow-sm self-start">
                        <button
                            type="button"
                            onClick={() => setActiveTab('banners')}
                            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition ${
                                activeTab === 'banners'
                                    ? 'bg-zen-cyan text-white'
                                    : 'text-slate-600 hover:text-zen-navy'
                            }`}
                        >
                            <ImageIcon className="w-3.5 h-3.5" />
                            <span>Banner trang chủ ({banners.length})</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('coupons')}
                            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition ${
                                activeTab === 'coupons'
                                    ? 'bg-zen-cyan text-white'
                                    : 'text-slate-600 hover:text-zen-navy'
                            }`}
                        >
                            <Tag className="w-3.5 h-3.5" />
                            <span>Mã giảm giá ({coupons.length})</span>
                        </button>
                    </div>
                </div>

                {activeTab === 'coupons' ? (
                    <div className="space-y-6">
                        {/* Form tạo Coupon */}
                        <form
                            onSubmit={handleCouponSubmit}
                            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
                        >
                            <h2 className="text-base font-extrabold text-zen-navy pb-2 border-b border-slate-100">
                                Tạo mã giảm giá mới
                            </h2>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                        Mã code *
                                    </label>
                                    <input
                                        type="text"
                                        value={couponForm.data.code}
                                        onChange={(e) =>
                                            couponForm.setData('code', e.target.value.toUpperCase())
                                        }
                                        placeholder="VD: ZEN2026"
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm uppercase font-bold focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                    {couponForm.errors.code && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {couponForm.errors.code}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                        Loại giảm *
                                    </label>
                                    <select
                                        value={couponForm.data.discount_type}
                                        onChange={(e) =>
                                            couponForm.setData('discount_type', e.target.value)
                                        }
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    >
                                        <option value="fixed">Số tiền cố định (đ)</option>
                                        <option value="percent">Phần trăm (%)</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                        Giá trị giảm *
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={couponForm.data.discount_value}
                                        onChange={(e) =>
                                            couponForm.setData('discount_value', e.target.value)
                                        }
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                    {couponForm.errors.discount_value && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {couponForm.errors.discount_value}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                        Đơn tối thiểu (đ)
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={couponForm.data.min_order_amount}
                                        onChange={(e) =>
                                            couponForm.setData('min_order_amount', e.target.value)
                                        }
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                        Số lượt tối đa *
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={couponForm.data.max_usage}
                                        onChange={(e) =>
                                            couponForm.setData('max_usage', e.target.value)
                                        }
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                        Bắt đầu *
                                    </label>
                                    <input
                                        type="datetime-local"
                                        value={couponForm.data.start_date}
                                        onChange={(e) =>
                                            couponForm.setData('start_date', e.target.value)
                                        }
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 text-xs py-2.5 focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                        Kết thúc *
                                    </label>
                                    <input
                                        type="datetime-local"
                                        value={couponForm.data.end_date}
                                        onChange={(e) =>
                                            couponForm.setData('end_date', e.target.value)
                                        }
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 text-xs py-2.5 focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                    {couponForm.errors.end_date && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {couponForm.errors.end_date}
                                        </p>
                                    )}
                                </div>

                                <div className="flex items-end">
                                    <button
                                        type="submit"
                                        disabled={couponForm.processing}
                                        className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-bold transition disabled:opacity-60"
                                    >
                                        <Plus className="w-4 h-4" />
                                        <span>Tạo mã</span>
                                    </button>
                                </div>
                            </div>
                        </form>

                        {/* Bảng Coupons */}
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-sm">
                                    <thead>
                                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                                            <th className="py-3 px-4">Mã</th>
                                            <th className="py-3 px-4">Mức giảm</th>
                                            <th className="py-3 px-4">Đơn tối thiểu</th>
                                            <th className="py-3 px-4">Lượt dùng</th>
                                            <th className="py-3 px-4">Thời hạn</th>
                                            <th className="py-3 px-4">Trạng thái</th>
                                            <th className="py-3 px-4 text-right">Thao tác</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {coupons.map((c) => (
                                            <tr key={c.id} className="hover:bg-slate-50/70">
                                                <td className="py-3 px-4 font-extrabold text-zen-cyan">
                                                    {c.code}
                                                </td>
                                                <td className="py-3 px-4 font-bold text-zen-navy">
                                                    {c.discount_type === 'percent'
                                                        ? `${Math.round(c.discount_value)}%`
                                                        : formatVnd(c.discount_value)}
                                                </td>
                                                <td className="py-3 px-4 text-slate-600">
                                                    {formatVnd(c.min_order_amount)}
                                                </td>
                                                <td className="py-3 px-4 font-semibold text-slate-700">
                                                    {c.used_count} / {c.max_usage}
                                                </td>
                                                <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                                                    {c.start_date} → {c.end_date}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <span
                                                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                                                            c.is_active
                                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                                : 'bg-slate-100 text-slate-500 border-slate-200'
                                                        }`}
                                                    >
                                                        {c.is_active ? 'Đang bật' : 'Đã tắt'}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                                    <div className="inline-flex gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                router.patch(
                                                                    `/admin/promotions/coupons/${c.id}/toggle`,
                                                                    {},
                                                                    { preserveScroll: true },
                                                                )
                                                            }
                                                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:border-zen-cyan"
                                                        >
                                                            {c.is_active ? 'Tắt' : 'Bật'}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                router.delete(
                                                                    `/admin/promotions/coupons/${c.id}`,
                                                                    { preserveScroll: true },
                                                                )
                                                            }
                                                            className="p-1.5 rounded-lg border border-red-100 text-red-500 hover:bg-red-50"
                                                            aria-label="Xóa mã"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {/* Form thêm / cập nhật Banner */}
                        <form
                            ref={bannerFormCardRef}
                            onSubmit={handleBannerSubmit}
                            encType="multipart/form-data"
                            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                                <div>
                                    <h2 className="text-base font-extrabold text-zen-navy">
                                        {editingBanner
                                            ? `Chỉnh sửa Banner #${editingBanner.id}`
                                            : 'Thêm Banner trang chủ mới'}
                                    </h2>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Tiêu đề ngắn sẽ hiển thị trên thanh tab dưới Hero Banner; bấm vào ảnh sẽ mở đường dẫn đích.
                                    </p>
                                </div>

                                {editingBanner && (
                                    <button
                                        type="button"
                                        onClick={() => resetBannerForm(banners.length + 1)}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:border-slate-300 hover:bg-slate-50 transition"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                        <span>Hủy chỉnh sửa</span>
                                    </button>
                                )}
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                                {/* Cột trái: Các ô thông tin & liên kết bài Tin tức */}
                                <div className="lg:col-span-7 space-y-4">
                                    <div>
                                        <label className="block text-xs font-bold text-slate-700 mb-1">
                                            Tiêu đề ngắn trên thanh Tab Banner *
                                        </label>
                                        <input
                                            type="text"
                                            value={bannerForm.data.title}
                                            onChange={(e) =>
                                                bannerForm.setData('title', e.target.value)
                                            }
                                            placeholder="VD: Tuần lễ Laptop Gaming RTX 40 Series — Giảm ngay 800K"
                                            required
                                            className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                        />
                                        {bannerForm.errors.title && (
                                            <p className="mt-1 text-xs text-red-600">
                                                {bannerForm.errors.title}
                                            </p>
                                        )}
                                    </div>

                                    {/* Chọn bài Tin tức tự động điền link_url */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1">
                                                <Newspaper className="w-3.5 h-3.5 text-zen-cyan" />
                                                <span>Liên kết với bài Tin tức</span>
                                            </label>
                                            <select
                                                value={selectedBlogUrl}
                                                onChange={handleSelectBlogLink}
                                                className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                            >
                                                <option value="">
                                                    -- Chọn bài tin tức đã xuất bản --
                                                </option>
                                                {publishedBlogs.map((blog) => (
                                                    <option key={blog.id} value={blog.url}>
                                                        {blog.title}
                                                    </option>
                                                ))}
                                            </select>
                                            <p className="mt-1 text-[11px] text-slate-400">
                                                Chọn bài viết để tự điền đường dẫn `/blogs/...` bên cạnh.
                                            </p>
                                        </div>

                                        <div>
                                            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1">
                                                <Link2 className="w-3.5 h-3.5 text-zen-cyan" />
                                                <span>Đường dẫn đích (link_url)</span>
                                            </label>
                                            <input
                                                type="text"
                                                value={bannerForm.data.link_url}
                                                onChange={(e) =>
                                                    bannerForm.setData('link_url', e.target.value)
                                                }
                                                placeholder="/blogs/slug-bai-viet hoặc /products..."
                                                className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                            />
                                            {bannerForm.errors.link_url && (
                                                <p className="mt-1 text-xs text-red-600">
                                                    {bannerForm.errors.link_url}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Tải tệp ảnh hoặc nhập URL ảnh */}
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 mb-1">
                                                Tải ảnh trực tiếp (JPG, PNG, WEBP)
                                            </label>
                                            <label className="flex items-center justify-center gap-2 w-full px-3.5 py-2.5 rounded-xl border border-dashed border-cyan-300 bg-cyan-50/40 hover:bg-cyan-50 text-xs font-bold text-zen-cyan cursor-pointer transition">
                                                <Upload className="w-4 h-4 shrink-0" />
                                                <span className="truncate">
                                                    {bannerForm.data.image_file
                                                        ? bannerForm.data.image_file.name
                                                        : 'Chọn tệp ảnh từ máy...'}
                                                </span>
                                                <input
                                                    ref={fileInputRef}
                                                    type="file"
                                                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                                                    onChange={handleFileChange}
                                                    className="hidden"
                                                />
                                            </label>
                                            {bannerForm.data.image_file && (
                                                <button
                                                    type="button"
                                                    onClick={handleClearSelectedFile}
                                                    className="mt-1 text-[11px] font-semibold text-red-600 hover:underline"
                                                >
                                                    Bỏ tệp vừa chọn (dùng URL bên cạnh)
                                                </button>
                                            )}
                                            {bannerForm.errors.image_file && (
                                                <p className="mt-1 text-xs text-red-600">
                                                    {bannerForm.errors.image_file}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 mb-1">
                                                Hoặc nhập URL hình ảnh
                                            </label>
                                            <input
                                                type="text"
                                                value={bannerForm.data.image_url}
                                                onChange={(e) =>
                                                    bannerForm.setData('image_url', e.target.value)
                                                }
                                                placeholder="/images/banners/... hoặc https://..."
                                                className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                            />
                                            {bannerForm.errors.image_url && (
                                                <p className="mt-1 text-xs text-red-600">
                                                    {bannerForm.errors.image_url}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Coupon, Thứ tự, Trạng thái */}
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 mb-1">
                                                Gắn mã giảm giá (tùy chọn)
                                            </label>
                                            <select
                                                value={bannerForm.data.coupon_id}
                                                onChange={(e) =>
                                                    bannerForm.setData('coupon_id', e.target.value)
                                                }
                                                className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                            >
                                                <option value="">-- Không gắn coupon --</option>
                                                {coupons.map((c) => (
                                                    <option key={c.id} value={c.id}>
                                                        {c.code}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold text-slate-700 mb-1">
                                                Thứ tự hiển thị
                                            </label>
                                            <input
                                                type="number"
                                                min="0"
                                                max="999"
                                                value={bannerForm.data.sort_order}
                                                onChange={(e) =>
                                                    bannerForm.setData('sort_order', e.target.value)
                                                }
                                                className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                            />
                                        </div>

                                        <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                checked={Boolean(bannerForm.data.is_active)}
                                                onChange={(e) =>
                                                    bannerForm.setData('is_active', e.target.checked)
                                                }
                                                className="rounded border-slate-300 text-zen-cyan focus:ring-zen-cyan"
                                            />
                                            <span className="text-xs font-bold text-zen-navy">
                                                Hiển thị trên Trang chủ
                                            </span>
                                        </label>
                                    </div>
                                </div>

                                {/* Cột phải: Khung xem trước (Live Preview) + Nút lưu */}
                                <div className="lg:col-span-5 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-bold text-slate-700">
                                            Xem trước Banner (Tỷ lệ ngang 1200 × 460)
                                        </span>
                                        {filePreviewUrl && (
                                            <span className="text-[11px] font-semibold text-emerald-600">
                                                Ảnh tải lên từ máy
                                            </span>
                                        )}
                                    </div>

                                    <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shadow-inner">
                                        <div className="aspect-[1200/460] w-full bg-zen-navy flex items-center justify-center overflow-hidden">
                                            {activePreviewSrc ? (
                                                <FallbackImage
                                                    key={activePreviewSrc}
                                                    src={activePreviewSrc}
                                                    alt={bannerForm.data.title || 'Banner preview'}
                                                    className="w-full h-full object-cover"
                                                    fallbackClassName="w-full h-full bg-zen-navy text-slate-300"
                                                    iconClassName="w-8 h-8 text-zen-cyan/60"
                                                    fallbackLabel="Không tải được ảnh xem trước"
                                                />
                                            ) : (
                                                <div className="text-center px-4 space-y-1.5 text-slate-300">
                                                    <ImageIcon className="w-8 h-8 text-zen-cyan/60 mx-auto" />
                                                    <p className="text-xs font-medium">
                                                        Tải ảnh lên hoặc dán URL để xem trước
                                                    </p>
                                                </div>
                                            )}
                                        </div>

                                        <div className="bg-white border-t border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-2 border-b-[3px] border-b-zen-cyan">
                                            <span className="text-xs font-bold text-zen-navy truncate">
                                                {bannerForm.data.title.trim() ||
                                                    'Tiêu đề tab bên dưới banner sẽ hiện tại đây'}
                                            </span>
                                            {bannerForm.data.link_url && (
                                                <span className="text-[11px] text-zen-cyan font-semibold shrink-0 truncate max-w-[160px]">
                                                    {bannerForm.data.link_url}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={bannerForm.processing}
                                        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-bold shadow-sm transition disabled:opacity-60"
                                    >
                                        {editingBanner ? (
                                            <>
                                                <Save className="w-4 h-4" />
                                                <span>
                                                    {bannerForm.processing
                                                        ? 'Đang cập nhật...'
                                                        : 'Lưu cập nhật Banner'}
                                                </span>
                                            </>
                                        ) : (
                                            <>
                                                <Plus className="w-4 h-4" />
                                                <span>
                                                    {bannerForm.processing
                                                        ? 'Đang tải lên...'
                                                        : 'Thêm Banner mới'}
                                                </span>
                                            </>
                                        )}
                                    </button>
                                </div>
                            </div>
                        </form>

                        {/* Danh sách Banner hiện có */}
                        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100 overflow-hidden">
                            {banners.length === 0 ? (
                                <div className="py-12 text-center text-sm text-slate-500">
                                    Chưa có banner nào trên hệ thống.
                                </div>
                            ) : (
                                banners.map((b) => {
                                    const linkValue = b.link_url || b.target_url || '';
                                    const linkedBlog = blogByUrl.get(linkValue);
                                    const isEditingThis = editingBanner?.id === b.id;

                                    return (
                                        <div
                                            key={b.id}
                                            className={`p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition ${
                                                isEditingThis ? 'bg-cyan-50/50' : 'hover:bg-slate-50/60'
                                            }`}
                                        >
                                            <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                                                <FallbackImage
                                                    src={b.image_url}
                                                    alt={b.title}
                                                    className="w-36 sm:w-44 aspect-[1200/460] rounded-xl object-cover border border-slate-200 shrink-0 bg-zen-navy"
                                                    fallbackClassName="w-36 sm:w-44 aspect-[1200/460] rounded-xl border border-slate-200 shrink-0"
                                                    iconClassName="w-5 h-5 text-slate-400"
                                                    fallbackLabel=""
                                                />
                                                <div className="min-w-0 space-y-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <p className="text-sm font-bold text-zen-navy">
                                                            {b.title}
                                                        </p>
                                                        {b.image_url?.startsWith('/storage/banners/') && (
                                                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">
                                                                Ảnh tải lên
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                                                        {linkedBlog ? (
                                                            <Link
                                                                href={linkValue}
                                                                target="_blank"
                                                                className="inline-flex items-center gap-1 font-semibold text-zen-cyan hover:underline"
                                                            >
                                                                <Newspaper className="w-3.5 h-3.5 shrink-0" />
                                                                <span className="truncate max-w-xs">
                                                                    Tin tức: {linkedBlog.title}
                                                                </span>
                                                                <ExternalLink className="w-3 h-3 shrink-0" />
                                                            </Link>
                                                        ) : linkValue ? (
                                                            <span className="inline-flex items-center gap-1 text-slate-600">
                                                                <Link2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                                                <span>Đích: {linkValue}</span>
                                                            </span>
                                                        ) : (
                                                            <span className="text-slate-400">
                                                                Không gắn liên kết
                                                            </span>
                                                        )}

                                                        {b.coupon_code && (
                                                            <span>
                                                                • Coupon:{' '}
                                                                <strong className="text-zen-cyan">
                                                                    {b.coupon_code}
                                                                </strong>
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                                                <label className="text-xs text-slate-500 flex items-center gap-1.5">
                                                    <span>Thứ tự:</span>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        key={`${b.id}-${b.sort_order}`}
                                                        defaultValue={b.sort_order}
                                                        onBlur={(e) => {
                                                            const val = Number(e.target.value);
                                                            if (!Number.isNaN(val) && val !== b.sort_order) {
                                                                router.patch(
                                                                    `/admin/promotions/banners/${b.id}/order`,
                                                                    { sort_order: val },
                                                                    { preserveScroll: true },
                                                                );
                                                            }
                                                        }}
                                                        className="w-16 rounded-lg border-slate-200 text-xs py-1 text-center"
                                                    />
                                                </label>

                                                <button
                                                    type="button"
                                                    onClick={() => startEditBanner(b)}
                                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-zen-cyan text-xs font-semibold text-zen-navy hover:text-zen-cyan transition bg-white"
                                                >
                                                    <Edit3 className="w-3.5 h-3.5" />
                                                    <span>Sửa</span>
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        router.patch(
                                                            `/admin/promotions/banners/${b.id}/toggle`,
                                                            {},
                                                            { preserveScroll: true },
                                                        )
                                                    }
                                                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                                                        b.is_active
                                                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                                            : 'bg-slate-100 border-slate-200 text-slate-500'
                                                    }`}
                                                >
                                                    {b.is_active ? (
                                                        <>
                                                            <Eye className="w-3.5 h-3.5" />
                                                            <span>Đang bật</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <EyeOff className="w-3.5 h-3.5" />
                                                            <span>Đang tắt</span>
                                                        </>
                                                    )}
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteBanner(b)}
                                                    className="p-2 rounded-lg border border-red-100 text-red-500 hover:bg-red-50 transition"
                                                    aria-label="Xóa banner"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                )}
            </div>
        </AdminLayout>
    );
}
