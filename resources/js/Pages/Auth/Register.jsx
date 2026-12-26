import { Head, Link, useForm } from '@inertiajs/react';
import AuthPromoCard from '@/Components/Client/AuthPromoCard';
import PasswordField from '@/Components/Client/PasswordField';
import ClientLayout from '@/Layouts/ClientLayout';

export default function Register() {
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        phone: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();

        post('/register', {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <ClientLayout>
            <Head title="Đăng ký tài khoản" />

            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
                {/* Breadcrumb & Tiêu đề */}
                <div className="space-y-2">
                    <nav className="text-xs sm:text-sm text-slate-500 flex items-center gap-2">
                        <Link href="/" className="hover:text-zen-cyan transition">
                            Trang chủ
                        </Link>
                        <span>/</span>
                        <span className="text-zen-navy font-medium">Đăng ký</span>
                    </nav>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-zen-navy">
                        Đăng ký
                    </h1>
                    <p className="text-sm text-slate-600">
                        Tạo tài khoản Zenshop để mua sắm, lưu cấu hình PC và tra cứu bảo hành.
                    </p>
                </div>

                {/* Khối chính 2 cột */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                    <AuthPromoCard />

                    <div className="bg-white rounded-2xl border border-slate-200 p-8 lg:p-10 shadow-sm flex flex-col justify-center">
                        <h2 className="text-xl font-extrabold text-zen-navy mb-6">
                            Đăng ký tài khoản mới
                        </h2>

                        <form onSubmit={submit} className="space-y-4">
                            <div>
                                <label
                                    htmlFor="name"
                                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                                >
                                    Họ và tên
                                </label>
                                <input
                                    id="name"
                                    type="text"
                                    name="name"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="Nhập họ và tên"
                                    autoComplete="name"
                                    autoFocus
                                    required
                                    className="w-full rounded-lg border-slate-300 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                                {errors.name && (
                                    <p className="mt-1.5 text-xs text-red-600">{errors.name}</p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="phone"
                                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                                >
                                    Số điện thoại
                                </label>
                                <input
                                    id="phone"
                                    type="tel"
                                    name="phone"
                                    value={data.phone}
                                    onChange={(e) => setData('phone', e.target.value)}
                                    placeholder="Nhập số điện thoại (VD: 0901234567)"
                                    autoComplete="tel"
                                    required
                                    className="w-full rounded-lg border-slate-300 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                                {errors.phone && (
                                    <p className="mt-1.5 text-xs text-red-600">{errors.phone}</p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="email"
                                    className="block text-sm font-semibold text-slate-700 mb-1.5"
                                >
                                    Email
                                </label>
                                <input
                                    id="email"
                                    type="email"
                                    name="email"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    placeholder="Nhập địa chỉ email"
                                    autoComplete="email"
                                    required
                                    className="w-full rounded-lg border-slate-300 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                                {errors.email && (
                                    <p className="mt-1.5 text-xs text-red-600">{errors.email}</p>
                                )}
                            </div>

                            <PasswordField
                                id="password"
                                name="password"
                                label="Mật khẩu"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                placeholder="Tối thiểu 8 ký tự"
                                autoComplete="new-password"
                                required
                                error={errors.password}
                            />

                            <PasswordField
                                id="password_confirmation"
                                name="password_confirmation"
                                label="Xác nhận mật khẩu"
                                value={data.password_confirmation}
                                onChange={(e) =>
                                    setData('password_confirmation', e.target.value)
                                }
                                placeholder="Nhập lại mật khẩu"
                                autoComplete="new-password"
                                required
                                error={errors.password_confirmation}
                            />

                            <button
                                type="submit"
                                disabled={processing}
                                className="w-full bg-zen-cyan hover:bg-cyan-700 text-white font-semibold py-3 rounded-lg transition shadow-sm disabled:opacity-60 mt-2"
                            >
                                {processing ? 'Đang tạo tài khoản...' : 'Đăng ký'}
                            </button>
                        </form>

                        <div className="mt-6 pt-5 border-t border-slate-100 text-center">
                            <p className="text-sm text-slate-600">
                                Đã có tài khoản?{' '}
                                <Link
                                    href="/login"
                                    className="font-semibold text-zen-cyan hover:text-zen-cyan-hover transition"
                                >
                                    Đăng nhập ngay
                                </Link>
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </ClientLayout>
    );
}
