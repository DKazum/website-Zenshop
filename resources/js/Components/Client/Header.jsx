import { Link, router, usePage } from '@inertiajs/react';
import {
    ChevronDown,
    Cpu,
    Mail,
    Menu,
    Phone,
    Search,
    ShieldCheck,
    ShoppingCart,
    User,
    X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import MegaMenu from '@/Components/Client/MegaMenu';
import MiniCart from '@/Components/Client/MiniCart';

const QUICK_LINKS = [
    { label: 'Laptop', href: '/products?category=laptop' },
    { label: 'PC Gaming', href: '/products?q=Gaming' },
    { label: 'Linh kiện PC', href: '/products' },
    { label: 'Màn hình', href: '/products?q=M%C3%A0n+h%C3%ACnh' },
    { label: 'Thương hiệu nổi bật', href: '/products' },
];

// Trạng thái đồng bộ giỏ hàng cấp module để không bị mất cờ khi Inertia đổi trang (VD: từ /cart bấm Back về /)
let pendingHistoryCartSync = false;
let isReloadingCart = false;
let historySyncTimer = null;
let navigateListenerRegistered = false;
let initialBackForwardChecked = false;

function reloadCartFromServer() {
    if (typeof window === 'undefined' || window.location.pathname.startsWith('/admin')) {
        pendingHistoryCartSync = false;
        return;
    }
    if (isReloadingCart) {
        return;
    }
    pendingHistoryCartSync = false;
    if (historySyncTimer) {
        clearTimeout(historySyncTimer);
        historySyncTimer = null;
    }
    isReloadingCart = true;
    router.reload({
        only: ['cartCount', 'cartSummary'],
        preserveScroll: true,
        preserveState: true,
        onFinish: () => {
            isReloadingCart = false;
        },
    });
}

function ensureInertiaNavigateCartSync() {
    if (navigateListenerRegistered || typeof window === 'undefined') {
        return;
    }
    navigateListenerRegistered = true;
    // Inertia v2 xử lý popstate bất đồng bộ (decrypt history -> cancelAll -> setQuietly -> fire navigate).
    // Lắng nghe ở cấp module giúp reload chạy ngay sau khi trang cũ unmount / trang đích mount xong mà không bị cancelAll hủy.
    router.on('navigate', () => {
        if (pendingHistoryCartSync) {
            reloadCartFromServer();
        }
    });
}

export default function Header() {
    const { url, props } = usePage();
    const {
        auth,
        storeInfo,
        navCategories = [],
        navBrands = [],
        cartSummary,
        cartCount: sharedCartCount,
    } = props;

    const [searchQuery, setSearchQuery] = useState('');
    const [megaOpen, setMegaOpen] = useState(false);
    const [miniCartOpen, setMiniCartOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const megaRef = useRef(null);
    const cartRef = useRef(null);
    const cartCloseTimerRef = useRef(null);

    const user = auth?.user ?? null;
    const STAFF_PORTALS = {
        admin: { href: '/admin', label: 'Quản trị' },
        sales: { href: '/admin/orders', label: 'Bán hàng & CSKH' },
        warehouse: { href: '/admin/dispatch', label: 'Kho vận' },
    };
    const staffPortal = user ? STAFF_PORTALS[user.role] ?? null : null;
    // Đọc trực tiếp số lượng giỏ hàng từ Inertia shared props (không copy vào useState)
    const cartCount = Number(sharedCartCount ?? cartSummary?.count ?? 0);

    // Tự động đồng bộ lại cartCount & cartSummary từ server khi người dùng bấm nút Back/Forward (popstate & pageshow)
    useEffect(() => {
        ensureInertiaNavigateCartSync();

        if (!initialBackForwardChecked) {
            initialBackForwardChecked = true;
            const navEntry = window.performance?.getEntriesByType?.('navigation')?.[0];
            if (navEntry?.type === 'back_forward') {
                setTimeout(() => {
                    reloadCartFromServer();
                }, 60);
            }
        }

        const handlePopState = () => {
            pendingHistoryCartSync = true;
            if (historySyncTimer) {
                clearTimeout(historySyncTimer);
            }
            // Fallback trong trường hợp popstate không kích hoạt sự kiện navigate của Inertia
            historySyncTimer = setTimeout(() => {
                if (pendingHistoryCartSync) {
                    reloadCartFromServer();
                }
            }, 180);
        };

        const handlePageShow = (event) => {
            if (event.persisted) {
                setTimeout(() => {
                    reloadCartFromServer();
                }, 60);
            }
        };

        window.addEventListener('popstate', handlePopState);
        window.addEventListener('pageshow', handlePageShow);

        return () => {
            window.removeEventListener('popstate', handlePopState);
            window.removeEventListener('pageshow', handlePageShow);
        };
    }, []);

    useEffect(() => {
        const queryIdx = url.indexOf('?');
        if (queryIdx !== -1) {
            const params = new URLSearchParams(url.slice(queryIdx));
            setSearchQuery(params.get('q') ?? '');
        } else {
            setSearchQuery('');
        }
    }, [url]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (megaRef.current && !megaRef.current.contains(event.target)) {
                setMegaOpen(false);
            }
            if (cartRef.current && !cartRef.current.contains(event.target)) {
                setMiniCartOpen(false);
            }
        };

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') {
                setMegaOpen(false);
                setMiniCartOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
            if (cartCloseTimerRef.current) {
                clearTimeout(cartCloseTimerRef.current);
            }
        };
    }, []);

    const handleCartMouseEnter = () => {
        if (cartCloseTimerRef.current) {
            clearTimeout(cartCloseTimerRef.current);
            cartCloseTimerRef.current = null;
        }
        setMiniCartOpen(true);
    };

    const handleCartMouseLeave = () => {
        if (cartCloseTimerRef.current) {
            clearTimeout(cartCloseTimerRef.current);
        }
        cartCloseTimerRef.current = setTimeout(() => {
            setMiniCartOpen(false);
        }, 150);
    };

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        const trimmed = searchQuery.trim();
        router.get(trimmed ? `/products?q=${encodeURIComponent(trimmed)}` : '/products');
    };

    return (
        <header className="sticky top-0 z-40 shadow-sm">
            {/* Topbar */}
            <div className="bg-zen-navy text-white text-xs">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4 truncate">
                        <a
                            href="/lien-he/goi-dien"
                            target="_blank"
                            rel="noopener"
                            className="inline-flex items-center gap-1.5 hover:text-cyan-300 transition shrink-0"
                        >
                            <Phone className="w-3.5 h-3.5 text-zen-cyan" />
                            <span>Hotline: {storeInfo?.phone || '1900 0000'}</span>
                        </a>
                        <span className="hidden sm:inline text-slate-600">|</span>
                        <a
                            href={`mailto:${storeInfo?.email || 'hello@zenshop.example'}`}
                            className="hidden sm:inline-flex items-center gap-1.5 hover:text-cyan-300 transition truncate"
                        >
                            <Mail className="w-3.5 h-3.5 text-zen-cyan" />
                            <span>{storeInfo?.email || 'hello@zenshop.example'}</span>
                        </a>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                        <Link
                            href="/warranty-check"
                            className="hover:text-cyan-300 transition font-medium"
                        >
                            Tra cứu bảo hành
                        </Link>
                        <span className="text-slate-600">|</span>
                        <Link
                            href="/blogs"
                            className="hover:text-cyan-300 transition font-medium"
                        >
                            Tin tức công nghệ
                        </Link>
                    </div>
                </div>
            </div>

            {/* Main Header */}
            <div className="bg-white border-b border-slate-100">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-3 lg:gap-6">
                    {/* Logo + mobile menu button */}
                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen((prev) => !prev)}
                            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                            aria-label="Mở menu"
                        >
                            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                        </button>
                        <Link href="/" className="flex items-center gap-2">
                            <span className="w-8 h-8 rounded-lg bg-zen-navy text-zen-cyan flex items-center justify-center font-extrabold text-lg">
                                Z
                            </span>
                            <span className="text-2xl font-extrabold tracking-tight text-zen-cyan">
                                zenshop
                            </span>
                        </Link>
                    </div>

                    {/* Search Bar */}
                    <form
                        onSubmit={handleSearchSubmit}
                        className="hidden md:flex flex-1 max-w-xl relative"
                    >
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Bạn cần tìm linh kiện gì?"
                            className="w-full rounded-full border-slate-200 bg-slate-50 pl-4 pr-11 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-zen-cyan focus:bg-white focus:ring-zen-cyan"
                        />
                        <button
                            type="submit"
                            aria-label="Tìm kiếm"
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-zen-cyan hover:bg-zen-cyan-hover text-white flex items-center justify-center transition"
                        >
                            <Search className="w-4 h-4" />
                        </button>
                    </form>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <Link
                            href="/pc-builder"
                            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-700 hover:to-indigo-700 text-white text-xs font-bold tracking-wide shadow-sm transition"
                        >
                            <Cpu className="w-4 h-4" />
                            <span>PC BUILDER</span>
                        </Link>

                        {/* Cart + MiniCart (shared relative container with hover bridge + 150ms delay) */}
                        <div
                            ref={cartRef}
                            className="relative"
                            onMouseEnter={handleCartMouseEnter}
                            onMouseLeave={handleCartMouseLeave}
                        >
                            <button
                                type="button"
                                onClick={() => setMiniCartOpen((prev) => !prev)}
                                className="relative inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 hover:border-zen-cyan text-slate-700 hover:text-zen-cyan text-sm font-semibold transition bg-white"
                            >
                                <ShoppingCart className="w-4 h-4" />
                                <span className="hidden sm:inline">Giỏ hàng</span>
                                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-red-600 text-white text-[11px] font-bold">
                                    {cartCount}
                                </span>
                            </button>

                            {miniCartOpen && (
                                <MiniCart
                                    cartCount={cartCount}
                                    cartSummary={cartSummary}
                                    onClose={() => setMiniCartOpen(false)}
                                />
                            )}
                        </div>

                        {/* Auth / Account / Admin */}
                        {user ? (
                            <div className="flex items-center gap-2">
                                {['sales', 'warehouse'].includes(user.role) ? (
                                    <div
                                        title="Tài khoản nhân viên do Quản trị viên quản lý, không thể tự chỉnh sửa."
                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 text-zen-navy text-sm font-semibold max-w-[150px] select-none cursor-default"
                                    >
                                        <User className="w-4 h-4 text-zen-cyan shrink-0" />
                                        <span className="truncate">{user.name}</span>
                                    </div>
                                ) : (
                                    <Link
                                        href="/account"
                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-zen-navy text-sm font-semibold transition max-w-[150px]"
                                    >
                                        <User className="w-4 h-4 text-zen-cyan shrink-0" />
                                        <span className="truncate">{user.name}</span>
                                    </Link>
                                )}
                                {staffPortal && (
                                    <Link
                                        href={staffPortal.href}
                                        className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-zen-navy hover:bg-zen-navy-light text-white text-xs font-semibold transition"
                                    >
                                        <ShieldCheck className="w-3.5 h-3.5 text-zen-cyan" />
                                        <span className="hidden sm:inline">
                                            {staffPortal.label}
                                        </span>
                                    </Link>
                                )}
                            </div>
                        ) : (
                            <Link
                                href="/login"
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 hover:border-zen-cyan text-slate-700 hover:text-zen-cyan text-sm font-semibold transition"
                            >
                                <User className="w-4 h-4" />
                                <span>Đăng nhập</span>
                            </Link>
                        )}
                    </div>
                </div>

                {/* Mobile Search */}
                <div className="md:hidden px-4 pb-3">
                    <form onSubmit={handleSearchSubmit} className="relative">
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Bạn cần tìm linh kiện gì?"
                            className="w-full rounded-full border-slate-200 bg-slate-50 pl-4 pr-10 py-2 text-sm focus:border-zen-cyan focus:ring-zen-cyan"
                        />
                        <button
                            type="submit"
                            aria-label="Tìm kiếm"
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-zen-cyan text-white flex items-center justify-center"
                        >
                            <Search className="w-3.5 h-3.5" />
                        </button>
                    </form>
                </div>
            </div>

            {/* Bottom Navigation Bar */}
            <div className="hidden lg:block bg-white border-b border-slate-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-11 flex items-center gap-6 relative">
                    {/* Danh mục sản phẩm + MegaMenu (Click-only) */}
                    <div ref={megaRef} className="relative h-full flex items-center">
                        <button
                            type="button"
                            onClick={() => setMegaOpen((prev) => !prev)}
                            aria-expanded={megaOpen}
                            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-lg bg-zen-navy hover:bg-zen-navy-light text-white text-sm font-semibold transition"
                        >
                            <Menu className="w-4 h-4 text-zen-cyan" />
                            <span>Danh mục sản phẩm</span>
                            <ChevronDown
                                className={`w-4 h-4 transition-transform ${megaOpen ? 'rotate-180' : ''}`}
                            />
                        </button>

                        {megaOpen && (
                            <MegaMenu
                                categories={navCategories}
                                brands={navBrands}
                                onClose={() => setMegaOpen(false)}
                            />
                        )}
                    </div>

                    <nav className="flex items-center gap-6 text-sm font-medium text-slate-700">
                        {QUICK_LINKS.map((item) => (
                            <Link
                                key={item.label}
                                href={item.href}
                                className="hover:text-zen-cyan transition whitespace-nowrap"
                            >
                                {item.label}
                            </Link>
                        ))}
                    </nav>
                </div>
            </div>

            {/* Mobile Drawer */}
            {mobileMenuOpen && (
                <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-4 space-y-4">
                    <Link
                        href="/pc-builder"
                        onClick={() => setMobileMenuOpen(false)}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-gradient-to-r from-cyan-600 to-indigo-600 text-white text-sm font-bold"
                    >
                        <Cpu className="w-4 h-4" />
                        <span>PC BUILDER</span>
                    </Link>

                    <div className="space-y-1">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
                            Danh mục sản phẩm
                        </p>
                        <div className="grid grid-cols-2 gap-1.5">
                            {navCategories.map((cat) => (
                                <Link
                                    key={cat.id}
                                    href={`/products?category=${cat.slug}`}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="px-3 py-2 rounded-lg bg-slate-50 text-sm font-medium text-slate-700 hover:text-zen-cyan"
                                >
                                    {cat.name}
                                </Link>
                            ))}
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-100 text-sm">
                        {QUICK_LINKS.map((item) => (
                            <Link
                                key={item.label}
                                href={item.href}
                                onClick={() => setMobileMenuOpen(false)}
                                className="text-slate-600 hover:text-zen-cyan font-medium"
                            >
                                {item.label}
                            </Link>
                        ))}
                    </div>
                </div>
            )}
        </header>
    );
}
