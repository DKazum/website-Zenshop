import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    Check,
    Clock,
    Copy,
    MapPin,
    PhoneCall,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { trackContact } from '@/Utils/contactTrack';
import { copyToClipboard } from '@/Utils/format';

export default function ContactPhone({ contactInfo = {} }) {
    const phoneDisplay = contactInfo.phone || '1900 0000';
    const phoneRaw =
        contactInfo.phone_raw || phoneDisplay.replace(/[^0-9+]/g, '') || '19000000';
    const telHref = `tel:${phoneRaw}`;
    const openingHours =
        contactInfo.opening_hours || '08:00 - 21:00 (Thứ 2 - Chủ nhật)';
    const companyName =
        contactInfo.company_name || 'Công ty TNHH Công Nghệ Zenshop';
    const address =
        contactInfo.address || '123 Nguyễn Văn Linh, Quận 7, TP.HCM';

    const triggeredRef = useRef(false);
    const [copied, setCopied] = useState(false);

    // Tự động kích hoạt giao thức tel: đúng 1 lần ngay khi trang tải
    useEffect(() => {
        if (!triggeredRef.current && telHref) {
            triggeredRef.current = true;
            window.location.href = telHref;
        }
    }, [telHref]);

    const handleCopy = async () => {
        try {
            await copyToClipboard(phoneRaw);
            setCopied(true);
            setTimeout(() => setCopied(false), 2200);
        } catch {
            setCopied(false);
        }
    };

    return (
        <div className="min-h-screen bg-zen-surface flex flex-col justify-between font-sans text-slate-900">
            <Head title={`Gọi tổng đài ${phoneDisplay} - Zenshop`} />

            {/* Top bar nhẹ */}
            <header className="bg-white border-b border-slate-200">
                <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
                    <Link href="/" className="inline-flex items-center gap-2">
                        <span className="w-8 h-8 rounded-lg bg-zen-navy text-zen-cyan flex items-center justify-center font-extrabold text-lg">
                            Z
                        </span>
                        <span className="text-xl font-extrabold tracking-tight text-zen-cyan">
                            zenshop
                        </span>
                    </Link>

                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-slate-600 hover:text-zen-cyan transition"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Quay lại cửa hàng</span>
                    </Link>
                </div>
            </header>

            {/* Card gọi điện chính */}
            <main className="flex-1 flex items-center justify-center px-4 py-10">
                <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-lg p-7 sm:p-8 text-center space-y-6">
                    <div className="space-y-3">
                        <div className="relative w-16 h-16 mx-auto flex items-center justify-center">
                            <span className="absolute inset-0 rounded-full bg-cyan-400/20 animate-ping" />
                            <span className="relative w-16 h-16 rounded-2xl bg-zen-navy text-zen-cyan flex items-center justify-center shadow-md">
                                <PhoneCall className="w-8 h-8" />
                            </span>
                        </div>

                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-zen-cyan">
                                Tổng đài hỗ trợ &amp; Tư vấn cấu hình
                            </p>
                            <h1 className="text-lg font-extrabold text-zen-navy mt-0.5">
                                {companyName}
                            </h1>
                        </div>
                    </div>

                    <div className="rounded-2xl bg-slate-50 border border-slate-200/80 py-5 px-4 space-y-2">
                        <p className="text-xs text-slate-500 font-medium">
                            Số Hotline chính thức
                        </p>
                        <a
                            href={telHref}
                            onClick={() => trackContact('phone')}
                            className="block text-3xl sm:text-4xl font-extrabold text-zen-navy hover:text-zen-cyan tracking-wider font-mono transition"
                        >
                            {phoneDisplay}
                        </a>
                        <p className="inline-flex items-center justify-center gap-1.5 text-xs text-slate-600">
                            <Clock className="w-3.5 h-3.5 text-zen-cyan shrink-0" />
                            <span>Giờ làm việc: {openingHours}</span>
                        </p>
                    </div>

                    <div className="space-y-2.5">
                        <a
                            href={telHref}
                            onClick={() => trackContact('phone')}
                            className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white font-bold text-sm shadow-sm transition"
                        >
                            <PhoneCall className="w-4 h-4" />
                            <span>Mở ứng dụng gọi điện</span>
                        </a>

                        <button
                            type="button"
                            onClick={handleCopy}
                            className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl border border-slate-200 hover:border-zen-cyan bg-white text-zen-navy hover:text-zen-cyan font-semibold text-sm transition"
                        >
                            {copied ? (
                                <>
                                    <Check className="w-4 h-4 text-emerald-600" />
                                    <span className="text-emerald-700">
                                        Đã sao chép số {phoneRaw}
                                    </span>
                                </>
                            ) : (
                                <>
                                    <Copy className="w-4 h-4" />
                                    <span>Sao chép số</span>
                                </>
                            )}
                        </button>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
                        <p className="flex items-center justify-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-zen-cyan shrink-0" />
                            <span className="truncate">{address}</span>
                        </p>
                        <p className="text-[11px] text-slate-400">
                            Nếu hộp thoại gọi điện chưa tự bật, vui lòng bấm &ldquo;Mở ứng dụng gọi điện&rdquo; hoặc gọi trực tiếp qua điện thoại.
                        </p>
                    </div>
                </div>
            </main>

            <footer className="py-4 text-center text-xs text-slate-400">
                © {new Date().getFullYear()} Zenshop • Thiết bị công nghệ &amp; Linh kiện PC chính hãng
            </footer>
        </div>
    );
}
