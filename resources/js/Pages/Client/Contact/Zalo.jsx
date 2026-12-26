import { Head, Link } from '@inertiajs/react';
import {
    Clock,
    FileText,
    Globe,
    MapPin,
    MessageCircle,
    Phone,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect } from 'react';
import {
    resolveZaloOriginSourceUrl,
    trackContact,
} from '@/Utils/contactTrack';

function VerifiedGoldBadge() {
    return (
        <svg
            viewBox="0 0 24 24"
            className="w-5 h-5 shrink-0"
            aria-label="Tài khoản Zalo OA xác thực"
        >
            <circle cx="12" cy="12" r="10" fill="#F59E0B" />
            <path
                d="M8.2 12.3l2.4 2.4 5.3-5.4"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

export default function ContactZalo({
    zaloUrl: propZaloUrl = '',
    zaloPhone: propZaloPhone = '',
    sourceUrl: propSourceUrl = '',
    contactInfo = {},
}) {
    // Tạo DUY NHẤT 1 biến zaloUrl từ số Zalo mới nhất trong DB (không dùng ảnh tĩnh, không hardcode số cũ)
    const zaloDigits = String(propZaloPhone || contactInfo.zalo_phone || '').replace(/\D+/g, '');
    const zaloUrl = propZaloUrl || (zaloDigits ? `https://zalo.me/${zaloDigits}` : '');
    const zaloSourceUrl = resolveZaloOriginSourceUrl(propSourceUrl);

    useEffect(() => {
        console.info('[Zenshop /lien-he/zalo] Active QR zaloUrl:', zaloUrl);
    }, [zaloUrl]);

    const brandName = contactInfo.brand_name || 'Zenshop';
    const subtitle = contactInfo.subtitle || 'Công nghệ & Thiết bị';
    const address =
        contactInfo.address || '123 Nguyễn Văn Linh, Quận 7, TP.HCM';
    const phone = contactInfo.phone || '1900 0000';
    const phoneRaw =
        contactInfo.phone_raw || phone.replace(/[^0-9+]/g, '') || '19000000';
    const openingHours =
        contactInfo.opening_hours || '08:00 - 21:00 (Thứ 2 - Chủ nhật)';
    const website = contactInfo.website || 'http://localhost';
    const description =
        contactInfo.description ||
        'Chuyên cung cấp Laptop, Linh kiện PC chính hãng, tư vấn Build PC chuẩn kỹ thuật và bảo hành điện tử Serial/IMEI.';

    return (
        <div className="min-h-screen bg-[#F3F5F8] flex flex-col justify-between font-sans text-slate-900">
            <Head title="Zenshop - Zalo Official Account" />

            {/* Thanh Header sáng chuẩn Zalo OA */}
            <header className="bg-white border-b border-slate-200 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <span className="px-2.5 py-1 rounded-lg bg-[#0068FF] text-white font-extrabold text-base tracking-tight leading-none">
                            Zalo
                        </span>
                        <span className="hidden sm:inline text-xs font-medium text-slate-400">
                            Official Account
                        </span>
                    </div>

                    <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-slate-600 font-medium">
                        <Globe className="w-4 h-4 text-[#0068FF]" />
                        <span>Ngôn ngữ:</span>
                        <strong className="text-slate-800">Tiếng Việt</strong>
                    </div>
                </div>
            </header>

            {/* Card trắng bo góc 2 cột ở giữa */}
            <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
                <div className="w-full max-w-4xl bg-white rounded-2xl border border-slate-200/90 shadow-md p-6 sm:p-10">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 items-center">
                        {/* Cột trái: Nhận diện Zenshop + Nút Nhắn tin + Thông tin chi tiết */}
                        <div className="md:col-span-7 space-y-6">
                            <div className="flex items-center gap-4">
                                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-zen-navy border-2 border-cyan-500/30 flex flex-col items-center justify-center shrink-0 shadow-sm">
                                    <span className="text-2xl sm:text-3xl font-extrabold text-zen-cyan leading-none">
                                        Z
                                    </span>
                                    <span className="text-[9px] font-bold tracking-widest uppercase text-white mt-0.5">
                                        zenshop
                                    </span>
                                </div>

                                <div className="space-y-1 min-w-0">
                                    <div className="flex items-center gap-1.5">
                                        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 truncate">
                                            {brandName}
                                        </h1>
                                        <VerifiedGoldBadge />
                                    </div>
                                    <p className="text-sm font-medium text-slate-500">
                                        {subtitle}
                                    </p>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                {zaloUrl ? (
                                    <a
                                        href={zaloUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={() =>
                                            trackContact('zalo', zaloSourceUrl)
                                        }
                                        className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-[#0068FF] hover:bg-[#0055D4] text-white font-bold text-sm shadow-sm transition"
                                    >
                                        <MessageCircle className="w-4 h-4" />
                                        <span>Nhắn tin</span>
                                    </a>
                                ) : (
                                    <span className="text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 px-4 py-2.5 rounded-xl">
                                        Chưa cấu hình số điện thoại Zalo trong trang Quản trị
                                    </span>
                                )}

                                {zaloDigits && (
                                    <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-lg">
                                        Zalo: <strong className="text-slate-800">{zaloDigits}</strong>
                                    </span>
                                )}
                            </div>

                            {/* Thông tin chi tiết */}
                            <div className="pt-5 border-t border-slate-100 space-y-3.5">
                                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                                    Thông tin chi tiết
                                </h2>

                                <ul className="space-y-2.5 text-sm text-slate-700">
                                    <li className="flex items-start gap-3">
                                        <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                                        <span>{address}</span>
                                    </li>

                                    <li className="flex items-center gap-3">
                                        <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                                        <a
                                            href={`tel:${phoneRaw}`}
                                            onClick={() =>
                                                trackContact(
                                                    'phone',
                                                    typeof window !== 'undefined'
                                                        ? `${window.location.origin}${window.location.pathname}`
                                                        : '/lien-he/zalo',
                                                )
                                            }
                                            className="font-bold text-[#0068FF] hover:underline"
                                        >
                                            {phone}
                                        </a>
                                    </li>

                                    <li className="flex items-center gap-3">
                                        <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                                        <span>{openingHours}</span>
                                    </li>

                                    <li className="flex items-center gap-3">
                                        <Globe className="w-4 h-4 text-slate-400 shrink-0" />
                                        <Link
                                            href="/"
                                            className="text-[#0068FF] hover:underline truncate"
                                        >
                                            {website}
                                        </Link>
                                    </li>

                                    <li className="flex items-start gap-3 pt-1">
                                        <FileText className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                                        <span className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                                            {description}
                                        </span>
                                    </li>
                                </ul>
                            </div>
                        </div>

                        {/* Cột phải: Mã QR Zalo sinh động trực tiếp bằng QRCodeSVG từ cùng biến zaloUrl */}
                        <div className="md:col-span-5 md:border-l md:border-slate-100 md:pl-8 flex flex-col items-center text-center space-y-3.5">
                            <div className="p-4 rounded-2xl bg-white border-2 border-slate-200 shadow-sm flex items-center justify-center">
                                {zaloUrl ? (
                                    <QRCodeSVG
                                        key={zaloUrl}
                                        value={zaloUrl}
                                        size={180}
                                        level="M"
                                    />
                                ) : (
                                    <div className="w-[180px] h-[180px] flex items-center justify-center text-xs text-slate-400 px-3">
                                        Chưa có số Zalo để sinh mã QR
                                    </div>
                                )}
                            </div>

                            {zaloUrl && (
                                <p className="text-xs font-mono text-slate-500 bg-slate-100 border border-slate-200 px-3 py-1 rounded-lg break-all">
                                    QR: <span className="text-[#0068FF] font-semibold">{zaloUrl}</span>
                                </p>
                            )}

                            <p className="text-xs sm:text-sm text-slate-600 font-medium max-w-[230px] leading-relaxed">
                                Mở Zalo, bấm quét QR để quét và xem trên điện thoại
                            </p>
                        </div>
                    </div>
                </div>
            </main>

            <footer className="py-4 text-center text-xs text-slate-400">
                <Link href="/" className="hover:text-[#0068FF] transition">
                    ← Quay về trang mua sắm Zenshop
                </Link>
            </footer>
        </div>
    );
}
