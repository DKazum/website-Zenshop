import { Head, router } from '@inertiajs/react';
import {
    Award,
    CheckCircle2,
    Edit3,
    Eye,
    EyeOff,
    Layers,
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

export default function AdminBrandsIndex({
    brands = [],
    stats = {},
    filters = {},
}) {
    const [search, setSearch] = useState(filters.q ?? '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingBrand, setEditingBrand] = useState(null);
    const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState({});

    const [formData, setFormData] = useState({
        name: '',
        slug: '',
        logo_url: '',
        logo_file: null,
        is_active: true,
    });

    const openCreateModal = () => {
        setEditingBrand(null);
        setSlugManuallyEdited(false);
        setErrors({});
        setFormData({
            name: '',
            slug: '',
            logo_url: '',
            logo_file: null,
            is_active: true,
        });
        setModalOpen(true);
    };

    const openEditModal = (brand) => {
        setEditingBrand(brand);
        setSlugManuallyEdited(true);
        setErrors({});
        setFormData({
            name: brand.name ?? '',
            slug: brand.slug ?? '',
            logo_url: brand.logo_url ?? '',
            logo_file: null,
            is_active: Boolean(brand.is_active),
        });
        setModalOpen(true);
    };

    const closeModal = () => {
        if (submitting) {
            return;
        }
        setModalOpen(false);
        setEditingBrand(null);
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        const q = search.trim();
        router.get('/admin/brands', q ? { q } : {}, { preserveState: true });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (submitting) {
            return;
        }
        setSubmitting(true);
        setErrors({});

        const payload = {
            name: formData.name,
            slug: formData.slug,
            logo_url: formData.logo_url,
            is_active: formData.is_active ? 1 : 0,
        };

        if (formData.logo_file) {
            payload.logo_file = formData.logo_file;
        }

        if (editingBrand) {
            payload._method = 'put';
            router.post(`/admin/brands/${editingBrand.id}`, payload, {
                forceFormData: true,
                preserveScroll: true,
                onError: (errs) => setErrors(errs),
                onSuccess: () => setModalOpen(false),
                onFinish: () => setSubmitting(false),
            });
        } else {
            router.post('/admin/brands', payload, {
                forceFormData: true,
                preserveScroll: true,
                onError: (errs) => setErrors(errs),
                onSuccess: () => setModalOpen(false),
                onFinish: () => setSubmitting(false),
            });
        }
    };

    const handleToggle = (brand) => {
        router.patch(
            `/admin/brands/${brand.id}/toggle`,
            {},
            { preserveScroll: true },
        );
    };

    const handleDelete = (brand) => {
        if (brand.products_count > 0) {
            alert(
                `Không thể xóa thương hiệu "${brand.name}" vì đang có ${brand.products_count} sản phẩm thuộc thương hiệu này.`,
            );
            return;
        }

        if (!window.confirm(`Xác nhận xóa thương hiệu "${brand.name}"?`)) {
            return;
        }

        router.delete(`/admin/brands/${brand.id}`, { preserveScroll: true });
    };

    return (
        <AdminLayout title="Quản lý thương hiệu" breadcrumb={['Thương hiệu']}>
            <Head title="Quản lý thương hiệu - Zenshop Admin" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-extrabold text-zen-navy">
                            Quản lý Thương hiệu
                        </h1>
                        <p className="text-sm text-slate-500 mt-0.5">
                            Quản lý danh sách hãng sản xuất thiết bị công nghệ và linh kiện PC chính hãng.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-bold shadow-sm transition shrink-0"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Thêm thương hiệu</span>
                    </button>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <StatCard
                        label="Tổng thương hiệu"
                        value={stats.total ?? brands.length}
                        icon={Award}
                        tone="navy"
                    />
                    <StatCard
                        label="Đang hiển thị"
                        value={stats.active ?? 0}
                        icon={CheckCircle2}
                        tone="emerald"
                    />
                    <StatCard
                        label="Đang ẩn"
                        value={stats.hidden ?? 0}
                        icon={EyeOff}
                        tone="amber"
                    />
                </div>

                {/* Search */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                    <form
                        onSubmit={handleSearchSubmit}
                        className="flex flex-col sm:flex-row gap-3"
                    >
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Tìm theo tên thương hiệu hoặc slug..."
                                className="w-full pl-10 rounded-xl border-slate-200 bg-slate-50 py-2 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                            />
                        </div>
                        <button
                            type="submit"
                            className="px-5 py-2 rounded-xl bg-zen-navy hover:bg-zen-navy-light text-white text-sm font-semibold transition"
                        >
                            Tìm kiếm
                        </button>
                        {filters.q && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch('');
                                    router.get('/admin/brands');
                                }}
                                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:border-zen-cyan text-sm font-semibold transition"
                            >
                                Xóa lọc
                            </button>
                        )}
                    </form>
                </div>

                {/* Table */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                                    <th className="py-3.5 px-4">Thương hiệu</th>
                                    <th className="py-3.5 px-4">Slug</th>
                                    <th className="py-3.5 px-4 text-center">Sản phẩm</th>
                                    <th className="py-3.5 px-4 text-center">Trạng thái</th>
                                    <th className="py-3.5 px-4 text-right">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {brands.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className="py-12 text-center text-slate-500"
                                        >
                                            Chưa có thương hiệu nào phù hợp.
                                        </td>
                                    </tr>
                                ) : (
                                    brands.map((brand) => (
                                        <tr
                                            key={brand.id}
                                            className="hover:bg-slate-50/80 transition"
                                        >
                                            <td className="py-3.5 px-4">
                                                <div className="flex items-center gap-3">
                                                    {brand.logo_url ? (
                                                        <FallbackImage
                                                            src={brand.logo_url}
                                                            alt={brand.name}
                                                            className="w-10 h-10 rounded-lg object-contain border border-slate-200 bg-white p-1 shrink-0"
                                                            fallbackClassName="w-10 h-10 rounded-lg border border-slate-200 shrink-0"
                                                            iconClassName="w-4 h-4 text-slate-400"
                                                            fallbackLabel=""
                                                        />
                                                    ) : (
                                                        <span className="w-10 h-10 rounded-lg bg-zen-navy text-zen-cyan font-extrabold text-xs flex items-center justify-center shrink-0">
                                                            {brand.name.slice(0, 2).toUpperCase()}
                                                        </span>
                                                    )}
                                                    <span className="font-bold text-zen-navy">
                                                        {brand.name}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                                                {brand.slug}
                                            </td>
                                            <td className="py-3.5 px-4 text-center">
                                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-zen-navy text-xs font-bold">
                                                    <Layers className="w-3 h-3 text-zen-cyan" />
                                                    {brand.products_count}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-center">
                                                <span
                                                    className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                                                        brand.is_active
                                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                            : 'bg-slate-100 text-slate-500 border border-slate-200'
                                                    }`}
                                                >
                                                    {brand.is_active ? 'Hoạt động' : 'Đang ẩn'}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditModal(brand)}
                                                        title="Chỉnh sửa"
                                                        className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:border-zen-cyan hover:text-zen-cyan transition"
                                                    >
                                                        <Edit3 className="w-4 h-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggle(brand)}
                                                        title={
                                                            brand.is_active
                                                                ? 'Ẩn thương hiệu'
                                                                : 'Hiện thương hiệu'
                                                        }
                                                        className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:border-amber-400 hover:text-amber-600 transition"
                                                    >
                                                        {brand.is_active ? (
                                                            <EyeOff className="w-4 h-4" />
                                                        ) : (
                                                            <Eye className="w-4 h-4" />
                                                        )}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(brand)}
                                                        title={
                                                            brand.products_count > 0
                                                                ? 'Đang có sản phẩm, không thể xóa'
                                                                : 'Xóa thương hiệu'
                                                        }
                                                        className={`p-2 rounded-lg border transition ${
                                                            brand.products_count > 0
                                                                ? 'border-slate-100 text-slate-300 cursor-not-allowed'
                                                                : 'border-slate-200 text-slate-600 hover:border-red-300 hover:text-red-600 hover:bg-red-50'
                                                        }`}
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
                </div>
            </div>

            {/* Modal Tạo / Sửa Thương hiệu */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
                    <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
                        <div className="px-6 py-4 bg-zen-navy text-white flex items-center justify-between">
                            <h2 className="text-base font-extrabold">
                                {editingBrand
                                    ? `Chỉnh sửa thương hiệu: ${editingBrand.name}`
                                    : 'Thêm thương hiệu mới'}
                            </h2>
                            <button
                                type="button"
                                onClick={closeModal}
                                className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-zen-navy-light"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                        Tên thương hiệu *
                                    </label>
                                    <input
                                        type="text"
                                        value={formData.name}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            setFormData((prev) => ({
                                                ...prev,
                                                name: val,
                                                slug: slugManuallyEdited
                                                    ? prev.slug
                                                    : slugifyText(val),
                                            }));
                                        }}
                                        placeholder="VD: Logitech"
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 py-2 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                    {errors.name && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {errors.name}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                        Slug URL *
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
                                        placeholder="logitech"
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 py-2 text-sm font-mono focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                    {errors.slug && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {errors.slug}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                    Link Logo (URL)
                                </label>
                                <input
                                    type="text"
                                    value={formData.logo_url}
                                    onChange={(e) =>
                                        setFormData((prev) => ({
                                            ...prev,
                                            logo_url: e.target.value,
                                        }))
                                    }
                                    placeholder="https://..."
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 py-2 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                    Hoặc tải tệp Logo lên (tối đa 4MB)
                                </label>
                                <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:border-zen-cyan cursor-pointer text-xs text-slate-600">
                                    <Upload className="w-4 h-4 text-zen-cyan shrink-0" />
                                    <span className="truncate">
                                        {formData.logo_file
                                            ? formData.logo_file.name
                                            : 'Chọn tệp ảnh logo...'}
                                    </span>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) =>
                                            setFormData((prev) => ({
                                                ...prev,
                                                logo_file:
                                                    e.target.files?.[0] ?? null,
                                            }))
                                        }
                                        className="hidden"
                                    />
                                </label>
                                {errors.logo_file && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.logo_file}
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
                                    Kích hoạt hiển thị thương hiệu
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
                                        : editingBrand
                                        ? 'Cập nhật'
                                        : 'Thêm thương hiệu'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
