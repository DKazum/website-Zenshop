import { Link, router } from '@inertiajs/react';
import { CheckCircle2, Clock, Plus } from 'lucide-react';
import { useState } from 'react';
import FallbackImage from '@/Components/Client/FallbackImage';
import { extractSpecSummary, formatVnd } from '@/Utils/format';

export default function ProductCard({ product, onQuickAdded }) {
    const [adding, setAdding] = useState(false);

    const variant = product?.default_variant;
    const totalStock = Number(product?.total_stock ?? variant?.stock_quantity ?? 0);
    const isOutOfStock = totalStock === 0;

    const price = Number(variant?.price ?? 0);
    const rawSalePrice = variant?.sale_price;
    const hasSale = rawSalePrice !== null && rawSalePrice !== undefined && Number(rawSalePrice) > 0 && Number(rawSalePrice) < price;
    const displayPrice = hasSale ? Number(rawSalePrice) : price;
    const discountPercent = hasSale ? Math.round(((price - displayPrice) / price) * 100) : 0;

    const specSummary = extractSpecSummary(product?.specifications, 3);

    const handleQuickAdd = (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (!variant?.id || isOutOfStock || adding) {
            return;
        }

        setAdding(true);
        router.post(
            '/cart/quick-add',
            { product_variant_id: variant.id, quantity: 1 },
            {
                preserveScroll: true,
                onSuccess: () => {
                    if (typeof router.flushAll === 'function') {
                        router.flushAll();
                    }
                    onQuickAdded?.(`Đã thêm "${product.name}" vào giỏ hàng.`);
                },
                onFinish: () => setAdding(false),
            },
        );
    };

    return (
        <div className="group bg-white rounded-xl border border-slate-200 hover:shadow-md transition flex flex-col overflow-hidden relative">
            {/* Badge % giảm góc trái */}
            {hasSale && discountPercent > 0 && (
                <span className="absolute top-3 left-3 z-10 px-2 py-0.5 rounded-md bg-red-600 text-white text-xs font-bold shadow-sm">
                    -{discountPercent}%
                </span>
            )}

            {/* Ảnh sản phẩm + lớp phủ Hết hàng */}
            <Link
                href={`/products/${product.slug}`}
                className="relative block aspect-square bg-slate-50 overflow-hidden p-4"
            >
                <FallbackImage
                    src={product.thumbnail}
                    alt={product.name}
                    className={`w-full h-full object-contain transition duration-300 group-hover:scale-105 ${
                        isOutOfStock ? 'opacity-40 grayscale' : ''
                    }`}
                    fallbackClassName={`w-full h-full rounded-lg ${isOutOfStock ? 'opacity-50' : ''}`}
                    fallbackLabel={product.name}
                />

                {isOutOfStock && (
                    <div className="absolute inset-0 bg-slate-900/35 backdrop-blur-[1px] flex items-center justify-center">
                        <span className="px-3 py-1 rounded-full bg-slate-900/85 text-white text-xs font-bold tracking-wide uppercase">
                            Hết hàng
                        </span>
                    </div>
                )}
            </Link>

            {/* Nội dung thẻ */}
            <div className="p-4 flex flex-col flex-1 gap-2.5">
                <Link
                    href={`/products/${product.slug}`}
                    className="text-sm font-semibold text-slate-800 hover:text-zen-cyan transition line-clamp-2 min-h-[2.5rem]"
                >
                    {product.name}
                </Link>

                {/* 1 dòng tóm tắt 2-3 thông số chính */}
                <div className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-[11px] font-medium text-slate-600 truncate">
                    {specSummary || product?.brand?.name || 'Chính hãng'}
                </div>

                {/* Giá bán & nút thêm nhanh */}
                <div className="mt-auto pt-1 flex items-end justify-between gap-2">
                    <div className="min-w-0">
                        {hasSale ? (
                            <div className="text-xs text-slate-400 line-through">
                                {formatVnd(price)}
                            </div>
                        ) : (
                            <div className="text-xs text-transparent select-none" aria-hidden="true">
                                0đ
                            </div>
                        )}
                        <div className="text-base font-bold text-zen-cyan">
                            {formatVnd(displayPrice)}
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={handleQuickAdd}
                        disabled={isOutOfStock || adding || !variant?.id}
                        title={isOutOfStock ? 'Sản phẩm tạm hết hàng' : 'Thêm nhanh vào giỏ'}
                        aria-label={`Thêm ${product.name} vào giỏ hàng`}
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition ${
                            isOutOfStock || !variant?.id
                                ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                                : 'bg-zen-cyan hover:bg-zen-cyan-hover text-white shadow-sm'
                        }`}
                    >
                        <Plus className={`w-4 h-4 ${adding ? 'animate-spin' : ''}`} />
                    </button>
                </div>

                {/* Trạng thái tồn kho */}
                <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 text-xs">
                    {isOutOfStock ? (
                        <>
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="text-slate-400 font-medium">Tạm hết hàng</span>
                        </>
                    ) : (
                        <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span className="text-emerald-600 font-medium">Còn hàng tại cửa hàng</span>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
