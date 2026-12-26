import { Link, useForm } from '@inertiajs/react';
import { ArrowLeft, ImagePlus, Plus, Save, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import FallbackImage from '@/Components/Client/FallbackImage';

const EMPTY_VARIANT = {
    id: null,
    sku: '',
    variant_name: '',
    price: '',
    sale_price: '',
    stock_quantity: 0,
};

export default function ProductForm({
    product = null,
    categories = [],
    brands = [],
    isEdit = false,
}) {
    const [previewUrl, setPreviewUrl] = useState(product?.thumbnail ?? '');

    const { data, setData, post, processing, errors } = useForm({
        _method: isEdit ? 'put' : undefined,
        name: product?.name ?? '',
        category_id: product?.category_id ?? (categories[0]?.id ?? ''),
        brand_id: product?.brand_id ?? (brands[0]?.id ?? ''),
        warranty_months: product?.warranty_months ?? 24,
        description: product?.description ?? '',
        is_active: product?.is_active ?? true,
        thumbnail_url: product?.thumbnail ?? '',
        thumbnail_file: null,
        specifications: product?.specifications ?? {},
        variants:
            product?.variants?.length > 0
                ? product.variants
                : [{ ...EMPTY_VARIANT }],
    });

    const selectedCategory = useMemo(
        () =>
            categories.find((c) => Number(c.id) === Number(data.category_id)) ??
            null,
        [categories, data.category_id],
    );

    const schemaFields = Array.isArray(selectedCategory?.attribute_schema)
        ? selectedCategory.attribute_schema
        : [];

    const handleCategoryChange = (nextCategoryId) => {
        setData((prev) => ({
            ...prev,
            category_id: nextCategoryId,
            specifications: isEdit ? prev.specifications : {},
        }));
    };

    const handleSpecChange = (key, value) => {
        setData('specifications', {
            ...(data.specifications ?? {}),
            [key]: value,
        });
    };

    const handleVariantChange = (index, field, value) => {
        const updated = [...data.variants];
        updated[index] = {
            ...updated[index],
            [field]: value,
        };
        setData('variants', updated);
    };

    const handleAddVariant = () => {
        setData('variants', [...data.variants, { ...EMPTY_VARIANT }]);
    };

    const handleRemoveVariant = (index) => {
        if (data.variants.length <= 1) {
            return;
        }
        setData(
            'variants',
            data.variants.filter((_, idx) => idx !== index),
        );
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0] ?? null;
        setData('thumbnail_file', file);
        if (file) {
            setPreviewUrl(URL.createObjectURL(file));
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const url = isEdit
            ? `/admin/products/${product.id}`
            : '/admin/products';

        post(url, {
            forceFormData: true,
        });
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Thông tin chung */}
            <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h2 className="text-base font-extrabold text-zen-navy">
                        Thông tin chung
                    </h2>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-zen-navy cursor-pointer select-none">
                        <input
                            type="checkbox"
                            checked={Boolean(data.is_active)}
                            onChange={(e) => setData('is_active', e.target.checked)}
                            className="rounded border-slate-300 text-zen-cyan focus:ring-zen-cyan"
                        />
                        <span>Mở bán sản phẩm</span>
                    </label>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-8 space-y-4">
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1">
                                Tên sản phẩm *
                            </label>
                            <input
                                type="text"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="VD: Intel Core i5-14400F..."
                                required
                                className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                            />
                            {errors.name && (
                                <p className="mt-1 text-xs text-red-600">{errors.name}</p>
                            )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-1">
                                    Danh mục *
                                </label>
                                <select
                                    value={data.category_id}
                                    onChange={(e) => handleCategoryChange(e.target.value)}
                                    required
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                >
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>
                                            {cat.name}
                                        </option>
                                    ))}
                                </select>
                                {errors.category_id && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.category_id}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-1">
                                    Thương hiệu *
                                </label>
                                <select
                                    value={data.brand_id}
                                    onChange={(e) => setData('brand_id', e.target.value)}
                                    required
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                >
                                    {brands.map((brand) => (
                                        <option key={brand.id} value={brand.id}>
                                            {brand.name}
                                        </option>
                                    ))}
                                </select>
                                {errors.brand_id && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.brand_id}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-1">
                                    Bảo hành (tháng) *
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    max="120"
                                    value={data.warranty_months}
                                    onChange={(e) =>
                                        setData('warranty_months', e.target.value)
                                    }
                                    required
                                    className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                                {errors.warranty_months && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.warranty_months}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-1">
                                Mô tả chi tiết
                            </label>
                            <textarea
                                rows="4"
                                value={data.description}
                                onChange={(e) => setData('description', e.target.value)}
                                placeholder="Mô tả đặc điểm nổi bật của sản phẩm..."
                                className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                            />
                        </div>
                    </div>

                    {/* Ảnh đại diện */}
                    <div className="lg:col-span-4 space-y-3">
                        <label className="block text-sm font-semibold text-slate-700">
                            Ảnh đại diện
                        </label>
                        <div className="aspect-square max-h-56 w-full rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden p-3 flex items-center justify-center">
                            <FallbackImage
                                src={previewUrl || data.thumbnail_url}
                                alt={data.name || 'Preview'}
                                className="w-full h-full object-contain"
                                fallbackClassName="w-full h-full rounded-xl"
                                fallbackLabel="Xem trước ảnh"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                                Nhập URL ảnh
                            </label>
                            <input
                                type="text"
                                value={data.thumbnail_url}
                                onChange={(e) => {
                                    setData('thumbnail_url', e.target.value);
                                    if (!data.thumbnail_file) {
                                        setPreviewUrl(e.target.value);
                                    }
                                }}
                                placeholder="https://..."
                                className="w-full rounded-xl border-slate-200 bg-slate-50 text-xs py-2 focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                            />
                        </div>

                        <div>
                            <label className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-xl border border-dashed border-zen-cyan text-zen-cyan hover:bg-cyan-50 text-xs font-bold cursor-pointer transition">
                                <ImagePlus className="w-4 h-4" />
                                <span>
                                    {data.thumbnail_file
                                        ? data.thumbnail_file.name
                                        : 'Hoặc upload file ảnh'}
                                </span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleFileChange}
                                    className="hidden"
                                />
                            </label>
                            {errors.thumbnail_file && (
                                <p className="mt-1 text-xs text-red-600">
                                    {errors.thumbnail_file}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* Khối Thông số kỹ thuật động (categories.attribute_schema) */}
            <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                <div className="pb-3 border-b border-slate-100">
                    <h2 className="text-base font-extrabold text-zen-navy">
                        Thông số kỹ thuật động ({selectedCategory?.name ?? 'Danh mục'})
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Sinh tự động theo attribute_schema của danh mục, lưu dạng JSON vào products.specifications.
                    </p>
                </div>

                {schemaFields.length === 0 ? (
                    <p className="text-sm text-slate-500">
                        Danh mục này chưa cấu hình attribute_schema.
                    </p>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {schemaFields.map((field) => {
                            const val = data.specifications?.[field.key] ?? '';
                            const hasOptions =
                                Array.isArray(field.options) && field.options.length > 0;

                            return (
                                <div key={field.key}>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">
                                        {field.label ?? field.key}{' '}
                                        <span className="font-normal text-slate-400">
                                            ({field.key})
                                        </span>
                                    </label>
                                    {hasOptions ? (
                                        <select
                                            value={val}
                                            onChange={(e) =>
                                                handleSpecChange(field.key, e.target.value)
                                            }
                                            className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                        >
                                            <option value="">-- Chọn {field.label} --</option>
                                            {field.options.map((opt) => (
                                                <option key={opt} value={opt}>
                                                    {opt}
                                                </option>
                                            ))}
                                        </select>
                                    ) : (
                                        <input
                                            type={field.type === 'number' ? 'number' : 'text'}
                                            value={val}
                                            onChange={(e) =>
                                                handleSpecChange(field.key, e.target.value)
                                            }
                                            placeholder={`Nhập ${field.label ?? field.key}...`}
                                            className="w-full rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white focus:border-zen-cyan focus:ring-zen-cyan"
                                        />
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* Khối Biến thể SKU */}
            <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                        <h2 className="text-base font-extrabold text-zen-navy">
                            Biến thể sản phẩm (SKU)
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Mỗi sản phẩm cần ít nhất 1 biến thể có mã SKU duy nhất.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={handleAddVariant}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-zen-navy hover:bg-zen-navy-light text-white text-xs font-bold transition"
                    >
                        <Plus className="w-4 h-4 text-zen-cyan" />
                        <span>Thêm biến thể</span>
                    </button>
                </div>

                {errors.variants && (
                    <p className="text-xs font-semibold text-red-600">{errors.variants}</p>
                )}

                <div className="space-y-3">
                    {data.variants.map((variant, idx) => (
                        <div
                            key={variant.id ?? `new-${idx}`}
                            className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 grid grid-cols-1 sm:grid-cols-12 gap-3 items-start"
                        >
                            <div className="sm:col-span-3">
                                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                    Mã SKU *
                                </label>
                                <input
                                    type="text"
                                    value={variant.sku}
                                    onChange={(e) =>
                                        handleVariantChange(idx, 'sku', e.target.value)
                                    }
                                    placeholder="ZEN-..."
                                    required
                                    className="w-full rounded-lg border-slate-200 bg-white text-xs py-2 focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                                {errors[`variants.${idx}.sku`] && (
                                    <p className="mt-1 text-[11px] text-red-600">
                                        {errors[`variants.${idx}.sku`]}
                                    </p>
                                )}
                            </div>

                            <div className="sm:col-span-3">
                                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                    Tên phiên bản *
                                </label>
                                <input
                                    type="text"
                                    value={variant.variant_name}
                                    onChange={(e) =>
                                        handleVariantChange(idx, 'variant_name', e.target.value)
                                    }
                                    placeholder="VD: 16GB / 512GB SSD"
                                    required
                                    className="w-full rounded-lg border-slate-200 bg-white text-xs py-2 focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                            </div>

                            <div className="sm:col-span-2">
                                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                    Giá gốc (đ) *
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={variant.price}
                                    onChange={(e) =>
                                        handleVariantChange(idx, 'price', e.target.value)
                                    }
                                    required
                                    className="w-full rounded-lg border-slate-200 bg-white text-xs py-2 focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                            </div>

                            <div className="sm:col-span-2">
                                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                    Giá KM (đ)
                                </label>
                                <input
                                    type="number"
                                    min="0"
                                    value={variant.sale_price ?? ''}
                                    onChange={(e) =>
                                        handleVariantChange(idx, 'sale_price', e.target.value)
                                    }
                                    placeholder="Bỏ trống nếu không KM"
                                    className="w-full rounded-lg border-slate-200 bg-white text-xs py-2 focus:border-zen-cyan focus:ring-zen-cyan"
                                />
                                {errors[`variants.${idx}.sale_price`] && (
                                    <p className="mt-1 text-[11px] text-red-600">
                                        {errors[`variants.${idx}.sale_price`]}
                                    </p>
                                )}
                            </div>

                            <div className="sm:col-span-2 flex items-end gap-2">
                                <div className="flex-1">
                                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                        Tồn kho *
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={variant.stock_quantity}
                                        onChange={(e) =>
                                            handleVariantChange(
                                                idx,
                                                'stock_quantity',
                                                e.target.value,
                                            )
                                        }
                                        required
                                        className="w-full rounded-lg border-slate-200 bg-white text-xs py-2 focus:border-zen-cyan focus:ring-zen-cyan"
                                    />
                                </div>
                                <button
                                    type="button"
                                    disabled={data.variants.length <= 1}
                                    onClick={() => handleRemoveVariant(idx)}
                                    aria-label="Xóa biến thể"
                                    className="p-2 rounded-lg border border-red-100 text-red-500 hover:bg-red-50 disabled:opacity-30 transition"
                                >
                                    <Trash2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Footer Actions */}
            <div className="flex items-center justify-between gap-4">
                <Link
                    href="/admin/products"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Quay lại</span>
                </Link>

                <button
                    type="submit"
                    disabled={processing}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-bold shadow-sm transition disabled:opacity-60"
                >
                    <Save className="w-4 h-4" />
                    <span>
                        {processing
                            ? 'Đang lưu...'
                            : isEdit
                            ? 'Cập nhật sản phẩm'
                            : 'Lưu sản phẩm'}
                    </span>
                </button>
            </div>
        </form>
    );
}
