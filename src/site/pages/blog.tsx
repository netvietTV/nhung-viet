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

const fmtLong = (post: PostCard) =>
  post.publishedAt ? new Date(post.publishedAt * 1000).toLocaleDateString('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

function postHref(post: PostCard) { return '/tin-tuc/' + encodeURIComponent(post.slug); }

function Meta({ post, light = false }: { post: PostCard; light?: boolean }) {
  return (
    <div className={cx('flex flex-wrap items-center gap-x-3 gap-y-1 text-xs', light ? 'text-white/75' : 'text-stone-500')}>
      {post.categoryName ? <span className={cx('rounded-full px-2.5 py-0.5 font-semibold', light ? 'bg-gold-400 text-brand-950' : 'bg-gold-100 text-gold-800')}>{post.categoryName}</span> : null}
      <span className="inline-flex items-center gap-1"><Icon name="calendar" size={13} />{postDate(post)}</span>
      {post.readingMinutes ? <span className="inline-flex items-center gap-1"><Icon name="clock" size={13} />{post.readingMinutes} phút đọc</span> : null}
    </div>
  );
}

/** Bài nổi bật: ảnh lớn, chữ đè lên ảnh. */
function FeaturedPost({ post }: { post: PostCard }) {
  return (
    <article className="group relative isolate flex min-h-[360px] overflow-hidden rounded-3xl bg-brand-900 shadow-lift sm:min-h-[440px]">
      {post.cover ? <img src={post.cover} alt={post.coverAlt || post.title} className="absolute inset-0 -z-10 h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]" /> : null}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-950 via-brand-950/60 to-transparent" />
      <div className="mt-auto p-6 text-white sm:p-8">
        <span className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-gold-300"><Icon name="sparkles" size={14} /> Bài nổi bật</span>
        <Meta post={post} light />
        <h2 className="mt-3 max-w-2xl font-display text-2xl leading-tight font-bold sm:text-[32px]">
          <a href={postHref(post)} className="after:absolute after:inset-0">{post.title}</a>
        </h2>
        {post.excerpt ? <p className="mt-3 line-clamp-2 max-w-2xl text-[15px] text-white/80">{post.excerpt}</p> : null}
        <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-gold-300">Đọc bài viết <Icon name="arrow-right" size={15} /></span>
      </div>
    </article>
  );
}

/** Thẻ ngang gọn: ảnh nhỏ bên trái. */
function CompactPost({ post }: { post: PostCard }) {
  return (
    <article className="group relative flex gap-4 rounded-2xl border border-line bg-white p-3 shadow-card transition hover:shadow-lift">
      <span className="block h-24 w-28 shrink-0 overflow-hidden rounded-xl bg-brand-100 sm:w-32">
        {post.cover ? <img src={post.cover} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : null}
      </span>
      <div className="min-w-0 py-1">
        <Meta post={post} />
        <h3 className="mt-2 line-clamp-2 text-[15px] leading-snug font-bold text-ink group-hover:text-brand-800">
          <a href={postHref(post)} className="after:absolute after:inset-0">{post.title}</a>
        </h3>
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
  const filtered = !!(category || params.tag || q);
  const title = category ? category.name : params.tag ? 'Thẻ: #' + params.tag : q ? 'Kết quả cho “' + q + '”' : 'Tin tức & kiến thức';
  const sub = category ? category.description : filtered ? '' : 'Kiến thức về nhung nai, mật ong, đông trùng hạ thảo và hoạt động của Tam Nông – Nhung Việt.';

  React.useEffect(() => {
    if (data) setSeo({ title: title + ' | Nhung Việt', description: sub || 'Tin tức, kiến thức về nhung nai, mật ong và hoạt động của Tam Nông – Nhung Việt.' });
  }, [data]);

  const [term, setTerm] = React.useState(q);
  React.useEffect(() => setTerm(q), [q]);
  const base = params.category ? '/tin-tuc/chuyen-muc/' + params.category : params.tag ? '/tin-tuc/the/' + params.tag : '/tin-tuc';
  const posts = data ? data.list.posts : [];
  const magazine = !filtered && page === 1 && posts.length >= 3;
  const featured = magazine ? posts[0] : null;
  const side = magazine ? posts.slice(1, 4) : [];
  const rest = magazine ? posts.slice(4) : posts;

  return (
    <>
      {/* ---------- Đầu trang */}
      <section className="relative overflow-hidden border-b border-line bg-cream-200/60">
        <div className="absolute inset-0 bg-[radial-gradient(520px_240px_at_95%_0%,rgba(200,164,106,0.25),transparent_70%)]" />
        <Container className="relative py-10 sm:py-12">
          <nav aria-label="Đường dẫn" className="mb-5 flex flex-wrap items-center gap-1.5 text-[12.5px] text-stone-500">
            <a href="/" className="hover:text-brand-800">Trang chủ</a>
            <Icon name="chevron-right" size={13} />
            {filtered ? <><a href="/tin-tuc" className="hover:text-brand-800">Tin tức</a><Icon name="chevron-right" size={13} /><span className="text-ink">{title}</span></> : <span className="text-ink">Tin tức</span>}
          </nav>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <span className="kicker">Góc chia sẻ Nhung Việt</span>
              <h1 className="mt-2 font-display text-[30px] leading-tight font-bold text-brand-800 sm:text-[40px]">{title}</h1>
              {sub ? <p className="mt-3 text-[15.5px] text-stone-600">{sub}</p> : null}
            </div>
            <form
              role="search"
              className="flex w-full items-center rounded-2xl border border-line bg-white p-1.5 shadow-card lg:max-w-sm"
              onSubmit={(event: any) => {
                event.preventDefault();
                navigate('/tin-tuc' + (term.trim() ? '?q=' + encodeURIComponent(term.trim()) : ''));
              }}
            >
              <Icon name="search" size={18} className="ml-3 shrink-0 text-stone-400" />
              <input value={term} onChange={(e: any) => setTerm(e.target.value)} type="search" placeholder="Tìm bài viết…" aria-label="Tìm bài viết" className="min-w-0 flex-1 bg-transparent px-3 py-2 text-[15px] outline-none" />
              <button type="submit" className="btn btn-primary !px-4 !py-2">Tìm</button>
            </form>
          </div>
          <div className="no-scrollbar -mx-4 mt-7 flex gap-2 overflow-x-auto px-4">
            <a href="/tin-tuc" className={chip(!params.category && !params.tag && !q)}><Icon name="layout-grid" size={15} /> Tất cả</a>
            {(data ? data.categories : []).map((c) => (
              <a key={c.slug} href={'/tin-tuc/chuyen-muc/' + c.slug} className={chip(params.category === c.slug)}>
                <Icon name={c.slug === 'kien-thuc' ? 'book-open' : 'megaphone'} size={15} /> {c.name}
              </a>
            ))}
          </div>
        </Container>
      </section>

      <Container className="py-10">
        {loading && !data ? <Loading /> : error || !data ? <ErrorState message={error} onRetry={reload} /> : posts.length ? (
          <>
            {featured ? (
              <div className="mb-12 grid gap-5 lg:grid-cols-[1.45fr_1fr]">
                <FeaturedPost post={featured} />
                <div className="grid content-start gap-4">
                  <h2 className="flex items-center gap-2 font-display text-lg font-bold text-brand-800"><span className="h-5 w-1 rounded-full bg-gold-500" /> Mới cập nhật</h2>
                  {side.map((post) => <CompactPost key={post.slug} post={post} />)}
                </div>
              </div>
            ) : null}

            {rest.length ? (
              <>
                {featured ? <h2 className="mb-5 flex items-center gap-2 font-display text-xl font-bold text-brand-800"><span className="h-5 w-1 rounded-full bg-gold-500" /> Tất cả bài viết</h2> : null}
                {filtered ? <p className="mb-5 text-sm text-stone-500">{data.list.total} bài viết</p> : null}
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {rest.map((post) => <PostTile key={post.slug} post={post} />)}
                </div>
              </>
            ) : null}

            {page > 1 || data.list.hasMore ? (
              <div className="mt-10 flex justify-center gap-3">
                {page > 1 ? <a className="btn btn-outline" href={base + '?' + new URLSearchParams({ ...(q ? { q } : {}), page: String(page - 1) })}><Icon name="arrow-left" size={16} /> Trang trước</a> : null}
                <span className="grid place-items-center px-3 text-sm text-stone-500">Trang {page}</span>
                {data.list.hasMore ? <a className="btn btn-primary" href={base + '?' + new URLSearchParams({ ...(q ? { q } : {}), page: String(page + 1) })}>Trang sau <Icon name="arrow-right" size={16} /></a> : null}
              </div>
            ) : null}
          </>
        ) : (
          <Empty icon="newspaper" title={filtered ? 'Không tìm thấy bài viết phù hợp' : 'Chưa có bài viết'} sub={filtered ? 'Thử từ khoá khác hoặc xem tất cả bài viết.' : 'Nhung Việt đang cập nhật nội dung. Quay lại sau nhé.'} />
        )}

        <ProductCta />
      </Container>
    </>
  );
}

function chip(active: boolean): string {
  return cx('inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition', active ? 'border-brand-800 bg-brand-800 text-white shadow-card' : 'border-line bg-white text-stone-700 hover:border-brand-300 hover:text-brand-800');
}

/** Khối giới thiệu sản phẩm cuối trang tin tức / bài viết. */
function ProductCta({ compact = false }: { compact?: boolean }) {
  if (compact) {
    return (
      <a href="/san-pham/nhung-nai-mat-ong-hop-6-lo" className="group block overflow-hidden rounded-2xl bg-brand-800 text-white shadow-card">
        <img src="/images/nv/hop-6-lo.jpg" alt="Hộp 6 lọ Nhung nai Mật ong Đông trùng hạ thảo" loading="lazy" className="aspect-[4/3] w-full bg-white object-contain p-4" />
        <div className="p-5">
          <small className="text-xs font-bold text-gold-300">Sản phẩm Nhung Việt</small>
          <h2 className="mt-1 font-display text-lg leading-snug font-bold">Nhung nai Mật ong Đông trùng hạ thảo</h2>
          <span className="btn btn-gold mt-4 w-full">Xem sản phẩm <Icon name="arrow-right" size={15} /></span>
        </div>
      </a>
    );
  }
  return (
    <section className="mt-16 grid items-center gap-6 overflow-hidden rounded-3xl bg-brand-800 text-white sm:grid-cols-[1fr_auto] lg:grid-cols-[260px_1fr_auto]">
      <img src="/images/nv/hop-6-lo.jpg" alt="Hộp quà Nhung nai Mật ong" loading="lazy" className="hidden h-full max-h-56 w-full bg-white object-contain p-4 lg:block" />
      <div className="px-6 pt-6 sm:pb-6 lg:px-0">
        <small className="text-xs font-bold text-gold-300">Quà tặng sức khoẻ từ Nhung Việt</small>
        <h2 className="mt-1 font-display text-2xl font-bold">Nhung nai Mật ong Đông trùng hạ thảo</h2>
        <p className="mt-2 max-w-xl text-[15px] text-white/75">Hộp 3, 6 và 10 lọ — nhung nai từ trang trại 200 ha tại Đắk Lắk, 13 công đoạn sản xuất.</p>
      </div>
      <div className="flex flex-wrap gap-3 px-6 pb-6 sm:pt-6">
        <a href="/san-pham" className="btn btn-gold">Mua ngay</a>
        <a href="/yeu-cau-bao-gia" className="btn btn-ghost-light">Báo giá</a>
      </div>
    </section>
  );
}

/** Thanh tiến độ đọc bài. */
function ReadingProgress() {
  const [pct, setPct] = React.useState(0);
  React.useEffect(() => {
    const on = () => {
      const el = document.getElementById('post-body');
      if (!el) return;
      const r = el.getBoundingClientRect();
      const total = r.height - window.innerHeight * 0.6;
      setPct(Math.max(0, Math.min(100, ((-r.top + 120) / Math.max(total, 1)) * 100)));
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return <div aria-hidden="true" className="fixed inset-x-0 top-0 z-[60] h-1 bg-transparent"><div className="h-full bg-gradient-to-r from-gold-500 to-gold-300 transition-[width] duration-150" style={{ width: pct + '%' }} /></div>;
}

function ShareBar({ title }: { title: string }) {
  const [copied, setCopied] = React.useState(false);
  const url = typeof window !== 'undefined' ? window.location.href : '';
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-semibold text-stone-500">Chia sẻ:</span>
      <a href={'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url)} target="_blank" rel="noopener" aria-label="Chia sẻ lên Facebook"
        className="grid h-9 w-9 place-items-center rounded-full bg-white text-brand-800 ring-1 ring-line transition hover:bg-brand-800 hover:text-white"><Icon name="facebook" size={16} /></a>
      <button type="button" aria-label="Sao chép liên kết" title={title}
        onClick={() => { void navigator.clipboard?.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }); }}
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3 text-sm font-semibold text-brand-800 ring-1 ring-line transition hover:bg-brand-800 hover:text-white">
        <Icon name={copied ? 'check' : 'link'} size={15} /> {copied ? 'Đã sao chép' : 'Sao chép link'}
      </button>
    </div>
  );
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
      <ReadingProgress />
      {/* ---------- Đầu bài */}
      <section className="relative overflow-hidden bg-cream-200/60 pb-28 sm:pb-36">
        <div className="absolute inset-0 bg-[radial-gradient(520px_240px_at_95%_0%,rgba(200,164,106,0.25),transparent_70%)]" />
        <Container className="relative max-w-4xl pt-10 text-center">
          <nav aria-label="Đường dẫn" className="mb-6 flex flex-wrap items-center justify-center gap-1.5 text-[12.5px] text-stone-500">
            <a href="/" className="hover:text-brand-800">Trang chủ</a>
            <Icon name="chevron-right" size={13} />
            <a href="/tin-tuc" className="hover:text-brand-800">Tin tức</a>
            {post.categoryName ? <><Icon name="chevron-right" size={13} /><a href={'/tin-tuc/chuyen-muc/' + post.category} className="hover:text-brand-800">{post.categoryName}</a></> : null}
          </nav>
          {post.categoryName ? <a href={'/tin-tuc/chuyen-muc/' + post.category} className="inline-block rounded-full bg-gold-100 px-3 py-1 text-xs font-bold text-gold-800">{post.categoryName}</a> : null}
          <h1 className="mx-auto mt-4 max-w-3xl font-display text-[28px] leading-tight font-bold text-brand-800 sm:text-[42px]">{post.title}</h1>
          {post.excerpt ? <p className="mx-auto mt-4 max-w-2xl text-[16px] text-stone-600">{post.excerpt}</p> : null}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-stone-500">
            <span className="inline-flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-800 text-xs font-bold text-gold-300">NV</span>
              <b className="text-ink">{post.authorName}</b>
            </span>
            <span className="inline-flex items-center gap-1.5"><Icon name="calendar" size={15} />{fmtLong(post)}</span>
            {post.readingMinutes ? <span className="inline-flex items-center gap-1.5"><Icon name="clock" size={15} />{post.readingMinutes} phút đọc</span> : null}
          </div>
        </Container>
      </section>

      <Container className="relative -mt-20 max-w-5xl sm:-mt-28">
        {post.cover ? <img src={post.cover} alt={post.coverAlt || post.title} className="aspect-[16/8] w-full rounded-3xl object-cover shadow-lift" /> : null}
      </Container>

      <Container className="grid gap-10 py-10 lg:grid-cols-[1fr_300px]">
        <article id="post-body" className="min-w-0">
          <div
            className="prose prose-stone max-w-none text-[16.5px] prose-headings:scroll-mt-28 prose-headings:font-display prose-headings:text-brand-800 prose-h2:mt-10 prose-a:font-semibold prose-a:text-brand-700 prose-strong:text-ink prose-li:marker:text-gold-500 prose-img:rounded-xl"
            dangerouslySetInnerHTML={{ __html: post.body }}
          />
          <div className="mt-10 flex flex-col gap-5 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
            {post.tags.length ? (
              <div className="flex flex-wrap gap-2">
                {post.tags.map((tag) => (
                  <a key={tag} href={'/tin-tuc/the/' + encodeURIComponent(tag)} className="rounded-full bg-white px-3 py-1 text-sm text-brand-800 ring-1 ring-line hover:bg-brand-50">#{tag}</a>
                ))}
              </div>
            ) : <span />}
            <ShareBar title={post.title} />
          </div>
        </article>

        <aside className="grid content-start gap-5 lg:sticky lg:top-28 lg:self-start">
          {post.headings.length ? (
            <nav className="hidden rounded-2xl border border-line bg-white p-5 shadow-card lg:block" aria-label="Mục lục">
              <h2 className="mb-3 flex items-center gap-2 font-display text-[15px] font-bold text-brand-800"><Icon name="list" size={16} /> Nội dung bài viết</h2>
              <ol className="grid gap-1 text-sm">
                {post.headings.map((h) => (
                  <li key={h.id} className={h.level === 3 ? 'pl-4' : ''}>
                    <a href={'#' + h.id} className="block rounded-lg px-2 py-1.5 text-stone-600 transition hover:bg-cream hover:text-brand-800">{h.text}</a>
                  </li>
                ))}
              </ol>
            </nav>
          ) : null}
          <ProductCta compact />
        </aside>
      </Container>

      {data.related.length ? (
        <section className="border-t border-line bg-white py-14">
          <Container>
            <div className="mb-6 flex items-end justify-between gap-4">
              <h2 className="font-display text-2xl font-bold text-brand-800">Bài viết liên quan</h2>
              <a href="/tin-tuc" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-800 hover:text-gold-700">Xem tất cả <Icon name="arrow-right" size={15} /></a>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {data.related.slice(0, 3).map((r) => <PostTile key={r.slug} post={r} />)}
            </div>
          </Container>
        </section>
      ) : null}
    </>
  );
}
