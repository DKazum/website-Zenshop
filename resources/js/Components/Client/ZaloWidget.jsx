import { usePage } from '@inertiajs/react';
import { MessageCircle, PhoneCall } from 'lucide-react';
import { buildZaloLandingHref } from '@/Utils/contactTrack';

export default function ZaloWidget() {
    const { url, props } = usePage();
    const { storeInfo } = props;
    const hotline = storeInfo?.phone || '1900 0000';
    const zaloLandingHref = buildZaloLandingHref('/lien-he/zalo', url);

    return (
        <div className="fixed bottom-6 right-5 z-50 flex flex-col items-end gap-2.5">
            {/* Nút nổi Hotline (chỉ mở trang trung gian, không gọi /contact/track tại đây) */}
            <a
                href="/lien-he/goi-dien"
                target="_blank"
                rel="noopener"
                title={`Gọi Hotline ${hotline}`}
                className="group inline-flex items-center gap-2.5 pl-3.5 pr-4 py-2.5 rounded-full bg-zen-navy hover:bg-zen-navy-light text-white font-semibold text-xs sm:text-sm shadow-lg hover:shadow-xl border border-slate-700/80 transition"
            >
                <span className="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                    <PhoneCall className="w-3.5 h-3.5" />
                </span>
                <span className="leading-tight text-left">
                    <span className="block text-[10px] text-slate-300 font-normal">
                        Gọi tư vấn
                    </span>
                    <span className="block font-extrabold tracking-wide text-white">
                        {hotline}
                    </span>
                </span>
            </a>

            {/* Nút nổi Zalo (chỉ mở trang trung gian /lien-he/zalo kèm trang nguồn, không lưu log lúc chuyển trang) */}
            <a
                href={zaloLandingHref}
                target="_blank"
                rel="noopener"
                title="Chat Zalo cùng Zenshop"
                className="group inline-flex items-center gap-2.5 pl-3.5 pr-4 py-2.5 rounded-full bg-[#0068FF] hover:bg-[#0055D4] text-white font-bold text-xs sm:text-sm shadow-lg hover:shadow-xl transition"
            >
                <span className="w-7 h-7 rounded-full bg-white text-[#0068FF] flex items-center justify-center font-extrabold text-[11px] shrink-0 group-hover:scale-105 transition">
                    <MessageCircle className="w-4 h-4 fill-[#0068FF]/15" />
                </span>
                <span>Chat Zalo</span>
            </a>
        </div>
    );
}
