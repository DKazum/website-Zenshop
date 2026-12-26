import { Link } from '@inertiajs/react';
import { ChevronRight, Cpu, Laptop, Monitor, Sparkles } from 'lucide-react';

const LAPTOP_LINKS = [
    { label: 'Tất cả Laptop Gaming', href: '/products?category=laptop' },
    { label: 'Laptop ASUS TUF / ROG', href: '/products?category=laptop&brand=asus' },
    { label: 'Laptop Lenovo LOQ / Legion', href: '/products?category=laptop&brand=lenovo' },
    { label: 'Laptop Acer Nitro / Predator', href: '/products?category=laptop&brand=acer' },
    { label: 'Laptop MSI Katana / Cyborg', href: '/products?category=laptop&brand=msi' },
];

const PERIPHERAL_LINKS = [
    { label: 'Màn hình Gaming 144Hz+', href: '/products?q=M%C3%A0n+h%C3%ACnh' },
    { label: 'Bàn phím cơ Custom', href: '/products?q=B%C3%A0n+ph%C3%ADm' },
    { label: 'Chuột Gaming Không dây', href: '/products?q=Chu%E1%BB%99t' },
    { label: 'Tai nghe & Loa Gaming', href: '/products?q=Tai+nghe' },
    { label: 'Tản nhiệt & Vỏ Case', href: '/products?q=Case' },
];

export default function MegaMenu({ categories = [], brands = [], onClose }) {
    const pcParts = categories.filter((c) => c.slug !== 'laptop');

    return (
        <div className="absolute left-0 top-full mt-2 w-[820px] max-w-[calc(100vw-2rem)] z-50">
            <div className="grid grid-cols-4 gap-8 p-6 bg-white rounded-2xl shadow-xl border border-slate-200">
                {/* Cột 1: Laptop */}
                <div className="min-w-0">
                    <div className="flex items-center gap-2 text-zen-navy font-bold text-sm pb-2.5 mb-3 border-b border-slate-100">
                        <Laptop className="w-4 h-4 text-zen-cyan shrink-0" />
                        <span>Laptop</span>
                    </div>
                    <ul className="space-y-2.5 text-sm">
                        {LAPTOP_LINKS.map((item) => (
                            <li key={item.label}>
                                <Link
                                    href={item.href}
                                    onClick={onClose}
                                    className="flex items-center justify-between gap-2 text-slate-600 hover:text-zen-cyan transition leading-snug"
                                >
                                    <span>{item.label}</span>
                                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Cột 2: Linh kiện PC */}
                <div className="min-w-0">
                    <div className="flex items-center gap-2 text-zen-navy font-bold text-sm pb-2.5 mb-3 border-b border-slate-100">
                        <Cpu className="w-4 h-4 text-zen-cyan shrink-0" />
                        <span>Linh kiện PC</span>
                    </div>
                    <ul className="space-y-2.5 text-sm">
                        {pcParts.map((cat) => (
                            <li key={cat.id}>
                                <Link
                                    href={`/products?category=${cat.slug}`}
                                    onClick={onClose}
                                    className="flex items-center justify-between gap-2 text-slate-600 hover:text-zen-cyan transition leading-snug"
                                >
                                    <span>{cat.name}</span>
                                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                                </Link>
                            </li>
                        ))}
                        <li className="pt-1">
                            <Link
                                href="/pc-builder"
                                onClick={onClose}
                                className="inline-flex items-center gap-1.5 text-xs font-bold text-zen-cyan hover:text-zen-cyan-hover transition"
                            >
                                <span>Tự xây dựng cấu hình PC</span>
                                <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                            </Link>
                        </li>
                    </ul>
                </div>

                {/* Cột 3: Thiết bị ngoại vi */}
                <div className="min-w-0">
                    <div className="flex items-center gap-2 text-zen-navy font-bold text-sm pb-2.5 mb-3 border-b border-slate-100">
                        <Monitor className="w-4 h-4 text-zen-cyan shrink-0" />
                        <span>Thiết bị ngoại vi</span>
                    </div>
                    <ul className="space-y-2.5 text-sm">
                        {PERIPHERAL_LINKS.map((item) => (
                            <li key={item.label}>
                                <Link
                                    href={item.href}
                                    onClick={onClose}
                                    className="flex items-center justify-between gap-2 text-slate-600 hover:text-zen-cyan transition leading-snug"
                                >
                                    <span>{item.label}</span>
                                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Cột 4: Thương hiệu nổi bật */}
                <div className="min-w-0">
                    <div className="flex items-center gap-2 text-zen-navy font-bold text-sm pb-2.5 mb-3 border-b border-slate-100">
                        <Sparkles className="w-4 h-4 text-zen-cyan shrink-0" />
                        <span>Thương hiệu nổi bật</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {brands.map((brand) => (
                            <Link
                                key={brand.id}
                                href={`/products?brand=${brand.slug}`}
                                onClick={onClose}
                                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:border-zen-cyan hover:text-zen-cyan hover:bg-cyan-50/50 transition whitespace-nowrap"
                            >
                                {brand.name}
                            </Link>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
