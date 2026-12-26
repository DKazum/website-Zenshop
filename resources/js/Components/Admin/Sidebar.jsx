import { Link, usePage } from '@inertiajs/react';
import {
    Award,
    Barcode,
    FolderTree,
    LayoutDashboard,
    MessageSquare,
    Newspaper,
    Package,
    PackagePlus,
    PhoneCall,
    ShieldCheck,
    ShoppingBag,
    Store,
    Tag,
    Users,
    X,
} from 'lucide-react';

export function getStaffHomePath(role) {
    if (role === 'sales') {
        return '/admin/orders';
    }
    if (role === 'warehouse') {
        return '/admin/dispatch';
    }
    return '/admin';
}

const ROLE_BADGES = {
    admin: {
        short: 'QUẢN TRỊ VIÊN',
        title: 'Quản trị hệ thống',
        classes: 'bg-cyan-500/15 border-cyan-400/30 text-zen-cyan',
    },
    sales: {
        short: 'BÁN HÀNG & CSKH',
        title: 'Xử lý đơn & Hậu mãi',
        classes: 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300',
    },
    warehouse: {
        short: 'NHÂN VIÊN KHO',
        title: 'Nhập xuất & Serial',
        classes: 'bg-amber-500/15 border-amber-400/30 text-amber-300',
    },
};

const NAV_ITEMS = [
    // ONLY role:admin
    {
        label: 'Dashboard Doanh thu',
        href: '/admin',
        match: (url) => url === '/admin' || url === '/admin/',
        icon: LayoutDashboard,
        roles: ['admin'],
    },
    {
        label: 'Nhân sự & Phân quyền',
        href: '/admin/users',
        match: (url) => url.startsWith('/admin/users'),
        icon: Users,
        roles: ['admin'],
    },
    {
        label: 'Danh mục',
        href: '/admin/categories',
        match: (url) => url.startsWith('/admin/categories'),
        icon: FolderTree,
        roles: ['admin'],
    },
    {
        label: 'Thương hiệu',
        href: '/admin/brands',
        match: (url) => url.startsWith('/admin/brands'),
        icon: Award,
        roles: ['admin'],
    },
    {
        label: 'Sản phẩm',
        href: '/admin/products',
        match: (url) => url.startsWith('/admin/products'),
        icon: Package,
        roles: ['admin'],
    },
    {
        label: 'Khuyến mãi & Banner',
        href: '/admin/promotions',
        match: (url) => url.startsWith('/admin/promotions'),
        icon: Tag,
        roles: ['admin'],
    },
    {
        label: 'Tin tức',
        href: '/admin/blogs',
        match: (url) => url.startsWith('/admin/blogs'),
        icon: Newspaper,
        roles: ['admin'],
    },
    {
        label: 'Thông tin cửa hàng',
        href: '/admin/store-info',
        match: (url) => url.startsWith('/admin/store-info'),
        icon: Store,
        roles: ['admin'],
    },

    // ONLY role:sales
    {
        label: 'Quản lý Đơn hàng',
        href: '/admin/orders',
        match: (url) => url.startsWith('/admin/orders'),
        icon: ShoppingBag,
        roles: ['sales'],
    },
    {
        label: 'Bảo hành điện tử',
        href: '/admin/warranties',
        match: (url) => url.startsWith('/admin/warranties'),
        icon: ShieldCheck,
        roles: ['sales'],
    },
    {
        label: 'Đánh giá',
        href: '/admin/reviews',
        match: (url) => url.startsWith('/admin/reviews'),
        icon: MessageSquare,
        roles: ['sales'],
    },
    {
        label: 'Lịch sử liên hệ / Tư vấn',
        href: '/admin/call-logs',
        match: (url) => url.startsWith('/admin/call-logs'),
        icon: PhoneCall,
        roles: ['sales'],
    },

    // ONLY role:warehouse
    {
        label: 'Nhập kho',
        href: '/admin/inventory/receipts',
        match: (url) => url.startsWith('/admin/inventory'),
        icon: PackagePlus,
        roles: ['warehouse'],
    },
    {
        label: 'Xuất kho & Serial',
        href: '/admin/dispatch',
        match: (url) => url.startsWith('/admin/dispatch'),
        icon: Barcode,
        roles: ['warehouse'],
    },
];

export default function Sidebar({ role, userName = '', mobileOpen = false, onClose }) {
    const { url } = usePage();
    const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(role));
    const homeHref = getStaffHomePath(role);
    const badge = ROLE_BADGES[role] ?? {
        short: 'NHÂN SỰ NỘI BỘ',
        title: 'Hệ thống Zenshop',
        classes: 'bg-slate-700 border-slate-600 text-slate-200',
    };

    const content = (
        <div className="flex flex-col h-full bg-zen-navy text-slate-200 w-64 shrink-0 select-none">
            <div className="h-16 px-5 flex items-center justify-between border-b border-zen-navy-light">
                <Link href={homeHref} className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-lg bg-zen-cyan text-white flex items-center justify-center font-extrabold text-lg">
                        Z
                    </span>
                    <div>
                        <span className="text-xl font-extrabold tracking-tight text-white">
                            zenshop
                        </span>
                        <span className="block text-[10px] font-semibold uppercase tracking-widest text-zen-cyan -mt-1">
                            Hệ thống nội bộ
                        </span>
                    </div>
                </Link>

                {mobileOpen && (
                    <button
                        type="button"
                        onClick={onClose}
                        className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-zen-navy-light"
                        aria-label="Đóng menu"
                    >
                        <X className="w-5 h-5" />
                    </button>
                )}
            </div>

            {/* Badge vai trò đang đăng nhập ở hộp trên trái Sidebar */}
            <div className="px-4 pt-4 pb-2">
                <div
                    className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 ${badge.classes}`}
                >
                    <div className="min-w-0">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider">
                            {badge.short}
                        </p>
                        <p className="text-xs font-semibold text-white truncate mt-0.5">
                            {badge.title}
                        </p>
                    </div>
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                </div>
            </div>

            <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
                {visibleItems.map((item) => {
                    const Icon = item.icon;
                    const active = item.match(url.split('?')[0]);

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={onClose}
                            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                                active
                                    ? 'bg-zen-cyan text-white shadow-sm'
                                    : 'text-slate-300 hover:bg-zen-navy-light hover:text-white'
                            }`}
                        >
                            <Icon
                                className={`w-4 h-4 shrink-0 ${
                                    active ? 'text-white' : 'text-zen-cyan'
                                }`}
                            />
                            <span className="truncate">{item.label}</span>
                        </Link>
                    );
                })}
            </nav>

            {userName && (
                <div className="p-4 border-t border-zen-navy-light">
                    <p className="text-xs font-bold text-white truncate">
                        {userName}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        {badge.title}
                    </p>
                    {['sales', 'warehouse'].includes(role) && (
                        <p className="text-[10px] text-slate-400/90 leading-snug mt-1.5 pt-1.5 border-t border-zen-navy-light/80">
                            Tài khoản nhân viên do Quản trị viên quản lý, không thể tự chỉnh sửa.
                        </p>
                    )}
                </div>
            )}
        </div>
    );

    return (
        <>
            {/* Desktop fixed sidebar */}
            <aside className="hidden lg:flex lg:flex-col lg:shrink-0">
                {content}
            </aside>

            {/* Mobile drawer sidebar */}
            {mobileOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div
                        className="fixed inset-0 bg-slate-900/60"
                        onClick={onClose}
                    />
                    <div className="relative z-10 h-full">{content}</div>
                </div>
            )}
        </>
    );
}
