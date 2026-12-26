import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock,
    Edit3,
    ExternalLink,
    MessageCircle,
    PhoneCall,
    Search,
    Users,
    X,
} from 'lucide-react';
import { useState } from 'react';
import StatCard from '@/Components/Admin/StatCard';
import AdminLayout from '@/Layouts/AdminLayout';

function formatSourcePath(rawUrl) {
    if (!rawUrl) {
        return '—';
    }
    try {
        if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
            const parsed = new URL(rawUrl);
            return (parsed.pathname + parsed.search) || '/';
        }
        return rawUrl;
    } catch {
        return rawUrl;
    }
}

function ChannelBadge({ channel }) {
    if (channel === 'zalo') {
        return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#0068FF] text-xs font-bold">
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Zalo</span>
            </span>
        );
    }

    if (channel === 'phone') {
        return (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                <PhoneCall className="w-3.5 h-3.5" />
                <span>Gọi điện</span>
            </span>
        );
    }

    return (
        <span className="inline-block px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-xs font-semibold">
            {channel || 'Tư vấn'}
        </span>
    );
}

export default function AdminCallLogsIndex({
    callLogs,
    stats = {},
    filters = {},
}) {
    const [search, setSearch] = useState(filters.q ?? '');
    const [channelFilter, setChannelFilter] = useState(filters.channel ?? 'all');
    const [statusFilter, setStatusFilter] = useState(filters.status ?? 'all');
    const [editingLog, setEditingLog] = useState(null);

    const form = useForm({
        call_note: '',
        status: 'completed',
    });

    const applyFilters = (
        nextChannel = channelFilter,
        nextStatus = statusFilter,
        nextSearch = search,
    ) => {
        const params = {};
        if (nextSearch.trim()) {
            params.q = nextSearch.trim();
        }
        if (nextChannel && nextChannel !== 'all') {
            params.channel = nextChannel;
        }
        if (nextStatus && nextStatus !== 'all') {
            params.status = nextStatus;
        }
        router.get('/admin/call-logs', params, { preserveState: true });
    };

    const handleOpenEdit = (log) => {
        form.setData({
            call_note: log.call_note ?? '',
            status: log.status === 'pending' ? 'completed' : log.status,
        });
        setEditingLog(log);
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!editingLog) {
            return;
        }
        form.patch(`/admin/call-logs/${editingLog.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditingLog(null),
        });
    };

    const items = callLogs?.data ?? [];
    const links = callLogs?.links ?? [];

    return (
        <AdminLayout
            title="Lịch sử liên hệ / Tư vấn"
            breadcrumb={['Lịch sử liên hệ / Tư vấn']}
        >
            <Head title="Lịch sử liên hệ / Tư vấn - Zenshop" />

            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-extrabold text-zen-navy">
                        Lịch sử liên hệ / Tư vấn
                    </h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        Ghi nhận tự động khi khách hàng bấm liên hệ qua Zalo hoặc Gọi điện, kèm trang nguồn khách đang xem.
                    </p>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <StatCard
                        label="Tổng lượt liên hệ"
                        value={stats.total ?? 0}
                        icon={Users}
                        tone="navy"
                    />
                    <StatCard
                        label="Qua kênh Zalo"
                        value={stats.zalo ?? 0}
                        icon={MessageCircle}
                        tone="cyan"
                    />
                    <StatCard
                        label="Qua Gọi điện"
                        value={stats.phone ?? 0}
                        icon={PhoneCall}
                        tone="emerald"
                    />
                    <StatCard
                        label="Chờ chăm sóc"
                        value={stats.pending ?? 0}
                        icon={Clock}
                        tone="amber"
                    />
                </div>

                {/* Bộ lọc */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col lg:flex-row gap-3">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            applyFilters(channelFilter, statusFilter, search);
                        }}
                        className="flex-1 flex gap-2"
                    >
                        <div className="relative flex-1">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Tìm theo tên khách, số điện thoại hoặc đường dẫn trang nguồn..."
                                className="w-full pl-10 pr-3 py-2 rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                            />
                        </div>
                        <button
                            type="submit"
                            className="px-4 py-2 rounded-xl bg-zen-navy hover:bg-zen-navy-light text-white text-sm font-bold transition"
                        >
                            Tìm
                        </button>
                    </form>

                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            value={channelFilter}
                            onChange={(e) => {
                                const val = e.target.value;
                                setChannelFilter(val);
                                applyFilters(val, statusFilter, search);
                            }}
                            className="rounded-xl border-slate-200 bg-slate-50 py-2 text-xs font-bold text-slate-700 focus:border-zen-cyan focus:ring-zen-cyan"
                        >
                            <option value="all">Tất cả kênh</option>
                            <option value="zalo">Kênh Zalo</option>
                            <option value="phone">Kênh Gọi điện</option>
                        </select>

                        <select
                            value={statusFilter}
                            onChange={(e) => {
                                const val = e.target.value;
                                setStatusFilter(val);
                                applyFilters(channelFilter, val, search);
                            }}
                            className="rounded-xl border-slate-200 bg-slate-50 py-2 text-xs font-bold text-slate-700 focus:border-zen-cyan focus:ring-zen-cyan"
                        >
                            <option value="all">Tất cả trạng thái</option>
                            <option value="pending">Chờ chăm sóc</option>
                            <option value="completed">Đã chăm sóc</option>
                        </select>
                    </div>
                </div>

                {/* Bảng Lịch sử liên hệ / Tư vấn */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                                    <th className="py-3.5 px-4">Tên khách</th>
                                    <th className="py-3.5 px-4">SĐT (từ tài khoản)</th>
                                    <th className="py-3.5 px-4">Kênh</th>
                                    <th className="py-3.5 px-4">Trang nguồn khách đang xem</th>
                                    <th className="py-3.5 px-4">Thời gian</th>
                                    <th className="py-3.5 px-4">Trạng thái chăm sóc</th>
                                    <th className="py-3.5 px-4 text-right">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {items.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={7}
                                            className="py-12 text-center text-slate-500"
                                        >
                                            Chưa ghi nhận lượt liên hệ nào phù hợp.
                                        </td>
                                    </tr>
                                ) : (
                                    items.map((log) => {
                                        const sourcePath = formatSourcePath(
                                            log.source_url,
                                        );

                                        return (
                                            <tr
                                                key={log.id}
                                                className="hover:bg-slate-50/80 transition"
                                            >
                                                <td className="py-3.5 px-4">
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-bold text-zen-navy">
                                                            {log.customer_name}
                                                        </span>
                                                        {log.is_member ? (
                                                            <span className="px-2 py-0.5 rounded-full bg-cyan-50 border border-cyan-200 text-zen-cyan text-[10px] font-bold">
                                                                Thành viên
                                                            </span>
                                                        ) : (
                                                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-semibold">
                                                                Vãng lai
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>

                                                <td className="py-3.5 px-4 whitespace-nowrap">
                                                    {log.customer_phone ? (
                                                        <a
                                                            href={`tel:${log.customer_phone.replace(/[^0-9+]/g, '')}`}
                                                            className="font-bold font-mono text-zen-cyan hover:underline"
                                                        >
                                                            {log.customer_phone}
                                                        </a>
                                                    ) : (
                                                        <span className="text-xs text-slate-400 italic">
                                                            Chưa đăng nhập
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="py-3.5 px-4 whitespace-nowrap">
                                                    <ChannelBadge channel={log.channel} />
                                                </td>

                                                <td className="py-3.5 px-4 max-w-[240px]">
                                                    {log.source_url ? (
                                                        <a
                                                            href={sourcePath}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            title={log.source_url}
                                                            className="inline-flex items-center gap-1 text-xs font-mono text-slate-700 hover:text-zen-cyan truncate max-w-full"
                                                        >
                                                            <span className="truncate">
                                                                {sourcePath}
                                                            </span>
                                                            <ExternalLink className="w-3 h-3 shrink-0 text-slate-400" />
                                                        </a>
                                                    ) : (
                                                        <span className="text-xs text-slate-400">
                                                            —
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">
                                                    {log.created_at}
                                                </td>

                                                <td className="py-3.5 px-4">
                                                    <div className="space-y-1">
                                                        <span
                                                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                                                                log.status === 'completed'
                                                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                                                    : 'bg-amber-50 text-amber-700 border-amber-200'
                                                            }`}
                                                        >
                                                            {log.status === 'completed' ? (
                                                                <>
                                                                    <CheckCircle2 className="w-3 h-3" />
                                                                    <span>Đã chăm sóc</span>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <Clock className="w-3 h-3" />
                                                                    <span>Chờ chăm sóc</span>
                                                                </>
                                                            )}
                                                        </span>

                                                        {(log.call_note || log.staff_name) && (
                                                            <p className="text-[11px] text-slate-500 max-w-[210px] truncate">
                                                                {log.staff_name
                                                                    ? `${log.staff_name}: `
                                                                    : ''}
                                                                {log.call_note || 'Đã tiếp nhận'}
                                                            </p>
                                                        )}
                                                    </div>
                                                </td>

                                                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenEdit(log)}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zen-cyan hover:bg-zen-cyan-hover text-white text-xs font-bold transition"
                                                    >
                                                        <Edit3 className="w-3.5 h-3.5" />
                                                        <span>Chăm sóc</span>
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {callLogs?.last_page > 1 && (
                        <div className="p-4 border-t border-slate-100 flex justify-center gap-1.5">
                            {links.map((link, idx) => {
                                const content =
                                    idx === 0 ? (
                                        <ChevronLeft className="w-4 h-4" />
                                    ) : idx === links.length - 1 ? (
                                        <ChevronRight className="w-4 h-4" />
                                    ) : (
                                        link.label
                                    );
                                if (!link.url) {
                                    return null;
                                }
                                return (
                                    <Link
                                        key={`${idx}-${link.label}`}
                                        href={link.url}
                                        className={`min-w-[34px] h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center justify-center ${
                                            link.active
                                                ? 'bg-zen-cyan border-zen-cyan text-white'
                                                : 'bg-white border-slate-200 text-slate-700 hover:border-zen-cyan'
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

            {/* Modal cập nhật chăm sóc */}
            {editingLog && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
                        <div className="px-6 py-4 bg-zen-navy text-white flex items-center justify-between">
                            <div>
                                <h3 className="text-base font-bold">
                                    Chăm sóc khách — {editingLog.customer_name}
                                </h3>
                                <p className="text-xs text-cyan-300">
                                    {editingLog.customer_phone
                                        ? `SĐT: ${editingLog.customer_phone}`
                                        : 'Khách vãng lai (chưa đăng nhập)'}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setEditingLog(null)}
                                className="p-1 rounded-lg text-slate-300 hover:text-white"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Trạng thái chăm sóc
                                </label>
                                <select
                                    value={form.data.status}
                                    onChange={(e) => form.setData('status', e.target.value)}
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                >
                                    <option value="pending">Chờ chăm sóc</option>
                                    <option value="completed">Đã chăm sóc hoàn tất</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1">
                                    Ghi chú tư vấn / kết quả liên hệ
                                </label>
                                <textarea
                                    rows={3}
                                    value={form.data.call_note}
                                    onChange={(e) => form.setData('call_note', e.target.value)}
                                    placeholder="Ghi lại nhu cầu cấu hình, sản phẩm khách quan tâm..."
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-1">
                                <button
                                    type="button"
                                    onClick={() => setEditingLog(null)}
                                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                                >
                                    Đóng
                                </button>
                                <button
                                    type="submit"
                                    disabled={form.processing}
                                    className="px-5 py-2 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-xs font-bold transition disabled:opacity-60"
                                >
                                    {form.processing ? 'Đang lưu...' : 'Lưu cập nhật'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
