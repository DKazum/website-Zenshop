import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ChevronLeft,
    ChevronRight,
    Edit3,
    Lock,
    Plus,
    Search,
    ShieldCheck,
    Trash2,
    Unlock,
    UserCheck,
    UserPlus,
    Users,
    UserX,
    X,
} from 'lucide-react';
import { useState } from 'react';
import StatCard from '@/Components/Admin/StatCard';
import AdminLayout from '@/Layouts/AdminLayout';

const ROLE_TABS = [
    { key: 'all', label: 'Tất cả' },
    { key: 'admin', label: 'Quản trị viên' },
    { key: 'sales', label: 'Nhân viên Bán hàng & CSKH' },
    { key: 'warehouse', label: 'Nhân viên Kho' },
    { key: 'customer', label: 'Khách hàng' },
];

const ROLE_META = {
    admin: {
        label: 'Quản trị viên',
        badge: 'bg-zen-navy text-zen-cyan border-zen-navy',
    },
    sales: {
        label: 'Nhân viên Bán hàng & CSKH',
        badge: 'bg-cyan-50 text-zen-cyan border-cyan-200',
    },
    warehouse: {
        label: 'Nhân viên Kho',
        badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
    customer: {
        label: 'Khách hàng',
        badge: 'bg-slate-100 text-slate-700 border-slate-200',
    },
};

export default function AdminUsersIndex({
    users,
    stats = {},
    filters = {},
}) {
    const items = users?.data ?? [];
    const links = users?.links ?? [];

    const [search, setSearch] = useState(filters.q ?? '');
    const [roleFilter, setRoleFilter] = useState(filters.role ?? 'all');
    const [modalOpen, setModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState(null);

    const form = useForm({
        name: '',
        email: '',
        phone: '',
        password: '',
        role: 'sales',
        is_active: true,
    });

    const applyFilters = (nextRole = roleFilter, nextSearch = search) => {
        const params = {};
        if (nextSearch.trim()) {
            params.q = nextSearch.trim();
        }
        if (nextRole && nextRole !== 'all') {
            params.role = nextRole;
        }
        router.get('/admin/users', params, { preserveState: true });
    };

    const openCreateModal = () => {
        setEditingUser(null);
        form.clearErrors();
        form.setData({
            name: '',
            email: '',
            phone: '',
            password: '',
            role: 'sales',
            is_active: true,
        });
        setModalOpen(true);
    };

    const openEditModal = (u) => {
        setEditingUser(u);
        form.clearErrors();
        form.setData({
            name: u.name ?? '',
            email: u.email ?? '',
            phone: u.phone ?? '',
            password: '',
            role: u.role ?? 'customer',
            is_active: Boolean(u.is_active),
        });
        setModalOpen(true);
    };

    const closeModal = () => {
        if (form.processing) {
            return;
        }
        setModalOpen(false);
        setEditingUser(null);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editingUser) {
            form.put(`/admin/users/${editingUser.id}`, {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        } else {
            form.post('/admin/users', {
                preserveScroll: true,
                onSuccess: () => setModalOpen(false),
            });
        }
    };

    const handleToggleActive = (u) => {
        if (u.is_self) {
            return;
        }
        const actionLabel = u.is_active ? 'khóa vô hiệu hóa' : 'mở khóa';
        if (!window.confirm(`Xác nhận ${actionLabel} tài khoản "${u.name}"?`)) {
            return;
        }
        router.patch(
            `/admin/users/${u.id}/toggle-active`,
            {},
            { preserveScroll: true },
        );
    };

    const handleDelete = (u) => {
        if (u.is_self) {
            return;
        }
        if (u.linked_count > 0) {
            alert(
                `Tài khoản "${u.name}" đã phát sinh ${u.linked_count} bản ghi nghiệp vụ liên kết nên không thể xóa vĩnh viễn. Vui lòng dùng nút Khóa tài khoản.`,
            );
            return;
        }
        if (
            !window.confirm(
                `Xác nhận XÓA VĨNH VIỄN tài khoản "${u.name}" (${u.email})?`,
            )
        ) {
            return;
        }
        router.delete(`/admin/users/${u.id}`, { preserveScroll: true });
    };

    const staffCount =
        Number(stats.admin ?? 0) +
        Number(stats.sales ?? 0) +
        Number(stats.warehouse ?? 0);

    return (
        <AdminLayout
            title="Nhân sự & Phân quyền"
            breadcrumb={['Nhân sự & Phân quyền']}
        >
            <Head title="Quản lý Tài khoản & Phân quyền - Zenshop Admin" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-extrabold text-zen-navy">
                            Nhân sự &amp; Phân quyền
                        </h1>
                        <p className="text-sm text-slate-500 mt-0.5">
                            Quản lý tài khoản theo nguyên tắc phân tách trách nhiệm nghiêm ngặt giữa Quản trị viên, Nhân viên Bán hàng &amp; CSKH, Nhân viên Kho và Khách hàng.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={openCreateModal}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-bold shadow-sm transition shrink-0"
                    >
                        <UserPlus className="w-4 h-4" />
                        <span>Tạo tài khoản nhân sự</span>
                    </button>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                        label="Tổng tài khoản"
                        value={stats.all ?? 0}
                        icon={Users}
                        tone="navy"
                    />
                    <StatCard
                        label="Nhân sự nội bộ"
                        value={staffCount}
                        icon={ShieldCheck}
                        tone="cyan"
                    />
                    <StatCard
                        label="Khách hàng"
                        value={stats.customer ?? 0}
                        icon={UserCheck}
                        tone="emerald"
                    />
                    <StatCard
                        label="Đang bị khóa"
                        value={stats.inactive ?? 0}
                        icon={UserX}
                        tone="amber"
                    />
                </div>

                {/* Role Tabs & Search */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                        {ROLE_TABS.map((tab) => {
                            const active = roleFilter === tab.key;
                            const count = stats[tab.key] ?? 0;
                            return (
                                <button
                                    key={tab.key}
                                    type="button"
                                    onClick={() => {
                                        setRoleFilter(tab.key);
                                        applyFilters(tab.key, search);
                                    }}
                                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                                        active
                                            ? 'bg-zen-navy text-white shadow-sm'
                                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                    }`}
                                >
                                    <span>{tab.label}</span>
                                    <span
                                        className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                                            active
                                                ? 'bg-zen-cyan text-white'
                                                : 'bg-white text-slate-500'
                                        }`}
                                    >
                                        {count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilters(roleFilter, search);
                        }}
                        className="flex flex-col sm:flex-row gap-2.5"
                    >
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Tìm kiếm theo họ tên, email hoặc số điện thoại..."
                                className="w-full pl-10 rounded-xl border-slate-200 bg-slate-50 py-2 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                            />
                        </div>
                        <button
                            type="submit"
                            className="px-5 py-2 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-bold transition"
                        >
                            Tìm kiếm
                        </button>
                        {(filters.q || (filters.role && filters.role !== 'all')) && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch('');
                                    setRoleFilter('all');
                                    router.get('/admin/users');
                                }}
                                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:border-zen-cyan text-sm font-semibold transition"
                            >
                                Đặt lại
                            </button>
                        )}
                    </form>
                </div>

                {/* Bảng tài khoản */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                                    <th className="py-3.5 px-4">Tài khoản</th>
                                    <th className="py-3.5 px-4">Liên hệ</th>
                                    <th className="py-3.5 px-4">Vai trò</th>
                                    <th className="py-3.5 px-4 text-center">Dữ liệu liên kết</th>
                                    <th className="py-3.5 px-4 text-center">Trạng thái</th>
                                    <th className="py-3.5 px-4 text-right">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {items.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="py-12 text-center text-slate-500"
                                        >
                                            Không tìm thấy tài khoản nào phù hợp.
                                        </td>
                                    </tr>
                                ) : (
                                    items.map((u) => {
                                        const roleMeta =
                                            ROLE_META[u.role] ?? ROLE_META.customer;

                                        return (
                                            <tr
                                                key={u.id}
                                                className="hover:bg-slate-50/80 transition"
                                            >
                                                <td className="py-3.5 px-4">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-bold text-zen-navy">
                                                            {u.name}
                                                        </span>
                                                        {u.is_self && (
                                                            <span className="px-2 py-0.5 rounded-full bg-cyan-50 border border-cyan-200 text-zen-cyan text-[10px] font-extrabold">
                                                                Đang đăng nhập
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-xs text-slate-400 mt-0.5">
                                                        Tạo ngày: {u.created_at}
                                                    </p>
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <p className="text-xs font-semibold text-slate-700">
                                                        {u.email}
                                                    </p>
                                                    <p className="text-xs font-mono text-slate-500">
                                                        {u.phone}
                                                    </p>
                                                </td>
                                                <td className="py-3.5 px-4 whitespace-nowrap">
                                                    <span
                                                        className={`inline-block px-2.5 py-1 rounded-lg text-xs font-bold border ${roleMeta.badge}`}
                                                    >
                                                        {roleMeta.label}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                                    <span className="text-xs font-semibold text-slate-600">
                                                        {u.linked_count} bản ghi
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                                    <span
                                                        className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold border ${
                                                            u.is_active
                                                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                                : 'bg-red-50 text-red-600 border-red-200'
                                                        }`}
                                                    >
                                                        {u.is_active ? 'Hoạt động' : 'Đã khóa'}
                                                    </span>
                                                </td>
                                                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => openEditModal(u)}
                                                            title="Chỉnh sửa & Đổi vai trò"
                                                            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:border-zen-cyan hover:text-zen-cyan transition"
                                                        >
                                                            <Edit3 className="w-4 h-4" />
                                                        </button>

                                                        <button
                                                            type="button"
                                                            disabled={u.is_self}
                                                            onClick={() =>
                                                                handleToggleActive(u)
                                                            }
                                                            title={
                                                                u.is_self
                                                                    ? 'Không thể tự khóa tài khoản đang đăng nhập'
                                                                    : u.is_active
                                                                    ? 'Khóa tài khoản'
                                                                    : 'Mở khóa tài khoản'
                                                            }
                                                            className={`p-2 rounded-lg border transition ${
                                                                u.is_self
                                                                    ? 'border-slate-100 text-slate-300 cursor-not-allowed'
                                                                    : u.is_active
                                                                    ? 'border-slate-200 text-slate-600 hover:border-amber-400 hover:text-amber-600'
                                                                    : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                                            }`}
                                                        >
                                                            {u.is_active ? (
                                                                <Lock className="w-4 h-4" />
                                                            ) : (
                                                                <Unlock className="w-4 h-4" />
                                                            )}
                                                        </button>

                                                        <button
                                                            type="button"
                                                            disabled={u.is_self}
                                                            onClick={() => handleDelete(u)}
                                                            title={
                                                                u.is_self
                                                                    ? 'Không thể tự xóa tài khoản đang đăng nhập'
                                                                    : u.linked_count > 0
                                                                    ? 'Đã có dữ liệu liên kết — chỉ được khóa tài khoản'
                                                                    : 'Xóa vĩnh viễn tài khoản'
                                                            }
                                                            className={`p-2 rounded-lg border transition ${
                                                                u.is_self ||
                                                                u.linked_count > 0
                                                                    ? 'border-slate-100 text-slate-300 cursor-not-allowed'
                                                                    : 'border-slate-200 text-slate-600 hover:border-red-300 hover:text-red-600 hover:bg-red-50'
                                                            }`}
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {users?.last_page > 1 && (
                        <div className="p-4 border-t border-slate-100 flex flex-wrap items-center justify-center gap-1.5">
                            {links.map((link, idx) => {
                                const isPrev = idx === 0;
                                const isNext = idx === links.length - 1;
                                const label = isPrev ? (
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
                                            className="min-w-[34px] h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-slate-300 text-xs font-semibold flex items-center justify-center"
                                        >
                                            {label}
                                        </span>
                                    );
                                }

                                return (
                                    <Link
                                        key={`${idx}-${link.label}`}
                                        href={link.url}
                                        className={`min-w-[34px] h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center justify-center transition ${
                                            link.active
                                                ? 'bg-zen-cyan border-zen-cyan text-white'
                                                : 'bg-white border-slate-200 text-slate-700 hover:border-zen-cyan'
                                        }`}
                                    >
                                        {label}
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Modal Tạo / Sửa Tài khoản */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
                    <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
                        <div className="px-6 py-4 bg-zen-navy text-white flex items-center justify-between">
                            <h2 className="text-base font-extrabold">
                                {editingUser
                                    ? `Chỉnh sửa tài khoản: ${editingUser.name}`
                                    : 'Tạo tài khoản nhân sự mới'}
                            </h2>
                            <button
                                type="button"
                                onClick={closeModal}
                                className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-zen-navy-light"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form
                            onSubmit={handleSubmit}
                            className="p-6 space-y-4 overflow-y-auto"
                        >
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                    Họ và tên *
                                </label>
                                <input
                                    type="text"
                                    value={form.data.name}
                                    onChange={(e) =>
                                        form.setData('name', e.target.value)
                                    }
                                    placeholder="Nguyễn Văn A"
                                    required
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 py-2.5 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                                {form.errors.name && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {form.errors.name}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                        Email đăng nhập *
                                    </label>
                                    <input
                                        type="email"
                                        value={form.data.email}
                                        onChange={(e) =>
                                            form.setData('email', e.target.value)
                                        }
                                        placeholder="staff@zenshop.vn"
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 py-2.5 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                    {form.errors.email && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {form.errors.email}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                        Số điện thoại * (10 chữ số)
                                    </label>
                                    <input
                                        type="tel"
                                        maxLength={10}
                                        value={form.data.phone}
                                        onChange={(e) =>
                                            form.setData(
                                                'phone',
                                                e.target.value.replace(/\D/g, ''),
                                            )
                                        }
                                        placeholder="0901234567"
                                        required
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 py-2.5 text-sm font-mono focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                    {form.errors.phone && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {form.errors.phone}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                        Vai trò phân quyền *
                                    </label>
                                    <select
                                        value={form.data.role}
                                        disabled={Boolean(editingUser?.is_self)}
                                        onChange={(e) =>
                                            form.setData('role', e.target.value)
                                        }
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 py-2.5 text-sm font-semibold focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan disabled:opacity-60"
                                    >
                                        <option value="admin">
                                            Quản trị viên — Quản trị hệ thống
                                        </option>
                                        <option value="sales">
                                            Nhân viên Bán hàng &amp; CSKH — Xử lý đơn &amp; Hậu mãi
                                        </option>
                                        <option value="warehouse">
                                            Nhân viên Kho — Nhập xuất &amp; Serial
                                        </option>
                                        {editingUser && (
                                            <option value="customer">
                                                Khách hàng
                                            </option>
                                        )}
                                    </select>
                                    {form.errors.role && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {form.errors.role}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                        {editingUser
                                            ? 'Đặt lại mật khẩu (bỏ trống nếu giữ nguyên)'
                                            : 'Mật khẩu khởi tạo * (tối thiểu 8 ký tự)'}
                                    </label>
                                    <input
                                        type="password"
                                        value={form.data.password}
                                        onChange={(e) =>
                                            form.setData('password', e.target.value)
                                        }
                                        placeholder={
                                            editingUser
                                                ? 'Nhập mật khẩu mới...'
                                                : 'Password@123'
                                        }
                                        required={!editingUser}
                                        className="w-full rounded-xl border-slate-200 bg-slate-50 py-2.5 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                    {form.errors.password && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {form.errors.password}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {editingUser?.is_self ? (
                                <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
                                    Đây là tài khoản bạn đang đăng nhập. Hệ thống khóa thao tác tự đổi vai trò hoặc tự vô hiệu hóa chính mình.
                                </p>
                            ) : (
                                <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={form.data.is_active}
                                        onChange={(e) =>
                                            form.setData(
                                                'is_active',
                                                e.target.checked,
                                            )
                                        }
                                        className="rounded border-slate-300 text-zen-cyan focus:ring-zen-cyan"
                                    />
                                    <span className="text-sm font-semibold text-slate-700">
                                        Cho phép tài khoản hoạt động
                                    </span>
                                </label>
                            )}

                            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                                >
                                    Hủy
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-bold transition disabled:opacity-60"
                                >
                                    <Plus className="w-4 h-4" />
                                    <span>
                                        {form.processing
                                            ? 'Đang lưu...'
                                            : editingUser
                                            ? 'Lưu thay đổi'
                                            : 'Tạo tài khoản'}
                                    </span>
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
