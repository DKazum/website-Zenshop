import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, Calendar, User } from 'lucide-react';
import FallbackImage from '@/Components/Client/FallbackImage';
import ClientLayout from '@/Layouts/ClientLayout';

export default function BlogShow({ blog, relatedBlogs = [] }) {
    return (
        <ClientLayout>
            <Head title={blog.title} />

            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
                {/* Breadcrumb */}
                <nav className="text-xs sm:text-sm text-slate-500 flex flex-wrap items-center gap-2">
                    <Link href="/" className="hover:text-zen-cyan transition">
                        Trang chủ
                    </Link>
                    <span>/</span>
                    <Link href="/blogs" className="hover:text-zen-cyan transition">
                        Tin tức công nghệ
                    </Link>
                    <span>/</span>
                    <span className="text-zen-navy font-medium truncate">{blog.title}</span>
                </nav>

                {/* Bài viết chi tiết */}
                <article className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="p-6 sm:p-10 space-y-6">
                        <div className="space-y-3">
                            <h1 className="text-2xl sm:text-3xl font-extrabold text-zen-navy leading-snug">
                                {blog.title}
                            </h1>

                            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-slate-500">
                                <span className="inline-flex items-center gap-1.5">
                                    <User className="w-4 h-4 text-zen-cyan" />
                                    <span>Tác giả: {blog.author_name}</span>
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <Calendar className="w-4 h-4 text-zen-cyan" />
                                    <span>Xuất bản: {blog.published_at}</span>
                                </span>
                            </div>
                        </div>

                        {blog.thumbnail && (
                            <div className="rounded-2xl overflow-hidden bg-slate-100 border border-slate-100 aspect-video">
                                <FallbackImage
                                    src={blog.thumbnail}
                                    alt={blog.title}
                                    className="w-full h-full object-cover"
                                    fallbackClassName="w-full h-full"
                                    fallbackLabel={blog.title}
                                />
                            </div>
                        )}

                        <div
                            className="space-y-4 text-slate-700 text-sm sm:text-base leading-relaxed [&_p]:mb-4 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-zen-navy [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-zen-navy [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
                            dangerouslySetInnerHTML={{ __html: blog.content }}
                        />

                        <div className="pt-6 border-t border-slate-100">
                            <Link
                                href="/blogs"
                                className="inline-flex items-center gap-2 text-sm font-semibold text-zen-cyan hover:text-zen-cyan-hover"
                            >
                                <ArrowLeft className="w-4 h-4" />
                                <span>Quay lại danh sách tin tức</span>
                            </Link>
                        </div>
                    </div>
                </article>

                {/* Bài viết liên quan */}
                {relatedBlogs.length > 0 && (
                    <section className="space-y-4">
                        <h2 className="text-lg sm:text-xl font-extrabold text-zen-navy">
                            Bài viết liên quan
                        </h2>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                            {relatedBlogs.map((item) => (
                                <article
                                    key={item.id}
                                    className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition"
                                >
                                    <Link
                                        href={`/blogs/${item.slug}`}
                                        className="block aspect-video bg-slate-100 overflow-hidden"
                                    >
                                        <FallbackImage
                                            src={item.thumbnail}
                                            alt={item.title}
                                            className="w-full h-full object-cover"
                                            fallbackClassName="w-full h-full"
                                            fallbackLabel={item.title}
                                        />
                                    </Link>
                                    <div className="p-4 flex flex-col flex-1 gap-2">
                                        <span className="text-xs text-slate-400">
                                            {item.published_at}
                                        </span>
                                        <Link
                                            href={`/blogs/${item.slug}`}
                                            className="text-sm font-bold text-zen-navy hover:text-zen-cyan line-clamp-2"
                                        >
                                            {item.title}
                                        </Link>
                                        <Link
                                            href={`/blogs/${item.slug}`}
                                            className="mt-auto inline-flex items-center gap-1 text-xs font-bold text-zen-cyan hover:underline pt-1"
                                        >
                                            <span>Đọc tiếp</span>
                                            <ArrowRight className="w-3.5 h-3.5" />
                                        </Link>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </ClientLayout>
    );
}
