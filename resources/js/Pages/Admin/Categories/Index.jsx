import { Head, router, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    Code2,
    Edit3,
    Eye,
    EyeOff,
    FolderTree,
    Layers,
    Plus,
    Search,
    Trash2,
    X,
} from 'lucide-react';
import { useState } from 'react';
import StatCard from '@/Components/Admin/StatCard';
import AdminLayout from '@/Layouts/AdminLayout';

const SAMPLE_SCHEMA_JSON = JSON.stringify(
    [
        { key: 'socket', label: 'Socket', type: 'text' },
        { key: 'tdp', label: 'TDP (W)', type: 'number' },
    ],
    null,
    2,
);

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

export default function AdminCategoriesIndex({
    categories = [],
    stats = {},
    filters = {},
}) {
    const [search, setSearch] = useState(filters.q ?? '');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState(null);
    const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
    const [clientJsonError, setClientJsonError] = useState('');

    const form = useForm({
        name: '',
        slug: '',
        description: '',
        attribute_schema_json: '',
        is_active: true,
    });

    const openCreateModal = () => {
        setEditingCategory(null);
        setSlugManuallyEdited(false);
        setClientJsonError('');
        form.clearErrors();
        form.setData({
            name: '',
            slug: '',
            description: '',
            attribute_schema_json: '',
            is_active: true,
        });
        setModalOpen(true);
    };

    const openEditModal = (cat) => {
        setEditingCategory(cat);
        setSlugManuallyEdited(true);
        setClientJsonError('');
        form.clearErrors();
        form.setData({
            name: cat.name ?? '',
            slug: cat.slug ?? '',
            description: cat.description ?? '',
            attribute_schema_json: cat.attribute_schema_json ?? '',
            is_active: Boolean(cat.is_active),
        });
        setModalOpen(true);
    };

    const closeModal = () => {
        if (form.processing) {
            return;
        }
        setModalOpen(false);
        setEditingCategory(null);
    };

    const handleNameChange = (value) => {
        const next = { ...form.data, name: value };
        if (!slugManuallyEdited) {
            next.slug = slugifyText(value);
        }
        form.setData(next);
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        const q = search.trim();
        router.get('/admin/categories', q ? { q } : {}, { preserveState: true });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        setClientJsonError('');

        const rawJson = form.data.attribute_schema_json.trim();
        if (rawJson !== '') {
            try {
                const parsed = JSON.parse(rawJson);
                if (!Array.isArray(parsed)) {
                    setClientJsonError(
                        'attribute_schema phải là một mảng JSON (ví dụ: [{"key":"socket","label":"Socket","type":"text"}]).',
                    );
                    return;
                }
            } catch {
                setClientJsonError(
                    'Cú pháp JSON không hợp lệ. Vui lòng kiểm tra dấu ngoặc và dấu phẩy.',
                );
                return;
            }
        }

        if (editingCategory) {
            form.put(`/admin/categories/${editingCategory.id}`, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post('/admin/categories', {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    };

    const handleToggle = (cat) => {
        router.patch(
            `/admin/categories/${cat.id}/toggle`,
            {},
            { preserveScroll: true },
        );
    };

    const handleDelete = (cat) => {
        if (cat.products_count > 0) {
            alert(
                `Không thể xóa danh mục "${cat.name}" vì đang có ${cat.products_count} sản phẩm thuộc danh mục này.`,
            );
            return;
        }

        if (!window.confirm(`Xác nhận xóa danh mục "${cat.name}"?`)) {
            return;
        }

        router.delete(`/admin/categories/${cat.id}`, {
            preserveScroll: true,
        });
    };

    return (
        <AdminLayout title="Quản lý danh mục" breadcrumb={['Danh mục']}>
            <Head title="Quản lý danh mục - Zenshop Admin" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-extrabold text-zen-navy">
                            Quản lý Danh mục &amp; Schema thông số
                        </h1>
                        <p className="text-sm text-slate-500 mt-0.5">
                            Cấu hình danh mục sản phẩm và lược đồ JSON thông số kỹ thuật động cho bộ lọc &amp; PC Builder.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-bold shadow-sm transition shrink-0"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Thêm danh mục</span>
                    </button>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <StatCard
                        label="Tổng danh mục"
                        value={stats.total ?? categories.length}
                        icon={FolderTree}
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

                {/* Thanh tìm kiếm */}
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
                                placeholder="Tìm theo tên danh mục hoặc slug..."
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
                                    router.get('/admin/categories');
                                }}
                                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:border-zen-cyan text-sm font-semibold transition"
                            >
                                Xóa lọc
                            </button>
                        )}
                    </form>
                </div>

                {/* Bảng danh sách */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                                    <th className="py-3.5 px-4">Tên danh mục</th>
                                    <th className="py-3.5 px-4">Slug</th>
                                    <th className="py-3.5 px-4">Schema JSON</th>
                                    <th className="py-3.5 px-4 text-center">Sản phẩm</th>
                                    <th className="py-3.5 px-4 text-center">Trạng thái</th>
                                    <th className="py-3.5 px-4 text-right">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {categories.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="py-12 text-center text-slate-500"
                                        >
                                            Chưa có danh mục nào phù hợp.
                                        </td>
                                    </tr>
                                ) : (
                                    categories.map((cat) => {
                                        const schemaFields = Array.isArray(cat.attribute_schema)
                                            ? cat.attribute_schema
                                            : [];
                                        return (
                                            <tr
                                                key={cat.id}
                                                className="hover:bg-slate-50/80 transition"
                                            >
                                                <td className="py-3.5 px-4">
                                                    <p className="font-bold text-zen-navy">
                                                        {cat.name}
                                                    </p>
                                                    {cat.description && (
                                                        <p className="text-xs text-slate-500 line-clamp-1 max-w-xs mt-0.5">
                                                            {cat.description}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                                                    {cat.slug}
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    {schemaFields.length > 0 ? (
                                                        <div className="flex flex-wrap gap-1 max-w-xs">
                                                            {schemaFields.slice(0, 4).map((f, i) => (
                                                                <span
                                                                    key={`${f.key || i}`}
                                                                    className="px-2 py-0.5 rounded bg-cyan-50 border border-cyan-100 text-[11px] font-semibold text-zen-cyan"
                                                                >
                                                                    {f.label || f.key}
                                                                </span>
                                                            ))}
                                                            {schemaFields.length > 4 && (
                                                                <span className="px-2 py-0.5 rounded bg-slate-100 text-[11px] font-semibold text-slate-600">
                                                                    +{schemaFields.length - 4}
                                                                </span>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-slate-400">
                                                            Không có schema
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3.5 px-4 text-center">
                                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-zen-navy text-xs font-bold">
                                                        <Layers className="w-3 h-3 text-zen-cyan" />
                                                        {cat.products_count}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4 text-center">
                                                    <span
                                                        className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold ${
                                                            cat.is_active
                                                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                                : 'bg-slate-100 text-slate-500 border border-slate-200'
                                                        }`}
                                                    >
                                                        {cat.is_active ? 'Hoạt động' : 'Đang ẩn'}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditModal(cat)}
                                                            title="Chỉnh sửa"
                                                            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:border-zen-cyan hover:text-zen-cyan transition"
                                                        >
                                                            <Edit3 className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleToggle(cat)}
                                                            title={
                                                                cat.is_active
                                                                    ? 'Ẩn danh mục'
                                                                    : 'Hiện danh mục'
                                                            }
                                                            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:border-amber-400 hover:text-amber-600 transition"
                                                        >
                                                            {cat.is_active ? (
                                                                <EyeOff className="w-4 h-4" />
                                                            ) : (
                                                                <Eye className="w-4 h-4" />
                                                            )}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(cat)}
                                                            title={
                                                                cat.products_count > 0
                                                                    ? 'Đang có sản phẩm, không thể xóa'
                                                                    : 'Xóa danh mục'
                                                            }
                                                            className={`p-2 rounded-lg border transition ${
                                                                cat.products_count > 0
                                                                    ? 'border-slate-100 text-slate-300 cursor-not-allowed'
                                                                    : 'border-slate-200 text-slate-600 hover:border-red-300 hover:text-red-600 hover:bg-red-50'
                                                            }`}
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Modal Tạo / Sửa Danh mục */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
                    <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col">
                        <div className="px-6 py-4 bg-zen-navy text-white flex items-center justify-between">
                            <h2 className="text-base font-extrabold">
                                {editingCategory
                                    ? `Chỉnh sửa danh mục: ${editingCategory.name}`
                                    : 'Thêm danh mục mới'}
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
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                        Tên danh mục *
                                    </label>
                                    <input
                                        type="text"
                                        value={form.data.name}
                                        onChange={(e) => handleNameChange(e.target.value)}
                                        placeholder="VD: Bàn phím cơ"
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 py-2 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                    {form.errors.name && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {form.errors.name}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                        Slug URL *
                                    </label>
                                    <input
                                        type="text"
                                        value={form.data.slug}
                                        onChange={(e) => {
                                            setSlugManuallyEdited(true);
                                            form.setData('slug', e.target.value);
                                        }}
                                        placeholder="ban-phim-co"
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 py-2 text-sm font-mono focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                    {form.errors.slug && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {form.errors.slug}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                    Mô tả ngắn
                                </label>
                                <textarea
                                    rows={2}
                                    value={form.data.description}
                                    onChange={(e) =>
                                        form.setData('description', e.target.value)
                                    }
                                    placeholder="Mô tả danh mục hiển thị..."
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 py-2 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                                {form.errors.description && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {form.errors.description}
                                    </p>
                                )}
                            </div>

                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                                        <Code2 className="w-3.5 h-3.5 text-zen-cyan" />
                                        <span>Cấu hình JSON attribute_schema (tùy chọn)</span>
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setClientJsonError('');
                                            form.setData(
                                                'attribute_schema_json',
                                                SAMPLE_SCHEMA_JSON,
                                            );
                                        }}
                                        className="text-[11px] font-semibold text-zen-cyan hover:underline"
                                    >
                                        Chèn mẫu JSON
                                    </button>
                                </div>
                                <textarea
                                    rows={5}
                                    value={form.data.attribute_schema_json}
                                    onChange={(e) => {
                                        setClientJsonError('');
                                        form.setData(
                                            'attribute_schema_json',
                                            e.target.value,
                                        );
                                    }}
                                    placeholder='[{"key": "switch", "label": "Loại Switch", "type": "text"}]'
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 py-2 text-xs font-mono focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                                {(clientJsonError || form.errors.attribute_schema_json) && (
                                    <p className="mt-1 text-xs text-red-600 font-medium">
                                        {clientJsonError || form.errors.attribute_schema_json}
                                    </p>
                                )}
                            </div>

                            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={form.data.is_active}
                                    onChange={(e) =>
                                        form.setData('is_active', e.target.checked)
                                    }
                                    className="rounded border-slate-300 text-zen-cyan focus:ring-zen-cyan"
                                />
                                <span className="text-sm font-semibold text-slate-700">
                                    Kích hoạt hiển thị danh mục trên cửa hàng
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
                                    disabled={form.processing}
                                    className="px-5 py-2 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-bold transition disabled:opacity-60"
                                >
                                    {form.processing
                                        ? 'Đang lưu...'
                                        : editingCategory
                                        ? 'Cập nhật danh mục'
                                        : 'Tạo danh mục'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
