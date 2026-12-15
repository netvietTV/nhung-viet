// Danh sách sản phẩm: /san-pham, /danh-muc/:category, /tim-kiem?q=. Chưa có giá → không có lọc giá / sắp xếp giá.

import { Icon } from '../../components/icon.tsx';
import { useLoad } from '../../hooks/use-load.ts';
import { navigate } from '../../lib/router.ts';
import { setSeo } from '../../lib/seo.ts';
import type { PageProps } from '../../types/index.ts';
import { fetchCategories, fetchProducts } from '../api.ts';
import type { Category, ProductList } from '../api.ts';
import { ProductGrid } from '../components/product.tsx';
import { Container, Empty, ErrorState, Loading, PageHero, cx } from '../components/ui.tsx';

const PAGE_SIZE = 12;

export default function CatalogPage({ params, query }: PageProps) {
  const page = Math.max(1, Number(query.page) || 1);
  const q = (params.q || '').trim();
  const { data, error, loading, reload } = useLoad<{ list: ProductList; categories: Category[] }>(async () => {
    const [list, categories] = await Promise.all([
      fetchProducts({ page, pageSize: PAGE_SIZE, category: params.category, q }),
      fetchCategories().catch(() => [] as Category[]),
    ]);
    return { list, categories };
  }, [params.category, q, page]);

  const category = data ? data.categories.find((c) => c.slug === params.category) : null;
  const title = q ? 'Kết quả cho “' + q + '”' : category ? category.name : params.category ? 'Danh mục' : 'Sản phẩm Nhung Việt';

  React.useEffect(() => {
    if (!data) return;
    setSeo({
      title: title + ' | Nhung Việt',
      description: 'Nhung nai Mật ong Đông trùng hạ thảo, nhung nai tươi, nhung nai khô, mật ong và phấn hoa — sản phẩm Nhung Việt của Công ty Cổ phần Tam Nông.',
      noindex: !!q,
    });
  }, [data]);

  const base = params.category ? '/danh-muc/' + params.category : q ? '/tim-kiem' : '/san-pham';
  const pageHref = (n: number) => base + '?' + new URLSearchParams({ ...(q ? { q } : {}), ...(n > 1 ? { page: String(n) } : {}) });
  const totalPages = data ? Math.max(1, Math.ceil(data.list.total / PAGE_SIZE)) : 1;

  return (
    <>
      <PageHero
        kicker="Sản phẩm"
        title={title}
        sub={q ? undefined : 'Giá đang được cập nhật — bấm “Yêu cầu báo giá” để nhận báo giá theo số lượng.'}
        crumbs={params.category || q ? [['Sản phẩm', '/san-pham'], [title]] : [['Sản phẩm']]}
      />
      <Container className="py-10">
        <div className="no-scrollbar -mx-4 mb-8 flex gap-2 overflow-x-auto px-4">
          <a href="/san-pham" className={chip(!params.category && !q)}>Tất cả</a>
          {(data ? data.categories : []).map((c) => (
            <a key={c.slug} href={'/danh-muc/' + c.slug} className={chip(params.category === c.slug)}>
              {c.name}
              {c.productCount ? <span className="ml-1.5 opacity-60">{c.productCount}</span> : null}
            </a>
          ))}
        </div>

        {loading && !data ? (
          <Loading />
        ) : error || !data ? (
          <ErrorState message={error} onRetry={reload} />
        ) : data.list.items.length ? (
          <>
            <p className="mb-4 text-sm text-stone-500">{data.list.total} sản phẩm</p>
            <ProductGrid items={data.list.items} />
            {totalPages > 1 ? (
              <nav className="mt-10 flex justify-center gap-2" aria-label="Phân trang">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                  <a key={n} href={pageHref(n)} aria-current={n === page ? 'page' : undefined} className={cx('grid h-10 w-10 place-items-center rounded-full border text-sm font-semibold', n === page ? 'border-brand-800 bg-brand-800 text-white' : 'border-line bg-white hover:border-brand-300')}>
                    {n}
                  </a>
                ))}
              </nav>
            ) : null}
          </>
        ) : (
          <Empty
            title={q ? 'Không tìm thấy sản phẩm phù hợp' : 'Chưa có sản phẩm'}
            sub={q ? 'Thử từ khóa khác, ví dụ “nhung nai” hoặc “mật ong”.' : 'Danh mục này đang được cập nhật.'}
            action={<button type="button" className="btn btn-primary" onClick={() => navigate('/san-pham')}>Xem tất cả sản phẩm</button>}
          />
        )}

        <div className="mt-14 flex flex-col items-start gap-4 rounded-3xl bg-cream-200 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-center gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-800 text-gold-300"><Icon name="gift" size={22} /></span>
            <div>
              <h2 className="font-display text-xl font-bold text-brand-800">Đặt quà tặng cho doanh nghiệp?</h2>
              <p className="text-sm text-stone-600">Nhung Việt nhận đặt hộp quà số lượng lớn cho đối tác, nhân viên.</p>
            </div>
          </div>
          <a href="/yeu-cau-bao-gia?loai=qua-tang" className="btn btn-primary shrink-0">Gửi yêu cầu</a>
        </div>
      </Container>
    </>
  );
}

function chip(active: boolean): string {
  return cx('shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition', active ? 'border-brand-800 bg-brand-800 text-white' : 'border-line bg-white hover:border-brand-300');
}
