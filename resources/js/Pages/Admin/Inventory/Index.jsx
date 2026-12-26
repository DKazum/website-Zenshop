import { Head, Link, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    PackagePlus,
    Plus,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';
import { formatVnd } from '@/Utils/format';

export default function AdminInventoryIndex({
    variants = [],
    receipts,
    suggestedCode = '',
}) {
    const [expandedId, setExpandedId] = useState(null);

    const { data, setData, post, processing, errors, reset } = useForm({
        receipt_code: suggestedCode,
        note: '',
        items: [
            {
                product_variant_id: variants[0]?.id ?? '',
                quantity: 1,
                unit_price: variants[0]?.price ?? 0,
            },
        ],
    });

    const handleItemChange = (index, field, value) => {
        const nextItems = [...data.items];
        nextItems[index] = { ...nextItems[index], [field]: value };

        if (field === 'product_variant_id') {
            const matched = variants.find((v) => Number(v.id) === Number(value));
            if (matched && !nextItems[index].unit_price) {
                nextItems[index].unit_price = matched.price;
            }
        }

        setData('items', nextItems);
    };

    const handleAddRow = () => {
        setData('items', [
            ...data.items,
            {
                product_variant_id: variants[0]?.id ?? '',
                quantity: 1,
                unit_price: variants[0]?.price ?? 0,
            },
        ]);
    };

    const handleRemoveRow = (index) => {
        if (data.items.length <= 1) return;
        setData(
            'items',
            data.items.filter((_, idx) => idx !== index),
        );
    };

    const totalQty = data.items.reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0,
    );
    const totalCost = data.items.reduce(
        (sum, item) =>
            sum + Number(item.quantity || 0) * Number(item.unit_price || 0),
        0,
    );

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/admin/inventory/receipts', {
            preserveScroll: true,
            onSuccess: () => {
                reset('note');
                setData((prev) => ({
                    ...prev,
                    receipt_code: `PN-${new Date()
                        .toISOString()
                        .slice(0, 10)
                        .replace(/-/g, '')}-${Math.random()
                        .toString(36)
                        .substring(2, 6)
                        .toUpperCase()}`,
                    note: '',
                    items: [
                        {
                            product_variant_id: variants[0]?.id ?? '',
                            quantity: 1,
                            unit_price: variants[0]?.price ?? 0,
                        },
                    ],
                }));
            },
        });
    };

    const receiptRows = receipts?.data ?? [];
    const links = receipts?.links ?? [];

    return (
        <AdminLayout title="Nhập kho">
            <Head title="Nhập kho theo lô - Zenshop Admin" />

            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-extrabold text-zen-navy">
                        Nhập kho theo lô
                    </h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        Cộng trực tiếp số lượng tồn kho cho biến thể SKU (không quét Serial khi nhập kho).
                    </p>
                </div>

                {/* Form lập phiếu nhập */}
                <form
                    onSubmit={handleSubmit}
                    className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5"
                >
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-2 text-zen-navy font-extrabold text-base">
                            <PackagePlus className="w-5 h-5 text-zen-cyan" />
                            <span>Lập phiếu nhập kho mới</span>
                        </div>
                        <span className="text-xs font-semibold text-slate-500">
                            Tổng SL nhập: <strong className="text-zen-navy">{totalQty}</strong> • Tổng tiền:{' '}
                            <strong className="text-zen-cyan">{formatVnd(totalCost)}</strong>
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                                Mã phiếu nhập
                            </label>
                            <input
                                type="text"
                                value={data.receipt_code}
                                onChange={(e) => setData('receipt_code', e.target.value)}
                                className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm font-semibold focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                            />
                            {errors.receipt_code && (
                                <p className="mt-1 text-xs text-red-600">
                                    {errors.receipt_code}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                                Ghi chú nhập kho
                            </label>
                            <input
                                type="text"
                                value={data.note}
                                onChange={(e) => setData('note', e.target.value)}
                                placeholder="VD: Nhập lô hàng nhà cung cấp tháng 12..."
                                className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                            />
                        </div>
                    </div>

                    {/* Danh sách biến thể nhập */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                                Chi tiết hàng nhập
                            </span>
                            <button
                                type="button"
                                onClick={handleAddRow}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zen-navy hover:bg-zen-navy-light text-white text-xs font-bold transition"
                            >
                                <Plus className="w-3.5 h-3.5 text-zen-cyan" />
                                <span>Thêm dòng</span>
                            </button>
                        </div>

                        {data.items.map((row, idx) => (
                            <div
                                key={idx}
                                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                            >
                                <div className="sm:col-span-6">
                                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                        Sản phẩm / Biến thể SKU *
                                    </label>
                                    <select
                                        value={row.product_variant_id}
                                        onChange={(e) =>
                                            handleItemChange(
                                                idx,
                                                'product_variant_id',
                                                e.target.value,
                                            )
                                        }
                                        required
                                        className="w-full rounded-lg border-slate-200 bg-white text-xs py-2 focus:border-zen-cyan focus:ring-zen-cyan"
                                    >
                                        {variants.map((v) => (
                                            <option key={v.id} value={v.id}>
                                                [{v.sku}] {v.product_name} - {v.variant_name} (Tồn:{' '}
                                                {v.stock_quantity})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="sm:col-span-2">
                                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                        Số lượng *
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={row.quantity}
                                        onChange={(e) =>
                                            handleItemChange(idx, 'quantity', e.target.value)
                                        }
                                        required
                                        className="w-full rounded-lg border-slate-200 bg-white text-xs py-2 focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                </div>

                                <div className="sm:col-span-3">
                                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                        Đơn giá nhập (đ) *
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={row.unit_price}
                                        onChange={(e) =>
                                            handleItemChange(idx, 'unit_price', e.target.value)
                                        }
                                        required
                                        className="w-full rounded-lg border-slate-200 bg-white text-xs py-2 focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                </div>

                                <div className="sm:col-span-1 flex justify-end">
                                    <button
                                        type="button"
                                        disabled={data.items.length <= 1}
                                        onClick={() => handleRemoveRow(idx)}
                                        aria-label="Xóa dòng"
                                        className="p-2 rounded-lg border border-red-100 text-red-500 hover:bg-red-50 disabled:opacity-30"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="pt-2 flex justify-end">
                        <button
                            type="submit"
                            disabled={processing}
                            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-bold shadow-sm transition disabled:opacity-60"
                        >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>
                                {processing ? 'Đang xử lý...' : 'Xác nhận nhập kho'}
                            </span>
                        </button>
                    </div>
                </form>

                {/* Lịch sử phiếu nhập */}
                <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-100">
                        <h2 className="text-base font-extrabold text-zen-navy">
                            Lịch sử phiếu nhập kho
                        </h2>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-bold uppercase text-slate-500">
                                    <th className="py-3 px-4">Mã phiếu</th>
                                    <th className="py-3 px-4">Người lập</th>
                                    <th className="py-3 px-4">Tổng SL</th>
                                    <th className="py-3 px-4">Giá trị nhập</th>
                                    <th className="py-3 px-4">Ghi chú</th>
                                    <th className="py-3 px-4">Thời gian</th>
                                    <th className="py-3 px-4 text-right">Chi tiết</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {receiptRows.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan="7"
                                            className="py-10 text-center text-slate-500"
                                        >
                                            Chưa có phiếu nhập kho nào.
                                        </td>
                                    </tr>
                                ) : (
                                    receiptRows.map((r) => (
                                        <>
                                            <tr key={r.id} className="hover:bg-slate-50/70">
                                                <td className="py-3 px-4 font-bold text-zen-navy whitespace-nowrap">
                                                    {r.receipt_code}
                                                </td>
                                                <td className="py-3 px-4 text-slate-700">
                                                    {r.warehouse_user_name}
                                                </td>
                                                <td className="py-3 px-4 font-bold text-emerald-600">
                                                    +{r.total_imported}
                                                </td>
                                                <td className="py-3 px-4 font-bold text-zen-cyan whitespace-nowrap">
                                                    {formatVnd(r.total_value)}
                                                </td>
                                                <td className="py-3 px-4 text-xs text-slate-500 max-w-[200px] truncate">
                                                    {r.note || '—'}
                                                </td>
                                                <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                                                    {r.created_at}
                                                </td>
                                                <td className="py-3 px-4 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setExpandedId(
                                                                expandedId === r.id ? null : r.id,
                                                            )
                                                        }
                                                        className="text-xs font-bold text-zen-cyan hover:underline"
                                                    >
                                                        {expandedId === r.id ? 'Thu gọn' : 'Xem dòng'}
                                                    </button>
                                                </td>
                                            </tr>
                                            {expandedId === r.id && (
                                                <tr key={`${r.id}-details`} className="bg-slate-50">
                                                    <td colSpan="7" className="px-6 py-3">
                                                        <ul className="space-y-1.5 text-xs">
                                                            {r.details.map((d) => (
                                                                <li
                                                                    key={d.id}
                                                                    className="flex items-center justify-between text-slate-700"
                                                                >
                                                                    <span>
                                                                        <strong className="font-mono">
                                                                            {d.sku}
                                                                        </strong>{' '}
                                                                        — {d.product_name} ({d.variant_name})
                                                                    </span>
                                                                    <span className="font-semibold">
                                                                        SL: +{d.quantity} ×{' '}
                                                                        {formatVnd(d.unit_price)}
                                                                    </span>
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </td>
                                                </tr>
                                            )}
                                        </>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>

                {receipts?.last_page > 1 && (
                    <div className="flex justify-center gap-1.5">
                        {links.map((link, idx) => {
                            const content =
                                idx === 0 ? (
                                    <ChevronLeft className="w-4 h-4" />
                                ) : idx === links.length - 1 ? (
                                    <ChevronRight className="w-4 h-4" />
                                ) : (
                                    link.label
                                );
                            if (!link.url) return null;
                            return (
                                <Link
                                    key={`${idx}-${link.label}`}
                                    href={link.url}
                                    className={`min-w-[34px] h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center justify-center ${
                                        link.active
                                            ? 'bg-zen-cyan border-zen-cyan text-white'
                                            : 'bg-white border-slate-200 text-slate-700'
                                    }`}
                                >
                                    {content}
                                </Link>
                            );
                        })}
                    </div>
                )}
            </div>
        </AdminLayout>
    );
}
