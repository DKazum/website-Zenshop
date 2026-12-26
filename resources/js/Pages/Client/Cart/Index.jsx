import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Minus,
    Plus,
    ShieldCheck,
    ShoppingBag,
    Tag,
    Trash2,
    X,
} from 'lucide-react';
import { useState } from 'react';
import FallbackImage from '@/Components/Client/FallbackImage';
import ClientLayout from '@/Layouts/ClientLayout';
import { formatVnd } from '@/Utils/format';

export default function CartIndex({
    cartItems = [],
    subtotal = 0,
    appliedCoupon = null,
    discountAmount = 0,
    total = 0,
}) {
    const { storeInfo } = usePage().props;
    const storeAddress =
        storeInfo?.address || '123 Nguyễn Văn Linh, Quận 7, TP.HCM';
    const [updatingId, setUpdatingId] = useState(null);

    const couponForm = useForm({
        code: appliedCoupon?.code ?? '',
    });

    const flushHistoryCache = () => {
        if (typeof router.flushAll === 'function') {
            router.flushAll();
        }
    };

    const handleUpdateQty = (item, nextQty) => {
        if (nextQty < 1 || nextQty > item.stock_quantity || updatingId) {
            return;
        }
        setUpdatingId(item.id);
        router.patch(
            `/cart/items/${item.id}`,
            { quantity: nextQty },
            {
                preserveScroll: true,
                onSuccess: () => flushHistoryCache(),
                onFinish: () => setUpdatingId(null),
            },
        );
    };

    const handleRemoveItem = (item) => {
        if (updatingId) {
            return;
        }
        setUpdatingId(item.id);
        router.delete(`/cart/items/${item.id}`, {
            preserveScroll: true,
            onSuccess: () => flushHistoryCache(),
            onFinish: () => setUpdatingId(null),
        });
    };

    const handleApplyCoupon = (e) => {
        e.preventDefault();
        couponForm.clearErrors();
        couponForm.post('/cart/apply-coupon', {
            preserveScroll: true,
        });
    };

    const handleRemoveCoupon = () => {
        router.delete('/cart/coupon', {
            preserveScroll: true,
            onSuccess: () => couponForm.setData('code', ''),
        });
    };

    return (
        <ClientLayout>
            <Head title="Giỏ hàng" />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
                {/* Breadcrumb & Tiêu đề */}
                <div className="space-y-1.5">
                    <nav className="text-xs sm:text-sm text-slate-500 flex items-center gap-2">
                        <Link href="/" className="hover:text-zen-cyan transition">
                            Trang chủ
                        </Link>
                        <span>/</span>
                        <span className="text-zen-navy font-medium">Giỏ hàng</span>
                    </nav>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-zen-navy">
                        Giỏ hàng của bạn
                    </h1>
                </div>

                {cartItems.length === 0 ? (
                    <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-sm space-y-4">
                        <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                            <ShoppingBag className="w-8 h-8" />
                        </div>
                        <div className="space-y-1">
                            <h2 className="text-lg font-extrabold text-zen-navy">
                                Giỏ hàng của bạn đang trống
                            </h2>
                            <p className="text-sm text-slate-500">
                                Hãy lựa chọn linh kiện chính hãng hoặc tự xây dựng cấu hình PC cho riêng bạn.
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                            <Link
                                href="/products"
                                className="px-5 py-2.5 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-bold transition"
                            >
                                Khám phá sản phẩm
                            </Link>
                            <Link
                                href="/pc-builder"
                                className="px-5 py-2.5 rounded-xl border border-slate-200 hover:border-zen-cyan text-zen-navy text-sm font-semibold transition"
                            >
                                Build PC ngay
                            </Link>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* Cột trái: Danh sách sản phẩm + Mã giảm giá */}
                        <div className="lg:col-span-8 space-y-5">
                            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100 overflow-hidden">
                                {cartItems.map((item) => {
                                    const busy = updatingId === item.id;
                                    return (
                                        <div
                                            key={item.id}
                                            className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                        >
                                            <div className="flex items-center gap-4 min-w-0 flex-1">
                                                <Link
                                                    href={
                                                        item.product_slug
                                                            ? `/products/${item.product_slug}`
                                                            : '/products'
                                                    }
                                                    className="shrink-0"
                                                >
                                                    <FallbackImage
                                                        src={item.image_url}
                                                        alt={item.product_name}
                                                        className="w-20 h-20 rounded-xl object-contain border border-slate-200 bg-slate-50 p-1.5"
                                                        fallbackClassName="w-20 h-20 rounded-xl border border-slate-200"
                                                        iconClassName="w-6 h-6 text-slate-400"
                                                        fallbackLabel=""
                                                    />
                                                </Link>

                                                <div className="min-w-0 flex-1 space-y-1">
                                                    <Link
                                                        href={
                                                            item.product_slug
                                                                ? `/products/${item.product_slug}`
                                                                : '/products'
                                                        }
                                                        className="block text-sm sm:text-base font-bold text-zen-navy hover:text-zen-cyan transition truncate"
                                                    >
                                                        {item.product_name}
                                                    </Link>
                                                    <p className="text-xs text-slate-500 truncate">
                                                        {item.variant_name} • SKU: {item.sku}
                                                    </p>
                                                    <p className="text-sm font-bold text-zen-cyan">
                                                        {formatVnd(item.unit_price)}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                                                {/* Bộ tăng/giảm số lượng */}
                                                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50">
                                                    <button
                                                        type="button"
                                                        disabled={busy || item.quantity <= 1}
                                                        onClick={() =>
                                                            handleUpdateQty(item, item.quantity - 1)
                                                        }
                                                        aria-label="Giảm số lượng"
                                                        className="w-8 h-8 flex items-center justify-center text-slate-600 hover:text-zen-cyan disabled:opacity-40"
                                                    >
                                                        <Minus className="w-3.5 h-3.5" />
                                                    </button>
                                                    <span className="w-9 text-center text-sm font-bold text-zen-navy">
                                                        {item.quantity}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        disabled={
                                                            busy ||
                                                            item.quantity >= item.stock_quantity
                                                        }
                                                        onClick={() =>
                                                            handleUpdateQty(item, item.quantity + 1)
                                                        }
                                                        aria-label="Tăng số lượng"
                                                        className="w-8 h-8 flex items-center justify-center text-slate-600 hover:text-zen-cyan disabled:opacity-40"
                                                    >
                                                        <Plus className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>

                                                {/* Thành tiền dòng */}
                                                <div className="text-right min-w-[105px]">
                                                    <p className="text-xs text-slate-400">
                                                        Thành tiền
                                                    </p>
                                                    <p className="text-sm font-extrabold text-zen-navy">
                                                        {formatVnd(item.subtotal)}
                                                    </p>
                                                </div>

                                                {/* Nút xóa */}
                                                <button
                                                    type="button"
                                                    disabled={busy}
                                                    onClick={() => handleRemoveItem(item)}
                                                    aria-label="Xóa sản phẩm"
                                                    className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Khung nhập Mã giảm giá */}
                            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
                                <div className="flex items-center gap-2 text-sm font-bold text-zen-navy">
                                    <Tag className="w-4 h-4 text-zen-cyan" />
                                    <span>Mã giảm giá (Coupon)</span>
                                </div>

                                <form
                                    onSubmit={handleApplyCoupon}
                                    className="flex flex-col sm:flex-row gap-2.5"
                                >
                                    <input
                                        type="text"
                                        value={couponForm.data.code}
                                        onChange={(e) =>
                                            couponForm.setData('code', e.target.value.toUpperCase())
                                        }
                                        placeholder="Nhập mã giảm giá (VD: LAPTOP8, ZENPC500)..."
                                        className="flex-1 rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan uppercase font-semibold"
                                    />
                                    <button
                                        type="submit"
                                        disabled={couponForm.processing}
                                        className="px-5 py-2.5 rounded-xl bg-zen-navy hover:bg-zen-navy-light text-white text-sm font-bold transition disabled:opacity-60 shrink-0"
                                    >
                                        {couponForm.processing ? 'Đang kiểm tra...' : 'Áp dụng'}
                                    </button>
                                </form>

                                {couponForm.errors.code && (
                                    <p className="text-xs text-red-600 font-medium">
                                        {couponForm.errors.code}
                                    </p>
                                )}

                                {appliedCoupon && (
                                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                                        <span>
                                            Đang áp dụng mã <strong>{appliedCoupon.code}</strong>{' '}
                                            (Giảm {formatVnd(discountAmount)})
                                        </span>
                                        <button
                                            type="button"
                                            onClick={handleRemoveCoupon}
                                            aria-label="Gỡ mã giảm giá"
                                            className="p-0.5 rounded hover:bg-emerald-100 text-emerald-800"
                                        >
                                            <X className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Cột phải: Tóm tắt đơn hàng */}
                        <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5 sticky top-28">
                            <h2 className="text-lg font-extrabold text-zen-navy pb-3 border-b border-slate-100">
                                Tóm tắt đơn hàng
                            </h2>

                            <div className="space-y-3 text-sm">
                                <div className="flex items-center justify-between text-slate-600">
                                    <span>Tạm tính</span>
                                    <span className="font-semibold text-zen-navy">
                                        {formatVnd(subtotal)}
                                    </span>
                                </div>

                                {discountAmount > 0 && (
                                    <div className="flex items-center justify-between text-emerald-600">
                                        <span>
                                            Giảm giá
                                            {appliedCoupon ? ` (${appliedCoupon.code})` : ''}
                                        </span>
                                        <span className="font-bold">
                                            -{formatVnd(discountAmount)}
                                        </span>
                                    </div>
                                )}

                                <div className="flex items-start justify-between gap-3 text-slate-600">
                                    <span className="shrink-0">Nhận hàng</span>
                                    <span className="font-semibold text-zen-cyan text-right">
                                        Nhận trực tiếp tại cửa hàng ({storeAddress})
                                    </span>
                                </div>

                                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                                    <span className="font-bold text-zen-navy">
                                        Tổng thanh toán
                                    </span>
                                    <span className="text-zen-cyan text-2xl font-bold">
                                        {formatVnd(total)}
                                    </span>
                                </div>
                            </div>

                            <Link
                                href="/checkout"
                                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white font-bold text-sm shadow-sm transition"
                            >
                                <span>Tiến hành thanh toán</span>
                                <ArrowRight className="w-4 h-4" />
                            </Link>

                            <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
                                <ShieldCheck className="w-4 h-4 text-zen-cyan shrink-0" />
                                <span>
                                    Kiểm tra tồn kho tự động, bảo hành chính hãng 100%.
                                </span>
                            </div>
                        </aside>
                    </div>
                )}
            </div>
        </ClientLayout>
    );
}
