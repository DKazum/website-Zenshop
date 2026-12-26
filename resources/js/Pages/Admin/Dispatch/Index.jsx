import { Head, Link } from '@inertiajs/react';
import { Barcode, CheckCircle2, Clock } from 'lucide-react';
import AdminLayout from '@/Layouts/AdminLayout';
import { formatVnd } from '@/Utils/format';

export default function AdminDispatchIndex({
    pendingOrders = [],
    completedOrders = [],
}) {
    return (
        <AdminLayout title="Xuất kho / Quét Serial">
            <Head title="Xuất kho & Quét Serial - Zenshop Admin" />

            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-extrabold text-zen-navy">
                        Xuất kho &amp; Quét Serial / IMEI
                    </h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        Chọn đơn hàng đã duyệt để quét Serial xuất bán và tự động kích hoạt bảo hành điện tử.
                    </p>
                </div>

                {/* Đơn chờ xuất kho */}
                <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
                        <Clock className="w-5 h-5 text-zen-cyan" />
                        <h2 className="text-base font-extrabold text-zen-navy">
                            Đơn hàng chờ xuất kho ({pendingOrders.length})
                        </h2>
                    </div>

                    {pendingOrders.length === 0 ? (
                        <div className="py-12 text-center text-sm text-slate-500">
                            Không có đơn hàng nào đang chờ quét Serial xuất kho.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-sm">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                                        <th className="py-3 px-4">Mã ĐH</th>
                                        <th className="py-3 px-4">Khách hàng</th>
                                        <th className="py-3 px-4">Tiến độ quét Serial</th>
                                        <th className="py-3 px-4">Tổng tiền</th>
                                        <th className="py-3 px-4">Ngày đặt</th>
                                        <th className="py-3 px-4 text-right">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {pendingOrders.map((order) => (
                                        <tr key={order.id} className="hover:bg-slate-50/70">
                                            <td className="py-3 px-4 font-bold text-zen-navy whitespace-nowrap">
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
                                            <td className="py-3 px-4 font-bold text-zen-cyan">
                                                {String(order.total_scanned).padStart(2, '0')} /{' '}
                                                {String(order.total_required).padStart(2, '0')} Serial
                                            </td>
                                            <td className="py-3 px-4 font-bold text-zen-navy whitespace-nowrap">
                                                {formatVnd(order.total_amount)}
                                            </td>
                                            <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                                                {order.created_at}
                                            </td>
                                            <td className="py-3 px-4 text-right whitespace-nowrap">
                                                <Link
                                                    href={`/admin/dispatch/${order.id}`}
                                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zen-cyan hover:bg-zen-cyan-hover text-white text-xs font-bold transition"
                                                >
                                                    <Barcode className="w-3.5 h-3.5" />
                                                    <span>Quét Serial</span>
                                                </Link>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                {/* Đơn đã hoàn tất xuất kho gần đây */}
                <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                        <h2 className="text-base font-extrabold text-zen-navy">
                            Đơn đã xuất kho &amp; kích hoạt bảo hành gần đây
                        </h2>
                    </div>

                    {completedOrders.length === 0 ? (
                        <div className="py-10 text-center text-sm text-slate-500">
                            Chưa có đơn hàng nào hoàn tất xuất kho.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse text-sm">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                                        <th className="py-3 px-4">Mã ĐH</th>
                                        <th className="py-3 px-4">Khách hàng</th>
                                        <th className="py-3 px-4">Số phiếu BH đã kích hoạt</th>
                                        <th className="py-3 px-4">Hoàn tất lúc</th>
                                        <th className="py-3 px-4 text-right">Xem</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {completedOrders.map((o) => (
                                        <tr key={o.id}>
                                            <td className="py-3 px-4 font-bold text-zen-navy">
                                                {o.order_code}
                                            </td>
                                            <td className="py-3 px-4 text-slate-700">
                                                {o.receiver_name} ({o.receiver_phone})
                                            </td>
                                            <td className="py-3 px-4 font-bold text-emerald-600">
                                                {o.warranties_count} phiếu
                                            </td>
                                            <td className="py-3 px-4 text-xs text-slate-500">
                                                {o.completed_at}
                                            </td>
                                            <td className="py-3 px-4 text-right">
                                                <Link
                                                    href={`/admin/dispatch/${o.id}`}
                                                    className="text-xs font-bold text-zen-cyan hover:underline"
                                                >
                                                    Chi tiết Serial
                                                </Link>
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
