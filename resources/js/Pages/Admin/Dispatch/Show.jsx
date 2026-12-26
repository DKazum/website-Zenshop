import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    Barcode,
    CheckCircle2,
    ShieldCheck,
    X,
} from 'lucide-react';
import { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { formatPaymentMethodLabel, formatVnd } from '@/Utils/format';

export default function AdminDispatchShow({
    order,
    items = [],
    summary = {},
}) {
    const { errors } = usePage().props;
    const [serialInputs, setSerialInputs] = useState({});
    const [scanningItemId, setScanningItemId] = useState(null);
    const [completing, setCompleting] = useState(false);

    const isConfirmed = order.status === 'confirmed';

    const handleScanSubmit = (e, item) => {
        e.preventDefault();
        const value = (serialInputs[item.id] ?? '').trim();
        if (!value || scanningItemId) {
            return;
        }
        setScanningItemId(item.id);
        router.post(
            `/admin/dispatch/${order.id}/scan`,
            {
                order_item_id: item.id,
                serial_number: value,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setSerialInputs((prev) => ({ ...prev, [item.id]: '' }));
                },
                onFinish: () => setScanningItemId(null),
            },
        );
    };

    const handleRemoveSerial = (serialId) => {
        router.delete(`/admin/dispatch/${order.id}/serials/${serialId}`, {
            preserveScroll: true,
        });
    };

    const handleComplete = () => {
        if (!summary.ready_to_complete || completing) {
            return;
        }
        setCompleting(true);
        router.post(
            `/admin/dispatch/${order.id}/complete`,
            {},
            {
                onFinish: () => setCompleting(false),
            },
        );
    };

    const progressPct =
        summary.total_required > 0
            ? Math.round((summary.total_scanned / summary.total_required) * 100)
            : 0;

    return (
        <AdminLayout
            title={`Xuất kho: ${order.order_code}`}
            breadcrumb={['Xuất kho / Quét Serial', order.order_code]}
        >
            <Head title={`Quét Serial ${order.order_code} - Zenshop Admin`} />

            <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <Link
                            href="/admin/dispatch"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-zen-cyan mb-2"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Quay lại danh sách xuất kho</span>
                        </Link>
                        <h1 className="text-2xl font-extrabold text-zen-navy">
                            Xuất kho &amp; Quét Serial — {order.order_code}
                        </h1>
                    </div>

                    {isConfirmed ? (
                        <button
                            type="button"
                            disabled={!summary.ready_to_complete || completing}
                            onClick={handleComplete}
                            className={`inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-bold shadow-sm transition ${
                                summary.ready_to_complete
                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                            }`}
                        >
                            <ShieldCheck className="w-4 h-4" />
                            <span>
                                {completing
                                    ? 'Đang hoàn tất...'
                                    : 'Hoàn tất xuất kho & Kích hoạt bảo hành'}
                            </span>
                        </button>
                    ) : (
                        <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Đã hoàn tất xuất kho ({order.status})</span>
                        </span>
                    )}
                </div>

                {(errors?.serial_number || errors?.order) && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                        {errors.serial_number || errors.order}
                    </div>
                )}

                {/* Thông tin đơn & Tiến độ tổng */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                    <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm grid grid-cols-2 gap-4 text-sm">
                        <div>
                            <p className="text-xs text-slate-500">Khách hàng</p>
                            <p className="font-bold text-zen-navy">{order.receiver_name}</p>
                            <p className="text-xs text-slate-500">{order.receiver_phone}</p>
                        </div>
                        <div>
                            <p className="text-xs text-slate-500">Tổng giá trị đơn</p>
                            <p className="font-extrabold text-zen-cyan text-base">
                                {formatVnd(order.total_amount)}
                            </p>
                            <p className="text-xs text-slate-500">
                                {formatPaymentMethodLabel(order.payment_method)} •{' '}
                                {order.payment_status === 'paid'
                                    ? 'Đã thanh toán'
                                    : 'Chưa thanh toán'}
                            </p>
                        </div>
                    </div>

                    <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-center space-y-2.5">
                        <div className="flex items-center justify-between text-sm">
                            <span className="font-bold text-zen-navy">
                                Tiến độ quét Serial toàn đơn
                            </span>
                            <span className="font-extrabold text-zen-cyan">
                                {String(summary.total_scanned ?? 0).padStart(2, '0')} /{' '}
                                {String(summary.total_required ?? 0).padStart(2, '0')}
                            </span>
                        </div>
                        <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                            <div
                                className={`h-full rounded-full transition-all duration-300 ${
                                    summary.ready_to_complete
                                        ? 'bg-emerald-500'
                                        : 'bg-zen-cyan'
                                }`}
                                style={{ width: `${progressPct}%` }}
                            />
                        </div>
                    </div>
                </div>

                {/* Danh sách order_items cần quét Serial */}
                <div className="space-y-4">
                    {items.map((item) => {
                        const isItemDone = item.scanned_count >= item.quantity;
                        return (
                            <div
                                key={item.id}
                                className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4"
                            >
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                                    <div>
                                        <p className="text-base font-extrabold text-zen-navy">
                                            {item.product_name}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            {item.variant_name} • SKU:{' '}
                                            <span className="font-mono font-semibold">
                                                {item.sku}
                                            </span>{' '}
                                            • Bảo hành {item.warranty_months} tháng
                                        </p>
                                    </div>

                                    <span
                                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border shrink-0 ${
                                            isItemDone
                                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                                : 'bg-amber-50 border-amber-200 text-amber-700'
                                        }`}
                                    >
                                        {isItemDone && <CheckCircle2 className="w-3.5 h-3.5" />}
                                        <span>
                                            Đã quét: {String(item.scanned_count).padStart(2, '0')} /{' '}
                                            {String(item.quantity).padStart(2, '0')}
                                        </span>
                                    </span>
                                </div>

                                {/* Các mã Serial đã gắn (quan hệ 1-N) */}
                                {item.serials.length > 0 && (
                                    <div className="flex flex-wrap gap-2">
                                        {item.serials.map((serial, idx) => (
                                            <span
                                                key={serial.id}
                                                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-xs font-mono font-bold text-zen-navy"
                                            >
                                                <span>
                                                    #{idx + 1}: {serial.serial_number}
                                                </span>
                                                {isConfirmed && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleRemoveSerial(serial.id)
                                                        }
                                                        aria-label="Gỡ Serial"
                                                        className="text-slate-400 hover:text-red-600 transition"
                                                    >
                                                        <X className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                            </span>
                                        ))}
                                    </div>
                                )}

                                {/* Form quét Serial mới */}
                                {isConfirmed && !isItemDone && (
                                    <form
                                        onSubmit={(e) => handleScanSubmit(e, item)}
                                        className="flex flex-col sm:flex-row gap-2.5 pt-1"
                                    >
                                        <div className="relative flex-1">
                                            <Barcode className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                            <input
                                                type="text"
                                                value={serialInputs[item.id] ?? ''}
                                                onChange={(e) =>
                                                    setSerialInputs((prev) => ({
                                                        ...prev,
                                                        [item.id]: e.target.value,
                                                    }))
                                                }
                                                placeholder={`Quét / nhập Serial thứ ${
                                                    item.scanned_count + 1
                                                } cho ${item.product_name}...`}
                                                required
                                                className="w-full pl-9 pr-3 py-2.5 rounded-xl border-slate-200 bg-slate-50 text-sm font-mono focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                            />
                                        </div>
                                        <button
                                            type="submit"
                                            disabled={scanningItemId === item.id}
                                            className="px-5 py-2.5 rounded-xl bg-zen-navy hover:bg-zen-navy-light text-white text-sm font-bold transition disabled:opacity-60 shrink-0"
                                        >
                                            {scanningItemId === item.id ? 'Đang lưu...' : 'Gắn Serial'}
                                        </button>
                                    </form>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </AdminLayout>
    );
}
