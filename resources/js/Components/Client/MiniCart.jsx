import { Link } from '@inertiajs/react';
import { ArrowRight, ShoppingBag } from 'lucide-react';
import FallbackImage from '@/Components/Client/FallbackImage';
import { formatVnd } from '@/Utils/format';

export default function MiniCart({ cartCount, cartSummary, onClose }) {
    const items = cartSummary?.items ?? [];
    const count = Number(cartCount ?? cartSummary?.count ?? 0);
    const total = cartSummary?.total ?? 0;

    return (
        <div className="absolute right-0 top-full pt-2 z-50">
            <div className="w-80 sm:w-96 rounded-xl shadow-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <span className="text-sm font-bold text-zen-navy">
                        Giỏ hàng ({count})
                    </span>
                    <Link
                        href="/cart"
                        onClick={onClose}
                        className="text-xs font-semibold text-zen-cyan hover:text-zen-cyan-hover"
                    >
                        Xem tất cả
                    </Link>
                </div>

                {items.length === 0 ? (
                    <div className="py-8 text-center">
                        <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                        <p className="text-sm text-slate-500">Giỏ hàng của bạn đang trống.</p>
                        <Link
                            href="/products"
                            onClick={onClose}
                            className="inline-block mt-3 text-xs font-semibold text-zen-cyan hover:underline"
                        >
                            Khám phá sản phẩm ngay
                        </Link>
                    </div>
                ) : (
                    <>
                        <ul className="divide-y divide-slate-100 max-h-64 overflow-y-auto my-1">
                            {items.map((item) => (
                                <li key={item.id} className="py-2.5 flex items-center gap-3">
                                    <FallbackImage
                                        src={item.image_url}
                                        alt={item.product_name}
                                        className="w-12 h-12 rounded-lg object-cover border border-slate-100 shrink-0"
                                        fallbackClassName="w-12 h-12 rounded-lg border border-slate-100 shrink-0"
                                        iconClassName="w-5 h-5 text-slate-400"
                                        fallbackLabel=""
                                    />
                                    <div className="min-w-0 flex-1">
                                        <Link
                                            href={
                                                item.product_slug
                                                    ? `/products/${item.product_slug}`
                                                    : '/cart'
                                            }
                                            onClick={onClose}
                                            className="block text-xs font-semibold text-slate-800 hover:text-zen-cyan truncate"
                                        >
                                            {item.product_name}
                                        </Link>
                                        {item.variant_name && (
                                            <p className="text-[11px] text-slate-400 truncate">
                                                {item.variant_name}
                                            </p>
                                        )}
                                        <div className="flex items-center justify-between mt-1">
                                            <span className="text-xs text-slate-500">
                                                SL: {item.quantity}
                                            </span>
                                            <span className="text-xs font-bold text-zen-cyan">
                                                {formatVnd(item.unit_price)}
                                            </span>
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>

                        <div className="pt-3 border-t border-slate-100 space-y-3">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-slate-600">Tạm tính:</span>
                                <span className="font-bold text-zen-navy text-base">
                                    {formatVnd(total)}
                                </span>
                            </div>
                            <Link
                                href="/cart"
                                onClick={onClose}
                                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-semibold transition"
                            >
                                <span>Xem giỏ hàng &amp; Thanh toán</span>
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
