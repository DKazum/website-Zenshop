import { Head } from '@inertiajs/react';
import ProductForm from '@/Components/Admin/ProductForm';
import AdminLayout from '@/Layouts/AdminLayout';

export default function AdminProductsCreate({ categories = [], brands = [] }) {
    return (
        <AdminLayout
            title="Thêm sản phẩm"
            breadcrumb={['Sản phẩm', 'Thêm sản phẩm']}
        >
            <Head title="Thêm sản phẩm - Zenshop Admin" />

            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-extrabold text-zen-navy">
                        Thêm sản phẩm mới
                    </h1>
                    <p className="text-sm text-slate-500 mt-0.5">
                        Nhập thông tin sản phẩm, thông số kỹ thuật JSON động và các biến thể SKU.
                    </p>
                </div>

                <ProductForm categories={categories} brands={brands} isEdit={false} />
            </div>
        </AdminLayout>
    );
}
