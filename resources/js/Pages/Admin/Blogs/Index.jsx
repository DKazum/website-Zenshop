import { Head, Link, router } from '@inertiajs/react';
import {
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Edit3,
    ExternalLink,
    Eye,
    EyeOff,
    Newspaper,
    Plus,
    Search,
    Trash2,
    Upload,
    X,
} from 'lucide-react';
import { useState } from 'react';
import StatCard from '@/Components/Admin/StatCard';
import FallbackImage from '@/Components/Client/FallbackImage';
import AdminLayout from '@/Layouts/AdminLayout';

function slugifyText(value) {
    return String(value ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'd')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

function nowDatetimeLocal() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
        d.getHours(),
    )}:${pad(d.getMinutes())}`;
}

export default function AdminBlogsIndex({
    blogs,
    stats = {},
    filters = {},
}) {
    const items = blogs?.data ?? [];
    const links = blogs?.links ?? [];

    const [search, setSearch] = useState(filters.q ?? '');
    const [statusFilter, setStatusFilter] = useState(filters.status ?? 'all');

    const [modalOpen, setModalOpen] = useState(false);
    const [editingBlog, setEditingBlog] = useState(null);
    const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState({});

    const [formData, setFormData] = useState({
        title: '',
        slug: '',
        content: '',
        thumbnail_url: '',
        thumbnail_file: null,
        published_at: '',
        is_active: true,
    });

    const openCreateModal = () => {
        setEditingBlog(null);
        setSlugManuallyEdited(false);
        setErrors({});
        setFormData({
            title: '',
            slug: '',
            content: '',
            thumbnail_url: '',
            thumbnail_file: null,
            published_at: nowDatetimeLocal(),
            is_active: true,
        });
        setModalOpen(true);
    };

    const openEditModal = (post) => {
        setEditingBlog(post);
        setSlugManuallyEdited(true);
        setErrors({});
        setFormData({
            title: post.title ?? '',
            slug: post.slug ?? '',
            content: post.content ?? '',
            thumbnail_url: post.thumbnail ?? '',
            thumbnail_file: null,
            published_at: post.published_at_input || nowDatetimeLocal(),
            is_active: Boolean(post.is_active),
        });
        setModalOpen(true);
    };

    const closeModal = () => {
        if (submitting) {
            return;
        }
        setModalOpen(false);
        setEditingBlog(null);
    };

    const applyFilters = (nextStatus = statusFilter, nextSearch = search) => {
        const params = {};
        if (nextSearch.trim()) {
            params.q = nextSearch.trim();
        }
        if (nextStatus && nextStatus !== 'all') {
            params.status = nextStatus;
        }
        router.get('/admin/blogs', params, { preserveState: true });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (submitting) {
            return;
        }
        setSubmitting(true);
        setErrors({});

        const payload = {
            title: formData.title,
            slug: formData.slug,
            content: formData.content,
            thumbnail_url: formData.thumbnail_url,
            published_at: formData.published_at,
            is_active: formData.is_active ? 1 : 0,
        };

        if (formData.thumbnail_file) {
            payload.thumbnail_file = formData.thumbnail_file;
        }

        if (editingBlog) {
            payload._method = 'put';
            router.post(`/admin/blogs/${editingBlog.id}`, payload, {
                forceFormData: true,
                preserveScroll: true,
                onError: (errs) => setErrors(errs),
                onSuccess: () => setModalOpen(false),
                onFinish: () => setSubmitting(false),
            });
        } else {
            router.post('/admin/blogs', payload, {
                forceFormData: true,
                preserveScroll: true,
                onError: (errs) => setErrors(errs),
                onSuccess: () => setModalOpen(false),
                onFinish: () => setSubmitting(false),
            });
        }
    };

    const handleToggle = (post) => {
        router.patch(
            `/admin/blogs/${post.id}/toggle`,
            {},
            { preserveScroll: true },
        );
    };

    const handleDelete = (post) => {
        if (!window.confirm(`Xác nhận xóa bài viết "${post.title}"?`)) {
            return;
        }
        router.delete(`/admin/blogs/${post.id}`, { preserveScroll: true });
    };

    return (
        <AdminLayout title="Quản lý tin tức" breadcrumb={['Tin tức']}>
            <Head title="Quản lý tin tức - Quản trị Zenshop" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-extrabold text-zen-navy">
                            Quản lý Tin tức công nghệ
                        </h1>
                        <p className="text-sm text-slate-500 mt-0.5">
                            Đăng tải bài viết tư vấn cấu hình PC, đánh giá thiết bị và cẩm nang công nghệ.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-bold shadow-sm transition shrink-0"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Viết bài mới</span>
                    </button>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <StatCard
                        label="Tổng bài viết"
                        value={stats.total ?? 0}
                        icon={Newspaper}
                        tone="navy"
                    />
                    <StatCard
                        label="Đang xuất bản"
                        value={stats.active ?? 0}
                        icon={CheckCircle2}
                        tone="emerald"
                    />
                    <StatCard
                        label="Đang ẩn / Nháp"
                        value={stats.hidden ?? 0}
                        icon={EyeOff}
                        tone="amber"
                    />
                </div>

                {/* Bộ lọc */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col md:flex-row gap-3">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilters(statusFilter, search);
                        }}
                        className="flex-1 flex gap-2"
                    >
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Tìm tiêu đề hoặc slug bài viết..."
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

                    <div className="flex items-center gap-2">
                        {[
                            { key: 'all', label: 'Tất cả' },
                            { key: 'active', label: 'Đang hiện' },
                            { key: 'hidden', label: 'Đang ẩn' },
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => {
                                    setStatusFilter(tab.key);
                                    applyFilters(tab.key, search);
                                }}
                                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                                    statusFilter === tab.key
                                        ? 'bg-zen-cyan text-white'
                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Bảng bài viết */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                                    <th className="py-3.5 px-4">Bài viết</th>
                                    <th className="py-3.5 px-4">Tác giả</th>
                                    <th className="py-3.5 px-4">Ngày xuất bản</th>
                                    <th className="py-3.5 px-4 text-center">Trạng thái</th>
                                    <th className="py-3.5 px-4 text-right">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {items.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className="py-12 text-center text-slate-500"
                                        >
                                            Chưa có bài viết nào.
                                        </td>
                                    </tr>
                                ) : (
                                    items.map((post) => (
                                        <tr
                                            key={post.id}
                                            className="hover:bg-slate-50/80 transition"
                                        >
                                            <td className="py-3.5 px-4">
                                                <div className="flex items-center gap-3.5 max-w-md">
                                                    <FallbackImage
                                                        src={post.thumbnail}
                                                        alt={post.title}
                                                        className="w-16 h-11 rounded-lg object-cover border border-slate-200 bg-slate-100 shrink-0"
                                                        fallbackClassName="w-16 h-11 rounded-lg border border-slate-200 shrink-0"
                                                        iconClassName="w-4 h-4 text-slate-400"
                                                        fallbackLabel=""
                                                    />
                                                    <div className="min-w-0">
                                                        <p className="font-bold text-zen-navy truncate">
                                                            {post.title}
                                                        </p>
                                                        <p className="text-xs text-slate-500 truncate">
                                                            {post.excerpt}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 text-slate-700 font-medium whitespace-nowrap">
                                                {post.author_name}
                                            </td>
                                            <td className="py-3.5 px-4 text-slate-500 text-xs whitespace-nowrap">
                                                {post.published_at_display}
                                            </td>
                                            <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                                <span
                                                    className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                                                        post.is_active
                                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                            : 'bg-slate-100 text-slate-500 border border-slate-200'
                                                    }`}
                                                >
                                                    {post.is_active ? 'Hiển thị' : 'Đang ẩn'}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-1.5">
                                                    {post.is_active && (
                                                        <Link
                                                            href={`/blogs/${post.slug}`}
                                                            title="Xem trên cửa hàng"
                                                            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:border-zen-cyan hover:text-zen-cyan transition"
                                                        >
                                                            <ExternalLink className="w-4 h-4" />
                                                        </Link>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditModal(post)}
                                                        title="Chỉnh sửa"
                                                        className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:border-zen-cyan hover:text-zen-cyan transition"
                                                    >
                                                        <Edit3 className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggle(post)}
                                                        title={
                                                            post.is_active
                                                                ? 'Ẩn bài viết'
                                                                : 'Hiện bài viết'
                                                        }
                                                        className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:border-amber-400 hover:text-amber-600 transition"
                                                    >
                                                        {post.is_active ? (
                                                            <EyeOff className="w-4 h-4" />
                                                        ) : (
                                                            <Eye className="w-4 h-4" />
                                                        )}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(post)}
                                                        title="Xóa bài viết"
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

                    {blogs?.last_page > 1 && (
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

            {/* Modal Tạo / Sửa bài viết */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
                    <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
                        <div className="px-6 py-4 bg-zen-navy text-white flex items-center justify-between">
                            <h2 className="text-base font-extrabold">
                                {editingBlog ? 'Chỉnh sửa bài viết' : 'Đăng bài viết mới'}
                            </h2>
                            <button
                                type="button"
                                onClick={closeModal}
                                className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-zen-navy-light"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form
                            onSubmit={handleSubmit}
                            className="p-6 space-y-4 overflow-y-auto"
                        >
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                    Tiêu đề bài viết *
                                </label>
                                <input
                                    type="text"
                                    value={formData.title}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setFormData((prev) => ({
                                            ...prev,
                                            title: val,
                                            slug: slugManuallyEdited
                                                ? prev.slug
                                                : slugifyText(val),
                                        }));
                                    }}
                                    placeholder="VD: Kinh nghiệm chọn nguồn PSU chuẩn kỹ thuật cho RTX 4060"
                                    required
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 py-2.5 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                                {errors.title && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.title}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                        Đường dẫn Slug *
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.slug}
                                        onChange={(e) => {
                                            setSlugManuallyEdited(true);
                                            setFormData((prev) => ({
                                                ...prev,
                                                slug: e.target.value,
                                            }));
                                        }}
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 py-2 text-sm font-mono focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                    {errors.slug && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {errors.slug}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                        Ngày xuất bản
                                    </label>
                                    <input
                                        type="datetime-local"
                                        value={formData.published_at}
                                        onChange={(e) =>
                                            setFormData((prev) => ({
                                                ...prev,
                                                published_at: e.target.value,
                                            }))
                                        }
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 py-2 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                    {errors.published_at && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {errors.published_at}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* Ảnh đại diện: URL hoặc Upload file */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                        Link ảnh đại diện (URL)
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.thumbnail_url}
                                        onChange={(e) =>
                                            setFormData((prev) => ({
                                                ...prev,
                                                thumbnail_url: e.target.value,
                                            }))
                                        }
                                        placeholder="https://..."
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 py-2 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                        Hoặc tải ảnh lên (tối đa 4MB)
                                    </label>
                                    <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:border-zen-cyan cursor-pointer text-xs text-slate-600">
                                        <Upload className="w-4 h-4 text-zen-cyan shrink-0" />
                                        <span className="truncate">
                                            {formData.thumbnail_file
                                                ? formData.thumbnail_file.name
                                                : 'Chọn tệp ảnh từ máy...'}
                                        </span>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={(e) =>
                                                setFormData((prev) => ({
                                                    ...prev,
                                                    thumbnail_file:
                                                        e.target.files?.[0] ?? null,
                                                }))
                                            }
                                            className="hidden"
                                        />
                                    </label>
                                    {errors.thumbnail_file && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {errors.thumbnail_file}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                    Nội dung bài viết * (hỗ trợ văn bản hoặc HTML cơ bản: &lt;p&gt;, &lt;h2&gt;, &lt;ul&gt;, &lt;strong&gt;)
                                </label>
                                <textarea
                                    rows={8}
                                    value={formData.content}
                                    onChange={(e) =>
                                        setFormData((prev) => ({
                                            ...prev,
                                            content: e.target.value,
                                        }))
                                    }
                                    placeholder="Nhập nội dung bài viết..."
                                    required
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 py-2.5 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                                {errors.content && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.content}
                                    </p>
                                )}
                            </div>

                            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={formData.is_active}
                                    onChange={(e) =>
                                        setFormData((prev) => ({
                                            ...prev,
                                            is_active: e.target.checked,
                                        }))
                                    }
                                    className="rounded border-slate-300 text-zen-cyan focus:ring-zen-cyan"
                                />
                                <span className="text-sm font-semibold text-slate-700">
                                    Xuất bản hiển thị ngay trên trang Tin tức
                                </span>
                            </label>

                            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="px-5 py-2 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-bold transition disabled:opacity-60"
                                >
                                    {submitting
                                        ? 'Đang lưu...'
                                        : editingBlog
                                        ? 'Cập nhật bài viết'
                                        : 'Đăng bài viết'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
