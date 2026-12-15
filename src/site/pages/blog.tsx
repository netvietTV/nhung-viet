// Tin tức: danh sách (/tin-tuc, /tin-tuc/chuyen-muc/:slug, /tin-tuc/the/:tag, ?q=) và bài viết (/tin-tuc/:slug).
// Bài viết soạn ở /admin/bai-viet; nội dung HTML đã được server làm sạch (server/lib/html.js).

import { Icon } from '../../components/icon.tsx';
import { useLoad } from '../../hooks/use-load.ts';
import { navigate } from '../../lib/router.ts';
import { setSeo } from '../../lib/seo.ts';
import { fetchPost, fetchPostCategories, fetchPosts } from '../api.ts';
import type { PostCard, PostCategory } from '../api.ts';
import type { PageProps, PostDetailResponse, PostListResponse } from '../../types/index.ts';
import { Container, Empty, ErrorState, Loading, PageHero, cx } from '../components/ui.tsx';

export function postDate(post: PostCard): string {
  return post.publishedAt ? new Date(post.publishedAt * 1000).toLocaleDateString('vi-VN') : '';
}

export function PostTile({ post }: { post: PostCard }) {
  const href = '/tin-tuc/' + encodeURIComponent(post.slug);
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card transition hover:-translate-y-1 hover:shadow-lift">
      <a href={href} className="block aspect-[16/9] overflow-hidden bg-brand-100">
        {post.cover ? (
          <img src={post.cover} alt={post.coverAlt || post.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
        ) : (
          <span className="grid h-full place-items-center text-brand-400"><Icon name="newspaper" size={40} /></span>
        )}
      </a>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 text-xs text-stone-500">
          {post.categoryName ? <span className="font-semibold text-gold-600">{post.categoryName}</span> : null}
          {post.categoryName ? <span>·</span> : null}
          <span>{postDate(post)}</span>
        </div>
        <h3 className="mt-2 line-clamp-2 text-[17px] leading-snug font-bold">
          <a href={href} className="hover:text-brand-800">{post.title}</a>
        </h3>
        {post.excerpt ? <p className="mt-2 line-clamp-3 text-sm text-stone-600">{post.excerpt}</p> : null}
        <a href={href} className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-brand-800 hover:text-gold-600">
          Đọc tiếp <Icon name="arrow-right" size={15} />
        </a>
      </div>
    </article>
  );
}

export function BlogListPage({ params, query }: PageProps) {
  const page = Math.max(1, Number(query.page) || 1);
  const q = query.q || '';
  const { data, error, loading, reload } = useLoad<{ list: PostListResponse; categories: PostCategory[] }>(async () => {
    const [list, cats] = await Promise.all([
      fetchPosts({ page, pageSize: 9, category: params.category, tag: params.tag, q }),
      fetchPostCategories().catch(() => ({ categories: [] as PostCategory[] })),
    ]);
    return { list, categories: cats.categories || [] };
  }, [params.category, params.tag, q, page]);

  const category = data ? data.categories.find((c) => c.slug === params.category) : null;
  const title = category ? category.name : params.tag ? 'Thẻ: #' + params.tag : q ? 'Tìm “' + q + '”' : 'Tin tức & kiến thức';

  React.useEffect(() => {
    if (data) setSeo({ title: title + ' | Nhung Việt', description: category ? category.description : 'Tin tức, kiến thức về nhung nai, mật ong và hoạt động của Tam Nông – Nhung Việt.' });
  }, [data]);

  const [term, setTerm] = React.useState(q);
  const base = params.category ? '/tin-tuc/chuyen-muc/' + params.category : params.tag ? '/tin-tuc/the/' + params.tag : '/tin-tuc';

  return (
    <>
      <PageHero kicker="Tin tức" title={title} crumbs={category || params.tag || q ? [['Tin tức', '/tin-tuc'], [title]] : [['Tin tức']]} />
      <Container className="py-10">
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
            <a href="/tin-tuc" className={chip(!params.category && !params.tag)}>Tất cả</a>
            {(data ? data.categories : []).map((c) => (
              <a key={c.slug} href={'/tin-tuc/chuyen-muc/' + c.slug} className={chip(params.category === c.slug)}>{c.name}</a>
            ))}
          </div>
          <form
            role="search"
            className="flex w-full max-w-sm rounded-xl border border-line bg-white p-1"
            onSubmit={(event: any) => {
              event.preventDefault();
              navigate('/tin-tuc' + (term.trim() ? '?q=' + encodeURIComponent(term.trim()) : ''));
            }}
          >
            <input value={term} onChange={(e: any) => setTerm(e.target.value)} type="search" placeholder="Tìm bài viết…" aria-label="Tìm bài viết" className="min-w-0 flex-1 bg-transparent px-3 text-sm outline-none" />
            <button type="submit" aria-label="Tìm" className="grid h-9 w-10 place-items-center rounded-lg bg-brand-800 text-white"><Icon name="search" size={16} /></button>
          </form>
        </div>

        {loading && !data ? <Loading /> : error || !data ? <ErrorState message={error} onRetry={reload} /> : data.list.posts.length ? (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {data.list.posts.map((post) => <PostTile key={post.slug} post={post} />)}
            </div>
            {page > 1 || data.list.hasMore ? (
              <div className="mt-10 flex justify-center gap-3">
                {page > 1 ? <a className="btn btn-outline" href={base + '?' + new URLSearchParams({ ...(q ? { q } : {}), page: String(page - 1) })}>← Trang trước</a> : null}
                {data.list.hasMore ? <a className="btn btn-primary" href={base + '?' + new URLSearchParams({ ...(q ? { q } : {}), page: String(page + 1) })}>Trang sau →</a> : null}
              </div>
            ) : null}
          </>
        ) : (
          <Empty icon="newspaper" title="Chưa có bài viết" sub="Nhung Việt đang cập nhật nội dung. Quay lại sau nhé." />
        )}
      </Container>
    </>
  );
}

function chip(active: boolean): string {
  return cx('shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition', active ? 'border-brand-800 bg-brand-800 text-white' : 'border-line bg-white hover:border-brand-300');
}

export function BlogPostPage({ params }: PageProps) {
  const { data, error, loading, reload } = useLoad<PostDetailResponse>(() => fetchPost(params.slug || ''), [params.slug]);

  React.useEffect(() => {
    if (!data) return;
    const post = data.post;
    setSeo({ title: post.metaTitle || post.title, description: post.metaDescription || post.excerpt, image: post.ogImage || post.cover, type: 'article', path: '/tin-tuc/' + post.slug });
  }, [data]);

  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorState message={error || 'Không tìm thấy bài viết.'} onRetry={reload} />;
  const post = data.post;

  return (
    <>
      <PageHero
        kicker={post.categoryName || 'Tin tức'}
        title={post.title}
        sub={[postDate(post), post.readingMinutes ? post.readingMinutes + ' phút đọc' : '', post.authorName].filter(Boolean).join(' · ')}
        crumbs={[['Tin tức', '/tin-tuc'], ...(post.categoryName ? [[post.categoryName, '/tin-tuc/chuyen-muc/' + post.category] as [string, string]] : [])]}
      />
      <Container className="grid gap-10 py-10 lg:grid-cols-[1fr_300px]">
        <article className="min-w-0 rounded-3xl border border-line bg-white p-6 shadow-card sm:p-10">
          {post.cover ? <img src={post.cover} alt={post.coverAlt || post.title} className="mb-8 w-full rounded-2xl object-cover" /> : null}
          <div
            className="prose prose-stone max-w-none prose-headings:font-display prose-headings:text-brand-800 prose-a:text-brand-700 prose-img:rounded-xl"
            dangerouslySetInnerHTML={{ __html: post.body }}
          />
          {post.tags.length ? (
            <div className="mt-8 flex flex-wrap gap-2 border-t border-line pt-6">
              {post.tags.map((tag) => (
                <a key={tag} href={'/tin-tuc/the/' + encodeURIComponent(tag)} className="rounded-full bg-cream px-3 py-1 text-sm text-brand-800 hover:bg-brand-100">#{tag}</a>
              ))}
            </div>
          ) : null}
        </article>
        <aside className="grid content-start gap-5">
          {post.headings.length ? (
            <nav className="rounded-2xl border border-line bg-white p-5 shadow-card" aria-label="Mục lục">
              <h2 className="mb-3 font-display text-[15px] font-bold text-brand-800">Mục lục</h2>
              <ul className="grid gap-2 text-sm">
                {post.headings.map((h) => (
                  <li key={h.id} className={h.level === 3 ? 'pl-4' : ''}>
                    <a href={'#' + h.id} className="text-stone-600 hover:text-brand-800">{h.text}</a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
          <div className="rounded-2xl bg-brand-800 p-6 text-white">
            <h2 className="font-display text-xl font-bold">Cần tư vấn sản phẩm?</h2>
            <p className="mt-2 text-sm text-white/75">Gửi yêu cầu, Nhung Việt sẽ liên hệ lại sớm.</p>
            <a href="/yeu-cau-bao-gia" className="btn btn-gold mt-4 w-full">Yêu cầu báo giá</a>
          </div>
          {data.related.length ? (
            <div className="rounded-2xl border border-line bg-white p-5 shadow-card">
              <h2 className="mb-3 font-display text-[15px] font-bold text-brand-800">Bài liên quan</h2>
              <ul className="grid gap-3">
                {data.related.slice(0, 4).map((r) => (
                  <li key={r.slug}><a href={'/tin-tuc/' + r.slug} className="text-sm font-semibold hover:text-brand-800">{r.title}</a></li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>
      </Container>
    </>
  );
}
