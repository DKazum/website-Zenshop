import { Link, usePage } from '@inertiajs/react';
import { Clock, MapPin, MessageCircle, PhoneCall, Shield } from 'lucide-react';
import { buildZaloLandingHref } from '@/Utils/contactTrack';

export default function Footer() {
    const { url, props } = usePage();
    const { storeInfo } = props;
    const hotline = storeInfo?.phone || '1900 0000';
    const openingHours =
        storeInfo?.opening_hours || '08:00 - 21:00 (Thứ 2 - Chủ nhật)';
    const zaloLandingHref = buildZaloLandingHref('/lien-he/zalo', url);

    return (
        <footer className="bg-zen-navy text-slate-300 border-t border-zen-navy-light">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                    {/* Cột 1: Thông tin công ty */}
                    <div className="space-y-3">
                        <Link href="/" className="inline-flex items-center gap-2">
                            <span className="w-8 h-8 rounded-lg bg-zen-navy-light text-zen-cyan flex items-center justify-center font-extrabold text-lg">
                                Z
                            </span>
                            <span className="text-2xl font-extrabold tracking-tight text-white">
                                zenshop
                            </span>
                        </Link>
                        <p className="text-sm font-semibold text-white">
                            {storeInfo?.company_name || 'Công ty TNHH Công Nghệ Zenshop'}
                        </p>
                        <p className="text-xs text-slate-300 flex items-start gap-2 leading-relaxed">
                            <MapPin className="w-4 h-4 text-zen-cyan shrink-0 mt-0.5" />
                            <span>
                                {storeInfo?.address || '123 Nguyễn Văn Linh, Quận 7, TP.HCM'}
                            </span>
                        </p>
                        {storeInfo?.business_license && (
                            <p className="text-xs text-slate-400 flex items-center gap-2">
                                <Shield className="w-4 h-4 text-zen-cyan shrink-0" />
                                <span>GPKD số: {storeInfo.business_license}</span>
                            </p>
                        )}
                    </div>

                    {/* Cột 2: Hỗ trợ khách hàng */}
                    <div>
                        <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
                            Hỗ trợ khách hàng
                        </h3>
                        <ul className="space-y-2.5 text-sm">
                            <li>
                                <Link href="/blogs" className="hover:text-zen-cyan transition">
                                    Chính sách nhận hàng tại cửa hàng
                                </Link>
                            </li>
                            <li>
                                <Link href="/blogs" className="hover:text-zen-cyan transition">
                                    Hướng dẫn thanh toán VietQR - SePay
                                </Link>
                            </li>
                            <li>
                                <Link href="/warranty-check" className="hover:text-zen-cyan transition">
                                    Tra cứu bảo hành
                                </Link>
                            </li>
                            <li>
                                <Link href="/pc-builder" className="hover:text-zen-cyan transition">
                                    Công cụ Build PC chuẩn kỹ thuật
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Cột 3: Tổng đài hỗ trợ */}
                    <div className="space-y-3">
                        <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
                            Tổng đài hỗ trợ
                        </h3>
                        <a
                            href="/lien-he/goi-dien"
                            target="_blank"
                            rel="noopener"
                            className="inline-flex items-center gap-2 text-lg font-extrabold text-zen-cyan hover:text-cyan-300 transition"
                        >
                            <PhoneCall className="w-5 h-5" />
                            <span>{hotline}</span>
                        </a>
                        <p className="text-xs text-slate-300 flex items-center gap-2">
                            <Clock className="w-4 h-4 text-zen-cyan shrink-0" />
                            <span>{openingHours}</span>
                        </p>
                    </div>

                    {/* Cột 4: Liên hệ trực tiếp nhanh 1 chạm */}
                    <div className="space-y-3">
                        <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-3">
                            Cần tư vấn cấu hình?
                        </h3>
                        <p className="text-xs text-slate-400 leading-relaxed">
                            Kết nối trực tiếp kỹ thuật viên Zenshop qua Zalo Official hoặc gọi Hotline chỉ với 1 chạm, không cần điền form chờ đợi.
                        </p>

                        <div className="flex flex-col gap-2.5 pt-1">
                            <a
                                href={zaloLandingHref}
                                target="_blank"
                                rel="noopener"
                                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0068FF] hover:bg-[#0055D4] text-white text-xs font-bold transition shadow-sm"
                            >
                                <MessageCircle className="w-4 h-4" />
                                <span>Chat Zalo cùng Zenshop</span>
                            </a>

                            <a
                                href="/lien-he/goi-dien"
                                target="_blank"
                                rel="noopener"
                                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-zen-navy-light hover:bg-zen-cyan text-white text-xs font-semibold transition border border-slate-700 hover:border-zen-cyan"
                            >
                                <PhoneCall className="w-4 h-4 text-zen-cyan" />
                                <span>Gọi Hotline {hotline}</span>
                            </a>
                        </div>
                    </div>
                </div>

                <div className="mt-10 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
                    <p>© {new Date().getFullYear()} Zenshop. Bảo lưu mọi quyền.</p>
                    <p>Thiết bị công nghệ &amp; Linh kiện PC chính hãng</p>
                </div>
            </div>
        </footer>
    );
}
