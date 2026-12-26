import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, usePage } from '@inertiajs/react';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';

export default function Edit({ mustVerifyEmail, status }) {
    const { auth } = usePage().props;
    const user = auth?.user ?? {};
    const isRestrictedStaff = ['sales', 'warehouse'].includes(user.role);

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800">
                    Thông tin tài khoản
                </h2>
            }
        >
            <Head title="Thông tin tài khoản" />

            <div className="py-12">
                <div className="mx-auto max-w-7xl space-y-6 sm:px-6 lg:px-8">
                    {isRestrictedStaff ? (
                        <div className="bg-white p-6 shadow sm:rounded-lg space-y-4">
                            <p className="text-sm font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
                                Tài khoản nhân viên do Quản trị viên quản lý, không thể tự chỉnh sửa.
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                                <div>
                                    <span className="block font-semibold text-slate-700 mb-1">Họ và tên</span>
                                    <input
                                        type="text"
                                        value={user.name ?? ''}
                                        readOnly
                                        disabled
                                        className="w-full rounded-lg bg-slate-100 border-slate-200 text-slate-600"
                                    />
                                </div>
                                <div>
                                    <span className="block font-semibold text-slate-700 mb-1">Email</span>
                                    <input
                                        type="email"
                                        value={user.email ?? ''}
                                        readOnly
                                        disabled
                                        className="w-full rounded-lg bg-slate-100 border-slate-200 text-slate-600"
                                    />
                                </div>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="bg-white p-4 shadow sm:rounded-lg sm:p-8">
                                <UpdateProfileInformationForm
                                    mustVerifyEmail={mustVerifyEmail}
                                    status={status}
                                    className="max-w-xl"
                                />
                            </div>

                            <div className="bg-white p-4 shadow sm:rounded-lg sm:p-8">
                                <UpdatePasswordForm className="max-w-xl" />
                            </div>

                            <div className="bg-white p-4 shadow sm:rounded-lg sm:p-8">
                                <DeleteUserForm className="max-w-xl" />
                            </div>
                        </>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
