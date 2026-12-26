import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    Barcode,
    CheckCircle2,
    Clock,
    CreditCard,
    DollarSign,
    PackageCheck,
    XCircle,
} from 'lucide-react';
import StatCard from '@/Components/Admin/StatCard';
import AdminLayout from '@/Layouts/AdminLayout';
import { formatVnd } from '@/Utils/format';

export default function AdminDashboard({
    stats = {},
    chartDays = [],
    queueCounts = {},
    confirmedOrders = [],
}) {
    const { auth } = usePage().props;
    const userRole = auth?.user?.role;
    const canDispatch = ['admin', 'warehouse'].includes(userRole);

    const maxRevenue = Math.max(
        1,
        ...chartDays.map((d) => Number(d.revenue ?? 0)),
    );

    const queueItems = [
        {
            label: 'Chờ duyệt',
            count: queueCounts.pending ?? 0,
            icon: Clock,
            color: 'text-amber-600 bg-amber-50',
        },
        {
            label: 'Chờ khách nhận / Xuất kho',
            count: queueCounts.confirmed ?? 0,
            icon: PackageCheck,
            color: 'text-zen-cyan bg-cyan-50',
        },
        {
            label: 'Đã nhận / Hoàn tất',
            count: queueCounts.completed ?? 0,
            icon: CheckCircle2,
            color: 'text-emerald-600 bg-emerald-50',
        },
        {
            label: 'Đã hủy',
            count: queueCounts.cancelled ?? 0,
            icon: XCircle,
            color: 'text-red-600 bg-red-50',
        },
    ];

    return (
        <AdminLayout title="Tổng quan">
            <Head title="Tổng quan Quản trị - Zenshop" />

            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-extrabold text-zen-navy">
                        Tổng quan vận hành
                    </h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        Theo dõi doanh thu, tình trạng tồn kho và hàng đợi xuất kho.
                    </p>
                </div>

                {/* 4 KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <StatCard
                        title="Doanh thu"
                        value={formatVnd(stats.revenue ?? 0)}
                        subtitle="Đơn đã thanh toán / hoàn tất"
                        icon={DollarSign}
                        accentClass="bg-cyan-50 text-zen-cyan"
                    />
                    <StatCard
                        title="Đơn thanh toán"
                        value={stats.paid_orders ?? 0}
                        subtitle="Đơn hàng đã thu tiền"
                        icon={CreditCard}
                        accentClass="bg-emerald-50 text-emerald-600"
                    />
                    <StatCard
                        title="Chờ xuất kho"
                        value={stats.pending_dispatch ?? 0}
                        subtitle="Đơn đã duyệt chờ quét Serial"
                        icon={Barcode}
                        accentClass="bg-indigo-50 text-indigo-600"
                    />
                    <StatCard
                        title="Sắp hết hàng"
                        value={stats.low_stock ?? 0}
                        subtitle="Biến thể tồn kho < 10"
                        icon={AlertTriangle}
                        accentClass="bg-amber-50 text-amber-600"
                    />
                </div>

                {/* Biểu đồ doanh thu 7 ngày + Hàng đợi vận hành */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Biểu đồ 7 ngày */}
                    <section className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-base font-extrabold text-zen-navy">
                                    Doanh thu 7 ngày gần nhất
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Tổng giá trị đơn hàng đã thanh toán / hoàn tất theo ngày
                                </p>
                            </div>
                        </div>

                        <div className="h-56 flex items-end justify-between gap-3 pt-6 pb-2 border-b border-slate-100">
                            {chartDays.map((day) => {
                                const rev = Number(day.revenue ?? 0);
                                const pct = rev > 0 ? Math.max(8, Math.round((rev / maxRevenue) * 100)) : 4;
                                return (
                                    <div
                                        key={day.date_key}
                                        className="flex-1 flex flex-col items-center gap-2 h-full justify-end group"
                                    >
                                        <span className="text-[10px] font-bold text-slate-500 opacity-0 group-hover:opacity-100 transition truncate max-w-full">
                                            {formatVnd(rev)}
                                        </span>
                                        <div className="w-full max-w-[44px] h-40 flex items-end justify-center bg-slate-50 rounded-t-lg overflow-hidden">
                                            <div
                                                className={`w-full rounded-t-lg transition-all duration-500 ${
                                                    rev > 0
                                                        ? 'bg-zen-cyan group-hover:bg-zen-cyan-hover'
                                                        : 'bg-slate-200'
                                                }`}
                                                style={{ height: `${pct}%` }}
                                                title={`${day.label}: ${formatVnd(rev)}`}
                                            />
                                        </div>
                                        <span className="text-xs font-semibold text-slate-600">
                                            {day.label}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </section>

                    {/* Hàng đợi vận hành */}
                    <section className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                        <h2 className="text-base font-extrabold text-zen-navy pb-3 border-b border-slate-100">
                            Hàng đợi vận hành
                        </h2>

                        <div className="space-y-3">
                            {queueItems.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <div
                                        key={item.label}
                                        className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
                                    >
                                        <div className="flex items-center gap-3">
                                            <span
                                                className={`w-9 h-9 rounded-lg flex items-center justify-center ${item.color}`}
                                            >
                                                <Icon className="w-4 h-4" />
                                            </span>
                                            <span className="text-sm font-semibold text-zen-navy">
                                                {item.label}
                                            </span>
                                        </div>
                                        <span className="text-lg font-extrabold text-zen-navy">
                                            {item.count}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                </div>

                {/* Bảng Đơn đã duyệt - Chờ xuất kho */}
                <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-extrabold text-zen-navy">
                                Đơn đã duyệt - Chờ xuất kho (Giám sát)
                            </h2>
                            <p className="text-xs text-slate-500">
                                Danh sách báo cáo các đơn hàng đã được bộ phận Bán hàng &amp; CSKH xác nhận và đang chờ bộ phận Kho quét mã Serial/IMEI
                            </p>
                        </div>
                    </div>

                    {confirmedOrders.length === 0 ? (
                        <div className="py-10 text-center text-sm text-slate-500">
                            Hiện không có đơn hàng nào đang chờ xuất kho.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-sm">
                                <thead>
                                    <tr className="border-b border-slate-200 text-xs font-bold uppercase text-slate-500">
                                        <th className="py-3 pr-4">Mã đơn</th>
                                        <th className="py-3 px-4">Khách hàng</th>
                                        <th className="py-3 px-4">SL máy</th>
                                        <th className="py-3 px-4">Tổng tiền</th>
                                        <th className="py-3 px-4">Ngày đặt</th>
                                        <th className="py-3 pl-4 text-right">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {confirmedOrders.map((order) => (
                                        <tr key={order.id} className="hover:bg-slate-50/70">
                                            <td className="py-3 pr-4 font-bold text-zen-navy whitespace-nowrap">
                                                {order.order_code}
                                            </td>
                                            <td className="py-3 px-4">
                                                <p className="font-semibold text-slate-800">
                                                    {order.receiver_name}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    {order.receiver_phone}
                                                </p>
                                            </td>
                                            <td className="py-3 px-4 font-semibold text-slate-700">
                                                {order.total_quantity}
                                            </td>
                                            <td className="py-3 px-4 font-bold text-zen-cyan whitespace-nowrap">
                                                {formatVnd(order.total_amount)}
                                            </td>
                                            <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                                                {order.created_at}
                                            </td>
                                            <td className="py-3 pl-4 text-right whitespace-nowrap">
                                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-50 border border-cyan-200 text-zen-cyan text-xs font-bold">
                                                    <Clock className="w-3 h-3" />
                                                    <span>Chờ Kho xuất Serial</span>
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>
        </AdminLayout>
    );
}
