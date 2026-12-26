import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckCircle2,
    Clock,
    Loader2,
    MapPin,
    Package,
    QrCode,
    RefreshCw,
    ShieldCheck,
    ShoppingBag,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import ClientLayout from '@/Layouts/ClientLayout';
import { formatPaymentMethodLabel, formatVnd } from '@/Utils/format';
import { triggerSepayRetry } from '@/Utils/sepayFormSubmit';

export default function CheckoutSuccess({
    order,
    storeAddress = '',
    paymentResult = '',
}) {
    const { auth, storeInfo } = usePage().props;
    const [retryingPayment, setRetryingPayment] = useState(false);

    const pickupAddress =
        storeAddress || storeInfo?.address || '123 Nguyễn Văn Linh, Quận 7, TP.HCM';

    const isPaid = order.payment_status === 'paid';
    const isCancelled = order.status === 'cancelled';
    const isSyncingIpn = !isPaid && !isCancelled && paymentResult === 'syncing';
    const canRetryPayment = !isPaid && !isCancelled;

    // Tự động kiểm tra cập nhật từ SePay IPN khi khách vừa quay về từ success_url
    useEffect(() => {
        if (!isSyncingIpn) {
            return;
        }
        let attempts = 0;
        const timer = setInterval(() => {
            attempts += 1;
            if (attempts > 10) {
                clearInterval(timer);
                return;
            }
            router.reload({
                only: ['order', 'cartCount', 'cartSummary'],
                preserveScroll: true,
                preserveState: true,
            });
        }, 3000);

        return () => clearInterval(timer);
    }, [isSyncingIpn]);

    const handleRetryPayment = async () => {
        if (retryingPayment || !canRetryPayment) {
            return;
        }
        setRetryingPayment(true);
        try {
            await triggerSepayRetry(order.order_code);
        } catch {
            setRetryingPayment(false);
            router.visit(`/payment/sepay/pay/${encodeURIComponent(order.order_code)}`);
        }
    };

    return (
        <ClientLayout hideZalo={true}>
            <Head
                title={
                    isPaid
                        ? `Chi tiết đơn hàng ${order.order_code} - Đã thanh toán`
                        : `Chi tiết đơn hàng - ${order.order_code}`
                }
            />

            <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
                {/* Bước tiến trình */}
                <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium text-slate-500">
                    <Link href="/cart" className="hover:text-zen-cyan transition">
                        1. Giỏ hàng
                    </Link>
                    <span className="text-slate-400">→</span>
                    <span>2. Thông tin &amp; VietQR - SePay</span>
                    <span className="text-slate-400">→</span>
                    <span className="font-bold text-zen-cyan">3. Chi tiết &amp; Xác nhận</span>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="bg-zen-navy px-6 py-8 text-center text-white space-y-2">
                        {isPaid ? (
                            <>
                                <div className="w-14 h-14 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-400 flex items-center justify-center mx-auto">
                                    <CheckCircle2 className="w-8 h-8" />
                                </div>
                                <h1 className="text-2xl font-extrabold">
                                    Thanh toán VietQR - SePay thành công!
                                </h1>
                                <p className="text-sm text-slate-300">
                                    Đơn hàng đang chờ nhân viên duyệt soạn hàng. Vui lòng mang mã đơn hàng khi đến cửa hàng Zenshop nhận máy.
                                </p>
                            </>
                        ) : isCancelled ? (
                            <>
                                <div className="w-14 h-14 rounded-full bg-red-500/20 border border-red-400/40 text-red-400 flex items-center justify-center mx-auto">
                                    <AlertTriangle className="w-8 h-8" />
                                </div>
                                <h1 className="text-2xl font-extrabold">
                                    Đơn hàng đã bị hủy
                                </h1>
                                <p className="text-sm text-slate-300">
                                    Đơn hàng {order.order_code} hiện không thể tiếp tục thanh toán.
                                </p>
                            </>
                        ) : isSyncingIpn ? (
                            <>
                                <div className="w-14 h-14 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 flex items-center justify-center mx-auto">
                                    <Loader2 className="w-8 h-8 animate-spin" />
                                </div>
                                <h1 className="text-2xl font-extrabold">
                                    Đang đồng bộ xác nhận thanh toán từ SePay...
                                </h1>
                                <p className="text-sm text-slate-300">
                                    Hệ thống đang chờ tín hiệu đối soát tự động (IPN) từ cổng SePay để chốt trạng thái Đã thanh toán cho đơn {order.order_code}.
                                </p>
                            </>
                        ) : (
                            <>
                                <div className="w-14 h-14 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 flex items-center justify-center mx-auto">
                                    <Clock className="w-8 h-8" />
                                </div>
                                <h1 className="text-2xl font-extrabold">
                                    {paymentResult === 'error'
                                        ? 'Thanh toán qua SePay gặp sự cố'
                                        : paymentResult === 'cancel'
                                        ? 'Phiên thanh toán đã tạm hủy'
                                        : 'Đơn hàng đang chờ thanh toán'}
                                </h1>
                                <p className="text-sm text-slate-300">
                                    Đơn hàng chưa xuất kho. Bạn có thể bấm Thanh toán lại ngay trên đơn này mà không tạo đơn trùng.
                                </p>
                            </>
                        )}
                    </div>

                    <div className="p-6 sm:p-8 space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm">
                            <div className="space-y-1">
                                <p className="text-xs text-slate-500">Mã đơn hàng</p>
                                <p className="font-extrabold text-zen-navy text-base">
                                    {order.order_code}
                                </p>
                                <p className="text-xs text-slate-500">
                                    Ngày đặt: {order.created_at}
                                </p>
                            </div>

                            <div className="space-y-1 sm:text-right">
                                <p className="text-xs text-slate-500">
                                    Phương thức thanh toán
                                </p>
                                <p className="font-bold text-zen-navy">
                                    {formatPaymentMethodLabel(order.payment_method)}
                                </p>
                                <span
                                    className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                        isPaid
                                            ? 'bg-emerald-100 text-emerald-700'
                                            : isCancelled
                                            ? 'bg-red-100 text-red-700'
                                            : isSyncingIpn
                                            ? 'bg-cyan-100 text-zen-cyan'
                                            : 'bg-amber-100 text-amber-700'
                                    }`}
                                >
                                    {isPaid
                                        ? 'Đã thanh toán'
                                        : isCancelled
                                        ? 'Đã hủy'
                                        : isSyncingIpn
                                        ? 'Đang đồng bộ IPN SePay'
                                        : 'Chờ thanh toán'}
                                </span>
                                {order.sepay_trans_id && (
                                    <p className="text-[11px] text-slate-500">
                                        Mã GD SePay: {order.sepay_trans_id}
                                    </p>
                                )}
                                {order.paid_at && (
                                    <p className="text-[11px] text-slate-500">
                                        Thanh toán lúc: {order.paid_at}
                                    </p>
                                )}
                            </div>
                        </div>

                        {canRetryPayment && (
                            <div className="rounded-xl border border-cyan-200 bg-cyan-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="space-y-1">
                                    <p className="text-sm font-bold text-zen-navy">
                                        {isSyncingIpn
                                            ? 'Hệ thống đang tự động kiểm tra trạng thái thanh toán'
                                            : paymentResult === 'error'
                                            ? 'Giao dịch chưa hoàn tất hoặc gặp lỗi'
                                            : 'Đơn hàng đang chờ chuyển khoản VietQR'}
                                    </p>
                                    <p className="text-xs text-slate-600">
                                        {isSyncingIpn
                                            ? `Trang sẽ tự cập nhật ngay khi SePay IPN xác nhận đơn ${order.order_code}. Nếu bạn chưa chuyển khoản xong, có thể mở lại trang QR.`
                                            : `Chỉ xử lý xuất kho khi đơn đã được xác nhận thanh toán qua SePay và được duyệt. Bấm Thanh toán lại cho đơn ${order.order_code}.`}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleRetryPayment}
                                    disabled={retryingPayment}
                                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-xs sm:text-sm font-bold transition shrink-0 disabled:opacity-60"
                                >
                                    <RefreshCw
                                        className={`w-4 h-4 ${retryingPayment ? 'animate-spin' : ''}`}
                                    />
                                    <span>
                                        {retryingPayment ? 'Đang mở SePay...' : 'Thanh toán lại'}
                                    </span>
                                </button>
                            </div>
                        )}

                        <div className="space-y-2 text-sm">
                            <h2 className="font-bold text-zen-navy">
                                Thông tin nhận hàng
                            </h2>
                            <p className="text-slate-700">
                                <strong>{order.receiver_name}</strong> • {order.receiver_phone}
                                {order.receiver_email ? ` • ${order.receiver_email}` : ''}
                            </p>
                            <p className="text-zen-cyan font-semibold flex items-start gap-1.5">
                                <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
                                <span>
                                    Nhận trực tiếp tại cửa hàng ({pickupAddress})
                                </span>
                            </p>
                            {order.note && (
                                <p className="text-xs text-slate-500 whitespace-pre-line">
                                    {order.note}
                                </p>
                            )}
                            {order.cancel_reason && (
                                <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                                    Lý do hủy: {order.cancel_reason}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <h2 className="text-sm font-bold text-zen-navy">
                                Chi tiết sản phẩm
                            </h2>
                            <ul className="divide-y divide-slate-100 border-y border-slate-100 text-sm">
                                {order.items.map((item) => (
                                    <li
                                        key={item.id}
                                        className="py-2.5 flex items-center justify-between gap-4"
                                    >
                                        <span className="text-slate-700">
                                            {item.product_name}{' '}
                                            <span className="text-slate-400">
                                                × {item.quantity}
                                            </span>
                                        </span>
                                        <span className="font-bold text-zen-navy shrink-0">
                                            {formatVnd(item.subtotal)}
                                        </span>
                                    </li>
                                ))}
                            </ul>

                            <div className="pt-2 space-y-1.5 text-sm">
                                {order.discount_amount > 0 && (
                                    <div className="flex items-center justify-between text-emerald-600">
                                        <span>
                                            Giảm giá{order.coupon_code ? ` (${order.coupon_code})` : ''}
                                        </span>
                                        <span className="font-bold">
                                            -{formatVnd(order.discount_amount)}
                                        </span>
                                    </div>
                                )}
                                <div className="flex items-center justify-between text-slate-600">
                                    <span>Hình thức nhận hàng</span>
                                    <span className="font-semibold text-zen-cyan text-right">
                                        Nhận trực tiếp tại cửa hàng ({pickupAddress})
                                    </span>
                                </div>
                                <div className="flex items-center justify-between pt-1">
                                    <span className="font-semibold text-slate-700">
                                        Tổng thanh toán
                                    </span>
                                    <span className="text-2xl font-extrabold text-zen-cyan">
                                        {formatVnd(order.total_amount)}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                            {canRetryPayment && (
                                <button
                                    type="button"
                                    onClick={handleRetryPayment}
                                    disabled={retryingPayment}
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-bold transition disabled:opacity-60"
                                >
                                    <QrCode className="w-4 h-4" />
                                    <span>
                                        {retryingPayment ? 'Đang mở SePay...' : 'Thanh toán lại'}
                                    </span>
                                </button>
                            )}
                            {auth?.user && (
                                <Link
                                    href="/account?tab=orders"
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zen-navy hover:bg-zen-navy-light text-white text-sm font-semibold transition"
                                >
                                    <Package className="w-4 h-4 text-zen-cyan" />
                                    <span>Xem đơn hàng của tôi</span>
                                </Link>
                            )}
                            {isPaid && (
                                <Link
                                    href="/warranty-check"
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 hover:border-zen-cyan text-zen-navy text-sm font-semibold transition"
                                >
                                    <ShieldCheck className="w-4 h-4 text-zen-cyan" />
                                    <span>Tra cứu bảo hành</span>
                                </Link>
                            )}
                            <Link
                                href="/products"
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 hover:border-zen-cyan text-zen-navy text-sm font-bold transition"
                            >
                                <ShoppingBag className="w-4 h-4 text-zen-cyan" />
                                <span>Tiếp tục mua sắm</span>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </ClientLayout>
    );
}
