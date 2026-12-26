import { Head, Link, useForm, usePage } from '@inertiajs/react';
import AuthPromoCard from '@/Components/Client/AuthPromoCard';
import PasswordField from '@/Components/Client/PasswordField';
import ClientLayout from '@/Layouts/ClientLayout';

export default function Login({ status, canResetPassword }) {
    const { flash } = usePage().props;
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e) => {
        e.preventDefault();

        post('/login', {
            onFinish: () => reset('password'),
        });
    };

    return (
        <ClientLayout>
            <Head title="Đăng nhập" />

            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
                {/* Breadcrumb & Tiêu đề */}
                <div className="space-y-2">
                    <nav className="text-xs sm:text-sm text-slate-500 flex items-center gap-2">
                        <Link href="/" className="hover:text-zen-cyan transition">
                            Trang chủ
                        </Link>
                        <span>/</span>
                        <span className="text-zen-navy font-medium">Đăng nhập</span>
                    </nav>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-zen-navy">
                        Đăng nhập
                    </h1>
                    <p className="text-sm text-slate-600">
                        Chào mừng bạn quay lại Zenshop.
                    </p>
                </div>

                {/* Khối chính 2 cột */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                    <AuthPromoCard />

                    <div className="bg-white rounded-2xl border border-slate-200 p-8 lg:p-10 shadow-sm flex flex-col justify-center">
                        <h2 className="text-xl font-extrabold text-zen-navy mb-6">
                            Đăng nhập tài khoản
                        </h2>

                        {flash?.error && flash.error !== errors.email && (
                            <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm font-medium text-red-700">
                                {flash.error}
                            </div>
                        )}

                        {status && (
                            <div className="mb-4 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-700">
                                {status}
                            </div>
                        )}

                        <form onSubmit={submit} className="space-y-5">
                            <div>
                                <label
                                    htmlFor="email"
                                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                                >
                                    Email hoặc số điện thoại
                                </label>
                                <input
                                    id="email"
                                    type="text"
                                    name="email"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    placeholder="Nhập email hoặc số điện thoại"
                                    autoComplete="username"
                                    autoFocus
                                    required
                                    className="w-full rounded-lg border-slate-300 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                                {errors.email && (
                                    <p className="mt-1.5 text-xs text-red-600">
                                        {errors.email}
                                    </p>
                                )}
                            </div>

                            <PasswordField
                                id="password"
                                name="password"
                                label="Mật khẩu"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                placeholder="Nhập mật khẩu"
                                autoComplete="current-password"
                                required
                                error={errors.password}
                            />

                            <div className="flex items-center justify-between gap-2 text-sm">
                                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        name="remember"
                                        checked={data.remember}
                                        onChange={(e) =>
                                            setData('remember', e.target.checked)
                                        }
                                        className="rounded border-slate-300 text-zen-cyan focus:ring-zen-cyan"
                                    />
                                    <span className="text-slate-600">
                                        Ghi nhớ đăng nhập
                                    </span>
                                </label>

                                {canResetPassword && (
                                    <Link
                                        href="/forgot-password"
                                        className="font-medium text-zen-cyan hover:text-zen-cyan-hover transition"
                                    >
                                        Quên mật khẩu?
                                    </Link>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={processing}
                                className="w-full bg-zen-cyan hover:bg-cyan-700 text-white font-semibold py-3 rounded-lg transition shadow-sm disabled:opacity-60"
                            >
                                {processing ? 'Đang đăng nhập...' : 'Đăng nhập'}
                            </button>
                        </form>

                        <div className="mt-6 pt-5 border-t border-slate-100 space-y-3 text-center">
                            <p className="text-sm text-slate-600">
                                Chưa có tài khoản?{' '}
                                <Link
                                    href="/register"
                                    className="font-semibold text-zen-cyan hover:text-zen-cyan-hover transition"
                                >
                                    Đăng ký ngay
                                </Link>
                            </p>
                            <p className="text-xs text-slate-400">
                                Tài khoản nội bộ được chuyển thẳng vào phân hệ làm việc riêng theo đúng vai trò sau khi đăng nhập.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </ClientLayout>
    );
}
