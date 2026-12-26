import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Plus,
    Search,
    ShieldAlert,
    ShieldCheck,
    Wrench,
    X,
} from 'lucide-react';
import { useState } from 'react';
import StatCard from '@/Components/Admin/StatCard';
import AdminLayout from '@/Layouts/AdminLayout';

const STATUS_BADGES = {
    active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    repairing: 'bg-amber-50 text-amber-700 border-amber-200',
    expired: 'bg-red-50 text-red-600 border-red-200',
};

const STATUS_LABELS = {
    active: 'Còn bảo hành',
    repairing: 'Đang sửa chữa',
    expired: 'Hết hạn',
};

export default function AdminWarrantiesIndex({
    warranties,
    stats = {},
    filters = {},
}) {
    const [search, setSearch] = useState(filters.q ?? '');
    const [statusFilter, setStatusFilter] = useState(filters.status ?? 'all');
    const [selectedWarranty, setSelectedWarranty] = useState(null);

    const historyForm = useForm({
        date: new Date().toLocaleDateString('vi-VN'),
        note: '',
        entry_status: 'Đang kiểm tra / sửa chữa',
        warranty_status: 'repairing',
    });

    const handleFilter = (e) => {
        e?.preventDefault();
        const params = {};
        if (search.trim()) params.q = search.trim();
        if (statusFilter && statusFilter !== 'all') params.status = statusFilter;
        router.get('/admin/warranties', params, { preserveState: true });
    };

    const handleStatusChange = (warranty, nextStatus) => {
        router.patch(
            `/admin/warranties/${warranty.id}/status`,
            { status: nextStatus },
            { preserveScroll: true },
        );
    };

    const handleAddHistory = (e) => {
        e.preventDefault();
        if (!selectedWarranty) return;
        historyForm.post(`/admin/warranties/${selectedWarranty.id}/history`, {
            preserveScroll: true,
            onSuccess: () => {
                historyForm.reset('note');
                setSelectedWarranty(null);
            },
        });
    };

    const items = warranties?.data ?? [];
    const links = warranties?.links ?? [];

    return (
        <AdminLayout title="Bảo hành">
            <Head title="Quản lý Bảo hành - Zenshop Admin" />

            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-extrabold text-zen-navy">
                        Quản lý Bảo hành điện tử
                    </h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        Theo dõi phiếu bảo hành theo Serial, cập nhật trạng thái và ghi nhận lịch sử sửa chữa.
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <StatCard
                        title="Tổng phiếu BH"
                        value={stats.total ?? 0}
                        icon={ShieldCheck}
                        accentClass="bg-cyan-50 text-zen-cyan"
                    />
                    <StatCard
                        title="Đang bảo hành"
                        value={stats.active ?? 0}
                        icon={CheckCircle2}
                        accentClass="bg-emerald-50 text-emerald-600"
                    />
                    <StatCard
                        title="Đang sửa chữa"
                        value={stats.repairing ?? 0}
                        icon={Wrench}
                        accentClass="bg-amber-50 text-amber-600"
                    />
                </div>

                {/* Bộ lọc */}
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
                                placeholder="Tìm mã Serial, SĐT khách, mã đơn hoặc tên SP..."
                                className="w-full pl-9 pr-3 py-2 rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                            />
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="sm:w-48 rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                        >
                            <option value="all">Tất cả trạng thái</option>
                            <option value="active">Còn bảo hành</option>
                            <option value="repairing">Đang sửa chữa</option>
                            <option value="expired">Hết hạn</option>
                        </select>

                        <button
                            type="submit"
                            className="px-5 py-2 rounded-xl bg-zen-navy hover:bg-zen-navy-light text-white text-sm font-bold transition"
                        >
                            Lọc
                        </button>
                    </form>
                </div>

                {/* Bảng phiếu bảo hành */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                                    <th className="py-3 px-4">Serial / IMEI</th>
                                    <th className="py-3 px-4">Sản phẩm</th>
                                    <th className="py-3 px-4">SĐT / Đơn hàng</th>
                                    <th className="py-3 px-4">Thời hạn BH</th>
                                    <th className="py-3 px-4">Trạng thái</th>
                                    <th className="py-3 px-4 text-right">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {items.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan="6"
                                            className="py-10 text-center text-slate-500"
                                        >
                                            Chưa có phiếu bảo hành nào.
                                        </td>
                                    </tr>
                                ) : (
                                    items.map((w) => (
                                        <tr key={w.id} className="hover:bg-slate-50/70">
                                            <td className="py-3 px-4 font-mono font-bold text-zen-cyan whitespace-nowrap">
                                                {w.serial_number}
                                            </td>
                                            <td className="py-3 px-4 font-semibold text-zen-navy">
                                                {w.product_name}
                                            </td>
                                            <td className="py-3 px-4 text-xs">
                                                <p className="font-semibold text-slate-800">
                                                    {w.customer_phone}
                                                </p>
                                                <p className="text-slate-400">
                                                    Đơn: {w.order_code}
                                                </p>
                                            </td>
                                            <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                                                {w.activated_at} → {w.expires_at}
                                            </td>
                                            <td className="py-3 px-4 whitespace-nowrap">
                                                <select
                                                    value={w.status}
                                                    onChange={(e) =>
                                                        handleStatusChange(w, e.target.value)
                                                    }
                                                    className={`rounded-full text-xs font-bold border py-1 pl-2.5 pr-7 ${
                                                        STATUS_BADGES[w.status] ??
                                                        'bg-slate-100 border-slate-200'
                                                    }`}
                                                >
                                                    <option value="active">
                                                        {STATUS_LABELS.active}
                                                    </option>
                                                    <option value="repairing">
                                                        {STATUS_LABELS.repairing}
                                                    </option>
                                                    <option value="expired">
                                                        {STATUS_LABELS.expired}
                                                    </option>
                                                </select>
                                            </td>
                                            <td className="py-3 px-4 text-right whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        historyForm.setData({
                                                            date: new Date().toLocaleDateString(
                                                                'vi-VN',
                                                            ),
                                                            note: '',
                                                            entry_status:
                                                                'Đang kiểm tra / sửa chữa',
                                                            warranty_status: w.status,
                                                        });
                                                        setSelectedWarranty(w);
                                                    }}
                                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zen-navy hover:bg-zen-navy-light text-white text-xs font-bold transition"
                                                >
                                                    <Plus className="w-3.5 h-3.5 text-zen-cyan" />
                                                    <span>
                                                        Lịch sử ({w.warranty_history.length})
                                                    </span>
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {warranties?.last_page > 1 && (
                    <div className="flex justify-center gap-1.5">
                        {links.map((link, idx) => {
                            const content =
                                idx === 0 ? (
                                    <ChevronLeft className="w-4 h-4" />
                                ) : idx === links.length - 1 ? (
                                    <ChevronRight className="w-4 h-4" />
                                ) : (
                                    link.label
                                );
                            if (!link.url) return null;
                            return (
                                <Link
                                    key={`${idx}-${link.label}`}
                                    href={link.url}
                                    className={`min-w-[34px] h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center justify-center ${
                                        link.active
                                            ? 'bg-zen-cyan border-zen-cyan text-white'
                                            : 'bg-white border-slate-200 text-slate-700'
                                    }`}
                                >
                                    {content}
                                </Link>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Modal xem & thêm lịch sử sửa chữa */}
            {selectedWarranty && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[88vh] flex flex-col">
                        <div className="px-6 py-4 bg-zen-navy text-white flex items-center justify-between shrink-0">
                            <div>
                                <h3 className="text-base font-bold">
                                    Lịch sử bảo hành — {selectedWarranty.serial_number}
                                </h3>
                                <p className="text-xs text-slate-300">
                                    {selectedWarranty.product_name}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedWarranty(null)}
                                className="p-1 rounded-lg text-slate-300 hover:text-white"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="p-6 space-y-5 overflow-y-auto">
                            {/* Lịch sử hiện có */}
                            <div className="space-y-2">
                                <h4 className="text-xs font-bold uppercase text-slate-500">
                                    Các mốc đã ghi nhận
                                </h4>
                                {selectedWarranty.warranty_history.length === 0 ? (
                                    <p className="text-xs text-slate-400">
                                        Chưa có lịch sử sửa chữa nào.
                                    </p>
                                ) : (
                                    <ul className="space-y-2 max-h-48 overflow-y-auto">
                                        {selectedWarranty.warranty_history.map((h, i) => (
                                            <li
                                                key={i}
                                                className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between gap-3"
                                            >
                                                <div>
                                                    <p className="font-bold text-zen-navy">
                                                        {h.note ?? h.description}
                                                    </p>
                                                    <p className="text-slate-400 mt-0.5">
                                                        Ngày: {h.date}
                                                    </p>
                                                </div>
                                                <span className="font-semibold text-zen-cyan shrink-0">
                                                    {h.status}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>

                            {/* Form thêm dòng mới */}
                            <form
                                onSubmit={handleAddHistory}
                                className="pt-4 border-t border-slate-100 space-y-3"
                            >
                                <h4 className="text-sm font-extrabold text-zen-navy">
                                    Thêm nhật ký bảo hành / sửa chữa mới
                                </h4>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                                            Ngày xử lý
                                        </label>
                                        <input
                                            type="text"
                                            value={historyForm.data.date}
                                            onChange={(e) =>
                                                historyForm.setData('date', e.target.value)
                                            }
                                            className="w-full rounded-xl border-slate-200 bg-slate-50 text-xs py-2"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                                            Trạng thái xử lý *
                                        </label>
                                        <input
                                            type="text"
                                            value={historyForm.data.entry_status}
                                            onChange={(e) =>
                                                historyForm.setData('entry_status', e.target.value)
                                            }
                                            required
                                            className="w-full rounded-xl border-slate-200 bg-slate-50 text-xs py-2"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Nội dung tiếp nhận / linh kiện thay thế *
                                    </label>
                                    <textarea
                                        rows="2"
                                        value={historyForm.data.note}
                                        onChange={(e) =>
                                            historyForm.setData('note', e.target.value)
                                        }
                                        placeholder="VD: Tiếp nhận vệ sinh keo tản nhiệt / thay quạt tản..."
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm"
                                    />
                                    {historyForm.errors.note && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {historyForm.errors.note}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Cập nhật trạng thái phiếu BH
                                    </label>
                                    <select
                                        value={historyForm.data.warranty_status}
                                        onChange={(e) =>
                                            historyForm.setData('warranty_status', e.target.value)
                                        }
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 text-xs py-2"
                                    >
                                        <option value="active">Còn bảo hành</option>
                                        <option value="repairing">Đang sửa chữa</option>
                                        <option value="expired">Hết hạn</option>
                                    </select>
                                </div>

                                <div className="flex justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedWarranty(null)}
                                        className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
                                    >
                                        Đóng
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={historyForm.processing}
                                        className="px-5 py-2 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-xs font-bold transition"
                                    >
                                        {historyForm.processing ? 'Đang lưu...' : 'Lưu nhật ký'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
