import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    Barcode,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    Eye,
    PackageCheck,
    Search,
    ShoppingBag,
    X,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';
import StatCard from '@/Components/Admin/StatCard';
import AdminLayout from '@/Layouts/AdminLayout';
import { formatPaymentMethodLabel, formatVnd } from '@/Utils/format';

const STATUS_OPTIONS = [
    { key: 'all', label: 'Tất cả' },
    { key: 'pending', label: 'Chờ duyệt' },
    { key: 'confirmed', label: 'Chờ xuất kho' },
    { key: 'completed', label: 'Đã nhận / Hoàn tất' },
    { key: 'cancelled', label: 'Đã hủy' },
];

const STATUS_BADGES = {
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    confirmed: 'bg-cyan-50 text-zen-cyan border-cyan-200',
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    cancelled: 'bg-red-50 text-red-600 border-red-200',
};

const STATUS_LABELS = {
    pending: 'Chờ duyệt',
    confirmed: 'Chờ khách nhận / Xuất kho',
    completed: 'Đã nhận tại cửa hàng',
    cancelled: 'Đã hủy',
};

export default function AdminOrdersIndex({ orders, stats = {}, filters = {} }) {
    const { auth } = usePage().props;
    const canDispatch = ['admin', 'warehouse'].includes(auth?.user?.role);

    const [search, setSearch] = useState(filters.q ?? '');
    const [statusFilter, setStatusFilter] = useState(filters.status ?? 'all');
    const [detailOrder, setDetailOrder] = useState(null);
    const [cancellingOrder, setCancellingOrder] = useState(null);

    const cancelForm = useForm({
        cancel_reason: '',
    });

    const handleFilter = (e) => {
        e?.preventDefault();
        const params = {};
        if (search.trim()) params.q = search.trim();
        if (statusFilter && statusFilter !== 'all') params.status = statusFilter;
        router.get('/admin/orders', params, { preserveState: true });
    };

    const handleApprove = (order) => {
        router.post(
            `/admin/orders/${order.id}/approve`,
            {},
            { preserveScroll: true },
        );
    };

    const handleCancelSubmit = (e) => {
        e.preventDefault();
        if (!cancellingOrder) return;
        cancelForm.post(`/admin/orders/${cancellingOrder.id}/cancel`, {
            preserveScroll: true,
            onSuccess: () => {
                setCancellingOrder(null);
                cancelForm.reset();
            },
        });
    };

    const items = orders?.data ?? [];
    const links = orders?.links ?? [];

    return (
        <AdminLayout title="Đơn hàng">
            <Head title="Quản lý Đơn hàng - Zenshop Admin" />

            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-extrabold text-zen-navy">
                        Quản lý Đơn hàng
                    </h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        Duyệt đơn hàng mới, theo dõi thanh toán và hủy đơn hoàn tồn kho.
                    </p>
                </div>

                {/* 3 thẻ thống kê */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <StatCard
                        title="Tổng đơn hàng"
                        value={stats.total ?? 0}
                        icon={ShoppingBag}
                        accentClass="bg-cyan-50 text-zen-cyan"
                    />
                    <StatCard
                        title="Chờ duyệt"
                        value={stats.pending ?? 0}
                        icon={Clock}
                        accentClass="bg-amber-50 text-amber-600"
                    />
                    <StatCard
                        title="Chờ xuất kho"
                        value={stats.confirmed ?? 0}
                        icon={PackageCheck}
                        accentClass="bg-indigo-50 text-indigo-600"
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
                                placeholder="Tìm mã đơn hàng, tên hoặc SĐT khách..."
                                className="w-full pl-9 pr-3 py-2 rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                            />
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="sm:w-52 rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                        >
                            {STATUS_OPTIONS.map((opt) => (
                                <option key={opt.key} value={opt.key}>
                                    {opt.label}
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

                {/* Bảng đơn hàng */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                                    <th className="py-3.5 px-4">Mã ĐH</th>
                                    <th className="py-3.5 px-4">Khách hàng</th>
                                    <th className="py-3.5 px-4">Thanh toán</th>
                                    <th className="py-3.5 px-4">Tổng tiền</th>
                                    <th className="py-3.5 px-4">Trạng thái</th>
                                    <th className="py-3.5 px-4 text-right">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {items.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan="6"
                                            className="py-10 text-center text-slate-500"
                                        >
                                            Không tìm thấy đơn hàng nào.
                                        </td>
                                    </tr>
                                ) : (
                                    items.map((order) => (
                                        <tr key={order.id} className="hover:bg-slate-50/70">
                                            <td className="py-3 px-4 whitespace-nowrap">
                                                <p className="font-bold text-zen-navy">
                                                    {order.order_code}
                                                </p>
                                                <p className="text-[11px] text-slate-400">
                                                    {order.created_at}
                                                </p>
                                            </td>
                                            <td className="py-3 px-4">
                                                <p className="font-semibold text-slate-800">
                                                    {order.receiver_name}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    {order.receiver_phone}
                                                </p>
                                            </td>
                                            <td className="py-3 px-4">
                                                <span className="block text-xs font-bold text-zen-navy">
                                                    {formatPaymentMethodLabel(order.payment_method)}
                                                </span>
                                                <span
                                                    className={`block text-[11px] font-semibold ${
                                                        order.payment_status === 'paid'
                                                            ? 'text-emerald-600'
                                                            : 'text-amber-600'
                                                    }`}
                                                >
                                                    {order.payment_status === 'paid'
                                                        ? 'Đã thanh toán'
                                                        : 'Chưa thanh toán'}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 font-bold text-zen-cyan whitespace-nowrap">
                                                {formatVnd(order.total_amount)}
                                            </td>
                                            <td className="py-3 px-4 whitespace-nowrap">
                                                <span
                                                    className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                                                        STATUS_BADGES[order.status] ??
                                                        'bg-slate-100 text-slate-600 border-slate-200'
                                                    }`}
                                                >
                                                    {STATUS_LABELS[order.status] ?? order.status}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => setDetailOrder(order)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:border-zen-cyan hover:text-zen-cyan"
                                                    >
                                                        <Eye className="w-3.5 h-3.5" />
                                                        <span>Chi tiết</span>
                                                    </button>

                                                    {order.status === 'pending' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleApprove(order)}
                                                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition"
                                                        >
                                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                                            <span>Duyệt đơn</span>
                                                        </button>
                                                    )}

                                                    {['pending', 'confirmed'].includes(
                                                        order.status,
                                                    ) && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                cancelForm.reset();
                                                                cancelForm.clearErrors();
                                                                setCancellingOrder(order);
                                                            }}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold"
                                                        >
                                                            <XCircle className="w-3.5 h-3.5" />
                                                            <span>Hủy</span>
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {orders?.last_page > 1 && (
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

            {/* Modal Chi tiết đơn hàng */}
            {detailOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
                        <div className="px-6 py-4 bg-zen-navy text-white flex items-center justify-between">
                            <h3 className="text-base font-bold">
                                Chi tiết đơn {detailOrder.order_code}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setDetailOrder(null)}
                                className="p-1 rounded-lg text-slate-300 hover:text-white"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="p-6 space-y-4 text-sm">
                            <div className="space-y-1 text-slate-600">
                                <p>
                                    <strong>Người nhận:</strong> {detailOrder.receiver_name} •{' '}
                                    {detailOrder.receiver_phone}
                                </p>
                                <p>
                                    <strong>Email:</strong> {detailOrder.receiver_email}
                                </p>
                                <p>
                                    <strong>Phương thức thanh toán:</strong>{' '}
                                    {formatPaymentMethodLabel(detailOrder.payment_method)} (
                                    {detailOrder.payment_status === 'paid'
                                        ? 'Đã thanh toán'
                                        : 'Chưa thanh toán'}
                                    )
                                </p>
                                {detailOrder.sepay_trans_id && (
                                    <p className="text-xs text-slate-500">
                                        <strong>Mã GD SePay:</strong> {detailOrder.sepay_trans_id}
                                        {detailOrder.paid_at ? ` • Lúc: ${detailOrder.paid_at}` : ''}
                                    </p>
                                )}
                                {detailOrder.note && (
                                    <p className="text-xs whitespace-pre-line bg-slate-50 p-3 rounded-lg border border-slate-100 mt-2">
                                        {detailOrder.note}
                                    </p>
                                )}
                                {detailOrder.cancel_reason && (
                                    <p className="text-xs text-red-600 bg-red-50 p-3 rounded-lg border border-red-100 mt-2">
                                        <strong>Lý do hủy:</strong> {detailOrder.cancel_reason}
                                    </p>
                                )}
                            </div>

                            <ul className="divide-y divide-slate-100 border-y border-slate-100">
                                {detailOrder.items.map((item) => (
                                    <li
                                        key={item.id}
                                        className="py-2.5 flex justify-between gap-3"
                                    >
                                        <span>
                                            {item.product_name} × {item.quantity}
                                        </span>
                                        <span className="font-bold text-zen-navy">
                                            {formatVnd(item.subtotal)}
                                        </span>
                                    </li>
                                ))}
                            </ul>

                            <div className="flex justify-between items-center font-bold">
                                <span>Tổng thanh toán:</span>
                                <span className="text-lg text-zen-cyan">
                                    {formatVnd(detailOrder.total_amount)}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Hủy đơn bắt buộc lý do */}
            {cancellingOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
                        <div className="px-6 py-4 bg-red-600 text-white flex items-center justify-between">
                            <h3 className="text-base font-bold">
                                Hủy đơn hàng {cancellingOrder.order_code}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setCancellingOrder(null)}
                                className="p-1 rounded-lg text-red-100 hover:text-white"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={handleCancelSubmit} className="p-6 space-y-4">
                            <p className="text-xs text-slate-500">
                                Hệ thống sẽ tự động hoàn lại số lượng tồn kho cho các biến thể và giảm lượt dùng coupon (nếu có).
                            </p>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                                    Lý do hủy đơn *
                                </label>
                                <textarea
                                    rows="3"
                                    value={cancelForm.data.cancel_reason}
                                    onChange={(e) =>
                                        cancelForm.setData('cancel_reason', e.target.value)
                                    }
                                    placeholder="Nhập lý do hủy đơn..."
                                    required
                                    className="w-full rounded-xl border-slate-200 text-sm focus:border-red-500 focus:ring-red-500"
                                />
                                {cancelForm.errors.cancel_reason && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {cancelForm.errors.cancel_reason}
                                    </p>
                                )}
                            </div>

                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setCancellingOrder(null)}
                                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
                                >
                                    Đóng
                                </button>
                                <button
                                    type="submit"
                                    disabled={cancelForm.processing}
                                    className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition disabled:opacity-60"
                                >
                                    {cancelForm.processing ? 'Đang hủy...' : 'Xác nhận hủy đơn'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
