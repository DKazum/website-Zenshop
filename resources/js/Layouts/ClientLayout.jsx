import { usePage } from '@inertiajs/react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import Footer from '@/Components/Client/Footer';
import Header from '@/Components/Client/Header';
import ZaloWidget from '@/Components/Client/ZaloWidget';

export default function ClientLayout({
    children,
    toastMessage = null,
    onClearToast,
    hideZalo = false,
}) {
    const { flash } = usePage().props;
    const [activeToast, setActiveToast] = useState(null);

    useEffect(() => {
        if (toastMessage) {
            setActiveToast({ type: 'success', text: toastMessage });
        }
    }, [toastMessage]);

    useEffect(() => {
        if (flash?.success) {
            setActiveToast({ type: 'success', text: flash.success });
        } else if (flash?.error) {
            setActiveToast({ type: 'error', text: flash.error });
        }
    }, [flash?.success, flash?.error]);

    useEffect(() => {
        if (!activeToast) {
            return;
        }
        const timer = setTimeout(() => {
            setActiveToast(null);
            onClearToast?.();
        }, 3200);
        return () => clearTimeout(timer);
    }, [activeToast]);

    return (
        <div className="min-h-screen flex flex-col bg-zen-surface font-sans text-slate-900">
            <Header />

            <main className="flex-1">{children}</main>

            <Footer />

            {!hideZalo && <ZaloWidget />}

            {/* Toast Notification */}
            {activeToast && (
                <div className="fixed top-20 right-5 z-50 max-w-sm">
                    <div
                        className={`flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium bg-white ${
                            activeToast.type === 'error'
                                ? 'border-red-200 text-red-700'
                                : 'border-emerald-200 text-zen-navy'
                        }`}
                    >
                        {activeToast.type === 'error' ? (
                            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                        ) : (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        )}
                        <span className="flex-1">{activeToast.text}</span>
                        <button
                            type="button"
                            onClick={() => {
                                setActiveToast(null);
                                onClearToast?.();
                            }}
                            className="text-slate-400 hover:text-slate-600"
                            aria-label="Đóng thông báo"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
