const BENEFITS = [
    { num: '01', text: 'Theo dõi tiến độ đơn hàng' },
    { num: '02', text: 'Lưu lịch sử mua sắm' },
    { num: '03', text: 'Tra cứu bảo hành bằng Serial' },
];

export default function AuthPromoCard() {
    return (
        <div className="bg-zen-navy text-white rounded-2xl p-8 lg:p-10 flex flex-col justify-between gap-8 shadow-sm">
            <div className="space-y-6">
                <div className="space-y-3">
                    <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight tracking-tight">
                        Công nghệ tốt.
                        <br />
                        Trải nghiệm an tâm.
                    </h2>
                    <p className="text-sm sm:text-base text-slate-300">
                        Một tài khoản cho mọi trải nghiệm mua sắm.
                    </p>
                </div>

                <ul className="space-y-4 pt-2 border-t border-white/10">
                    {BENEFITS.map((item) => (
                        <li key={item.num} className="flex items-center gap-4">
                            <span className="text-sm font-extrabold text-zen-cyan tracking-wider w-7 shrink-0">
                                {item.num}
                            </span>
                            <span className="text-sm sm:text-base font-medium text-slate-100">
                                {item.text}
                            </span>
                        </li>
                    ))}
                </ul>
            </div>

            <div className="pt-4">
                <span className="text-zen-cyan font-bold text-2xl tracking-tight">
                    zenshop
                </span>
            </div>
        </div>
    );
}
