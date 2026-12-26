import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    CheckCircle2,
    Info,
    Lock,
    MapPin,
    QrCode,
    Store,
} from 'lucide-react';
import { useState } from 'react';
import ClientLayout from '@/Layouts/ClientLayout';
import { formatVnd } from '@/Utils/format';
import { submitSepayCheckoutForm } from '@/Utils/sepayFormSubmit';

export default function CheckoutIndex({
    cartItems = [],
    subtotal = 0,
    appliedCoupon = null,
    discountAmount = 0,
    total = 0,
    storeAddress = '',
}) {
    const { auth, storeInfo } = usePage().props;
    const user = auth?.user ?? null;
    const [submittingOrder, setSubmittingOrder] = useState(false);

    const pickupAddress =
        storeAddress || storeInfo?.address || '123 Nguyễn Văn Linh, Quận 7, TP.HCM';

    const { data, setData, errors, setError, clearErrors } = useForm({
        receiver_name: user?.name ?? '',
        receiver_phone: user?.phone ?? '',
        receiver_email: user?.email ?? '',
        note: '',
        agree_terms: false,
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submittingOrder) {
            return;
        }

        clearErrors();

        if (!data.agree_terms) {
            setError(
                'agree_terms',
                'Vui lòng đồng ý Điều khoản mua hàng và Chính sách bảo mật của Zenshop.',
            );
            return;
        }

        setSubmittingOrder(true);

        try {
            const response = await window.axios.post('/checkout', data);
            const payload = response?.data ?? {};

            if (typeof router.flushAll === 'function') {
                router.flushAll();
            }

            if (payload.already_paid && payload.redirect_url) {
                router.visit(payload.redirect_url);
                return;
            }

            if (payload.secretConfigured && payload.checkoutUrl && payload.formFields) {
                // Tạo form POST ẩn và submit trực tiếp từ trình duyệt sang cổng SePay (không bị lỗi CORS)
                submitSepayCheckoutForm(payload.checkoutUrl, payload.formFields);
                return;
            }

            if (payload.redirect_url) {
                router.visit(payload.redirect_url);
                return;
            }

            setSubmittingOrder(false);
        } catch (err) {
            setSubmittingOrder(false);
            const validationErrors = err?.response?.data?.errors;
            if (validationErrors && typeof validationErrors === 'object') {
                Object.entries(validationErrors).forEach(([field, messages]) => {
                    const firstMsg = Array.isArray(messages) ? messages[0] : String(messages);
                    setError(field, firstMsg);
                });
                return;
            }

            setError(
                'cart',
                err?.response?.data?.message ||
                    'Không thể khởi tạo đơn hàng lúc này, vui lòng thử lại.',
            );
        }
    };

    return (
        <ClientLayout hideZalo={true}>
            <Head title="Thanh toán - VietQR SePay" />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
                {/* Bước tiến trình & Tiêu đề */}
                <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium text-slate-500">
                        <Link
                            href="/cart"
                            className="inline-flex items-center gap-1 hover:text-zen-cyan transition"
                        >
                            <span>1. Giỏ hàng</span>
                        </Link>
                        <span className="text-slate-400">→</span>
                        <span className="font-bold text-zen-cyan">
                            2. Thông tin &amp; VietQR - SePay
                        </span>
                        <span className="text-slate-400">→</span>
                        <span className="text-slate-400">3. Xác nhận</span>
                    </div>

                    <h1 className="text-2xl sm:text-3xl font-extrabold text-zen-navy">
                        Thanh toán
                    </h1>
                </div>

                {(errors.cart || errors.coupon_code) && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                        {errors.cart || errors.coupon_code}
                    </div>
                )}

                <form
                    onSubmit={handleSubmit}
                    className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
                >
                    {/* Cột trái */}
                    <div className="lg:col-span-7 space-y-6">
                        {/* 01. Thông tin nhận hàng */}
                        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
                            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                                <span className="px-2.5 py-0.5 rounded-md bg-zen-navy text-zen-cyan text-xs font-extrabold">
                                    01
                                </span>
                                <h2 className="text-lg font-extrabold text-zen-navy">
                                    Thông tin nhận hàng
                                </h2>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label
                                        htmlFor="receiver_name"
                                        className="block text-sm font-semibold text-slate-700 mb-1.5"
                                    >
                                        Họ và tên *
                                    </label>
                                    <input
                                        id="receiver_name"
                                        type="text"
                                        value={data.receiver_name}
                                        onChange={(e) =>
                                            setData('receiver_name', e.target.value)
                                        }
                                        placeholder="Nguyễn Văn A"
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 py-2.5 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                    {errors.receiver_name && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {errors.receiver_name}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="receiver_phone"
                                        className="block text-sm font-semibold text-slate-700 mb-1.5"
                                    >
                                        Số điện thoại *
                                    </label>
                                    <input
                                        id="receiver_phone"
                                        type="tel"
                                        value={data.receiver_phone}
                                        onChange={(e) =>
                                            setData('receiver_phone', e.target.value)
                                        }
                                        placeholder="0901 234 567"
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 py-2.5 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                    {errors.receiver_phone && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {errors.receiver_phone}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="receiver_email"
                                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                                >
                                    Email nhận thông báo
                                </label>
                                <input
                                    id="receiver_email"
                                    type="email"
                                    value={data.receiver_email}
                                    onChange={(e) =>
                                        setData('receiver_email', e.target.value)
                                    }
                                    placeholder="email@example.com"
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 py-2.5 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                                {errors.receiver_email && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.receiver_email}
                                    </p>
                                )}
                            </div>

                            {/* Khung thông tin cố định nhận trực tiếp tại cửa hàng */}
                            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-zen-cyan">
                                    <Store className="w-4 h-4 shrink-0" />
                                    <span>Địa chỉ nhận hàng tại cửa hàng</span>
                                </div>
                                <p className="text-sm font-bold text-zen-navy flex items-start gap-2">
                                    <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                                    <span>{pickupAddress}</span>
                                </p>
                                <p className="text-xs text-slate-500 pl-6">
                                    Nhận trực tiếp tại cửa hàng Zenshop (1 chi nhánh duy nhất) — vui lòng mang mã đơn hàng khi đến nhận.
                                </p>
                            </div>

                            <div>
                                <label
                                    htmlFor="note"
                                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                                >
                                    Ghi chú
                                </label>
                                <textarea
                                    id="note"
                                    rows="2"
                                    value={data.note}
                                    onChange={(e) => setData('note', e.target.value)}
                                    placeholder="VD: Hẹn giờ đến cửa hàng nhận máy, nhờ lắp sẵn PC trước khi đến..."
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 py-2.5 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                                {errors.note && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.note}
                                    </p>
                                )}
                            </div>
                        </section>

                        {/* 02. Phương thức thanh toán */}
                        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                                <span className="px-2.5 py-0.5 rounded-md bg-zen-navy text-zen-cyan text-xs font-extrabold">
                                    02
                                </span>
                                <h2 className="text-lg font-extrabold text-zen-navy">
                                    Phương thức thanh toán
                                </h2>
                            </div>

                            {/* Thẻ full-width duy nhất: Chuyển khoản ngân hàng (VietQR - SePay) */}
                            <div className="bg-cyan-50/70 border border-cyan-200 rounded-xl p-4 flex items-center justify-between gap-4">
                                <div className="flex items-center gap-3.5">
                                    <span className="inline-flex items-center gap-1.5 justify-center px-3 py-2 rounded-lg bg-zen-navy text-zen-cyan font-extrabold text-xs tracking-wide shrink-0">
                                        <QrCode className="w-4 h-4" />
                                        <span>VietQR</span>
                                    </span>
                                    <div>
                                        <p className="font-bold text-sm text-zen-navy">
                                            Chuyển khoản ngân hàng (VietQR - SePay)
                                        </p>
                                        <p className="text-xs text-slate-600">
                                            Cổng thanh toán QR tự động xác nhận giao dịch 24/7
                                        </p>
                                    </div>
                                </div>

                                <CheckCircle2 className="w-5 h-5 text-zen-cyan shrink-0" />
                            </div>

                            <p className="text-xs text-slate-600 leading-relaxed">
                                Sau khi đặt hàng, bạn được chuyển đến cổng thanh toán SePay để quét mã VietQR chuyển khoản đúng số tiền và nội dung tự động. Chỉ xử lý xuất kho khi đơn đã thanh toán và được duyệt.
                            </p>

                            {/* Hộp theo dõi kết quả thanh toán */}
                            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mt-4 space-y-2">
                                <div className="flex items-center gap-2 text-sm text-zen-cyan font-semibold">
                                    <Info className="w-4 h-4 shrink-0" />
                                    <span>Theo dõi kết quả thanh toán</span>
                                </div>
                                <ul className="space-y-1 text-xs text-slate-600 pl-6 list-disc">
                                    <li>
                                        Quét mã VietQR trên cổng SePay: hệ thống tự động đối soát IPN, trừ tồn kho và hoàn tất đơn hàng ngay khi thanh toán thành công.
                                    </li>
                                    <li>
                                        Thành công: đơn chuyển sang Đã thanh toán và chờ nhân viên duyệt soạn hàng.
                                    </li>
                                    <li>
                                        Hủy / Lỗi giao dịch: đơn chưa thanh toán không lưu vào lịch sử, giỏ hàng vẫn giữ nguyên để bạn Mua lại ngay.
                                    </li>
                                </ul>
                            </div>
                        </section>
                    </div>

                    {/* Cột phải: Tóm tắt đơn hàng */}
                    <aside className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5 sticky top-28">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <h2 className="text-lg font-extrabold text-zen-navy">
                                Tóm tắt đơn hàng
                            </h2>
                            <span className="text-xs font-semibold text-slate-500">
                                {cartItems.length} sản phẩm
                            </span>
                        </div>

                        <ul className="divide-y divide-slate-100 max-h-72 overflow-y-auto text-sm">
                            {cartItems.map((item) => (
                                <li
                                    key={item.id}
                                    className="py-3 flex items-start justify-between gap-3"
                                >
                                    <div className="min-w-0">
                                        <p className="font-semibold text-zen-navy truncate">
                                            {item.product_name}
                                        </p>
                                        <p className="text-xs text-slate-400 truncate">
                                            {item.variant_name} × {item.quantity}
                                        </p>
                                    </div>
                                    <span className="font-bold text-zen-navy shrink-0">
                                        {formatVnd(item.subtotal)}
                                    </span>
                                </li>
                            ))}
                        </ul>

                        <div className="pt-3 border-t border-slate-100 space-y-2.5 text-sm">
                            <div className="flex items-center justify-between text-slate-600">
                                <span>Tạm tính</span>
                                <span className="font-semibold text-zen-navy">
                                    {formatVnd(subtotal)}
                                </span>
                            </div>

                            {appliedCoupon && discountAmount > 0 && (
                                <div className="flex items-center justify-between text-emerald-600">
                                    <span>Mã giảm giá ({appliedCoupon.code})</span>
                                    <span className="font-bold">
                                        -{formatVnd(discountAmount)}
                                    </span>
                                </div>
                            )}

                            <div className="flex items-center justify-between gap-3 text-slate-600">
                                <span>Hình thức nhận hàng</span>
                                <span className="font-semibold text-zen-cyan text-right">
                                    Nhận tại cửa hàng
                                </span>
                            </div>

                            <div className="pt-3 border-t border-slate-100 flex items-start justify-between">
                                <span className="font-bold text-zen-navy pt-1">
                                    Tổng thanh toán
                                </span>
                                <div className="text-right">
                                    <span className="block text-zen-cyan text-2xl font-bold">
                                        {formatVnd(total)}
                                    </span>
                                    <span className="text-xs text-slate-400">
                                        Đã bao gồm VAT
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Checkbox điều khoản bắt buộc */}
                        <div className="space-y-1.5">
                            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-600 select-none">
                                <input
                                    type="checkbox"
                                    checked={data.agree_terms}
                                    onChange={(e) => {
                                        setData('agree_terms', e.target.checked);
                                        if (e.target.checked) {
                                            clearErrors('agree_terms');
                                        }
                                    }}
                                    className="mt-0.5 rounded border-slate-300 text-zen-cyan focus:ring-zen-cyan"
                                />
                                <span className="leading-relaxed">
                                    Tôi đồng ý Điều khoản mua hàng và Chính sách bảo mật của Zenshop.
                                </span>
                            </label>
                            {errors.agree_terms && (
                                <p className="text-xs text-red-600 font-medium">
                                    {errors.agree_terms}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2.5">
                            <button
                                type="submit"
                                disabled={submittingOrder}
                                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white font-bold text-sm shadow-sm transition disabled:opacity-60"
                            >
                                <QrCode className="w-4 h-4" />
                                <span>
                                    {submittingOrder
                                        ? 'Đang kết nối cổng SePay...'
                                        : 'Đặt hàng & thanh toán VietQR (SePay)'}
                                </span>
                            </button>

                            <p className="text-xs text-slate-500 text-center">
                                Thanh toán chuyển khoản tự động qua cổng SePay Payment Gateway.
                            </p>
                        </div>

                        <div className="flex items-center justify-center gap-2 text-xs text-slate-400 pt-1">
                            <Lock className="w-3.5 h-3.5" />
                            <span>Giao dịch bảo mật qua cổng VietQR - SePay</span>
                        </div>
                    </aside>
                </form>
            </div>
        </ClientLayout>
    );
}
