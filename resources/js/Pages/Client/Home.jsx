import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Check,
    ChevronLeft,
    ChevronRight,
    Copy,
    Cpu,
    CreditCard,
    HardDrive,
    Headphones,
    Laptop,
    MemoryStick,
    Monitor,
    ShieldCheck,
    Store,
    Tag,
    Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import FallbackImage from '@/Components/Client/FallbackImage';
import ProductCard from '@/Components/Client/ProductCard';
import ClientLayout from '@/Layouts/ClientLayout';
import { copyToClipboard, formatVnd } from '@/Utils/format';

const COMMITMENTS = [
    {
        icon: ShieldCheck,
        title: 'Bảo hành chính hãng',
        desc: '100% linh kiện & laptop chính hãng',
    },
    {
        icon: Store,
        title: 'Nhận trực tiếp tại cửa hàng',
        desc: 'Kiểm tra máy tại chi nhánh chính duy nhất',
    },
    {
        icon: CreditCard,
        title: 'Trả góp linh hoạt 0%',
        desc: 'Xét duyệt nhanh, hỗ trợ đa thẻ',
    },
    {
        icon: Headphones,
        title: 'Hỗ trợ kỹ thuật tận tâm',
        desc: 'Tư vấn cấu hình & bảo hành 24/7',
    },
];

const LAPTOP_BRAND_FILTERS = ['Tất cả', 'ASUS', 'Lenovo', 'Acer', 'MSI'];
const PC_PART_FILTERS = ['Tất cả', 'CPU', 'Mainboard', 'RAM', 'VGA', 'SSD', 'PSU'];

const CATEGORY_ICONS = {
    laptop: Laptop,
    cpu: Cpu,
    mainboard: Monitor,
    ram: MemoryStick,
    vga: Zap,
    ssd: HardDrive,
    psu: Zap,
};

function formatTimeUnit(value) {
    return String(Math.max(0, value)).padStart(2, '0');
}

export default function Home({
    banners = [],
    coupons = [],
    flashSaleProducts = [],
    laptopProducts = [],
    pcPartProducts = [],
}) {
    const { navCategories = [] } = usePage().props;

    const [activeSlide, setActiveSlide] = useState(0);
    const [bannerPaused, setBannerPaused] = useState(false);
    const [copiedCode, setCopiedCode] = useState('');
    const [toastText, setToastText] = useState(null);
    const [selectedLaptopBrand, setSelectedLaptopBrand] = useState('Tất cả');
    const [selectedPcCategory, setSelectedPcCategory] = useState('Tất cả');

    // Initial countdown: 05:42:18
    const [secondsLeft, setSecondsLeft] = useState(5 * 3600 + 42 * 60 + 18);

    useEffect(() => {
        const interval = setInterval(() => {
            setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 5 * 3600 + 42 * 60 + 18));
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    const safeSlideIndex = banners.length > 0 ? activeSlide % banners.length : 0;

    useEffect(() => {
        if (banners.length <= 1 || bannerPaused) {
            return;
        }
        const slideTimer = setTimeout(() => {
            setActiveSlide((prev) => (prev + 1) % banners.length);
        }, 5000);
        return () => clearTimeout(slideTimer);
    }, [banners.length, safeSlideIndex, bannerPaused]);

    const hours = Math.floor(secondsLeft / 3600);
    const minutes = Math.floor((secondsLeft % 3600) / 60);
    const seconds = secondsLeft % 60;

    const filteredLaptops = useMemo(() => {
        if (selectedLaptopBrand === 'Tất cả') {
            return laptopProducts.slice(0, 4);
        }
        return laptopProducts
            .filter(
                (p) =>
                    p.brand?.name?.toLowerCase() === selectedLaptopBrand.toLowerCase(),
            )
            .slice(0, 4);
    }, [laptopProducts, selectedLaptopBrand]);

    const filteredPcParts = useMemo(() => {
        if (selectedPcCategory === 'Tất cả') {
            return pcPartProducts.slice(0, 4);
        }
        return pcPartProducts
            .filter(
                (p) =>
                    p.category?.name?.toLowerCase() === selectedPcCategory.toLowerCase(),
            )
            .slice(0, 4);
    }, [pcPartProducts, selectedPcCategory]);

    const handleCopyCoupon = async (code) => {
        try {
            await copyToClipboard(code);
            setCopiedCode(code);
            setToastText(`Đã sao chép mã giảm giá ${code}!`);
            setTimeout(() => setCopiedCode(''), 2000);
        } catch {
            setToastText(`Mã giảm giá của bạn: ${code}`);
        }
    };

    const currentBanner = banners[safeSlideIndex] ?? null;
    const currentBannerLink = (
        currentBanner?.link_url ??
        currentBanner?.target_url ??
        ''
    ).trim();
    const isInternalBannerLink = currentBannerLink.startsWith('/');

    const renderBannerVisual = (banner) => (
        <FallbackImage
            key={`${banner.id}-${banner.image_url}`}
            src={banner.image_url}
            alt={banner.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover/slide:scale-[1.01]"
            fallbackClassName="w-full h-full bg-gradient-to-br from-zen-navy via-zen-navy-light to-slate-900 text-white px-6"
            iconClassName="w-10 h-10 text-zen-cyan mb-2"
            fallbackLabel={banner.title}
        />
    );

    return (
        <ClientLayout toastMessage={toastText} onClearToast={() => setToastText(null)}>
            <Head title="Trang chủ - Linh kiện PC & Laptop Gaming chính hãng" />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-10">
                {/* 1. HERO SECTION */}
                <section className="space-y-4">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                        {/* Cột trái: Menu danh mục dọc có mũi tên > */}
                        <aside className="hidden lg:flex lg:col-span-3 flex-col bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                            <div className="px-4 py-3 bg-zen-navy text-white text-sm font-bold flex items-center gap-2">
                                <Cpu className="w-4 h-4 text-zen-cyan" />
                                <span>Danh mục nổi bật</span>
                            </div>
                            <ul className="divide-y divide-slate-100 flex-1">
                                {navCategories.map((cat) => {
                                    const Icon = CATEGORY_ICONS[cat.slug] ?? Cpu;
                                    return (
                                        <li key={cat.id}>
                                            <Link
                                                href={`/products?category=${cat.slug}`}
                                                className="flex items-center justify-between px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-zen-cyan transition"
                                            >
                                                <span className="flex items-center gap-2.5">
                                                    <Icon className="w-4 h-4 text-slate-400" />
                                                    <span>{cat.name}</span>
                                                </span>
                                                <ChevronRight className="w-4 h-4 text-slate-400" />
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                            <Link
                                href="/pc-builder"
                                className="m-3 px-4 py-2.5 rounded-lg bg-gradient-to-r from-cyan-600 to-indigo-600 text-white text-xs font-bold flex items-center justify-between hover:opacity-95 transition"
                            >
                                <span>Tự xây dựng cấu hình PC</span>
                                <ChevronRight className="w-4 h-4" />
                            </Link>
                        </aside>

                        {/* Cột phải: Hero Banner Slider + Thanh Tab Tiêu Đề Ngang */}
                        <div
                            className="lg:col-span-9 rounded-xl overflow-hidden bg-white border border-slate-200 shadow-sm flex flex-col justify-between"
                            onMouseEnter={() => setBannerPaused(true)}
                            onMouseLeave={() => setBannerPaused(false)}
                        >
                            {currentBanner ? (
                                <>
                                    {/* Khung ảnh lớn tỷ lệ ngang 1200x460 rõ nét */}
                                    <div className="relative w-full aspect-[1200/460] bg-zen-navy overflow-hidden group">
                                        {currentBannerLink ? (
                                            isInternalBannerLink ? (
                                                <Link
                                                    href={currentBannerLink}
                                                    title={currentBanner.title}
                                                    className="block w-full h-full cursor-pointer group/slide"
                                                >
                                                    {renderBannerVisual(currentBanner)}
                                                </Link>
                                            ) : (
                                                <a
                                                    href={currentBannerLink}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    title={currentBanner.title}
                                                    className="block w-full h-full cursor-pointer group/slide"
                                                >
                                                    {renderBannerVisual(currentBanner)}
                                                </a>
                                            )
                                        ) : (
                                            <div className="w-full h-full group/slide">
                                                {renderBannerVisual(currentBanner)}
                                            </div>
                                        )}

                                        {banners.length > 1 && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setActiveSlide(
                                                            (prev) =>
                                                                (prev - 1 + banners.length) %
                                                                banners.length,
                                                        )
                                                    }
                                                    aria-label="Banner trước"
                                                    className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-zen-navy/65 hover:bg-zen-cyan text-white shadow-md backdrop-blur-sm flex items-center justify-center opacity-85 group-hover:opacity-100 transition"
                                                >
                                                    <ChevronLeft className="w-5 h-5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setActiveSlide(
                                                            (prev) => (prev + 1) % banners.length,
                                                        )
                                                    }
                                                    aria-label="Banner tiếp"
                                                    className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-zen-navy/65 hover:bg-zen-cyan text-white shadow-md backdrop-blur-sm flex items-center justify-center opacity-85 group-hover:opacity-100 transition"
                                                >
                                                    <ChevronRight className="w-5 h-5" />
                                                </button>
                                            </>
                                        )}
                                    </div>

                                    {/* Thanh tab ngang hiển thị title của từng banner đang bật */}
                                    <div
                                        role="tablist"
                                        aria-label="Danh sách banner nổi bật"
                                        className="flex overflow-x-auto divide-x divide-slate-100 border-t border-slate-200 bg-white"
                                    >
                                        {banners.map((b, idx) => {
                                            const isActive = idx === safeSlideIndex;
                                            return (
                                                <button
                                                    key={b.id}
                                                    type="button"
                                                    role="tab"
                                                    aria-selected={isActive}
                                                    onClick={() => setActiveSlide(idx)}
                                                    className={`relative flex-1 min-w-[170px] px-3.5 py-3 text-center transition flex items-center justify-center min-h-[58px] ${
                                                        isActive
                                                            ? 'bg-cyan-50/75 text-zen-navy font-bold'
                                                            : 'bg-white text-slate-600 hover:bg-slate-50 hover:text-zen-navy font-medium'
                                                    }`}
                                                >
                                                    <span className="text-xs sm:text-[13px] leading-snug line-clamp-2">
                                                        {b.title}
                                                    </span>
                                                    {isActive && (
                                                        <span className="absolute inset-x-0 bottom-0 h-[3px] bg-zen-cyan" />
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </>
                            ) : (
                                <div className="p-8 sm:p-12 flex flex-col justify-center h-full min-h-[320px] bg-zen-navy space-y-4">
                                    <h1 className="text-2xl sm:text-4xl font-extrabold text-white">
                                        Zenshop - Linh kiện PC &amp; Laptop Gaming
                                    </h1>
                                    <p className="text-slate-300 text-sm max-w-lg">
                                        Giải pháp phần cứng chính hãng, công cụ Build PC kiểm tra tương thích chuẩn kỹ thuật.
                                    </p>
                                    <div>
                                        <Link
                                            href="/products"
                                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-bold"
                                        >
                                            <span>Xem sản phẩm</span>
                                            <ArrowRight className="w-4 h-4" />
                                        </Link>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Dải 4 cam kết phía dưới Hero */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                        {COMMITMENTS.map((item) => {
                            const Icon = item.icon;
                            return (
                                <div
                                    key={item.title}
                                    className="bg-white rounded-xl border border-slate-200 px-4 py-3.5 flex items-center gap-3 shadow-sm"
                                >
                                    <div className="w-10 h-10 rounded-lg bg-cyan-50 text-zen-cyan flex items-center justify-center shrink-0">
                                        <Icon className="w-5 h-5" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-bold text-zen-navy truncate">
                                            {item.title}
                                        </p>
                                        <p className="text-xs text-slate-500 truncate">{item.desc}</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* 2. SĂN MÃ GIẢM GIÁ */}
                {coupons.length > 0 && (
                    <section className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Tag className="w-5 h-5 text-zen-cyan" />
                                <h2 className="text-lg sm:text-xl font-extrabold text-zen-navy">
                                    Săn mã giảm giá
                                </h2>
                            </div>
                            <span className="text-xs text-slate-500 hidden sm:inline">
                                Sao chép mã và áp dụng ngay khi thanh toán
                            </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {coupons.map((coupon) => {
                                const isPercent = coupon.discount_type === 'percent';
                                const discountLabel = isPercent
                                    ? `Giảm ${Math.round(coupon.discount_value)}%`
                                    : `Giảm ${formatVnd(coupon.discount_value)}`;
                                const isCopied = copiedCode === coupon.code;

                                return (
                                    <div
                                        key={coupon.id}
                                        className="bg-white rounded-xl border border-cyan-100 shadow-sm p-4 flex flex-col justify-between gap-3 relative overflow-hidden"
                                    >
                                        <div className="flex items-start justify-between gap-2">
                                            <div>
                                                <span className="inline-block px-2.5 py-0.5 rounded-md bg-cyan-50 text-zen-cyan text-xs font-extrabold tracking-wider border border-cyan-200">
                                                    {coupon.code}
                                                </span>
                                                <p className="mt-2 text-base font-extrabold text-zen-navy">
                                                    {discountLabel}
                                                </p>
                                            </div>
                                            <Tag className="w-5 h-5 text-cyan-200 shrink-0" />
                                        </div>

                                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-dashed border-slate-200">
                                            <div className="text-[11px] text-slate-500">
                                                <p>Đơn tối thiểu {formatVnd(coupon.min_order_amount)}</p>
                                                {coupon.end_date && <p>HSD: {coupon.end_date}</p>}
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => handleCopyCoupon(coupon.code)}
                                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition ${
                                                    isCopied
                                                        ? 'bg-emerald-600 text-white'
                                                        : 'bg-zen-cyan hover:bg-zen-cyan-hover text-white'
                                                }`}
                                            >
                                                {isCopied ? (
                                                    <>
                                                        <Check className="w-3.5 h-3.5" />
                                                        <span>Đã chép</span>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Copy className="w-3.5 h-3.5" />
                                                        <span>Copy mã</span>
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                )}

                {/* 3. FLASH SALE - GIÁ SỐC MỖI NGÀY */}
                <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-3">
                            <div className="flex items-center gap-2">
                                <span className="w-8 h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
                                    <Zap className="w-5 h-5 fill-current" />
                                </span>
                                <h2 className="text-lg sm:text-xl font-extrabold text-zen-navy uppercase tracking-tight">
                                    Flash Sale - Giá sốc mỗi ngày
                                </h2>
                            </div>

                            {/* Đồng hồ đếm ngược 3 ô vuông nền tối */}
                            <div className="flex items-center gap-1.5" aria-label="Thời gian còn lại">
                                <span className="w-8 h-8 rounded-md bg-zen-navy text-white text-sm font-extrabold flex items-center justify-center">
                                    {formatTimeUnit(hours)}
                                </span>
                                <span className="font-bold text-zen-navy">:</span>
                                <span className="w-8 h-8 rounded-md bg-zen-navy text-white text-sm font-extrabold flex items-center justify-center">
                                    {formatTimeUnit(minutes)}
                                </span>
                                <span className="font-bold text-zen-navy">:</span>
                                <span className="w-8 h-8 rounded-md bg-zen-navy text-white text-sm font-extrabold flex items-center justify-center">
                                    {formatTimeUnit(seconds)}
                                </span>
                            </div>
                        </div>

                        <Link
                            href="/products"
                            className="inline-flex items-center gap-1 text-sm font-semibold text-zen-cyan hover:text-zen-cyan-hover"
                        >
                            <span>Xem tất cả</span>
                            <ChevronRight className="w-4 h-4" />
                        </Link>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {flashSaleProducts.map((product) => (
                            <ProductCard
                                key={product.id}
                                product={product}
                                onQuickAdded={(msg) => setToastText(msg)}
                            />
                        ))}
                    </div>
                </section>

                {/* 4. LAPTOP GAMING */}
                <section className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <Laptop className="w-5 h-5 text-zen-cyan" />
                            <h2 className="text-lg sm:text-xl font-extrabold text-zen-navy">
                                Laptop Gaming
                            </h2>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            {LAPTOP_BRAND_FILTERS.map((brand) => {
                                const active = selectedLaptopBrand === brand;
                                return (
                                    <button
                                        key={brand}
                                        type="button"
                                        onClick={() => setSelectedLaptopBrand(brand)}
                                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                                            active
                                                ? 'bg-zen-navy text-white shadow-sm'
                                                : 'bg-white border border-slate-200 text-slate-600 hover:border-zen-cyan hover:text-zen-cyan'
                                        }`}
                                    >
                                        {brand}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {filteredLaptops.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {filteredLaptops.map((product) => (
                                <ProductCard
                                    key={product.id}
                                    product={product}
                                    onQuickAdded={(msg) => setToastText(msg)}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                            Chưa có sản phẩm phù hợp bộ lọc thương hiệu này.
                        </div>
                    )}
                </section>

                {/* 5. LINH KIỆN BUILD PC */}
                <section className="space-y-4 pb-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <Cpu className="w-5 h-5 text-zen-cyan" />
                            <h2 className="text-lg sm:text-xl font-extrabold text-zen-navy">
                                Linh kiện Build PC
                            </h2>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            {PC_PART_FILTERS.map((catName) => {
                                const active = selectedPcCategory === catName;
                                return (
                                    <button
                                        key={catName}
                                        type="button"
                                        onClick={() => setSelectedPcCategory(catName)}
                                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                                            active
                                                ? 'bg-zen-cyan text-white shadow-sm'
                                                : 'bg-white border border-slate-200 text-slate-600 hover:border-zen-cyan hover:text-zen-cyan'
                                        }`}
                                    >
                                        {catName}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {filteredPcParts.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {filteredPcParts.map((product) => (
                                <ProductCard
                                    key={product.id}
                                    product={product}
                                    onQuickAdded={(msg) => setToastText(msg)}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-sm text-slate-500">
                            Chưa có linh kiện thuộc danh mục này.
                        </div>
                    )}
                </section>
            </div>
        </ClientLayout>
    );
}
