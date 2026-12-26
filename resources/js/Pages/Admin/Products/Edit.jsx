import { Head } from '@inertiajs/react';
import ProductForm from '@/Components/Admin/ProductForm';
import AdminLayout from '@/Layouts/AdminLayout';

export default function AdminProductsEdit({
    product,
    categories = [],
    brands = [],
}) {
    return (
        <AdminLayout
            title={`Sửa: ${product.name}`}
            breadcrumb={['Sản phẩm', 'Chỉnh sửa']}
        >
            <Head title={`Sửa ${product.name} - Zenshop Admin`} />

            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-extrabold text-zen-navy">
                        Chỉnh sửa sản phẩm
                    </h1>
                    <p className="text-sm text-slate-500 mt-0.5">{product.name}</p>
                </div>

                <ProductForm
                    product={product}
                    categories={categories}
                    brands={brands}
                    isEdit={true}
                />
            </div>
        </AdminLayout>
    );
}
