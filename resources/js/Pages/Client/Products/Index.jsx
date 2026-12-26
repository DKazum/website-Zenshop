import { Head, Link, router } from '@inertiajs/react';
import {
    ChevronLeft,
    ChevronRight,
    Filter,
    RotateCcw,
    SlidersHorizontal,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import ProductCard from '@/Components/Client/ProductCard';
import ClientLayout from '@/Layouts/ClientLayout';
import { formatVnd } from '@/Utils/format';

const PRICE_PRESETS = [
    { label: 'Tất cả mức giá', min: '', max: '' },
    { label: 'Dưới 5 triệu', min: '', max: '5000000' },
    { label: '5 - 15 triệu', min: '5000000', max: '15000000' },
    { label: '15 - 25 triệu', min: '15000000', max: '25000000' },
    { label: 'Trên 25 triệu', min: '25000000', max: '' },
];

const SORT_OPTIONS = [
    { value: 'newest', label: 'Mới nhất' },
    { value: 'price_asc', label: 'Giá tăng dần' },
    { value: 'price_desc', label: 'Giá giảm dần' },
];

export default function ProductsIndex({
    products,
    categories = [],
    brands = [],
    activeCategory = null,
    dynamicAttributes = [],
    filters = {},
}) {
    const [toastText, setToastText] = useState(null);
    const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

    const [selectedCategory, setSelectedCategory] = useState(filters.category ?? '');
    const [selectedBrands, setSelectedBrands] = useState(filters.brands ?? []);
    const [minPrice, setMinPrice] = useState(filters.min_price ?? '');
    const [maxPrice, setMaxPrice] = useState(filters.max_price ?? '');
    const [selectedSpecs, setSelectedSpecs] = useState(filters.specs ?? {});

    useEffect(() => {
        setSelectedCategory(filters.category ?? '');
        setSelectedBrands(filters.brands ?? []);
        setMinPrice(filters.min_price ?? '');
        setMaxPrice(filters.max_price ?? '');
        setSelectedSpecs(filters.specs ?? {});
    }, [filters]);

    const buildQueryParams = (overrides = {}) => {
        const nextCategory = overrides.category !== undefined ? overrides.category : selectedCategory;
        const nextBrands = overrides.brands !== undefined ? overrides.brands : selectedBrands;
        const nextMin = overrides.min_price !== undefined ? overrides.min_price : minPrice;
        const nextMax = overrides.max_price !== undefined ? overrides.max_price : maxPrice;
        const nextSort = overrides.sort !== undefined ? overrides.sort : filters.sort ?? 'newest';
        const nextQ = overrides.q !== undefined ? overrides.q : filters.q ?? '';
        const nextSpecs = overrides.specs !== undefined ? overrides.specs : selectedSpecs;

        const params = {};
        if (nextQ) params.q = nextQ;
        if (nextCategory) params.category = nextCategory;
        if (nextBrands && nextBrands.length > 0) params.brand = nextBrands.join(',');
        if (nextMin !== '' && nextMin !== null) params.min_price = nextMin;
        if (nextMax !== '' && nextMax !== null) params.max_price = nextMax;
        if (nextSort && nextSort !== 'newest') params.sort = nextSort;

        if (nextCategory && nextSpecs && typeof nextSpecs === 'object') {
            const cleanedSpecs = {};
            for (const [k, v] of Object.entries(nextSpecs)) {
                if (v !== '' && v !== null && v !== undefined) {
                    cleanedSpecs[k] = v;
                }
            }
            if (Object.keys(cleanedSpecs).length > 0) {
                params.specs = cleanedSpecs;
            }
        }

        return params;
    };

    const navigateWithFilters = (overrides = {}) => {
        router.get('/products', buildQueryParams(overrides), {
            preserveState: true,
            preserveScroll: false,
        });
    };

    const handleCategorySwitch = (slug) => {
        setSelectedCategory(slug);
        setSelectedSpecs({});
        navigateWithFilters({ category: slug, specs: {} });
        setMobileFilterOpen(false);
    };

    const handleBrandToggle = (slug) => {
        setSelectedBrands((prev) =>
            prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug],
        );
    };

    const handleSpecChange = (key, value) => {
        setSelectedSpecs((prev) => {
            const next = { ...prev };
            if (!value) {
                delete next[key];
            } else {
                next[key] = value;
            }
            return next;
        });
    };

    const handleApplyFilters = (e) => {
        e?.preventDefault();
        navigateWithFilters();
        setMobileFilterOpen(false);
    };

    const handleResetFilters = () => {
        setSelectedCategory('');
        setSelectedBrands([]);
        setMinPrice('');
        setMaxPrice('');
        setSelectedSpecs({});
        router.get('/products');
        setMobileFilterOpen(false);
    };

    // Active filter tags
    const activeTags = [];
    if (filters.q) {
        activeTags.push({
            key: 'q',
            label: `Từ khóa: "${filters.q}"`,
            onRemove: () => navigateWithFilters({ q: '' }),
        });
    }
    if (activeCategory) {
        activeTags.push({
            key: 'category',
            label: `Danh mục: ${activeCategory.name}`,
            onRemove: () => handleCategorySwitch(''),
        });
    }
    (filters.brands ?? []).forEach((brandSlug) => {
        const brandObj = brands.find((b) => b.slug === brandSlug);
        activeTags.push({
            key: `brand-${brandSlug}`,
            label: `Hãng: ${brandObj?.name ?? brandSlug}`,
            onRemove: () => {
                const nextBrands = (filters.brands ?? []).filter((b) => b !== brandSlug);
                setSelectedBrands(nextBrands);
                navigateWithFilters({ brands: nextBrands });
            },
        });
    });
    if (filters.min_price || filters.max_price) {
        const minLabel = filters.min_price ? formatVnd(filters.min_price) : '0đ';
        const maxLabel = filters.max_price ? formatVnd(filters.max_price) : 'Trở lên';
        activeTags.push({
            key: 'price',
            label: `Giá: ${minLabel} - ${maxLabel}`,
            onRemove: () => {
                setMinPrice('');
                setMaxPrice('');
                navigateWithFilters({ min_price: '', max_price: '' });
            },
        });
    }
    Object.entries(filters.specs ?? {}).forEach(([specKey, specVal]) => {
        const attr = dynamicAttributes.find((a) => a.key === specKey);
        activeTags.push({
            key: `spec-${specKey}`,
            label: `${attr?.label ?? specKey}: ${specVal}`,
            onRemove: () => {
                const nextSpecs = { ...(filters.specs ?? {}) };
                delete nextSpecs[specKey];
                setSelectedSpecs(nextSpecs);
                navigateWithFilters({ specs: nextSpecs });
            },
        });
    });

    const renderFilterSidebar = () => (
        <form onSubmit={handleApplyFilters} className="space-y-6">
            {/* Danh mục */}
            <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-zen-navy mb-3">
                    Danh mục sản phẩm
                </h3>
                <ul className="space-y-1">
                    <li>
                        <button
                            type="button"
                            onClick={() => handleCategorySwitch('')}
                            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition ${
                                selectedCategory === ''
                                    ? 'bg-cyan-50 text-zen-cyan font-bold'
                                    : 'text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                            Tất cả danh mục
                        </button>
                    </li>
                    {categories.map((cat) => (
                        <li key={cat.id}>
                            <button
                                type="button"
                                onClick={() => handleCategorySwitch(cat.slug)}
                                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition ${
                                    selectedCategory === cat.slug
                                        ? 'bg-cyan-50 text-zen-cyan font-bold'
                                        : 'text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                {cat.name}
                            </button>
                        </li>
                    ))}
                </ul>
            </div>

            {/* Khoảng giá */}
            <div className="pt-5 border-t border-slate-100 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-zen-navy">
                    Khoảng giá
                </h3>
                <div className="flex flex-wrap gap-1.5">
                    {PRICE_PRESETS.map((preset) => {
                        const isMatch = minPrice === preset.min && maxPrice === preset.max;
                        return (
                            <button
                                key={preset.label}
                                type="button"
                                onClick={() => {
                                    setMinPrice(preset.min);
                                    setMaxPrice(preset.max);
                                }}
                                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition ${
                                    isMatch
                                        ? 'bg-zen-navy text-white border-zen-navy'
                                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-zen-cyan'
                                }`}
                            >
                                {preset.label}
                            </button>
                        );
                    })}
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <input
                        type="number"
                        min="0"
                        step="100000"
                        value={minPrice}
                        onChange={(e) => setMinPrice(e.target.value)}
                        placeholder="Từ (VNĐ)"
                        className="w-full rounded-lg border-slate-200 bg-slate-50 text-xs py-2 focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                    />
                    <input
                        type="number"
                        min="0"
                        step="100000"
                        value={maxPrice}
                        onChange={(e) => setMaxPrice(e.target.value)}
                        placeholder="Đến (VNĐ)"
                        className="w-full rounded-lg border-slate-200 bg-slate-50 text-xs py-2 focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                    />
                </div>
            </div>

            {/* Thương hiệu */}
            <div className="pt-5 border-t border-slate-100 space-y-3">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-zen-navy">
                    Thương hiệu
                </h3>
                <div className="grid grid-cols-2 gap-2">
                    {brands.map((brand) => (
                        <label
                            key={brand.id}
                            className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer select-none"
                        >
                            <input
                                type="checkbox"
                                checked={selectedBrands.includes(brand.slug)}
                                onChange={() => handleBrandToggle(brand.slug)}
                                className="rounded border-slate-300 text-zen-cyan focus:ring-zen-cyan"
                            />
                            <span className="truncate">{brand.name}</span>
                        </label>
                    ))}
                </div>
            </div>

            {/* Thông số kỹ thuật động từ attribute_schema */}
            {activeCategory && dynamicAttributes.length > 0 && (
                <div className="pt-5 border-t border-slate-100 space-y-3">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-zen-navy">
                        Thông số {activeCategory.name}
                    </h3>
                    <div className="space-y-3">
                        {dynamicAttributes.map((attr) => (
                            <div key={attr.key}>
                                <label
                                    htmlFor={`spec-${attr.key}`}
                                    className="block text-xs font-semibold text-slate-600 mb-1"
                                >
                                    {attr.label}
                                </label>
                                {attr.options && attr.options.length > 0 ? (
                                    <select
                                        id={`spec-${attr.key}`}
                                        value={selectedSpecs[attr.key] ?? ''}
                                        onChange={(e) => handleSpecChange(attr.key, e.target.value)}
                                        className="w-full rounded-lg border-slate-200 bg-slate-50 text-xs py-2 focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    >
                                        <option value="">Tất cả</option>
                                        {attr.options.map((opt) => (
                                            <option key={opt} value={opt}>
                                                {opt}
                                            </option>
                                        ))}
                                    </select>
                                ) : (
                                    <input
                                        id={`spec-${attr.key}`}
                                        type="text"
                                        value={selectedSpecs[attr.key] ?? ''}
                                        onChange={(e) => handleSpecChange(attr.key, e.target.value)}
                                        placeholder={`Nhập ${attr.label}...`}
                                        className="w-full rounded-lg border-slate-200 bg-slate-50 text-xs py-2 focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Nút hành động */}
            <div className="pt-4 border-t border-slate-100 flex items-center gap-2">
                <button
                    type="submit"
                    className="flex-1 py-2.5 px-4 rounded-lg bg-zen-cyan hover:bg-zen-cyan-hover text-white text-xs font-bold transition shadow-sm"
                >
                    Áp dụng bộ lọc
                </button>
                <button
                    type="button"
                    onClick={handleResetFilters}
                    title="Xóa lọc"
                    className="inline-flex items-center justify-center gap-1 py-2.5 px-3 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold transition"
                >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Xóa lọc</span>
                </button>
            </div>
        </form>
    );

    const items = products?.data ?? [];
    const links = products?.links ?? [];

    return (
        <ClientLayout toastMessage={toastText} onClearToast={() => setToastText(null)}>
            <Head title={activeCategory ? activeCategory.name : 'Danh sách sản phẩm'} />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
                {/* Breadcrumb */}
                <nav className="text-xs sm:text-sm text-slate-500 flex items-center gap-2">
                    <Link href="/" className="hover:text-zen-cyan transition">
                        Trang chủ
                    </Link>
                    <span>/</span>
                    <Link href="/products" className="hover:text-zen-cyan transition">
                        Sản phẩm
                    </Link>
                    {activeCategory && (
                        <>
                            <span>/</span>
                            <span className="text-zen-navy font-medium">
                                {activeCategory.name}
                            </span>
                        </>
                    )}
                </nav>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Sidebar trái Desktop */}
                    <aside className="hidden lg:block lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                        <div className="flex items-center gap-2 pb-4 mb-4 border-b border-slate-100 text-zen-navy font-extrabold text-sm">
                            <SlidersHorizontal className="w-4 h-4 text-zen-cyan" />
                            <span>Bộ lọc sản phẩm</span>
                        </div>
                        {renderFilterSidebar()}
                    </aside>

                    {/* Cột phải */}
                    <div className="lg:col-span-9 space-y-5">
                        {/* Header danh mục + Sắp xếp */}
                        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                    <h1 className="text-xl sm:text-2xl font-extrabold text-zen-navy">
                                        {activeCategory ? activeCategory.name : 'Tất cả sản phẩm'}
                                    </h1>
                                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                                        Tìm thấy{' '}
                                        <strong className="text-zen-navy">
                                            {products?.total ?? items.length}
                                        </strong>{' '}
                                        sản phẩm phù hợp
                                    </p>
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setMobileFilterOpen(true)}
                                        className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-zen-navy bg-slate-50"
                                    >
                                        <Filter className="w-3.5 h-3.5 text-zen-cyan" />
                                        <span>Bộ lọc</span>
                                    </button>

                                    <div className="flex items-center gap-1.5 bg-slate-50 p-1 rounded-lg border border-slate-200">
                                        {SORT_OPTIONS.map((opt) => {
                                            const active = (filters.sort ?? 'newest') === opt.value;
                                            return (
                                                <button
                                                    key={opt.value}
                                                    type="button"
                                                    onClick={() =>
                                                        navigateWithFilters({ sort: opt.value })
                                                    }
                                                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition ${
                                                        active
                                                            ? 'bg-zen-navy text-white shadow-sm'
                                                            : 'text-slate-600 hover:text-zen-cyan'
                                                    }`}
                                                >
                                                    {opt.label}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            {/* Tag bộ lọc đang kích hoạt */}
                            {activeTags.length > 0 && (
                                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                                    <span className="text-xs font-semibold text-slate-500">
                                        Đang lọc:
                                    </span>
                                    {activeTags.map((tag) => (
                                        <span
                                            key={tag.key}
                                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-50 border border-cyan-200 text-zen-cyan text-xs font-semibold"
                                        >
                                            <span>{tag.label}</span>
                                            <button
                                                type="button"
                                                onClick={tag.onRemove}
                                                aria-label={`Bỏ ${tag.label}`}
                                                className="hover:text-zen-navy transition"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                            </button>
                                        </span>
                                    ))}
                                    <button
                                        type="button"
                                        onClick={handleResetFilters}
                                        className="text-xs font-semibold text-red-600 hover:underline ml-1"
                                    >
                                        Xóa tất cả
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Lưới sản phẩm 3 cột */}
                        {items.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                                {items.map((product) => (
                                    <ProductCard
                                        key={product.id}
                                        product={product}
                                        onQuickAdded={(msg) => setToastText(msg)}
                                    />
                                ))}
                            </div>
                        ) : (
                            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
                                <p className="text-base font-bold text-zen-navy">
                                    Không tìm thấy sản phẩm phù hợp
                                </p>
                                <p className="text-sm text-slate-500">
                                    Hãy thử thay đổi từ khóa hoặc xóa bớt bộ lọc để xem nhiều sản phẩm hơn.
                                </p>
                                <button
                                    type="button"
                                    onClick={handleResetFilters}
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-semibold transition"
                                >
                                    <RotateCcw className="w-4 h-4" />
                                    <span>Xóa lọc</span>
                                </button>
                            </div>
                        )}

                        {/* Phân trang Inertia */}
                        {products?.last_page > 1 && (
                            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
                                {links.map((link, idx) => {
                                    const isPrev = idx === 0;
                                    const isNext = idx === links.length - 1;
                                    const content = isPrev ? (
                                        <ChevronLeft className="w-4 h-4" />
                                    ) : isNext ? (
                                        <ChevronRight className="w-4 h-4" />
                                    ) : (
                                        link.label
                                    );

                                    if (!link.url) {
                                        return (
                                            <span
                                                key={`${idx}-${link.label}`}
                                                className="min-w-[36px] h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-300 text-xs font-semibold flex items-center justify-center"
                                            >
                                                {content}
                                            </span>
                                        );
                                    }

                                    return (
                                        <Link
                                            key={`${idx}-${link.label}`}
                                            href={link.url}
                                            preserveScroll
                                            className={`min-w-[36px] h-9 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center transition ${
                                                link.active
                                                    ? 'bg-zen-cyan border-zen-cyan text-white shadow-sm'
                                                    : 'bg-white border-slate-200 text-slate-700 hover:border-zen-cyan hover:text-zen-cyan'
                                            }`}
                                        >
                                            {content}
                                        </Link>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Mobile Filter Modal */}
            {mobileFilterOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div
                        className="fixed inset-0 bg-slate-900/50"
                        onClick={() => setMobileFilterOpen(false)}
                    />
                    <div className="relative ml-auto w-full max-w-xs bg-white h-full overflow-y-auto p-5 shadow-2xl z-10">
                        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
                            <span className="font-extrabold text-zen-navy text-sm flex items-center gap-2">
                                <SlidersHorizontal className="w-4 h-4 text-zen-cyan" />
                                <span>Bộ lọc sản phẩm</span>
                            </span>
                            <button
                                type="button"
                                onClick={() => setMobileFilterOpen(false)}
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        {renderFilterSidebar()}
                    </div>
                </div>
            )}
        </ClientLayout>
    );
}
