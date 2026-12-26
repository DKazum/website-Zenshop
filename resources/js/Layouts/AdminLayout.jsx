import { Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    CheckCircle2,
    ExternalLink,
    LogOut,
    Menu,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import Sidebar, { getStaffHomePath } from '@/Components/Admin/Sidebar';

const ROLE_LABELS = {
    admin: 'Quản trị viên',
    sales: 'Nhân viên Bán hàng & CSKH',
    warehouse: 'Nhân viên Kho',
    customer: 'Khách hàng',
};

const PORTAL_ROOT_LABELS = {
    admin: 'Quản trị',
    sales: 'Bán hàng & CSKH',
    warehouse: 'Kho vận',
};

export default function AdminLayout({ children, title = 'Tổng quan', breadcrumb = [] }) {
    const { auth, flash } = usePage().props;
    const user = auth?.user ?? {};

    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [activeToast, setActiveToast] = useState(null);

    useEffect(() => {
        if (flash?.success) {
            setActiveToast({ type: 'success', text: flash.success });
        } else if (flash?.error) {
            setActiveToast({ type: 'error', text: flash.error });
        }
    }, [flash?.success, flash?.error]);

    useEffect(() => {
        if (!activeToast) {
            return;
        }
        const timer = setTimeout(() => setActiveToast(null), 3500);
        return () => clearTimeout(timer);
    }, [activeToast]);

    const crumbs = breadcrumb.length > 0 ? breadcrumb : [title];
    const homeHref = getStaffHomePath(user.role);
    const portalLabel = PORTAL_ROOT_LABELS[user.role] ?? 'Nội bộ';

    return (
        <div className="min-h-screen flex bg-zen-surface font-sans text-slate-900">
            <Sidebar
                role={user.role}
                userName={user.name}
                mobileOpen={mobileMenuOpen}
                onClose={() => setMobileMenuOpen(false)}
            />

            <div className="flex-1 flex flex-col min-w-0">
                {/* Topbar Admin */}
                <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen(true)}
                            aria-label="Mở menu quản trị"
                            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                        >
                            <Menu className="w-5 h-5" />
                        </button>

                        <nav className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 truncate">
                            <Link href={homeHref} className="font-semibold text-zen-navy hover:text-zen-cyan">
                                {portalLabel}
                            </Link>
                            {crumbs.map((crumb, idx) => (
                                <span key={idx} className="flex items-center gap-2 truncate">
                                    <span>/</span>
                                    <span
                                        className={
                                            idx === crumbs.length - 1
                                                ? 'font-bold text-zen-navy truncate'
                                                : 'truncate'
                                        }
                                    >
                                        {crumb}
                                    </span>
                                </span>
                            ))}
                        </nav>
                    </div>

                    <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                        <div
                            title={
                                ['sales', 'warehouse'].includes(user.role)
                                    ? 'Tài khoản nhân viên do Quản trị viên quản lý, không thể tự chỉnh sửa.'
                                    : undefined
                            }
                            className="hidden sm:block text-right select-none"
                        >
                            <p className="text-xs font-bold text-zen-navy leading-tight">
                                {user.name}
                            </p>
                            <p className="text-[11px] font-semibold text-zen-cyan">
                                {ROLE_LABELS[user.role] ?? user.role}
                            </p>
                        </div>

                        <Link
                            href="/"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-zen-cyan text-xs font-semibold text-zen-navy hover:text-zen-cyan transition bg-white"
                        >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Xem cửa hàng</span>
                        </Link>

                        <button
                            type="button"
                            onClick={() => router.post('/logout')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold transition"
                        >
                            <LogOut className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Đăng xuất</span>
                        </button>
                    </div>
                </header>

                {/* Main Content */}
                <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
                    {children}
                </main>
            </div>

            {/* Flash Toast */}
            {activeToast && (
                <div className="fixed top-20 right-5 z-50 max-w-sm">
                    <div
                        className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium bg-white ${
                            activeToast.type === 'error'
                                ? 'border-red-200 text-red-700'
                                : 'border-emerald-200 text-zen-navy'
                        }`}
                    >
                        {activeToast.type === 'error' ? (
                            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                        ) : (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        )}
                        <span className="flex-1">{activeToast.text}</span>
                        <button
                            type="button"
                            onClick={() => setActiveToast(null)}
                            className="text-slate-400 hover:text-slate-600"
                            aria-label="Đóng"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
