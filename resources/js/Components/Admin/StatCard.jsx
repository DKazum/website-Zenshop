export default function StatCard({
    title,
    value,
    subtitle = '',
    icon: Icon,
    accentClass = 'bg-cyan-50 text-zen-cyan',
}) {
    return (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {title}
                </p>
                <p className="text-2xl font-extrabold text-zen-navy truncate">
                    {value}
                </p>
                {subtitle && (
                    <p className="text-xs text-slate-500 truncate">{subtitle}</p>
                )}
            </div>
            {Icon && (
                <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${accentClass}`}
                >
                    <Icon className="w-5 h-5" />
                </div>
            )}
        </div>
    );
}
