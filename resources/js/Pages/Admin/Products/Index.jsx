import { Head, Link, router } from '@inertiajs/react';
import {
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Edit,
    Eye,
    EyeOff,
    Package,
    Plus,
    Search,
} from 'lucide-react';
import { useState } from 'react';
import StatCard from '@/Components/Admin/StatCard';
import FallbackImage from '@/Components/Client/FallbackImage';
import AdminLayout from '@/Layouts/AdminLayout';
import { formatVnd } from '@/Utils/format';

export default function AdminProductsIndex({
    products,
    categories = [],
    stats = {},
    filters = {},
}) {
    const [search, setSearch] = useState(filters.q ?? '');
    const [categoryId, setCategoryId] = useState(filters.category_id ?? '');

    const handleFilter = (e) => {
        e?.preventDefault();
        const params = {};
        if (search.trim()) params.q = search.trim();
        if (categoryId) params.category_id = categoryId;
        router.get('/admin/products', params, { preserveState: true });
    };

    const handleToggleActive = (product) => {
        router.patch(
            `/admin/products/${product.id}/toggle-active`,
            {},
            { preserveScroll: true },
        );
    };

    const items = products?.data ?? [];
    const links = products?.links ?? [];

    return (
        <AdminLayout title="Sản phẩm">
            <Head title="Quản lý Sản phẩm - Zenshop Admin" />

            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-extrabold text-zen-navy">
                            Quản lý Sản phẩm
                        </h1>
                        <p className="text-sm text-slate-500 mt-0.5">
                            Quản lý danh mục sản phẩm, thông số kỹ thuật JSON và biến thể SKU.
                        </p>
                    </div>

                    <Link
                        href="/admin/products/create"
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-bold shadow-sm transition shrink-0"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Thêm sản phẩm</span>
                    </Link>
                </div>

                {/* 3 thẻ thống kê */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <StatCard
                        title="Tổng sản phẩm"
                        value={stats.total ?? 0}
                        icon={Package}
                        accentClass="bg-cyan-50 text-zen-cyan"
                    />
                    <StatCard
                        title="Đang mở bán"
                        value={stats.active ?? 0}
                        icon={CheckCircle2}
                        accentClass="bg-emerald-50 text-emerald-600"
                    />
                    <StatCard
                        title="Đã ẩn"
                        value={stats.hidden ?? 0}
                        icon={EyeOff}
                        accentClass="bg-slate-100 text-slate-500"
                    />
                </div>

                {/* Thanh tìm kiếm & lọc */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                    <form
                        onSubmit={handleFilter}
                        className="flex flex-col sm:flex-row gap-3"
                    >
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Tìm theo tên sản phẩm hoặc mã SKU..."
                                className="w-full pl-9 pr-3 py-2 rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                            />
                        </div>

                        <select
                            value={categoryId}
                            onChange={(e) => setCategoryId(e.target.value)}
                            className="sm:w-52 rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                        >
                            <option value="">Tất cả danh mục</option>
                            {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                    {cat.name}
                                </option>
                            ))}
                        </select>

                        <button
                            type="submit"
                            className="px-5 py-2 rounded-xl bg-zen-navy hover:bg-zen-navy-light text-white text-sm font-bold transition"
                        >
                            Lọc
                        </button>
                    </form>
                </div>

                {/* Bảng danh sách */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                                    <th className="py-3.5 px-4">SKU chính</th>
                                    <th className="py-3.5 px-4">Sản phẩm</th>
                                    <th className="py-3.5 px-4">Danh mục</th>
                                    <th className="py-3.5 px-4">Giá bán</th>
                                    <th className="py-3.5 px-4">Tồn kho</th>
                                    <th className="py-3.5 px-4">Trạng thái</th>
                                    <th className="py-3.5 px-4 text-right">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {items.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan="7"
                                            className="py-10 text-center text-slate-500"
                                        >
                                            Chưa có sản phẩm phù hợp.
                                        </td>
                                    </tr>
                                ) : (
                                    items.map((p) => {
                                        const hasSale =
                                            p.sale_price !== null &&
                                            p.sale_price > 0 &&
                                            p.sale_price < p.price;
                                        return (
                                            <tr key={p.id} className="hover:bg-slate-50/70">
                                                <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-600 whitespace-nowrap">
                                                    {p.primary_sku}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <div className="flex items-center gap-3 min-w-[220px]">
                                                        <FallbackImage
                                                            src={p.thumbnail}
                                                            alt={p.name}
                                                            className="w-11 h-11 rounded-lg object-contain border border-slate-200 bg-slate-50 p-1 shrink-0"
                                                            fallbackClassName="w-11 h-11 rounded-lg border border-slate-200 shrink-0"
                                                            iconClassName="w-4 h-4 text-slate-400"
                                                            fallbackLabel=""
                                                        />
                                                        <div className="min-w-0">
                                                            <p className="font-bold text-zen-navy truncate max-w-[260px]">
                                                                {p.name}
                                                            </p>
                                                            <p className="text-xs text-slate-400">
                                                                {p.brand_name} • {p.variants_count}{' '}
                                                                biến thể
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                                                    {p.category_name}
                                                </td>
                                                <td className="py-3 px-4 whitespace-nowrap">
                                                    {hasSale ? (
                                                        <div>
                                                            <span className="font-bold text-zen-cyan block">
                                                                {formatVnd(p.sale_price)}
                                                            </span>
                                                            <span className="text-[11px] text-slate-400 line-through">
                                                                {formatVnd(p.price)}
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <span className="font-bold text-zen-navy">
                                                            {formatVnd(p.price)}
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3 px-4 whitespace-nowrap">
                                                    <span
                                                        className={`font-bold ${
                                                            p.total_stock === 0
                                                                ? 'text-red-600'
                                                                : p.total_stock < 10
                                                                ? 'text-amber-600'
                                                                : 'text-emerald-600'
                                                        }`}
                                                    >
                                                        {p.total_stock}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4 whitespace-nowrap">
                                                    <span
                                                        className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                                                            p.is_active
                                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                                : 'bg-slate-100 text-slate-500 border-slate-200'
                                                        }`}
                                                    >
                                                        {p.is_active ? 'Đang mở bán' : 'Đã ẩn'}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-2">
                                                        <Link
                                                            href={`/admin/products/${p.id}/edit`}
                                                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-zen-cyan text-xs font-semibold text-zen-navy hover:text-zen-cyan transition"
                                                        >
                                                            <Edit className="w-3.5 h-3.5" />
                                                            <span>Sửa</span>
                                                        </Link>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleToggleActive(p)}
                                                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
                                                                p.is_active
                                                                    ? 'border-amber-200 text-amber-700 hover:bg-amber-50'
                                                                    : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                                                            }`}
                                                        >
                                                            {p.is_active ? (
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

                {/* Pagination */}
                {products?.last_page > 1 && (
                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                        {links.map((link, idx) => {
                            const content =
                                idx === 0 ? (
                                    <ChevronLeft className="w-4 h-4" />
                                ) : idx === links.length - 1 ? (
                                    <ChevronRight className="w-4 h-4" />
                                ) : (
                                    link.label
                                );
                            if (!link.url) {
                                return (
                                    <span
                                        key={`${idx}-${link.label}`}
                                        className="min-w-[34px] h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-300 text-xs flex items-center justify-center"
                                    >
                                        {content}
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
                                    {content}
                                </Link>
                            );
                        })}
                    </div>
                )}
            </div>
        </AdminLayout>
    );
}
