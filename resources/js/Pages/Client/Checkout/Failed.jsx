import { Head, Link, router } from '@inertiajs/react';
import {
    ChevronLeft,
    MapPin,
    Package,
    ReceiptText,
    RotateCcw,
    User as UserIcon,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';
import FallbackImage from '@/Components/Client/FallbackImage';
import ClientLayout from '@/Layouts/ClientLayout';
import { formatPaymentMethodLabel, formatVnd } from '@/Utils/format';

export default function CheckoutFailed({ failedOrder }) {
    const [rebuying, setRebuying] = useState(false);

    if (!failedOrder) {
        return null;
    }

    const items = Array.isArray(failedOrder.items) ? failedOrder.items : [];
    const rebuyItems = Array.isArray(failedOrder.rebuy_items)
        ? failedOrder.rebuy_items
        : items.map((item) => ({
              product_id: item.product_id ?? null,
              product_variant_id: item.product_variant_id,
              quantity: item.quantity,
          }));

    const paymentLabel =
        failedOrder.payment_method_label ||
        formatPaymentMethodLabel(failedOrder.payment_method);

    const discountAmount = Number(failedOrder.discount_amount ?? 0);
    const merchandiseSubtotal = Number(
        failedOrder.merchandise_subtotal ?? failedOrder.total_amount ?? 0,
    );
    const totalAmount = Number(failedOrder.total_amount ?? 0);
    const payableAmount = Number(
        failedOrder.payable_amount ?? failedOrder.total_amount ?? 0,
    );
    const totalQuantity = Number(
        failedOrder.total_quantity ??
            items.reduce((sum, i) => sum + Number(i.quantity ?? 0), 0),
    );

    const handleRebuy = () => {
        if (rebuying || rebuyItems.length === 0) {
            return;
        }
        setRebuying(true);
        router.post(
            '/payment/sepay/rebuy',
            {
                items: rebuyItems,
                coupon_code: failedOrder.coupon_code || '',
            },
            {
                onFinish: () => setRebuying(false),
            },
        );
    };

    return (
        <ClientLayout hideZalo={true}>
            <Head title="Đặt hàng không thành công - Zenshop" />

            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
                {/* Dòng điều hướng phía trên: < Quay lại giỏ hàng / Thông tin đặt hàng */}
                <nav className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium text-slate-600">
                    <Link
                        href="/cart"
                        className="inline-flex items-center gap-1 font-semibold text-zen-navy hover:text-zen-cyan transition"
                    >
                        <ChevronLeft className="w-4 h-4" />
                        <span>Quay lại giỏ hàng</span>
                    </Link>
                    <span className="text-slate-300">/</span>
                    <span className="text-slate-500">Thông tin đặt hàng</span>
                </nav>

                {/* Khung thông báo nổi bật viền đỏ / hồng nhạt giống CellphoneS */}
                <div className="rounded-2xl border border-red-200 bg-rose-50/90 px-5 py-5 sm:px-7 sm:py-6 shadow-sm flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-left">
                    <div className="w-12 h-12 rounded-full bg-red-100 border border-red-200 text-red-600 flex items-center justify-center shrink-0">
                        <XCircle className="w-7 h-7" />
                    </div>
                    <div className="space-y-1">
                        <h1 className="text-lg sm:text-xl font-extrabold uppercase tracking-wide text-red-600">
                            ĐẶT HÀNG KHÔNG THÀNH CÔNG
                        </h1>
                        <p className="text-sm text-slate-700 leading-relaxed">
                            Quý khách vui lòng kiểm tra lại thông tin đơn hàng và phương thức thanh toán.
                        </p>
                    </div>
                </div>

                {/* Bố cục 2 cột */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Cột trái: Danh sách sản phẩm + Thông tin nhận hàng */}
                    <div className="lg:col-span-7 space-y-6">
                        {/* Khối Danh sách sản phẩm */}
                        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                                <div className="flex items-center gap-2">
                                    <Package className="w-5 h-5 text-zen-cyan" />
                                    <h2 className="text-base sm:text-lg font-extrabold text-zen-navy">
                                        Danh sách sản phẩm
                                    </h2>
                                </div>
                                <span className="text-xs font-semibold text-slate-500">
                                    {totalQuantity} sản phẩm
                                </span>
                            </div>

                            <ul className="divide-y divide-slate-100">
                                {items.map((item, idx) => {
                                    const hasDiscount =
                                        Number(item.original_price ?? 0) >
                                        Number(item.unit_price ?? 0);

                                    return (
                                        <li
                                            key={`${item.product_variant_id}-${idx}`}
                                            className="py-4 first:pt-1 last:pb-1 flex items-start gap-4"
                                        >
                                            <FallbackImage
                                                src={item.image_url}
                                                alt={item.product_name}
                                                className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl border border-slate-200 object-cover shrink-0 bg-white"
                                                iconClassName="w-6 h-6 text-slate-300"
                                            />

                                            <div className="flex-1 min-w-0 space-y-1">
                                                {item.product_slug ? (
                                                    <Link
                                                        href={`/products/${item.product_slug}`}
                                                        className="text-sm sm:text-base font-bold text-zen-navy hover:text-zen-cyan transition line-clamp-2"
                                                    >
                                                        {item.product_name}
                                                    </Link>
                                                ) : (
                                                    <p className="text-sm sm:text-base font-bold text-zen-navy line-clamp-2">
                                                        {item.product_name}
                                                    </p>
                                                )}

                                                {(item.variant_name || item.sku) && (
                                                    <p className="text-xs text-slate-500">
                                                        {item.variant_name}
                                                        {item.variant_name && item.sku
                                                            ? ' • '
                                                            : ''}
                                                        {item.sku ? `SKU: ${item.sku}` : ''}
                                                    </p>
                                                )}

                                                <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                                                    <div className="flex items-baseline gap-2">
                                                        <span className="text-sm font-extrabold text-red-600">
                                                            {formatVnd(item.unit_price)}
                                                        </span>
                                                        {hasDiscount && (
                                                            <span className="text-xs text-slate-400 line-through">
                                                                {formatVnd(item.original_price)}
                                                            </span>
                                                        )}
                                                    </div>

                                                    <span className="text-xs sm:text-sm font-semibold text-slate-600">
                                                        Số lượng:{' '}
                                                        <strong className="text-zen-navy">
                                                            {item.quantity}
                                                        </strong>
                                                    </span>
                                                </div>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                        </section>

                        {/* Khối Thông tin nhận hàng */}
                        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                                <UserIcon className="w-5 h-5 text-zen-cyan" />
                                <h2 className="text-base sm:text-lg font-extrabold text-zen-navy">
                                    Thông tin nhận hàng
                                </h2>
                            </div>

                            <dl className="divide-y divide-slate-100 text-sm">
                                <div className="py-2.5 first:pt-0 flex flex-col sm:flex-row sm:justify-between gap-1">
                                    <dt className="text-slate-500">Khách hàng</dt>
                                    <dd className="font-bold text-zen-navy sm:text-right">
                                        {failedOrder.receiver_name}
                                    </dd>
                                </div>

                                <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                                    <dt className="text-slate-500">Số điện thoại</dt>
                                    <dd className="font-semibold text-zen-navy sm:text-right">
                                        {failedOrder.receiver_phone}
                                    </dd>
                                </div>

                                {failedOrder.receiver_email && (
                                    <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                                        <dt className="text-slate-500">Email</dt>
                                        <dd className="font-medium text-slate-700 sm:text-right break-all">
                                            {failedOrder.receiver_email}
                                        </dd>
                                    </div>
                                )}

                                <div className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-2">
                                    <dt className="text-slate-500 shrink-0">Nhận hàng tại</dt>
                                    <dd className="font-semibold text-zen-cyan sm:text-right flex items-start sm:justify-end gap-1.5">
                                        <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
                                        <span>
                                            Cửa hàng Zenshop (
                                            {failedOrder.pickup_address ||
                                                '123 Nguyễn Văn Linh, Quận 7, TP.HCM'}
                                            )
                                        </span>
                                    </dd>
                                </div>

                                {failedOrder.customer_note && (
                                    <div className="py-2.5 last:pb-0 flex flex-col sm:flex-row sm:justify-between gap-1">
                                        <dt className="text-slate-500 shrink-0">Ghi chú</dt>
                                        <dd className="text-slate-700 sm:text-right whitespace-pre-line">
                                            {failedOrder.customer_note}
                                        </dd>
                                    </div>
                                )}
                            </dl>
                        </section>
                    </div>

                    {/* Cột phải: Thông tin đơn hàng + Nút MUA LẠI */}
                    <aside className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5 sticky top-28">
                        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                            <ReceiptText className="w-5 h-5 text-zen-cyan" />
                            <h2 className="text-base sm:text-lg font-extrabold text-zen-navy">
                                Thông tin đơn hàng
                            </h2>
                        </div>

                        <dl className="space-y-3 text-sm">
                            <div className="flex items-center justify-between gap-3">
                                <dt className="text-slate-500">Mã đơn hàng</dt>
                                <dd className="font-extrabold text-zen-navy">
                                    {failedOrder.order_code}
                                </dd>
                            </div>

                            <div className="flex items-center justify-between gap-3">
                                <dt className="text-slate-500">Số lượng sản phẩm</dt>
                                <dd className="font-semibold text-zen-navy">
                                    {totalQuantity}
                                </dd>
                            </div>

                            <div className="flex items-center justify-between gap-3">
                                <dt className="text-slate-500">Tổng tiền hàng</dt>
                                <dd className="font-semibold text-zen-navy">
                                    {formatVnd(merchandiseSubtotal)}
                                </dd>
                            </div>

                            <div className="flex items-start justify-between gap-3">
                                <dt className="text-slate-500 shrink-0">
                                    Phương thức thanh toán
                                </dt>
                                <dd className="font-semibold text-zen-navy text-right">
                                    {paymentLabel}
                                </dd>
                            </div>

                            <div className="flex items-center justify-between gap-3">
                                <dt className="text-slate-500">
                                    Giảm giá
                                    {failedOrder.coupon_code
                                        ? ` (${failedOrder.coupon_code})`
                                        : ''}
                                </dt>
                                <dd
                                    className={`font-semibold ${
                                        discountAmount > 0
                                            ? 'text-emerald-600'
                                            : 'text-slate-700'
                                    }`}
                                >
                                    {discountAmount > 0
                                        ? `-${formatVnd(discountAmount)}`
                                        : '0đ'}
                                </dd>
                            </div>

                            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                                <dt className="font-semibold text-slate-700">Tổng tiền</dt>
                                <dd className="font-bold text-zen-navy text-base">
                                    {formatVnd(totalAmount)}
                                </dd>
                            </div>

                            <div className="flex items-center justify-between gap-3">
                                <dt className="font-bold text-zen-navy">
                                    Cần thanh toán
                                </dt>
                                <dd className="text-xl font-extrabold text-red-600">
                                    {formatVnd(payableAmount)}
                                </dd>
                            </div>
                        </dl>

                        <div className="pt-2">
                            <button
                                type="button"
                                onClick={handleRebuy}
                                disabled={rebuying || rebuyItems.length === 0}
                                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-sm uppercase tracking-wider shadow-sm transition disabled:opacity-60"
                            >
                                <RotateCcw
                                    className={`w-4 h-4 ${rebuying ? 'animate-spin' : ''}`}
                                />
                                <span>{rebuying ? 'ĐANG XỬ LÝ...' : 'MUA LẠI'}</span>
                            </button>
                        </div>
                    </aside>
                </div>
            </div>
        </ClientLayout>
    );
}
