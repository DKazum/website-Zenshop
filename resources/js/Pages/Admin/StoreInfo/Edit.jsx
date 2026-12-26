import { Head, router } from '@inertiajs/react';
import {
    AlertCircle,
    Building2,
    Clock,
    ExternalLink,
    FileBadge,
    Mail,
    MapPin,
    MessageCircle,
    Phone,
    Save,
    Store,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import AdminLayout from '@/Layouts/AdminLayout';

function sanitizeZaloPhone(value) {
    return String(value ?? '')
        .trim()
        .replace(/^\+84/, '0')
        .replace(/\D+/g, '');
}

export default function AdminStoreInfoEdit({ storeRecord }) {
    const [data, setDataState] = useState({
        company_name: storeRecord?.company_name ?? '',
        phone: storeRecord?.phone ?? '',
        zalo_phone: storeRecord?.zalo_phone ?? '',
        email: storeRecord?.email ?? '',
        address: storeRecord?.address ?? '',
        opening_hours:
            storeRecord?.opening_hours ?? '08:00 - 21:00 (Thứ 2 - Chủ nhật)',
        business_license: storeRecord?.business_license ?? '',
        issue_date: storeRecord?.issue_date ?? '',
    });
    const [errors, setErrors] = useState({});
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        if (!storeRecord) {
            return;
        }
        setDataState({
            company_name: storeRecord.company_name ?? '',
            phone: storeRecord.phone ?? '',
            zalo_phone: storeRecord.zalo_phone ?? '',
            email: storeRecord.email ?? '',
            address: storeRecord.address ?? '',
            opening_hours:
                storeRecord.opening_hours ?? '08:00 - 21:00 (Thứ 2 - Chủ nhật)',
            business_license: storeRecord.business_license ?? '',
            issue_date: storeRecord.issue_date ?? '',
        });
    }, [
        storeRecord?.id,
        storeRecord?.company_name,
        storeRecord?.phone,
        storeRecord?.zalo_phone,
        storeRecord?.email,
        storeRecord?.address,
        storeRecord?.opening_hours,
        storeRecord?.business_license,
        storeRecord?.issue_date,
        storeRecord?.updated_at,
    ]);

    const setField = (key, value) => {
        setDataState((prev) => ({ ...prev, [key]: value }));
        if (errors[key]) {
            setErrors((prev) => {
                const next = { ...prev };
                delete next[key];
                return next;
            });
        }
    };

    const cleanZaloPhone = sanitizeZaloPhone(data.zalo_phone);
    const previewZaloUrl = cleanZaloPhone ? `https://zalo.me/${cleanZaloPhone}` : '';
    const isValidZaloPreview = /^[0-9]{9,15}$/.test(cleanZaloPhone);
    const errorEntries = Object.values(errors).filter(Boolean);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (processing) {
            return;
        }

        const payload = {
            ...data,
            company_name: String(data.company_name ?? '').trim(),
            phone: String(data.phone ?? '').trim(),
            zalo_phone: sanitizeZaloPhone(data.zalo_phone),
            email: String(data.email ?? '').trim(),
            address: String(data.address ?? '').trim(),
            opening_hours: String(data.opening_hours ?? '').trim(),
            business_license: String(data.business_license ?? '').trim(),
            issue_date: data.issue_date || '',
        };

        setProcessing(true);
        setErrors({});

        router.put('/admin/store-info', payload, {
            preserveScroll: true,
            onError: (serverErrors) => {
                setErrors(serverErrors || {});
            },
            onFinish: () => {
                setProcessing(false);
            },
        });
    };

    return (
        <AdminLayout
            title="Thông tin cửa hàng"
            breadcrumb={['Thông tin cửa hàng']}
        >
            <Head title="Cấu hình thông tin cửa hàng - Zenshop Admin" />

            <div className="max-w-4xl space-y-6">
                <div>
                    <h1 className="text-2xl font-extrabold text-zen-navy">
                        Cấu hình Thông tin cửa hàng (1 chi nhánh duy nhất)
                    </h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        Mọi thay đổi tại đây sẽ tự động cập nhật đồng bộ ra Topbar Header, Footer, trang trung gian Zalo OA (/lien-he/zalo) và trang Thanh toán.
                    </p>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6"
                >
                    {/* Nhóm 1: Kết nối Zalo OA & Mã QR (đặt ngay trên đầu để thao tác rõ ràng) */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-slate-100">
                            <div className="flex items-center gap-2">
                                <MessageCircle className="w-5 h-5 text-[#0068FF]" />
                                <h2 className="text-base font-extrabold text-zen-navy">
                                    Số điện thoại Zalo OA &amp; Mã QR (/lien-he/zalo)
                                </h2>
                            </div>
                            <a
                                href="/lien-he/zalo"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-bold text-[#0068FF] hover:underline"
                            >
                                <span>Mở trang /lien-he/zalo kiểm tra</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center rounded-2xl border border-blue-200/80 bg-blue-50/40 p-5">
                            <div className="md:col-span-7 space-y-3">
                                <div>
                                    <label
                                        htmlFor="zalo_phone"
                                        className="block text-xs font-bold text-slate-700 mb-1.5"
                                    >
                                        Số điện thoại Zalo cửa hàng *
                                    </label>
                                    <div className="relative">
                                        <Phone className="w-4 h-4 text-[#0068FF] absolute left-3.5 top-3" />
                                        <input
                                            id="zalo_phone"
                                            name="zalo_phone"
                                            type="tel"
                                            value={data.zalo_phone}
                                            onChange={(e) =>
                                                setField('zalo_phone', e.target.value)
                                            }
                                            onBlur={(e) =>
                                                setField(
                                                    'zalo_phone',
                                                    sanitizeZaloPhone(e.target.value),
                                                )
                                            }
                                            required
                                            placeholder="Nhập số điện thoại Zalo (VD: 0912345678)"
                                            className="w-full pl-10 rounded-xl border-slate-200 bg-white py-2.5 text-sm font-bold text-zen-navy focus:border-zen-cyan focus:ring-zen-cyan"
                                        />
                                    </div>
                                    <p className="mt-1.5 text-xs text-slate-500">
                                        Tự động lọc khoảng trắng/dấu chấm trước khi lưu (số chuẩn hóa:{' '}
                                        <strong className="font-mono text-zen-navy">
                                            {cleanZaloPhone || '—'}
                                        </strong>
                                        ). Khác với ô Hotline tổng đài bên dưới.
                                    </p>
                                    {errors.zalo_phone && (
                                        <p className="mt-1 text-xs text-red-600 font-medium">
                                            {errors.zalo_phone}
                                        </p>
                                    )}
                                </div>

                                <div className="rounded-xl border border-blue-100 bg-white px-3.5 py-2.5 space-y-1">
                                    <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                        Xem trước đường dẫn Zalo đích
                                    </span>
                                    {previewZaloUrl ? (
                                        <a
                                            href={previewZaloUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0068FF] hover:underline break-all"
                                        >
                                            <span>{previewZaloUrl}</span>
                                            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                                        </a>
                                    ) : (
                                        <span className="text-xs text-slate-400">
                                            Chưa nhập số điện thoại Zalo
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="md:col-span-5 flex flex-col items-center justify-center text-center space-y-2">
                                <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-sm min-w-[168px] min-h-[168px] flex items-center justify-center">
                                    {previewZaloUrl ? (
                                        <QRCodeSVG
                                            key={previewZaloUrl}
                                            value={previewZaloUrl}
                                            size={140}
                                            level="M"
                                        />
                                    ) : (
                                        <span className="text-xs text-slate-400 px-2">
                                            Nhập số Zalo để tạo mã QR
                                        </span>
                                    )}
                                </div>
                                <span
                                    className={`text-[11px] font-semibold ${
                                        isValidZaloPreview
                                            ? 'text-emerald-600'
                                            : 'text-amber-600'
                                    }`}
                                >
                                    {isValidZaloPreview
                                        ? `QR đang mã hóa: ${previewZaloUrl}`
                                        : 'Nhập 9 - 15 chữ số để tạo link Zalo hợp lệ'}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Nhóm 2: Thông tin thương hiệu & Liên hệ */}
                    <div className="space-y-4 pt-2">
                        <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
                            <Store className="w-5 h-5 text-zen-cyan" />
                            <h2 className="text-base font-extrabold text-zen-navy">
                                Thông tin liên hệ chung &amp; Địa điểm nhận hàng
                            </h2>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                Tên công ty / Cửa hàng *
                            </label>
                            <div className="relative">
                                <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                                <input
                                    type="text"
                                    value={data.company_name}
                                    onChange={(e) =>
                                        setField('company_name', e.target.value)
                                    }
                                    required
                                    placeholder="Công ty TNHH Công Nghệ Zenshop"
                                    className="w-full pl-10 rounded-xl border-slate-200 bg-slate-50 py-2.5 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                            </div>
                            {errors.company_name && (
                                <p className="mt-1 text-xs text-red-600">
                                    {errors.company_name}
                                </p>
                            )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                    Hotline tổng đài * (hiển thị Topbar &amp; gọi điện)
                                </label>
                                <div className="relative">
                                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                                    <input
                                        type="text"
                                        maxLength={15}
                                        value={data.phone}
                                        onChange={(e) =>
                                            setField('phone', e.target.value)
                                        }
                                        required
                                        placeholder="1900 0000"
                                        className="w-full pl-10 rounded-xl border-slate-200 bg-slate-50 py-2.5 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                </div>
                                {errors.phone && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.phone}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                    Email hỗ trợ *
                                </label>
                                <div className="relative">
                                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                                    <input
                                        type="email"
                                        value={data.email}
                                        onChange={(e) =>
                                            setField('email', e.target.value)
                                        }
                                        required
                                        placeholder="hello@zenshop.example"
                                        className="w-full pl-10 rounded-xl border-slate-200 bg-slate-50 py-2.5 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                </div>
                                {errors.email && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.email}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                Địa chỉ cửa hàng nhận hàng trực tiếp *
                            </label>
                            <div className="relative">
                                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                                <input
                                    type="text"
                                    value={data.address}
                                    onChange={(e) =>
                                        setField('address', e.target.value)
                                    }
                                    required
                                    placeholder="123 Nguyễn Văn Linh, Quận 7, TP.HCM"
                                    className="w-full pl-10 rounded-xl border-slate-200 bg-slate-50 py-2.5 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                            </div>
                            <p className="mt-1 text-xs text-slate-500">
                                Zenshop chỉ nhận bàn giao máy trực tiếp tại 1 chi nhánh chính duy nhất — địa chỉ này được hiển thị cố định tại Giỏ hàng và trang Thanh toán VietQR - SePay.
                            </p>
                            {errors.address && (
                                <p className="mt-1 text-xs text-red-600">
                                    {errors.address}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                Giờ mở cửa hoạt động
                            </label>
                            <div className="relative">
                                <Clock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                                <input
                                    type="text"
                                    value={data.opening_hours}
                                    onChange={(e) =>
                                        setField('opening_hours', e.target.value)
                                    }
                                    placeholder="08:00 - 21:00 (Thứ 2 - Chủ nhật)"
                                    className="w-full pl-10 rounded-xl border-slate-200 bg-slate-50 py-2.5 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                            </div>
                            {errors.opening_hours && (
                                <p className="mt-1 text-xs text-red-600">
                                    {errors.opening_hours}
                                </p>
                            )}
                        </div>
                    </div>

                    {/* Nhóm 3: Pháp lý / ĐKKD */}
                    <div className="space-y-4 pt-2">
                        <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
                            <FileBadge className="w-5 h-5 text-zen-cyan" />
                            <h2 className="text-base font-extrabold text-zen-navy">
                                Thông tin Đăng ký kinh doanh (ĐKKD)
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                    Số Giấy phép kinh doanh / MST
                                </label>
                                <input
                                    type="text"
                                    value={data.business_license}
                                    onChange={(e) =>
                                        setField('business_license', e.target.value)
                                    }
                                    placeholder="0312345678"
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 py-2.5 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                                {errors.business_license && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.business_license}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                                    Ngày cấp
                                </label>
                                <input
                                    type="date"
                                    value={data.issue_date}
                                    onChange={(e) =>
                                        setField('issue_date', e.target.value)
                                    }
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 py-2.5 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                                {errors.issue_date && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.issue_date}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    {errorEntries.length > 0 && (
                        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex items-start gap-2.5 text-xs text-red-700 font-medium">
                            <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                            <div>
                                <p className="font-bold">Chưa thể lưu cấu hình:</p>
                                <ul className="list-disc pl-4 mt-1 space-y-0.5">
                                    {errorEntries.map((msg, idx) => (
                                        <li key={idx}>{msg}</li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    )}

                    <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                        <span className="text-xs text-slate-400">
                            {storeRecord?.updated_at
                                ? `Cập nhật lần cuối: ${storeRecord.updated_at}`
                                : ''}
                        </span>

                        <button
                            type="submit"
                            disabled={processing}
                            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-bold shadow-sm transition disabled:opacity-60"
                        >
                            <Save className="w-4 h-4" />
                            <span>
                                {processing
                                    ? 'Đang lưu cấu hình...'
                                    : 'Lưu thông tin cửa hàng'}
                            </span>
                        </button>
                    </div>
                </form>
            </div>
        </AdminLayout>
    );
}
