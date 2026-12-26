import { Head, Link } from '@inertiajs/react';
import { ArrowRight, Calendar, ChevronLeft, ChevronRight, Newspaper, User } from 'lucide-react';
import FallbackImage from '@/Components/Client/FallbackImage';
import ClientLayout from '@/Layouts/ClientLayout';

export default function BlogsIndex({ featuredBlog = null, blogs }) {
    const items = blogs?.data ?? [];
    const links = blogs?.links ?? [];

    return (
        <ClientLayout>
            <Head title="Tin tức công nghệ" />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
                {/* Breadcrumb & Tiêu đề */}
                <div className="space-y-1.5">
                    <nav className="text-xs sm:text-sm text-slate-500 flex items-center gap-2">
                        <Link href="/" className="hover:text-zen-cyan transition">
                            Trang chủ
                        </Link>
                        <span>/</span>
                        <span className="text-zen-navy font-medium">Tin tức công nghệ</span>
                    </nav>
                    <div className="flex items-center gap-2.5">
                        <Newspaper className="w-6 h-6 text-zen-cyan" />
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-zen-navy">
                            Tin tức công nghệ
                        </h1>
                    </div>
                    <p className="text-sm text-slate-600">
                        Đánh giá phần cứng, hướng dẫn build PC và tin tức công nghệ mới nhất từ Zenshop.
                    </p>
                </div>

                {/* Bài viết nổi bật đầu trang (bố cục 2 cột) */}
                {featuredBlog && (
                    <article className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
                        <Link
                            href={`/blogs/${featuredBlog.slug}`}
                            className="lg:col-span-7 block aspect-video lg:aspect-auto lg:min-h-[320px] bg-slate-100 overflow-hidden"
                        >
                            <FallbackImage
                                src={featuredBlog.thumbnail}
                                alt={featuredBlog.title}
                                className="w-full h-full object-cover hover:scale-105 transition duration-500"
                                fallbackClassName="w-full h-full min-h-[260px]"
                                fallbackLabel={featuredBlog.title}
                            />
                        </Link>

                        <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-5">
                            <div className="space-y-3">
                                <span className="inline-block px-3 py-1 rounded-full bg-cyan-50 border border-cyan-200 text-zen-cyan text-xs font-bold">
                                    Bài viết nổi bật
                                </span>

                                <Link
                                    href={`/blogs/${featuredBlog.slug}`}
                                    className="block text-xl sm:text-2xl font-extrabold text-zen-navy hover:text-zen-cyan transition leading-snug"
                                >
                                    {featuredBlog.title}
                                </Link>

                                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                                    <span className="inline-flex items-center gap-1.5">
                                        <User className="w-3.5 h-3.5 text-zen-cyan" />
                                        <span>{featuredBlog.author_name}</span>
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                        <Calendar className="w-3.5 h-3.5 text-zen-cyan" />
                                        <span>{featuredBlog.published_at}</span>
                                    </span>
                                </div>

                                <p className="text-sm text-slate-600 leading-relaxed">
                                    {featuredBlog.excerpt}
                                </p>
                            </div>

                            <div>
                                <Link
                                    href={`/blogs/${featuredBlog.slug}`}
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zen-cyan hover:bg-zen-cyan-hover text-white text-sm font-bold transition"
                                >
                                    <span>Đọc tiếp</span>
                                    <ArrowRight className="w-4 h-4" />
                                </Link>
                            </div>
                        </div>
                    </article>
                )}

                {/* Lưới 3 cột các bài viết mới nhất */}
                {items.length > 0 ? (
                    <section className="space-y-5">
                        <h2 className="text-lg font-extrabold text-zen-navy">
                            Bài viết mới nhất
                        </h2>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {items.map((post) => (
                                <article
                                    key={post.id}
                                    className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition"
                                >
                                    <Link
                                        href={`/blogs/${post.slug}`}
                                        className="block aspect-video bg-slate-100 overflow-hidden"
                                    >
                                        <FallbackImage
                                            src={post.thumbnail}
                                            alt={post.title}
                                            className="w-full h-full object-cover hover:scale-105 transition duration-300"
                                            fallbackClassName="w-full h-full"
                                            fallbackLabel={post.title}
                                        />
                                    </Link>

                                    <div className="p-5 flex flex-col flex-1 gap-3">
                                        <div className="flex items-center gap-3 text-xs text-slate-400">
                                            <span className="inline-flex items-center gap-1">
                                                <Calendar className="w-3.5 h-3.5 text-zen-cyan" />
                                                <span>{post.published_at}</span>
                                            </span>
                                            <span>•</span>
                                            <span className="truncate">{post.author_name}</span>
                                        </div>

                                        <Link
                                            href={`/blogs/${post.slug}`}
                                            className="text-base font-extrabold text-zen-navy hover:text-zen-cyan transition line-clamp-2"
                                        >
                                            {post.title}
                                        </Link>

                                        <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
                                            {post.excerpt}
                                        </p>

                                        <div className="mt-auto pt-2">
                                            <Link
                                                href={`/blogs/${post.slug}`}
                                                className="inline-flex items-center gap-1.5 text-xs font-bold text-zen-cyan hover:text-zen-cyan-hover"
                                            >
                                                <span>Đọc bài viết</span>
                                                <ArrowRight className="w-3.5 h-3.5" />
                                            </Link>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>

                        {blogs?.last_page > 1 && (
                            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
                                {links.map((link, idx) => {
                                    const isPrev = idx === 0;
                                    const isNext = idx === links.length - 1;
                                    const content = isPrev ? (
                                        <ChevronLeft className="w-4 h-4" />
                                    ) : isNext ? (
                                        <ChevronRight className="w-4 h-4" />
                                    ) : (
                                        link.label
                                    );

                                    if (!link.url) {
                                        return (
                                            <span
                                                key={`${idx}-${link.label}`}
                                                className="min-w-[36px] h-9 px-3 rounded-lg border border-slate-200 bg-white text-slate-300 text-xs font-semibold flex items-center justify-center"
                                            >
                                                {content}
                                            </span>
                                        );
                                    }

                                    return (
                                        <Link
                                            key={`${idx}-${link.label}`}
                                            href={link.url}
                                            className={`min-w-[36px] h-9 px-3 rounded-lg border text-xs font-semibold flex items-center justify-center transition ${
                                                link.active
                                                    ? 'bg-zen-cyan border-zen-cyan text-white shadow-sm'
                                                    : 'bg-white border-slate-200 text-slate-700 hover:border-zen-cyan hover:text-zen-cyan'
                                            }`}
                                        >
                                            {content}
                                        </Link>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                ) : (
                    !featuredBlog && (
                        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm text-slate-500">
                            Chưa có bài viết nào được xuất bản.
                        </div>
                    )
                )}
            </div>
        </ClientLayout>
    );
}
