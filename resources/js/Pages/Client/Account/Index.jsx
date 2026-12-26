import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    CheckCircle2,
    Lock,
    LogOut,
    Package,
    ShieldCheck,
    ShoppingBag,
    User as UserIcon,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import PasswordField from '@/Components/Client/PasswordField';
import ClientLayout from '@/Layouts/ClientLayout';
import { formatPaymentMethodLabel, formatVnd } from '@/Utils/format';

const PENDING_STATUSES = ['pending', 'confirmed'];

const ORDER_FILTERS = [
    { key: 'all', label: 'Tất cả' },
    { key: 'pending_group', label: 'Đang chờ' },
    { key: 'completed', label: 'Đã nhận hàng' },
    { key: 'cancelled', label: 'Đã hủy' },
];

const STATUS_BADGES = {
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    confirmed: 'bg-cyan-50 text-zen-cyan border-cyan-200',
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    cancelled: 'bg-red-50 text-red-600 border-red-200',
};

const STATUS_LABELS = {
    pending: 'Đang chờ duyệt',
    confirmed: 'Chờ nhận tại cửa hàng',
    completed: 'Đã nhận hàng',
    cancelled: 'Đã hủy',
};

const ROLE_DISPLAY = {
    admin: {
        subtitle: 'Quản trị viên ZENSHOP',
        portalHref: '/admin/users',
        portalLabel: 'Quản lý tại Nhân sự & Phân quyền',
    },
    sales: {
        subtitle: 'Nhân viên Bán hàng & CSKH',
        portalHref: '/admin/orders',
        portalLabel: 'Về khu vực Bán hàng & CSKH',
    },
    warehouse: {
        subtitle: 'Nhân viên Kho',
        portalHref: '/admin/dispatch',
        portalLabel: 'Về khu vực Kho vận',
    },
    customer: {
        subtitle: 'Khách hàng ZENSHOP',
        portalHref: null,
        portalLabel: null,
    },
};

function resolveTabFromUrl(urlString, fallbackTab = 'profile') {
    if (typeof urlString === 'string' && urlString.includes('?')) {
        const queryPart = urlString.split('?')[1]?.split('#')[0] ?? '';
        const tabParam = new URLSearchParams(queryPart).get('tab');
        if (tabParam === 'orders') {
            return 'orders';
        }
        if (tabParam === 'profile') {
            return 'profile';
        }
    }
    if (typeof window !== 'undefined') {
        const tabParam = new URLSearchParams(window.location.search).get('tab');
        if (tabParam === 'orders') {
            return 'orders';
        }
    }
    return fallbackTab === 'orders' ? 'orders' : 'profile';
}

export default function AccountIndex({ orders = [], initialTab = 'profile' }) {
    const page = usePage();
    const { auth } = page.props;
    const user = auth?.user ?? {};
    const isRestrictedStaff = ['sales', 'warehouse'].includes(user.role);
    const isAdmin = user.role === 'admin';
    const isCustomer = !isRestrictedStaff && !isAdmin;
    const roleInfo = ROLE_DISPLAY[user.role] ?? ROLE_DISPLAY.customer;

    const [activeTab, setActiveTab] = useState(() =>
        isCustomer ? resolveTabFromUrl(page.url, initialTab) : 'profile',
    );
    const [orderFilter, setOrderFilter] = useState('all');
    const [detailOrder, setDetailOrder] = useState(null);
    const [cancellingId, setCancellingId] = useState(null);

    useEffect(() => {
        if (!isCustomer) {
            setActiveTab('profile');
            return;
        }
        setActiveTab(resolveTabFromUrl(page.url, initialTab));
    }, [page.url, initialTab, isCustomer]);

    const switchTab = (nextTab) => {
        const resolved = isCustomer && nextTab === 'orders' ? 'orders' : 'profile';
        setActiveTab(resolved);
        if (typeof window !== 'undefined' && window.history?.replaceState) {
            const nextUrl = resolved === 'orders' ? '/account?tab=orders' : '/account';
            window.history.replaceState(window.history.state, '', nextUrl);
        }
    };

    const form = useForm({
        name: user.name ?? '',
        phone: user.phone ?? '',
        email: user.email ?? '',
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const filterCounts = useMemo(
        () => ({
            all: orders.length,
            pending_group: orders.filter((o) => PENDING_STATUSES.includes(o.status)).length,
            completed: orders.filter((o) => o.status === 'completed').length,
            cancelled: orders.filter((o) => o.status === 'cancelled').length,
        }),
        [orders],
    );

    const filteredOrders = useMemo(() => {
        if (orderFilter === 'all') {
            return orders;
        }
        if (orderFilter === 'pending_group') {
            return orders.filter((o) => PENDING_STATUSES.includes(o.status));
        }
        return orders.filter((o) => o.status === orderFilter);
    }, [orders, orderFilter]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!isCustomer) {
            return;
        }
        form.patch('/account/profile', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset('current_password', 'password', 'password_confirmation');
            },
        });
    };

    const handleCancelOrder = (order) => {
        if (cancellingId) {
            return;
        }
        if (!window.confirm(`Bạn chắc chắn muốn hủy đơn hàng ${order.order_code}?`)) {
            return;
        }
        setCancellingId(order.id);
        router.post(
            `/account/orders/${order.id}/cancel`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setCancellingId(null),
            },
        );
    };

    return (
        <ClientLayout hideZalo={true}>
            <Head title="Tài khoản của tôi" />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
                {/* Breadcrumb */}
                <nav className="text-xs sm:text-sm text-slate-500 flex items-center gap-2">
                    <Link href="/" className="hover:text-zen-cyan transition">
                        Trang chủ
                    </Link>
                    <span>/</span>
                    <span className="text-zen-navy font-medium">Tài khoản của tôi</span>
                </nav>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Sidebar trái (Thẻ trắng đơn giản) */}
                    <aside className="lg:col-span-4 xl:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                        <div className="pb-4 border-b border-slate-100">
                            <p className="text-base font-bold text-zen-navy truncate">
                                Xin chào, {user.name}
                            </p>
                            <p className="text-xs text-slate-500 mt-0.5">
                                {roleInfo.subtitle}
                            </p>
                        </div>

                        <nav className="space-y-1.5">
                            <button
                                type="button"
                                onClick={() => switchTab('profile')}
                                className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm transition ${
                                    activeTab === 'profile'
                                        ? 'bg-cyan-50 text-zen-cyan font-medium'
                                        : 'text-slate-700 hover:bg-slate-50 font-normal'
                                }`}
                            >
                                <UserIcon className="w-4 h-4 shrink-0" />
                                <span>Thông tin cá nhân</span>
                            </button>

                            {isCustomer && (
                                <button
                                    type="button"
                                    onClick={() => switchTab('orders')}
                                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm transition ${
                                        activeTab === 'orders'
                                            ? 'bg-cyan-50 text-zen-cyan font-medium'
                                            : 'text-slate-700 hover:bg-slate-50 font-normal'
                                    }`}
                                >
                                    <span className="flex items-center gap-2.5">
                                        <Package className="w-4 h-4 shrink-0" />
                                        <span>Lịch sử mua hàng</span>
                                    </span>
                                    <span className="text-xs text-slate-400">
                                        {orders.length}
                                    </span>
                                </button>
                            )}

                            {roleInfo.portalHref && (
                                <Link
                                    href={roleInfo.portalHref}
                                    className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm text-zen-navy hover:bg-slate-50 font-medium transition"
                                >
                                    <ShieldCheck className="w-4 h-4 text-zen-cyan shrink-0" />
                                    <span>{roleInfo.portalLabel}</span>
                                </Link>
                            )}

                            <button
                                type="button"
                                onClick={() => router.post('/logout')}
                                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm text-red-600 hover:bg-red-50 transition"
                            >
                                <LogOut className="w-4 h-4 shrink-0" />
                                <span>Đăng xuất</span>
                            </button>
                        </nav>
                    </aside>

                    {/* Cột phải */}
                    <div className="lg:col-span-8 xl:col-span-9">
                        {activeTab === 'profile' || !isCustomer ? (
                            <section className="bg-white rounded-2xl border border-slate-200 p-6 lg:p-8 shadow-sm">
                                <div className="pb-5 mb-6 border-b border-slate-100">
                                    <h1 className="text-xl font-extrabold text-zen-navy">
                                        Thông tin cá nhân
                                    </h1>
                                    <p className="text-sm text-slate-500 mt-1">
                                        {isRestrictedStaff
                                            ? 'Thông tin hồ sơ nhân sự nội bộ trên hệ thống Zenshop.'
                                            : 'Quản lý thông tin liên hệ và bảo mật tài khoản.'}
                                    </p>
                                </div>

                                {!isCustomer ? (
                                    <div className="space-y-6">
                                        {isRestrictedStaff ? (
                                            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-sm text-amber-800">
                                                <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                                                <p className="font-medium">
                                                    Tài khoản nhân viên do Quản trị viên quản lý, không thể tự chỉnh sửa.
                                                </p>
                                            </div>
                                        ) : (
                                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-200 bg-cyan-50/70 px-4 py-3.5 text-sm text-zen-navy">
                                                <p className="font-medium">
                                                    Tài khoản Quản trị viên được cấu hình tập trung tại phân hệ Nhân sự &amp; Phân quyền.
                                                </p>
                                                <Link
                                                    href="/admin/users"
                                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-zen-cyan hover:bg-zen-cyan-hover text-white text-xs font-bold transition"
                                                >
                                                    <span>Mở Quản lý người dùng</span>
                                                </Link>
                                            </div>
                                        )}

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                                                    Họ và tên
                                                </label>
                                                <input
                                                    type="text"
                                                    value={user.name ?? ''}
                                                    readOnly
                                                    disabled
                                                    className="w-full bg-slate-100 border-slate-200 rounded-lg py-2.5 text-sm text-slate-600 cursor-not-allowed"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                                                    Số điện thoại
                                                </label>
                                                <input
                                                    type="tel"
                                                    value={user.phone ?? ''}
                                                    readOnly
                                                    disabled
                                                    className="w-full bg-slate-100 border-slate-200 rounded-lg py-2.5 text-sm text-slate-600 cursor-not-allowed"
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                                                    Email
                                                </label>
                                                <input
                                                    type="email"
                                                    value={user.email ?? ''}
                                                    readOnly
                                                    disabled
                                                    className="w-full bg-slate-100 border-slate-200 rounded-lg py-2.5 text-sm text-slate-600 cursor-not-allowed"
                                                />
                                            </div>

                                            <div>
                                                <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                                                    Vai trò hệ thống
                                                </label>
                                                <input
                                                    type="text"
                                                    value={roleInfo.subtitle}
                                                    readOnly
                                                    disabled
                                                    className="w-full bg-slate-100 border-slate-200 rounded-lg py-2.5 text-sm text-slate-600 cursor-not-allowed"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <form onSubmit={handleSubmit} className="space-y-6">
                                    {/* Hàng 1: Họ và tên | Số điện thoại */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div>
                                            <label
                                                htmlFor="account_name"
                                                className="block text-sm font-semibold text-slate-700 mb-1.5"
                                            >
                                                Họ và tên
                                            </label>
                                            <input
                                                id="account_name"
                                                type="text"
                                                value={form.data.name}
                                                onChange={(e) => form.setData('name', e.target.value)}
                                                required
                                                className="w-full bg-slate-50 border-slate-200 rounded-lg py-2.5 text-sm text-slate-900 focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                            />
                                            {form.errors.name && (
                                                <p className="mt-1.5 text-xs text-red-600">
                                                    {form.errors.name}
                                                </p>
                                            )}
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="account_phone"
                                                className="block text-sm font-semibold text-slate-700 mb-1.5"
                                            >
                                                Số điện thoại
                                            </label>
                                            <input
                                                id="account_phone"
                                                type="tel"
                                                value={form.data.phone}
                                                onChange={(e) => form.setData('phone', e.target.value)}
                                                required
                                                className="w-full bg-slate-50 border-slate-200 rounded-lg py-2.5 text-sm text-slate-900 focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                            />
                                            {form.errors.phone && (
                                                <p className="mt-1.5 text-xs text-red-600">
                                                    {form.errors.phone}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {/* Hàng 2: Email full-width */}
                                    <div>
                                        <label
                                            htmlFor="account_email"
                                            className="block text-sm font-semibold text-slate-700 mb-1.5"
                                        >
                                            Email
                                        </label>
                                        <input
                                            id="account_email"
                                            type="email"
                                            value={form.data.email}
                                            onChange={(e) => form.setData('email', e.target.value)}
                                            required
                                            className="w-full bg-slate-50 border-slate-200 rounded-lg py-2.5 text-sm text-slate-900 focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                        />
                                        {form.errors.email && (
                                            <p className="mt-1.5 text-xs text-red-600">
                                                {form.errors.email}
                                            </p>
                                        )}
                                    </div>

                                    {/* Mục Đổi mật khẩu */}
                                    <div className="pt-5 border-t border-slate-100 space-y-4">
                                        <div>
                                            <h2 className="text-base font-bold text-zen-navy">
                                                Đổi mật khẩu
                                            </h2>
                                            <p className="text-xs text-slate-500 mt-0.5">
                                                Để trống các ô bên dưới nếu bạn không muốn thay đổi mật khẩu.
                                            </p>
                                        </div>

                                        {/* Hàng 1: Mật khẩu hiện tại full-width */}
                                        <PasswordField
                                            id="current_password"
                                            label="Mật khẩu hiện tại"
                                            value={form.data.current_password}
                                            onChange={(e) =>
                                                form.setData('current_password', e.target.value)
                                            }
                                            placeholder="Nhập mật khẩu hiện tại"
                                            autoComplete="current-password"
                                            inputClassName="bg-slate-50 border-slate-200 focus:bg-white"
                                            error={form.errors.current_password}
                                        />

                                        {/* Hàng 2: Mật khẩu mới | Xác nhận mật khẩu */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <PasswordField
                                                id="password"
                                                label="Mật khẩu mới"
                                                value={form.data.password}
                                                onChange={(e) => form.setData('password', e.target.value)}
                                                placeholder="Nhập mật khẩu mới"
                                                autoComplete="new-password"
                                                inputClassName="bg-slate-50 border-slate-200 focus:bg-white"
                                                error={form.errors.password}
                                            />

                                            <PasswordField
                                                id="password_confirmation"
                                                label="Xác nhận mật khẩu"
                                                value={form.data.password_confirmation}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'password_confirmation',
                                                        e.target.value,
                                                    )
                                                }
                                                placeholder="Nhập lại mật khẩu mới"
                                                autoComplete="new-password"
                                                inputClassName="bg-slate-50 border-slate-200 focus:bg-white"
                                                error={form.errors.password_confirmation}
                                            />
                                        </div>
                                    </div>

                                    {/* Nút Lưu ở góc dưới bên trái */}
                                    <div className="pt-2 flex items-center gap-3">
                                        <button
                                            type="submit"
                                            disabled={form.processing}
                                            className="bg-zen-cyan hover:bg-zen-cyan-hover text-white px-6 py-2 rounded-lg text-sm font-semibold transition disabled:opacity-60"
                                        >
                                            {form.processing ? 'Đang lưu...' : 'Lưu'}
                                        </button>

                                        {form.recentlySuccessful && (
                                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600">
                                                <CheckCircle2 className="w-4 h-4" />
                                                <span>Đã lưu thay đổi</span>
                                            </span>
                                        )}
                                    </div>
                                    </form>
                                )}
                            </section>
                        ) : (
                            /* Tab Lịch sử mua hàng */
                            <section className="bg-white rounded-2xl border border-slate-200 p-6 lg:p-8 shadow-sm space-y-5">
                                <div className="pb-4 border-b border-slate-100">
                                    <h1 className="text-xl font-extrabold text-zen-navy">
                                        Lịch sử mua hàng
                                    </h1>
                                    <p className="text-sm text-slate-500 mt-1">
                                        Theo dõi trạng thái và chi tiết các đơn hàng bạn đã đặt tại Zenshop.
                                    </p>
                                </div>

                                {/* Hàng pill lọc trạng thái */}
                                <div className="flex flex-wrap gap-2">
                                    {ORDER_FILTERS.map((filter) => {
                                        const active = orderFilter === filter.key;
                                        return (
                                            <button
                                                key={filter.key}
                                                type="button"
                                                onClick={() => setOrderFilter(filter.key)}
                                                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                                                    active
                                                        ? 'bg-zen-cyan text-white shadow-sm'
                                                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                                }`}
                                            >
                                                <span>{filter.label}</span>
                                                <span
                                                    className={`px-1.5 py-0.5 rounded-full text-[11px] ${
                                                        active
                                                            ? 'bg-white/20 text-white'
                                                            : 'bg-white text-slate-500'
                                                    }`}
                                                >
                                                    {filterCounts[filter.key] ?? 0}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>

                                {filteredOrders.length === 0 ? (
                                    <div className="py-12 text-center space-y-3">
                                        <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto" />
                                        <p className="text-sm font-medium text-slate-500">
                                            {orders.length === 0
                                                ? 'Bạn chưa có đơn hàng nào.'
                                                : 'Không có đơn hàng nào thuộc trạng thái này.'}
                                        </p>
                                        <Link
                                            href="/products"
                                            className="inline-flex items-center px-5 py-2 rounded-lg bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-semibold transition"
                                        >
                                            Mua sắm ngay
                                        </Link>
                                    </div>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left border-collapse text-sm">
                                            <thead>
                                                <tr className="border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                                                    <th className="py-3 pr-4">Mã ĐH</th>
                                                    <th className="py-3 px-4">Ngày</th>
                                                    <th className="py-3 px-4">Tổng tiền</th>
                                                    <th className="py-3 px-4">Trạng thái</th>
                                                    <th className="py-3 pl-4 text-right">Thao tác</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {filteredOrders.map((order) => (
                                                    <tr
                                                        key={order.id}
                                                        className="hover:bg-slate-50/70 transition"
                                                    >
                                                        <td className="py-3.5 pr-4 font-bold text-zen-navy whitespace-nowrap">
                                                            {order.order_code}
                                                        </td>
                                                        <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                                                            {order.created_at}
                                                        </td>
                                                        <td className="py-3.5 px-4 font-bold text-zen-navy whitespace-nowrap">
                                                            {formatVnd(order.total_amount)}
                                                        </td>
                                                        <td className="py-3.5 px-4 whitespace-nowrap">
                                                            <span
                                                                className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold border ${
                                                                    STATUS_BADGES[order.status] ??
                                                                    'bg-slate-100 text-slate-600 border-slate-200'
                                                                }`}
                                                            >
                                                                {STATUS_LABELS[order.status] ??
                                                                    order.status}
                                                            </span>
                                                        </td>
                                                        <td className="py-3.5 pl-4 text-right whitespace-nowrap space-x-3">
                                                            <Link
                                                                href={`/orders/${order.order_code}`}
                                                                className="text-xs font-semibold text-zen-cyan hover:text-zen-cyan-hover hover:underline"
                                                            >
                                                                Xem chi tiết
                                                            </Link>
                                                            {order.status === 'pending' && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        handleCancelOrder(order)
                                                                    }
                                                                    disabled={
                                                                        cancellingId === order.id
                                                                    }
                                                                    className="text-xs font-semibold text-red-600 hover:text-red-700 hover:underline disabled:opacity-50"
                                                                >
                                                                    {cancellingId === order.id
                                                                        ? 'Đang hủy...'
                                                                        : 'Hủy đơn'}
                                                                </button>
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </section>
                        )}
                    </div>
                </div>
            </div>

            {/* Modal chi tiết đơn hàng */}
            {detailOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
                        <div className="px-6 py-4 bg-zen-navy text-white flex items-center justify-between">
                            <div>
                                <h3 className="text-base font-bold">
                                    Chi tiết đơn hàng {detailOrder.order_code}
                                </h3>
                                <p className="text-xs text-slate-300 mt-0.5">
                                    Ngày đặt: {detailOrder.created_at}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDetailOrder(null)}
                                aria-label="Đóng"
                                className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-zen-navy-light"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="p-6 space-y-4 text-sm">
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                                <span className="text-slate-600">
                                    Thanh toán:{' '}
                                    <strong className="text-zen-navy">
                                        {formatPaymentMethodLabel(detailOrder.payment_method)}
                                    </strong>{' '}
                                    ({detailOrder.payment_status === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'})
                                </span>
                                <span
                                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                                        STATUS_BADGES[detailOrder.status] ??
                                        'bg-slate-100 text-slate-600 border-slate-200'
                                    }`}
                                >
                                    {STATUS_LABELS[detailOrder.status] ?? detailOrder.status}
                                </span>
                            </div>

                            <ul className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                                {detailOrder.items.map((item) => (
                                    <li
                                        key={item.id}
                                        className="py-2.5 flex items-center justify-between gap-3"
                                    >
                                        <div className="min-w-0">
                                            <p className="font-medium text-slate-800 truncate">
                                                {item.product_name}
                                            </p>
                                            <p className="text-xs text-slate-400">
                                                {formatVnd(item.unit_price)} × {item.quantity}
                                            </p>
                                        </div>
                                        <span className="font-semibold text-zen-navy shrink-0">
                                            {formatVnd(item.subtotal)}
                                        </span>
                                    </li>
                                ))}
                            </ul>

                            {detailOrder.cancel_reason && (
                                <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                                    Lý do hủy: {detailOrder.cancel_reason}
                                </p>
                            )}

                            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-4">
                                <span className="text-slate-600 font-medium">Tổng thanh toán</span>
                                <span className="text-lg font-extrabold text-zen-cyan">
                                    {formatVnd(detailOrder.total_amount)}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </ClientLayout>
    );
}
