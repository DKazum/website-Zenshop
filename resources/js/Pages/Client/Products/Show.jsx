import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    Check,
    CheckCircle2,
    Clock,
    Copy,
    LogIn,
    MessageSquare,
    Minus,
    Plus,
    Send,
    ShieldCheck,
    ShoppingCart,
    Star,
    Tag,
    Trash2,
    Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import FallbackImage from '@/Components/Client/FallbackImage';
import ProductCard from '@/Components/Client/ProductCard';
import ClientLayout from '@/Layouts/ClientLayout';
import {
    copyToClipboard,
    formatSpecLabel,
    formatSpecValue,
    formatVnd,
} from '@/Utils/format';

const RATING_LABELS = {
    1: 'Rất tệ',
    2: 'Chưa tốt',
    3: 'Bình thường',
    4: 'Hài lòng',
    5: 'Tuyệt vời',
};

function RatingStars({ value = 0, size = 'w-4 h-4' }) {
    const rounded = Math.round(Number(value) || 0);
    return (
        <div className="inline-flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((star) => (
                <Star
                    key={star}
                    className={`${size} ${
                        star <= rounded
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-200'
                    }`}
                />
            ))}
        </div>
    );
}

export default function ProductShow({
    product,
    coupons = [],
    relatedProducts = [],
    reviews = [],
    reviewSummary = { total: 0, average: 0, counts: {} },
    myReview = null,
}) {
    const { auth, flash } = usePage().props;
    const currentUser = auth?.user ?? null;

    const variants = product?.variants ?? [];
    const defaultVariant =
        variants.find((v) => v.stock_quantity > 0) ?? variants[0] ?? null;

    const [selectedVariantId, setSelectedVariantId] = useState(
        defaultVariant?.id ?? null,
    );
    const [activeImage, setActiveImage] = useState(
        defaultVariant?.image_url || product?.thumbnail || '',
    );
    const [quantity, setQuantity] = useState(1);
    const [submitting, setSubmitting] = useState(false);
    const [copiedCode, setCopiedCode] = useState('');
    const [toastText, setToastText] = useState(null);
    const [hoverStar, setHoverStar] = useState(0);
    const [deletingReview, setDeletingReview] = useState(false);

    const reviewForm = useForm({
        rating: myReview?.rating ?? 5,
        comment: myReview?.comment ?? '',
    });

    useEffect(() => {
        reviewForm.setData({
            rating: myReview?.rating ?? 5,
            comment: myReview?.comment ?? '',
        });
    }, [myReview?.id, myReview?.rating, myReview?.comment]);

    useEffect(() => {
        if (flash?.success) {
            setToastText(flash.success);
        } else if (flash?.error) {
            setToastText(flash.error);
        }
    }, [flash?.success, flash?.error]);

    const selectedVariant = useMemo(
        () => variants.find((v) => v.id === selectedVariantId) ?? defaultVariant,
        [variants, selectedVariantId, defaultVariant],
    );

    const galleryImages = useMemo(() => {
        const list = [];
        if (product?.thumbnail) {
            list.push({ url: product.thumbnail, variantId: null });
        }
        variants.forEach((v) => {
            if (v.image_url) {
                list.push({ url: v.image_url, variantId: v.id });
            }
        });
        const unique = [];
        const seen = new Set();
        for (const item of list) {
            if (!seen.has(item.url)) {
                seen.add(item.url);
                unique.push(item);
            }
        }
        return unique;
    }, [product?.thumbnail, variants]);

    const stockQty = Number(selectedVariant?.stock_quantity ?? 0);
    const isOutOfStock = stockQty <= 0;

    const price = Number(selectedVariant?.price ?? 0);
    const rawSale = selectedVariant?.sale_price;
    const hasSale =
        rawSale !== null &&
        rawSale !== undefined &&
        Number(rawSale) > 0 &&
        Number(rawSale) < price;
    const displayPrice = hasSale ? Number(rawSale) : price;
    const discountPercent = hasSale
        ? Math.round(((price - displayPrice) / price) * 100)
        : 0;

    const specEntries = Object.entries(product?.specifications ?? {}).filter(
        ([, val]) => val !== null && val !== undefined && val !== '',
    );

    const handleSelectVariant = (variant) => {
        setSelectedVariantId(variant.id);
        setActiveImage(variant.image_url || product.thumbnail || '');
        if (variant.stock_quantity > 0) {
            setQuantity((prev) => Math.min(Math.max(1, prev), variant.stock_quantity));
        } else {
            setQuantity(1);
        }
    };

    const handleAddToCart = (redirectToCart = false) => {
        if (!selectedVariant || isOutOfStock || submitting) {
            return;
        }
        setSubmitting(true);
        router.post(
            '/cart/quick-add',
            {
                product_variant_id: selectedVariant.id,
                quantity,
                redirect_to_cart: redirectToCart,
            },
            {
                preserveScroll: !redirectToCart,
                onSuccess: () => {
                    if (typeof router.flushAll === 'function') {
                        router.flushAll();
                    }
                    if (!redirectToCart) {
                        setToastText(`Đã thêm ${quantity} x "${product.name}" vào giỏ hàng.`);
                    }
                },
                onFinish: () => setSubmitting(false),
            },
        );
    };

    const handleCopyCoupon = async (code) => {
        try {
            await copyToClipboard(code);
            setCopiedCode(code);
            setToastText(`Đã sao chép mã giảm giá ${code}!`);
            setTimeout(() => setCopiedCode(''), 2000);
        } catch {
            setToastText(`Mã giảm giá: ${code}`);
        }
    };

    const handleReviewSubmit = (e) => {
        e.preventDefault();
        reviewForm.post(`/products/${product.id}/reviews`, {
            preserveScroll: true,
        });
    };

    const handleDeleteReview = (reviewId) => {
        if (deletingReview) {
            return;
        }
        if (!window.confirm('Xác nhận xóa đánh giá của bạn?')) {
            return;
        }
        setDeletingReview(true);
        router.delete(`/reviews/${reviewId}`, {
            preserveScroll: true,
            onFinish: () => setDeletingReview(false),
        });
    };

    const totalReviews = Number(reviewSummary?.total ?? 0);
    const averageRating = Number(reviewSummary?.average ?? 0);
    const starCounts = reviewSummary?.counts ?? {};

    return (
        <ClientLayout toastMessage={toastText} onClearToast={() => setToastText(null)}>
            <Head title={product.name} />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
                {/* Breadcrumb */}
                <nav className="text-xs sm:text-sm text-slate-500 flex flex-wrap items-center gap-2">
                    <Link href="/" className="hover:text-zen-cyan transition">
                        Trang chủ
                    </Link>
                    <span>/</span>
                    {product.category && (
                        <>
                            <Link
                                href={`/products?category=${product.category.slug}`}
                                className="hover:text-zen-cyan transition"
                            >
                                {product.category.name}
                            </Link>
                            <span>/</span>
                        </>
                    )}
                    <span className="text-zen-navy font-medium truncate">
                        {product.name}
                    </span>
                </nav>

                {/* Khối trên chia 2 cột */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-8 shadow-sm">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                        {/* Cột trái: Ảnh lớn + thumbnail */}
                        <div className="lg:col-span-5 space-y-4">
                            <div className="relative aspect-square rounded-2xl border border-slate-100 bg-slate-50 overflow-hidden p-6">
                                {hasSale && discountPercent > 0 && (
                                    <span className="absolute top-4 left-4 z-10 px-2.5 py-1 rounded-lg bg-red-600 text-white text-xs font-extrabold shadow-sm">
                                        -{discountPercent}%
                                    </span>
                                )}
                                <FallbackImage
                                    src={activeImage}
                                    alt={product.name}
                                    className={`w-full h-full object-contain ${
                                        isOutOfStock ? 'opacity-50 grayscale' : ''
                                    }`}
                                    fallbackClassName="w-full h-full rounded-xl"
                                    fallbackLabel={product.name}
                                />
                            </div>

                            {galleryImages.length > 0 && (
                                <div className="flex flex-wrap gap-2.5">
                                    {galleryImages.map((img, idx) => {
                                        const isActive = activeImage === img.url;
                                        return (
                                            <button
                                                key={`${img.url}-${idx}`}
                                                type="button"
                                                onClick={() => {
                                                    setActiveImage(img.url);
                                                    if (img.variantId) {
                                                        const v = variants.find(
                                                            (item) => item.id === img.variantId,
                                                        );
                                                        if (v) handleSelectVariant(v);
                                                    }
                                                }}
                                                className={`w-16 h-16 rounded-xl border p-1.5 bg-slate-50 overflow-hidden transition ${
                                                    isActive
                                                        ? 'border-zen-cyan ring-2 ring-zen-cyan/25'
                                                        : 'border-slate-200 hover:border-zen-cyan'
                                                }`}
                                            >
                                                <FallbackImage
                                                    src={img.url}
                                                    alt={product.name}
                                                    className="w-full h-full object-contain"
                                                    fallbackClassName="w-full h-full rounded"
                                                    iconClassName="w-4 h-4 text-slate-400"
                                                    fallbackLabel=""
                                                />
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Cột phải: Thông tin mua hàng */}
                        <div className="lg:col-span-7 space-y-5">
                            <div className="space-y-2">
                                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                                    {product.brand && (
                                        <Link
                                            href={`/products?brand=${product.brand.slug}`}
                                            className="px-2.5 py-1 rounded-md bg-zen-navy text-white font-bold"
                                        >
                                            {product.brand.name}
                                        </Link>
                                    )}
                                    <span className="text-slate-500 font-medium">
                                        SKU:{' '}
                                        <strong className="text-slate-800">
                                            {selectedVariant?.sku ?? '—'}
                                        </strong>
                                    </span>
                                    {totalReviews > 0 && (
                                        <a
                                            href="#product-reviews"
                                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-700 font-bold hover:border-amber-400 transition"
                                        >
                                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                            <span>{averageRating}</span>
                                            <span className="font-normal text-slate-500">
                                                ({totalReviews} đánh giá)
                                            </span>
                                        </a>
                                    )}
                                </div>

                                <h1 className="text-2xl sm:text-3xl font-extrabold text-zen-navy leading-snug">
                                    {product.name}
                                </h1>

                                <div className="flex flex-wrap items-center gap-2 pt-1">
                                    {isOutOfStock ? (
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-500 text-xs font-semibold">
                                            <Clock className="w-3.5 h-3.5" />
                                            <span>
                                                Tạm hết hàng • Bảo hành {product.warranty_months} tháng
                                            </span>
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                            <span>
                                                Còn hàng ({stockQty} sản phẩm) • Bảo hành{' '}
                                                {product.warranty_months} tháng
                                            </span>
                                        </span>
                                    )}
                                </div>
                            </div>

                            {/* Giá bán */}
                            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex flex-wrap items-baseline gap-3">
                                <span className="text-zen-cyan text-3xl font-bold">
                                    {formatVnd(displayPrice)}
                                </span>
                                {hasSale && (
                                    <>
                                        <span className="text-base text-slate-400 line-through">
                                            {formatVnd(price)}
                                        </span>
                                        <span className="px-2 py-0.5 rounded bg-red-100 text-red-600 text-xs font-bold">
                                            Tiết kiệm {discountPercent}%
                                        </span>
                                    </>
                                )}
                            </div>

                            {/* Chọn biến thể */}
                            {variants.length > 0 && (
                                <div className="space-y-2">
                                    <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                                        Phiên bản / Cấu hình
                                    </p>
                                    <div className="flex flex-wrap gap-2.5">
                                        {variants.map((variant) => {
                                            const active = selectedVariant?.id === variant.id;
                                            const vPrice =
                                                variant.sale_price && variant.sale_price < variant.price
                                                    ? variant.sale_price
                                                    : variant.price;
                                            return (
                                                <button
                                                    key={variant.id}
                                                    type="button"
                                                    onClick={() => handleSelectVariant(variant)}
                                                    className={`px-3.5 py-2 rounded-xl border text-left transition ${
                                                        active
                                                            ? 'border-zen-cyan bg-cyan-50/70 ring-1 ring-zen-cyan'
                                                            : 'border-slate-200 bg-white hover:border-zen-cyan'
                                                    }`}
                                                >
                                                    <div className="text-xs font-bold text-zen-navy">
                                                        {variant.variant_name}
                                                    </div>
                                                    <div className="text-xs font-semibold text-zen-cyan mt-0.5">
                                                        {formatVnd(vPrice)}
                                                        {variant.stock_quantity === 0 && (
                                                            <span className="text-slate-400 font-normal">
                                                                {' '}
                                                                (Hết hàng)
                                                            </span>
                                                        )}
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Gợi ý mã giảm giá */}
                            {coupons.length > 0 && (
                                <div className="rounded-xl border border-cyan-100 bg-cyan-50/40 p-4 space-y-2.5">
                                    <p className="text-xs font-bold text-zen-navy flex items-center gap-1.5">
                                        <Tag className="w-4 h-4 text-zen-cyan" />
                                        <span>Mã giảm giá đang áp dụng</span>
                                    </p>
                                    <div className="flex flex-wrap gap-2">
                                        {coupons.map((coupon) => {
                                            const label =
                                                coupon.discount_type === 'percent'
                                                    ? `Giảm ${Math.round(coupon.discount_value)}%`
                                                    : `Giảm ${formatVnd(coupon.discount_value)}`;
                                            const copied = copiedCode === coupon.code;
                                            return (
                                                <button
                                                    key={coupon.id}
                                                    type="button"
                                                    onClick={() => handleCopyCoupon(coupon.code)}
                                                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-cyan-200 hover:border-zen-cyan text-xs transition"
                                                >
                                                    <span className="font-extrabold text-zen-cyan">
                                                        {coupon.code}
                                                    </span>
                                                    <span className="text-slate-600">{label}</span>
                                                    {copied ? (
                                                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                                                    ) : (
                                                        <Copy className="w-3.5 h-3.5 text-slate-400" />
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Số lượng & Nút hành động */}
                            <div className="pt-2 space-y-4">
                                <div className="flex items-center gap-4">
                                    <span className="text-sm font-semibold text-slate-700">
                                        Số lượng:
                                    </span>
                                    <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
                                        <button
                                            type="button"
                                            disabled={isOutOfStock || quantity <= 1}
                                            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                                            aria-label="Giảm số lượng"
                                            className="w-9 h-9 flex items-center justify-center text-slate-600 hover:text-zen-cyan disabled:opacity-40"
                                        >
                                            <Minus className="w-4 h-4" />
                                        </button>
                                        <span className="w-11 text-center text-sm font-bold text-zen-navy">
                                            {isOutOfStock ? 0 : quantity}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={isOutOfStock || quantity >= stockQty}
                                            onClick={() =>
                                                setQuantity((q) => Math.min(stockQty, q + 1))
                                            }
                                            aria-label="Tăng số lượng"
                                            className="w-9 h-9 flex items-center justify-center text-slate-600 hover:text-zen-cyan disabled:opacity-40"
                                        >
                                            <Plus className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        disabled={isOutOfStock || submitting}
                                        onClick={() => handleAddToCart(false)}
                                        className="inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl border-2 border-zen-cyan text-zen-cyan hover:bg-cyan-50 font-bold text-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <ShoppingCart className="w-4 h-4" />
                                        <span>Thêm vào giỏ</span>
                                    </button>

                                    <button
                                        type="button"
                                        disabled={isOutOfStock || submitting}
                                        onClick={() => handleAddToCart(true)}
                                        className="inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white font-bold text-sm shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <Zap className="w-4 h-4" />
                                        <span>{isOutOfStock ? 'Tạm hết hàng' : 'Mua ngay'}</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Khối dưới chia 2 cột: Thông số kỹ thuật & Mô tả sản phẩm */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                        <h2 className="text-lg font-extrabold text-zen-navy pb-3 border-b border-slate-100">
                            Thông số kỹ thuật
                        </h2>
                        {specEntries.length > 0 ? (
                            <table className="w-full text-sm border-collapse">
                                <tbody className="divide-y divide-slate-100">
                                    {specEntries.map(([key, value], idx) => (
                                        <tr
                                            key={key}
                                            className={idx % 2 === 0 ? 'bg-slate-50/70' : 'bg-white'}
                                        >
                                            <td className="py-2.5 px-3 font-medium text-slate-600 w-2/5">
                                                {formatSpecLabel(
                                                    key,
                                                    product.category?.attribute_schema ?? [],
                                                )}
                                            </td>
                                            <td className="py-2.5 px-3 font-semibold text-zen-navy">
                                                {formatSpecValue(key, value)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <p className="text-sm text-slate-500">
                                Thông số kỹ thuật đang được cập nhật.
                            </p>
                        )}
                    </section>

                    <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                        <h2 className="text-lg font-extrabold text-zen-navy pb-3 border-b border-slate-100">
                            Mô tả sản phẩm
                        </h2>
                        <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                            {product.description ||
                                `${product.name} là sản phẩm chính hãng bảo hành ${product.warranty_months} tháng tại Zenshop.`}
                        </div>

                        <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-2.5 text-xs text-slate-500">
                            <ShieldCheck className="w-4 h-4 text-zen-cyan shrink-0" />
                            <span>
                                Cam kết chính hãng 100% • Hỗ trợ kích hoạt bảo hành điện tử qua Serial/IMEI.
                            </span>
                        </div>
                    </section>
                </div>

                {/* Sản phẩm liên quan */}
                {relatedProducts.length > 0 && (
                    <section className="space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg sm:text-xl font-extrabold text-zen-navy">
                                Sản phẩm liên quan
                            </h2>
                            {product.category && (
                                <Link
                                    href={`/products?category=${product.category.slug}`}
                                    className="text-sm font-semibold text-zen-cyan hover:text-zen-cyan-hover"
                                >
                                    Xem thêm {product.category.name}
                                </Link>
                            )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {relatedProducts.map((item) => (
                                <ProductCard
                                    key={item.id}
                                    product={item}
                                    onQuickAdded={(msg) => setToastText(msg)}
                                />
                            ))}
                        </div>
                    </section>
                )}

                {/* Đánh giá & Bình luận */}
                <section
                    id="product-reviews"
                    className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6"
                >
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                        <div className="flex items-center gap-2.5">
                            <MessageSquare className="w-5 h-5 text-zen-cyan" />
                            <h2 className="text-lg sm:text-xl font-extrabold text-zen-navy">
                                Đánh giá &amp; Bình luận
                            </h2>
                        </div>
                        <span className="text-xs sm:text-sm font-semibold text-slate-500">
                            {totalReviews} đánh giá từ khách hàng
                        </span>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        {/* Tổng quan sao */}
                        <div className="lg:col-span-5 rounded-2xl bg-slate-50 border border-slate-200/80 p-5 space-y-4">
                            <div className="flex items-center gap-4">
                                <div className="text-center">
                                    <div className="text-4xl font-extrabold text-zen-navy">
                                        {totalReviews > 0
                                            ? averageRating.toFixed(1)
                                            : '0.0'}
                                    </div>
                                    <div className="text-xs text-slate-400 font-semibold">
                                        trên 5 sao
                                    </div>
                                </div>
                                <div className="space-y-1">
                                    <RatingStars value={averageRating} size="w-5 h-5" />
                                    <p className="text-xs text-slate-500">
                                        {totalReviews > 0
                                            ? `Dựa trên ${totalReviews} lượt nhận xét`
                                            : 'Chưa có đánh giá nào'}
                                    </p>
                                </div>
                            </div>

                            <div className="space-y-1.5 pt-2 border-t border-slate-200/70">
                                {[5, 4, 3, 2, 1].map((star) => {
                                    const count = Number(starCounts[star] ?? 0);
                                    const pct =
                                        totalReviews > 0
                                            ? Math.round((count / totalReviews) * 100)
                                            : 0;
                                    return (
                                        <div
                                            key={star}
                                            className="flex items-center gap-2.5 text-xs"
                                        >
                                            <span className="w-11 font-semibold text-slate-600 flex items-center gap-1">
                                                <span>{star}</span>
                                                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                            </span>
                                            <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
                                                <div
                                                    className="h-full rounded-full bg-amber-400 transition-all"
                                                    style={{ width: `${pct}%` }}
                                                />
                                            </div>
                                            <span className="w-7 text-right text-slate-500 font-medium">
                                                {count}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Form gửi/cập nhật đánh giá hoặc lời mời đăng nhập */}
                        <div className="lg:col-span-7">
                            {currentUser ? (
                                <form
                                    onSubmit={handleReviewSubmit}
                                    className="rounded-2xl border border-slate-200 p-5 space-y-4"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <h3 className="text-sm font-extrabold text-zen-navy">
                                            {myReview
                                                ? 'Cập nhật đánh giá của bạn'
                                                : 'Gửi đánh giá sản phẩm'}
                                        </h3>

                                        {myReview && (
                                            <button
                                                type="button"
                                                disabled={deletingReview}
                                                onClick={() =>
                                                    handleDeleteReview(myReview.id)
                                                }
                                                className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700 hover:underline disabled:opacity-50"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                                <span>Xóa đánh giá của tôi</span>
                                            </button>
                                        )}
                                    </div>

                                    {myReview && !myReview.is_visible && (
                                        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                                            Đánh giá trước đó của bạn hiện đang tạm ẩn. Bạn có thể chỉnh sửa và gửi lại.
                                        </p>
                                    )}

                                    <div className="space-y-1.5">
                                        <label className="block text-xs font-bold text-slate-600">
                                            Mức độ hài lòng của bạn:
                                        </label>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <div
                                                className="inline-flex items-center gap-1"
                                                onMouseLeave={() => setHoverStar(0)}
                                            >
                                                {[1, 2, 3, 4, 5].map((star) => {
                                                    const activeStar =
                                                        hoverStar || reviewForm.data.rating;
                                                    return (
                                                        <button
                                                            key={star}
                                                            type="button"
                                                            onMouseEnter={() =>
                                                                setHoverStar(star)
                                                            }
                                                            onClick={() =>
                                                                reviewForm.setData(
                                                                    'rating',
                                                                    star,
                                                                )
                                                            }
                                                            className="p-1 focus:outline-none transition transform hover:scale-110"
                                                            aria-label={`${star} sao`}
                                                        >
                                                            <Star
                                                                className={`w-6 h-6 ${
                                                                    star <= activeStar
                                                                        ? 'fill-amber-400 text-amber-400'
                                                                        : 'text-slate-300'
                                                                }`}
                                                            />
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                            <span className="text-xs font-bold text-zen-cyan">
                                                {
                                                    RATING_LABELS[
                                                        hoverStar || reviewForm.data.rating
                                                    ]
                                                }{' '}
                                                ({hoverStar || reviewForm.data.rating}/5)
                                            </span>
                                        </div>
                                        {reviewForm.errors.rating && (
                                            <p className="text-xs text-red-600">
                                                {reviewForm.errors.rating}
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label
                                            htmlFor="review_comment"
                                            className="block text-xs font-bold text-slate-600 mb-1.5"
                                        >
                                            Nội dung bình luận *
                                        </label>
                                        <textarea
                                            id="review_comment"
                                            rows={3}
                                            value={reviewForm.data.comment}
                                            onChange={(e) =>
                                                reviewForm.setData(
                                                    'comment',
                                                    e.target.value,
                                                )
                                            }
                                            required
                                            placeholder="Chia sẻ trải nghiệm thực tế của bạn về hiệu năng, nhiệt độ, chất lượng hoàn thiện..."
                                            className="w-full rounded-xl border-slate-200 bg-slate-50 py-2.5 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                        />
                                        {reviewForm.errors.comment && (
                                            <p className="mt-1 text-xs text-red-600">
                                                {reviewForm.errors.comment}
                                            </p>
                                        )}
                                    </div>

                                    <button
                                        type="submit"
                                        disabled={reviewForm.processing}
                                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-bold shadow-sm transition disabled:opacity-60"
                                    >
                                        <Send className="w-4 h-4" />
                                        <span>
                                            {reviewForm.processing
                                                ? 'Đang gửi...'
                                                : myReview
                                                ? 'Cập nhật đánh giá'
                                                : 'Gửi đánh giá'}
                                        </span>
                                    </button>
                                </form>
                            ) : (
                                <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center space-y-3">
                                    <p className="text-sm font-bold text-zen-navy">
                                        Bạn đã trải nghiệm {product.name}?
                                    </p>
                                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                                        Đăng nhập tài khoản Zenshop để chấm điểm sao và chia sẻ nhận xét giúp cộng đồng chọn đúng linh kiện phù hợp.
                                    </p>
                                    <div>
                                        <Link
                                            href="/login"
                                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zen-navy hover:bg-zen-navy-light text-white text-sm font-bold transition"
                                        >
                                            <LogIn className="w-4 h-4 text-zen-cyan" />
                                            <span>Đăng nhập để đánh giá</span>
                                        </Link>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Danh sách đánh giá đang hiển thị */}
                    <div className="pt-2">
                        {reviews.length === 0 ? (
                            <div className="py-8 text-center text-sm text-slate-500 border-t border-slate-100">
                                Chưa có nhận xét nào cho sản phẩm này. Hãy là người đầu tiên đánh giá!
                            </div>
                        ) : (
                            <ul className="divide-y divide-slate-100 border-t border-slate-100">
                                {reviews.map((rev) => {
                                    const initial = String(rev.user_name || 'Z')
                                        .trim()
                                        .charAt(0)
                                        .toUpperCase();
                                    const isOwner =
                                        currentUser &&
                                        Number(currentUser.id) === Number(rev.user_id);

                                    return (
                                        <li key={rev.id} className="py-5 space-y-2.5">
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div className="flex flex-wrap items-center gap-2.5">
                                                    <span className="w-8 h-8 rounded-full bg-zen-navy text-zen-cyan font-extrabold text-xs flex items-center justify-center shrink-0">
                                                        {initial}
                                                    </span>
                                                    <div>
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="text-sm font-bold text-zen-navy">
                                                                {rev.user_name}
                                                            </span>
                                                            {rev.is_verified_purchase && (
                                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                                                                    <CheckCircle2 className="w-3 h-3" />
                                                                    <span>Đã mua hàng</span>
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="flex items-center gap-2 mt-0.5">
                                                            <RatingStars
                                                                value={rev.rating}
                                                                size="w-3.5 h-3.5"
                                                            />
                                                            <span className="text-[11px] text-slate-400">
                                                                {rev.created_at}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {isOwner && (
                                                    <button
                                                        type="button"
                                                        disabled={deletingReview}
                                                        onClick={() =>
                                                            handleDeleteReview(rev.id)
                                                        }
                                                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-red-600 transition"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                        <span>Xóa</span>
                                                    </button>
                                                )}
                                            </div>

                                            <p className="text-sm text-slate-700 leading-relaxed pl-10 whitespace-pre-line">
                                                {rev.comment}
                                            </p>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>
                </section>
            </div>
        </ClientLayout>
    );
}
