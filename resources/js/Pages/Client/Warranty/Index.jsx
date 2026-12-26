import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    Calendar,
    CheckCircle2,
    HelpCircle,
    PhoneCall,
    Search,
    ShieldAlert,
    ShieldCheck,
    Wrench,
} from 'lucide-react';
import { useState } from 'react';
import ClientLayout from '@/Layouts/ClientLayout';
import { trackContact } from '@/Utils/contactTrack';

export default function WarrantyIndex({
    query = '',
    searched = false,
    warranties = [],
}) {
    const { storeInfo } = usePage().props;
    const [searchTerm, setSearchTerm] = useState(query);
    const hotline = storeInfo?.phone || '1900 0000';

    const handleSearch = (e) => {
        e.preventDefault();
        const trimmed = searchTerm.trim();
        router.get(trimmed ? `/warranty-check?q=${encodeURIComponent(trimmed)}` : '/warranty-check');
    };

    return (
        <ClientLayout>
            <Head title="Tra cứu bảo hành điện tử" />

            <div className="bg-zen-navy text-white py-10 sm:py-12">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 text-center">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zen-cyan/20 border border-zen-cyan/40 text-cyan-300 text-xs font-bold">
                        <ShieldCheck className="w-4 h-4" />
                        <span>Bảo hành điện tử Zenshop</span>
                    </div>

                    <h1 className="text-2xl sm:text-4xl font-extrabold">
                        Tra cứu bảo hành điện tử
                    </h1>
                    <p className="text-sm text-slate-300 max-w-xl mx-auto">
                        Nhập mã Serial / IMEI trên sản phẩm hoặc Số điện thoại đặt hàng để kiểm tra thời hạn và lịch sử bảo hành.
                    </p>

                    <form
                        onSubmit={handleSearch}
                        className="max-w-2xl mx-auto flex flex-col sm:flex-row gap-2.5 pt-2"
                    >
                        <div className="relative flex-1">
                            <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Nhập mã Serial/IMEI hoặc Số điện thoại mua hàng..."
                                className="w-full pl-11 pr-4 py-3.5 rounded-xl border-0 text-slate-900 text-sm sm:text-base placeholder:text-slate-400 focus:ring-2 focus:ring-zen-cyan"
                            />
                        </div>
                        <button
                            type="submit"
                            className="px-7 py-3.5 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white font-bold text-sm sm:text-base transition shadow-md shrink-0"
                        >
                            Tra cứu
                        </button>
                    </form>
                </div>
            </div>

            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
                {/* Breadcrumb */}
                <nav className="text-xs sm:text-sm text-slate-500 flex items-center gap-2">
                    <Link href="/" className="hover:text-zen-cyan transition">
                        Trang chủ
                    </Link>
                    <span>/</span>
                    <span className="text-zen-navy font-medium">Tra cứu bảo hành</span>
                </nav>

                {/* Kết quả tra cứu */}
                {searched && warranties.length > 0 && (
                    <div className="space-y-5">
                        <p className="text-sm text-slate-600">
                            Tìm thấy <strong className="text-zen-navy">{warranties.length}</strong> phiếu bảo hành cho từ khóa{' '}
                            <strong className="text-zen-cyan">&ldquo;{query}&rdquo;</strong>
                        </p>

                        {warranties.map((w) => (
                            <div
                                key={w.id}
                                className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
                            >
                                <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    <div className="space-y-1">
                                        <span className="text-xs font-bold uppercase tracking-wider text-zen-cyan">
                                            Serial/IMEI: {w.serial_number}
                                        </span>
                                        <h2 className="text-lg sm:text-xl font-extrabold text-zen-navy">
                                            {w.product_name}
                                        </h2>
                                        <p className="text-xs text-slate-500">
                                            Mã đơn hàng: <strong className="text-slate-700">{w.order_code}</strong> • SĐT khách hàng:{' '}
                                            <strong className="text-slate-700">{w.customer_phone}</strong>
                                        </p>
                                    </div>

                                    {w.is_expired ? (
                                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-red-50 border border-red-200 text-red-600 text-xs font-extrabold shrink-0">
                                            <ShieldAlert className="w-4 h-4" />
                                            <span>Hết hạn</span>
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-extrabold shrink-0">
                                            <CheckCircle2 className="w-4 h-4" />
                                            <span>Còn bảo hành</span>
                                        </span>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 bg-slate-50/70">
                                    <div className="p-4 flex items-center gap-3">
                                        <Calendar className="w-5 h-5 text-zen-cyan shrink-0" />
                                        <div>
                                            <p className="text-xs text-slate-500">Ngày kích hoạt</p>
                                            <p className="text-sm font-bold text-zen-navy">
                                                {w.activated_at || '—'}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="p-4 flex items-center gap-3">
                                        <Calendar className="w-5 h-5 text-zen-cyan shrink-0" />
                                        <div>
                                            <p className="text-xs text-slate-500">Ngày hết hạn</p>
                                            <p className="text-sm font-bold text-zen-navy">
                                                {w.expires_at || '—'}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {/* Bảng Lịch sử bảo hành/sửa chữa từ JSON warranty_history */}
                                <div className="p-6 space-y-3">
                                    <h3 className="text-sm font-bold text-zen-navy flex items-center gap-2">
                                        <Wrench className="w-4 h-4 text-zen-cyan" />
                                        <span>Lịch sử bảo hành / sửa chữa</span>
                                    </h3>

                                    {w.warranty_history.length > 0 ? (
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-left border-collapse text-sm">
                                                <thead>
                                                    <tr className="border-b border-slate-200 text-xs font-bold text-slate-500 uppercase">
                                                        <th className="py-2.5 pr-4">Ngày</th>
                                                        <th className="py-2.5 px-4">Nội dung tiếp nhận / Xử lý</th>
                                                        <th className="py-2.5 pl-4">Trạng thái</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {w.warranty_history.map((entry, idx) => (
                                                        <tr key={idx}>
                                                            <td className="py-2.5 pr-4 text-slate-600 whitespace-nowrap">
                                                                {entry.date ?? entry.created_at ?? '—'}
                                                            </td>
                                                            <td className="py-2.5 px-4 text-zen-navy font-medium">
                                                                {entry.note ?? entry.description ?? entry.title ?? 'Kiểm tra bảo hành'}
                                                            </td>
                                                            <td className="py-2.5 pl-4 text-xs font-semibold text-zen-cyan whitespace-nowrap">
                                                                {entry.status ?? 'Đã xử lý'}
                                                            </td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : (
                                        <p className="text-xs text-slate-500 bg-slate-50 rounded-lg px-4 py-3">
                                            Sản phẩm chưa ghi nhận lượt bảo hành / sửa chữa nào.
                                        </p>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Không có kết quả */}
                {searched && warranties.length === 0 && (
                    <div className="bg-white rounded-2xl border border-amber-200 p-6 sm:p-8 text-center space-y-2 shadow-sm">
                        <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
                        <h2 className="text-base font-extrabold text-zen-navy">
                            Chưa tìm thấy thông tin bảo hành cho &ldquo;{query}&rdquo;
                        </h2>
                        <p className="text-sm text-slate-500">
                            Vui lòng kiểm tra lại chính xác mã Serial/IMEI hoặc số điện thoại bạn đã dùng để đặt hàng.
                        </p>
                    </div>
                )}

                {/* 2 khung hỗ trợ */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
                        <div className="flex items-center gap-2.5 text-zen-navy font-extrabold text-base">
                            <PhoneCall className="w-5 h-5 text-zen-cyan" />
                            <span>Cần hỗ trợ bảo hành?</span>
                        </div>
                        <p className="text-sm text-slate-600 leading-relaxed">
                            Đội ngũ kỹ thuật Zenshop tiếp nhận kiểm tra và bảo hành trực tiếp tại chi nhánh chính từ 08:00 - 21:00 hằng ngày. Vui lòng mang thiết bị kèm mã Serial đến cửa hàng hoặc gọi tổng đài để được hỗ trợ.
                        </p>
                        <a
                            href={`tel:${hotline.replace(/\s+/g, '')}`}
                            onClick={() => trackContact('phone')}
                            className="inline-flex items-center gap-2 text-sm font-bold text-zen-cyan hover:underline"
                        >
                            <span>Gọi ngay Hotline: {hotline}</span>
                        </a>
                    </div>

                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
                        <div className="flex items-center gap-2.5 text-zen-navy font-extrabold text-base">
                            <HelpCircle className="w-5 h-5 text-zen-cyan" />
                            <span>Không tìm thấy số Serial?</span>
                        </div>
                        <p className="text-sm text-slate-600 leading-relaxed">
                            Bạn có thể xem mã Serial/IMEI trên tem vỏ hộp, mặt đáy laptop, thân linh kiện hoặc tra cứu bằng chính <strong>Số điện thoại</strong> đã dùng khi đặt mua đơn hàng.
                        </p>
                        <Link
                            href="/account"
                            className="inline-flex items-center gap-2 text-sm font-bold text-zen-cyan hover:underline"
                        >
                            <span>Kiểm tra lịch sử đơn hàng của tôi</span>
                        </Link>
                    </div>
                </div>
            </div>
        </ClientLayout>
    );
}
