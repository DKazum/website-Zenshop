import { Head, Link, router } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckCircle2,
    Cpu,
    HardDrive,
    MemoryStick,
    Monitor,
    Plus,
    RotateCcw,
    Search,
    ShoppingCart,
    Trash2,
    X,
    Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import FallbackImage from '@/Components/Client/FallbackImage';
import ClientLayout from '@/Layouts/ClientLayout';
import { formatVnd } from '@/Utils/format';

const SLOT_ICONS = {
    cpu: Cpu,
    mainboard: Monitor,
    ram: MemoryStick,
    vga: Zap,
    ssd: HardDrive,
    psu: Zap,
};

function computeLocalCompatibility(selected) {
    const cpu = selected.cpu ?? null;
    const mainboard = selected.mainboard ?? null;
    const ram = selected.ram ?? null;
    const vga = selected.vga ?? null;
    const psu = selected.psu ?? null;

    const selectedItems = Object.values(selected).filter(Boolean);
    const hasSelection = selectedItems.length > 0;

    const warnings = [];

    // 1. Socket (CPU <-> Mainboard)
    const cpuSocket = cpu?.specifications?.socket;
    const mbSocket = mainboard?.specifications?.socket;
    let socketCheck = {
        status: 'pending',
        message: 'Chọn CPU & Mainboard để kiểm tra Socket',
    };
    if (cpu && mainboard && cpuSocket && mbSocket) {
        if (String(cpuSocket).toLowerCase() !== String(mbSocket).toLowerCase()) {
            const msg = `Lệch Socket: CPU dùng socket ${cpuSocket} nhưng Mainboard hỗ trợ socket ${mbSocket}.`;
            warnings.push(msg);
            socketCheck = { status: 'error', message: msg };
        } else {
            socketCheck = { status: 'ok', message: `Khớp Socket (${cpuSocket})` };
        }
    }

    // 2. DDR (Mainboard <-> RAM)
    const mbRam = mainboard?.specifications?.ram_type;
    const ramType = ram?.specifications?.ram_type;
    let ramCheck = {
        status: 'pending',
        message: 'Chọn Mainboard & RAM để kiểm tra chuẩn DDR',
    };
    if (mainboard && ram && mbRam && ramType) {
        if (String(mbRam).toLowerCase() !== String(ramType).toLowerCase()) {
            const msg = `Lệch chuẩn RAM: Mainboard hỗ trợ ${mbRam} nhưng RAM là chuẩn ${ramType}.`;
            warnings.push(msg);
            ramCheck = { status: 'error', message: msg };
        } else {
            ramCheck = { status: 'ok', message: `Khớp chuẩn RAM (${ramType})` };
        }
    }

    // 3. PSU >= (CPU.tdp + VGA.tdp + 50) * 1.2
    const cpuTdp = Number(cpu?.specifications?.tdp ?? 0);
    const vgaTdp = Number(vga?.specifications?.tdp ?? 0);
    const estimatedTdp = hasSelection ? cpuTdp + vgaTdp + 50 : 0;
    const recommendedPsu = hasSelection ? Math.ceil(estimatedTdp * 1.2) : 0;
    const psuWattage = Number(psu?.specifications?.psu_wattage ?? 0);

    let psuCheck = {
        status: 'pending',
        message: hasSelection
            ? `Cần nguồn tối thiểu ${recommendedPsu}W (ước tính ${estimatedTdp}W × 1.2)`
            : 'Chọn linh kiện và PSU để kiểm tra công suất nguồn',
    };

    if (psu && hasSelection) {
        if (psuWattage < estimatedTdp * 1.2) {
            const msg = `Công suất nguồn chưa đủ: PSU ${psuWattage}W thấp hơn mức khuyến nghị ${recommendedPsu}W (Tổng TDP ${estimatedTdp}W × 1.2).`;
            warnings.push(msg);
            psuCheck = { status: 'error', message: msg };
        } else {
            psuCheck = {
                status: 'ok',
                message: `Nguồn ${psuWattage}W đạt chuẩn an toàn (khuyến nghị ≥ ${recommendedPsu}W)`,
            };
        }
    }

    const totalPrice = selectedItems.reduce(
        (sum, item) => sum + Number(item.effective_price ?? item.price ?? 0),
        0,
    );

    return {
        has_selection: hasSelection,
        is_compatible: warnings.length === 0,
        warnings,
        checks: { socket: socketCheck, ram: ramCheck, psu: psuCheck },
        estimated_tdp: estimatedTdp,
        recommended_psu: recommendedPsu,
        psu_wattage: psuWattage,
        total_price: totalPrice,
    };
}

function getSpecBadges(specs = {}) {
    const badges = [];
    if (specs.socket) badges.push(`Socket ${specs.socket}`);
    if (specs.ram_type) badges.push(specs.ram_type);
    if (specs.capacity) badges.push(specs.capacity);
    if (specs.vram) badges.push(specs.vram);
    if (specs.tdp !== undefined && specs.tdp !== null) badges.push(`TDP ${specs.tdp}W`);
    if (specs.psu_wattage) badges.push(`Công suất ${specs.psu_wattage}W`);
    return badges.slice(0, 4);
}

export default function PcBuilderIndex({ slots = [], componentsBySlot = {} }) {
    const [selected, setSelected] = useState({});
    const [modalSlot, setModalSlot] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [onlyCompatible, setOnlyCompatible] = useState(true);
    const [serverCompatibility, setServerCompatibility] = useState(null);
    const [addingToCart, setAddingToCart] = useState(false);
    const [toastText, setToastText] = useState(null);

    const selectedVariantIds = useMemo(
        () =>
            Object.values(selected)
                .filter(Boolean)
                .map((item) => item.id),
        [selected],
    );

    const localCompatibility = useMemo(
        () => computeLocalCompatibility(selected),
        [selected],
    );

    useEffect(() => {
        if (selectedVariantIds.length === 0) {
            setServerCompatibility(null);
            return;
        }
        let cancelled = false;
        window.axios
            .post('/pc-builder/check-compatibility', { variant_ids: selectedVariantIds })
            .then((res) => {
                if (!cancelled && res?.data) {
                    setServerCompatibility(res.data);
                }
            })
            .catch(() => {
                // Keep real-time local computation if request fails
            });
        return () => {
            cancelled = true;
        };
    }, [selectedVariantIds]);

    const compatibility = serverCompatibility ?? localCompatibility;

    // Modal candidate filtering
    const modalCandidates = useMemo(() => {
        if (!modalSlot) {
            return [];
        }
        const list = componentsBySlot[modalSlot] ?? [];
        const needle = searchTerm.trim().toLowerCase();

        return list.filter((item) => {
            if (
                needle &&
                !item.product_name.toLowerCase().includes(needle) &&
                !item.variant_name.toLowerCase().includes(needle)
            ) {
                return false;
            }

            if (!onlyCompatible) {
                return true;
            }

            const specs = item.specifications ?? {};

            if (modalSlot === 'mainboard' && selected.cpu?.specifications?.socket) {
                if (
                    String(specs.socket ?? '').toLowerCase() !==
                    String(selected.cpu.specifications.socket).toLowerCase()
                ) {
                    return false;
                }
            }

            if (modalSlot === 'cpu' && selected.mainboard?.specifications?.socket) {
                if (
                    String(specs.socket ?? '').toLowerCase() !==
                    String(selected.mainboard.specifications.socket).toLowerCase()
                ) {
                    return false;
                }
            }

            if (modalSlot === 'ram' && selected.mainboard?.specifications?.ram_type) {
                if (
                    String(specs.ram_type ?? '').toLowerCase() !==
                    String(selected.mainboard.specifications.ram_type).toLowerCase()
                ) {
                    return false;
                }
            }

            if (modalSlot === 'mainboard' && selected.ram?.specifications?.ram_type) {
                if (
                    String(specs.ram_type ?? '').toLowerCase() !==
                    String(selected.ram.specifications.ram_type).toLowerCase()
                ) {
                    return false;
                }
            }

            return true;
        });
    }, [modalSlot, componentsBySlot, searchTerm, onlyCompatible, selected]);

    const handleSelectComponent = (item) => {
        if (!modalSlot || item.stock_quantity <= 0) {
            return;
        }
        setSelected((prev) => ({
            ...prev,
            [modalSlot]: item,
        }));
        setModalSlot(null);
        setSearchTerm('');
    };

    const handleRemoveSlot = (slotSlug) => {
        setSelected((prev) => {
            const next = { ...prev };
            delete next[slotSlug];
            return next;
        });
    };

    const handleResetBuild = () => {
        setSelected({});
        setServerCompatibility(null);
    };

    const handleAddAllToCart = () => {
        if (selectedVariantIds.length === 0 || addingToCart) {
            return;
        }
        setAddingToCart(true);
        router.post(
            '/pc-builder/add-to-cart',
            { variant_ids: selectedVariantIds },
            {
                preserveScroll: true,
                onSuccess: () => {
                    if (typeof router.flushAll === 'function') {
                        router.flushAll();
                    }
                    setToastText('Đã thêm toàn bộ cấu hình PC vào giỏ hàng!');
                },
                onFinish: () => setAddingToCart(false),
            },
        );
    };

    const powerBarMax = Math.max(
        compatibility.psu_wattage || 0,
        compatibility.recommended_psu || 0,
        1,
    );
    const powerRatio = Math.min(
        100,
        Math.round(((compatibility.estimated_tdp || 0) / powerBarMax) * 100),
    );
    const isPsuInsufficient = compatibility.checks?.psu?.status === 'error';

    const activeSlotMeta = slots.find((s) => s.slug === modalSlot);

    return (
        <ClientLayout toastMessage={toastText} onClearToast={() => setToastText(null)}>
            <Head title="PC Builder - Xây dựng cấu hình PC" />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
                {/* Breadcrumb & Tiêu đề */}
                <div className="space-y-1.5">
                    <nav className="text-xs sm:text-sm text-slate-500 flex items-center gap-2">
                        <Link href="/" className="hover:text-zen-cyan transition">
                            Trang chủ
                        </Link>
                        <span>/</span>
                        <span className="text-zen-navy font-medium">PC Builder</span>
                    </nav>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-zen-navy">
                        Xây dựng cấu hình PC
                    </h1>
                    <p className="text-sm text-slate-600">
                        Chọn linh kiện chuẩn xác với hệ thống kiểm tra tương thích Socket, chuẩn RAM DDR và công suất nguồn tự động.
                    </p>
                </div>

                {/* Banner trạng thái tương thích */}
                {!compatibility.has_selection ? (
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 flex items-center gap-3 text-sm text-slate-600 shadow-sm">
                        <Cpu className="w-5 h-5 text-zen-cyan shrink-0" />
                        <span>
                            Hãy chọn từng linh kiện bên dưới. Hệ thống sẽ tự động kiểm tra tương thích Socket, chuẩn DDR và công suất PSU.
                        </span>
                    </div>
                ) : compatibility.is_compatible ? (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:p-5 space-y-3 shadow-sm">
                        <div className="flex items-center gap-2.5 text-emerald-800 font-extrabold text-base">
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                            <span>Cấu hình tương thích tốt</span>
                        </div>
                        <div className="flex flex-wrap gap-2.5">
                            {Object.entries(compatibility.checks ?? {}).map(([key, check]) => (
                                <span
                                    key={key}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                                        check.status === 'ok'
                                            ? 'bg-white border-emerald-200 text-emerald-700'
                                            : 'bg-white/80 border-slate-200 text-slate-600'
                                    }`}
                                >
                                    <CheckCircle2
                                        className={`w-3.5 h-3.5 ${
                                            check.status === 'ok'
                                                ? 'text-emerald-600'
                                                : 'text-slate-400'
                                        }`}
                                    />
                                    <span>{check.message}</span>
                                </span>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="rounded-2xl border border-red-200 bg-red-50 p-4 sm:p-5 space-y-2.5 shadow-sm">
                        <div className="flex items-center gap-2.5 text-red-700 font-extrabold text-base">
                            <AlertTriangle className="w-5 h-5 text-red-600 shrink-0" />
                            <span>Cảnh báo không tương thích cấu hình</span>
                        </div>
                        <ul className="list-disc list-inside space-y-1 text-sm text-red-700 font-medium">
                            {compatibility.warnings.map((warn, idx) => (
                                <li key={idx}>{warn}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Bố cục 2 cột */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Cột trái: 6 khe linh kiện cố định */}
                    <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm divide-y divide-slate-100 overflow-hidden">
                        {slots.map((slot, index) => {
                            const Icon = SLOT_ICONS[slot.slug] ?? Cpu;
                            const chosen = selected[slot.slug] ?? null;

                            return (
                                <div
                                    key={slot.slug}
                                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/50 transition"
                                >
                                    <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                                        <div className="w-11 h-11 rounded-xl bg-zen-navy text-zen-cyan flex items-center justify-center shrink-0">
                                            <Icon className="w-5 h-5" />
                                        </div>

                                        {chosen ? (
                                            <div className="flex items-center gap-3.5 min-w-0 flex-1">
                                                <FallbackImage
                                                    src={chosen.thumbnail}
                                                    alt={chosen.product_name}
                                                    className="w-14 h-14 rounded-xl object-contain border border-slate-200 bg-slate-50 p-1 shrink-0"
                                                    fallbackClassName="w-14 h-14 rounded-xl border border-slate-200 shrink-0"
                                                    iconClassName="w-5 h-5 text-slate-400"
                                                    fallbackLabel=""
                                                />
                                                <div className="min-w-0 flex-1 space-y-1">
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-[11px] font-bold uppercase text-zen-cyan">
                                                            {index + 1}. {slot.name}
                                                        </span>
                                                    </div>
                                                    <Link
                                                        href={`/products/${chosen.product_slug}`}
                                                        className="block text-sm font-bold text-zen-navy hover:text-zen-cyan truncate"
                                                    >
                                                        {chosen.product_name}
                                                    </Link>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {getSpecBadges(chosen.specifications).map(
                                                            (badge) => (
                                                                <span
                                                                    key={badge}
                                                                    className="px-2 py-0.5 rounded bg-slate-100 text-[11px] font-medium text-slate-600"
                                                                >
                                                                    {badge}
                                                                </span>
                                                            ),
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ) : (
                                            <div>
                                                <p className="text-sm font-extrabold text-zen-navy">
                                                    {index + 1}. {slot.name}
                                                </p>
                                                <p className="text-xs text-slate-400 mt-0.5">
                                                    Chưa chọn linh kiện {slot.name}
                                                </p>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex items-center justify-end gap-2.5 shrink-0">
                                        {chosen ? (
                                            <>
                                                <span className="text-sm font-extrabold text-zen-cyan mr-1">
                                                    {formatVnd(chosen.effective_price)}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSearchTerm('');
                                                        setModalSlot(slot.slug);
                                                    }}
                                                    className="px-3.5 py-2 rounded-lg border border-slate-200 hover:border-zen-cyan text-xs font-semibold text-zen-navy hover:text-zen-cyan transition"
                                                >
                                                    Đổi
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveSlot(slot.slug)}
                                                    aria-label={`Xóa ${slot.name}`}
                                                    className="p-2 rounded-lg border border-red-100 text-red-500 hover:bg-red-50 transition"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSearchTerm('');
                                                    setModalSlot(slot.slug);
                                                }}
                                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-zen-cyan hover:bg-zen-cyan-hover text-white text-xs font-bold transition shadow-sm"
                                            >
                                                <Plus className="w-4 h-4" />
                                                <span>Chọn</span>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Cột phải: Cấu hình của bạn */}
                    <aside className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5 sticky top-28">
                        <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
                            <h2 className="text-lg font-extrabold text-zen-navy">
                                Cấu hình của bạn
                            </h2>
                            <span className="text-xs font-semibold text-slate-500">
                                {selectedVariantIds.length}/{slots.length} món
                            </span>
                        </div>

                        {/* Danh sách tóm tắt */}
                        {selectedVariantIds.length > 0 ? (
                            <ul className="space-y-2.5 text-sm">
                                {slots.map((slot) => {
                                    const item = selected[slot.slug];
                                    if (!item) return null;
                                    return (
                                        <li
                                            key={slot.slug}
                                            className="flex items-start justify-between gap-2"
                                        >
                                            <span className="text-slate-600 text-xs leading-snug">
                                                <strong className="text-zen-navy">
                                                    {slot.name}:
                                                </strong>{' '}
                                                {item.product_name}
                                            </span>
                                            <span className="text-xs font-bold text-zen-navy shrink-0">
                                                {formatVnd(item.effective_price)}
                                            </span>
                                        </li>
                                    );
                                })}
                            </ul>
                        ) : (
                            <p className="text-xs text-slate-400 py-3 text-center">
                                Chưa có linh kiện nào được chọn.
                            </p>
                        )}

                        {/* Thanh tiến độ công suất tiêu thụ */}
                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
                            <div className="flex items-center justify-between text-xs font-semibold">
                                <span className="text-slate-600">Công suất tiêu thụ:</span>
                                <span
                                    className={
                                        isPsuInsufficient ? 'text-red-600 font-bold' : 'text-zen-navy font-bold'
                                    }
                                >
                                    Ước tính {compatibility.estimated_tdp} W / Nguồn{' '}
                                    {compatibility.psu_wattage || 0} W
                                </span>
                            </div>

                            <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                                <div
                                    className={`h-full rounded-full transition-all duration-300 ${
                                        isPsuInsufficient
                                            ? 'bg-red-500'
                                            : compatibility.psu_wattage > 0
                                            ? 'bg-emerald-500'
                                            : 'bg-zen-cyan'
                                    }`}
                                    style={{ width: `${powerRatio}%` }}
                                />
                            </div>

                            {compatibility.has_selection && (
                                <p className="text-[11px] text-slate-500">
                                    Ngưỡng nguồn an toàn (×1.2):{' '}
                                    <strong className="text-zen-navy">
                                        ≥ {compatibility.recommended_psu} W
                                    </strong>
                                </p>
                            )}
                        </div>

                        {/* Tổng tiền */}
                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                            <span className="text-sm font-semibold text-slate-600">
                                Tổng tạm tính:
                            </span>
                            <span className="text-2xl font-extrabold text-zen-cyan">
                                {formatVnd(compatibility.total_price)}
                            </span>
                        </div>

                        {/* Các nút hành động */}
                        <div className="space-y-2.5">
                            <button
                                type="button"
                                disabled={selectedVariantIds.length === 0 || addingToCart}
                                onClick={handleAddAllToCart}
                                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white font-bold text-sm shadow-sm transition disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                <ShoppingCart className="w-4 h-4" />
                                <span>
                                    {addingToCart
                                        ? 'Đang thêm vào giỏ...'
                                        : 'Thêm toàn bộ vào giỏ hàng'}
                                </span>
                            </button>

                            <button
                                type="button"
                                disabled={selectedVariantIds.length === 0}
                                onClick={handleResetBuild}
                                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-xs transition disabled:opacity-50"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Làm mới cấu hình</span>
                            </button>
                        </div>
                    </aside>
                </div>
            </div>

            {/* Modal chọn linh kiện */}
            {modalSlot && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-[1px] p-4">
                    <div className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[85vh] overflow-hidden">
                        {/* Modal Header */}
                        <div className="bg-zen-navy px-6 py-4 text-white flex items-center justify-between shrink-0">
                            <div>
                                <h3 className="text-base font-extrabold">
                                    Chọn {activeSlotMeta?.name ?? modalSlot.toUpperCase()}
                                </h3>
                                <p className="text-xs text-slate-300">
                                    Lựa chọn linh kiện chính hãng cho cấu hình PC của bạn
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setModalSlot(null)}
                                aria-label="Đóng"
                                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-zen-navy-light transition"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Search & Toggle tương thích */}
                        <div className="p-4 border-b border-slate-100 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
                            <div className="relative flex-1">
                                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    placeholder={`Tìm nhanh ${activeSlotMeta?.name ?? ''}...`}
                                    autoFocus
                                    className="w-full pl-9 pr-3 py-2 rounded-lg border-slate-200 bg-white text-sm focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                            </div>

                            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-zen-navy cursor-pointer select-none shrink-0">
                                <input
                                    type="checkbox"
                                    checked={onlyCompatible}
                                    onChange={(e) => setOnlyCompatible(e.target.checked)}
                                    className="rounded border-slate-300 text-zen-cyan focus:ring-zen-cyan"
                                />
                                <span>Chỉ hiện linh kiện tương thích</span>
                            </label>
                        </div>

                        {/* Danh sách linh kiện */}
                        <div className="p-4 overflow-y-auto divide-y divide-slate-100 flex-1">
                            {modalCandidates.length === 0 ? (
                                <div className="py-12 text-center space-y-2">
                                    <p className="text-sm font-bold text-slate-700">
                                        Không tìm thấy linh kiện phù hợp
                                    </p>
                                    <p className="text-xs text-slate-500">
                                        Thử bỏ chọn &ldquo;Chỉ hiện linh kiện tương thích&rdquo; hoặc thay đổi từ khóa tìm kiếm.
                                    </p>
                                </div>
                            ) : (
                                modalCandidates.map((item) => {
                                    const outOfStock = item.stock_quantity === 0;
                                    const hasSale =
                                        item.sale_price !== null &&
                                        item.sale_price > 0 &&
                                        item.sale_price < item.price;
                                    return (
                                        <div
                                            key={item.id}
                                            className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                        >
                                            <div className="flex items-center gap-3.5 min-w-0 flex-1">
                                                <FallbackImage
                                                    src={item.thumbnail}
                                                    alt={item.product_name}
                                                    className={`w-16 h-16 rounded-xl object-contain border border-slate-200 bg-slate-50 p-1 shrink-0 ${
                                                        outOfStock ? 'opacity-40 grayscale' : ''
                                                    }`}
                                                    fallbackClassName="w-16 h-16 rounded-xl border border-slate-200 shrink-0"
                                                    iconClassName="w-5 h-5 text-slate-400"
                                                    fallbackLabel=""
                                                />
                                                <div className="min-w-0 flex-1 space-y-1">
                                                    <p className="text-sm font-bold text-zen-navy truncate">
                                                        {item.product_name}
                                                    </p>
                                                    <p className="text-xs text-slate-500 truncate">
                                                        {item.variant_name} • SKU: {item.sku}
                                                    </p>
                                                    <div className="flex flex-wrap items-center gap-1.5">
                                                        {getSpecBadges(item.specifications).map(
                                                            (badge) => (
                                                                <span
                                                                    key={badge}
                                                                    className="px-2 py-0.5 rounded bg-slate-100 text-[11px] font-medium text-slate-600"
                                                                >
                                                                    {badge}
                                                                </span>
                                                            ),
                                                        )}
                                                        <span
                                                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                                                                outOfStock
                                                                    ? 'bg-red-50 text-red-600'
                                                                    : 'bg-emerald-50 text-emerald-700'
                                                            }`}
                                                        >
                                                            {outOfStock
                                                                ? 'Hết hàng'
                                                                : `Còn ${item.stock_quantity}`}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center justify-end gap-3 shrink-0">
                                                <div className="text-right">
                                                    {hasSale && (
                                                        <div className="text-xs text-slate-400 line-through">
                                                            {formatVnd(item.price)}
                                                        </div>
                                                    )}
                                                    <div className="text-sm font-extrabold text-zen-cyan">
                                                        {formatVnd(item.effective_price)}
                                                    </div>
                                                </div>

                                                <button
                                                    type="button"
                                                    disabled={outOfStock}
                                                    onClick={() => handleSelectComponent(item)}
                                                    className={`px-4 py-2 rounded-lg text-xs font-bold transition ${
                                                        outOfStock
                                                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                                            : 'bg-zen-cyan hover:bg-zen-cyan-hover text-white shadow-sm'
                                                    }`}
                                                >
                                                    {outOfStock ? 'Hết hàng' : 'Chọn'}
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </div>
            )}
        </ClientLayout>
    );
}
