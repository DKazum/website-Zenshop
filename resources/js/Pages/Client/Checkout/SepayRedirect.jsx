import { Head, Link } from '@inertiajs/react';
import { AlertTriangle, ArrowRight, Loader2, QrCode, ShieldCheck } from 'lucide-react';
import { useEffect, useRef } from 'react';
import ClientLayout from '@/Layouts/ClientLayout';
import { formatVnd } from '@/Utils/format';

export default function SepayRedirect({
    order,
    checkoutUrl,
    formFields = {},
    secretConfigured = true,
    environment = 'sandbox',
}) {
    const formRef = useRef(null);

    useEffect(() => {
        if (!secretConfigured || !checkoutUrl) {
            return;
        }
        const timer = setTimeout(() => {
            formRef.current?.submit();
        }, 120);
        return () => clearTimeout(timer);
    }, [secretConfigured, checkoutUrl]);

    return (
        <ClientLayout hideZalo={true}>
            <Head title={`Chuyển hướng thanh toán SePay - ${order?.order_code ?? ''}`} />

            <div className="max-w-xl mx-auto px-4 sm:px-6 py-14">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="bg-zen-navy px-6 py-6 text-white flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-xl bg-zen-cyan/20 border border-zen-cyan/40 text-zen-cyan flex items-center justify-center shrink-0">
                            <QrCode className="w-6 h-6" />
                        </div>
                        <div>
                            <h1 className="text-lg font-extrabold">
                                Chuyển khoản ngân hàng (VietQR - SePay)
                            </h1>
                            <p className="text-xs text-slate-300">
                                Đơn hàng {order?.order_code} • {formatVnd(order?.total_amount ?? 0)}
                            </p>
                        </div>
                    </div>

                    <div className="p-6 space-y-5">
                        {secretConfigured ? (
                            <div className="flex flex-col items-center text-center py-4 space-y-3">
                                <Loader2 className="w-9 h-9 text-zen-cyan animate-spin" />
                                <p className="text-sm font-bold text-zen-navy">
                                    Đang chuyển trình duyệt sang trang thanh toán QR SePay ({environment})...
                                </p>
                                <p className="text-xs text-slate-500 max-w-md">
                                    Vui lòng không đóng trình duyệt. Nếu trang thanh toán không tự mở sau vài giây, hãy bấm nút bên dưới.
                                </p>
                            </div>
                        ) : (
                            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-800">
                                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                                <div className="space-y-1">
                                    <p className="font-bold">
                                        Chưa cấu hình khóa bí mật SEPAY_SECRET_KEY
                                    </p>
                                    <p className="text-xs leading-relaxed">
                                        Đơn hàng <strong>{order?.order_code}</strong> đã được tạo ở trạng thái chờ thanh toán. Vui lòng cập nhật biến{' '}
                                        <code className="px-1.5 py-0.5 rounded bg-amber-100 font-mono">
                                            SEPAY_SECRET_KEY
                                        </code>{' '}
                                        trong file <code className="font-mono">.env</code> rồi bấm Thanh toán lại.
                                    </p>
                                </div>
                            </div>
                        )}

                        <form ref={formRef} method="POST" action={checkoutUrl} className="space-y-3">
                            {Object.entries(formFields).map(([name, value]) => (
                                <input
                                    key={name}
                                    type="hidden"
                                    name={name}
                                    value={value ?? ''}
                                />
                            ))}

                            <button
                                type="submit"
                                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-bold transition"
                            >
                                <span>Mở trang thanh toán VietQR - SePay</span>
                                <ArrowRight className="w-4 h-4" />
                            </button>
                        </form>

                        {order?.order_code && (
                            <div className="text-center">
                                <Link
                                    href={`/payment/sepay/cancel?order_code=${encodeURIComponent(order.order_code)}`}
                                    className="text-xs font-semibold text-slate-500 hover:text-red-600 transition"
                                >
                                    Hủy thanh toán &amp; quay lại
                                </Link>
                            </div>
                        )}

                        <div className="pt-3 border-t border-slate-100 flex items-center justify-center gap-2 text-xs text-slate-400">
                            <ShieldCheck className="w-4 h-4 text-zen-cyan" />
                            <span>Xác thực chữ ký số HMAC-SHA256 chuẩn SePay Payment Gateway</span>
                        </div>
                    </div>
                </div>
            </div>
        </ClientLayout>
    );
}
