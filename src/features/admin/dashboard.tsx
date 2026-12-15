// Tổng quan quản trị Nhung Việt: số yêu cầu khách gửi theo trạng thái / loại, yêu cầu mới nhất,
// số sản phẩm và bài viết. API: GET /api/admin/overview (server/routes/admin/overview.js).

import { LoadingRow } from '../../components/loading-row.tsx';
import { PageError } from '../../components/page-error.tsx';
import { useLoad } from '../../hooks/use-load.ts';
import { get } from '../../lib/api.ts';
import { formatDate } from '../../lib/format.ts';
import { Chip, Kpi, ModuleHead } from './ui.tsx';
import { LEAD_STATUS_TONE } from './leads.tsx';

interface Overview {
  leads: {
    byStatus: Record<string, number>;
    byType: Record<string, number>;
    lastWeek: number;
    recent: { id: string; type: string; typeLabel: string; name: string; phone: string; company: string; productName: string; quantity: number | null; status: string; createdAt: number }[];
  };
  orders: { pending: number; lastWeek: number; revenueWeek: number };
  products: { total: number; active: number };
  posts: { total: number; published: number };
  statuses: Record<string, string>;
  types: Record<string, string>;
}

export function DashboardModule() {
  const { data, error, loading } = useLoad<Overview>(() => get<Overview>('/admin/overview'), []);
  if (loading && !data) return <LoadingRow text="Đang tải tổng quan…" />;
  if (error || !data) return <PageError message={error || 'Vui lòng thử lại.'} />;

  const { leads, statuses, types } = data;
  const total = Object.values(leads.byStatus).reduce((s, n) => s + n, 0);

  return (
    <>
      <ModuleHead title="Tổng quan" sub="Đơn hàng, yêu cầu khách gửi từ website và sản phẩm đang bán." />

      <div className="adm-kpi">
        <a className="kpi-link" href="/admin/don-hang?status=pending"><Kpi label="Đơn chờ xác nhận" value={String(data.orders.pending)} sub="cần gọi xác nhận" icon="shopping-cart" tone={data.orders.pending ? 'red' : 'plain'} /></a>
        <a className="kpi-link" href="/admin/don-hang"><Kpi label="Doanh thu 7 ngày" value={Math.round(data.orders.revenueWeek).toLocaleString('vi-VN') + '₫'} sub={data.orders.lastWeek + ' đơn trong 7 ngày'} icon="wallet" /></a>
        <a className="kpi-link" href="/admin/yeu-cau?status=new"><Kpi label="Yêu cầu mới, chưa xử lý" value={String(leads.byStatus.new || 0)} sub="cần liên hệ khách" icon="bell-ring" tone={leads.byStatus.new ? 'red' : 'plain'} /></a>
        <a className="kpi-link" href="/admin/yeu-cau"><Kpi label="Yêu cầu 7 ngày qua" value={String(leads.lastWeek)} sub={'tổng cộng ' + total + ' yêu cầu'} icon="inbox" /></a>
        <a className="kpi-link" href="/admin/san-pham"><Kpi label="Sản phẩm đang bán" value={String(data.products.active)} sub={'trên ' + data.products.total + ' sản phẩm'} icon="package" /></a>
      </div>

      <div className="adm-split">
        <section className="adm-panel">
          <div className="adm-panel-head">
            <h2>Yêu cầu mới nhất</h2>
            <a className="tiny bold" href="/admin/yeu-cau" style={{ color: 'var(--blue)' }}>Xem tất cả →</a>
          </div>
          <div className="tbl-wrap" style={{ border: 0, borderRadius: 0 }}>
            <table className="tbl">
              <thead><tr><th>Thời gian</th><th>Khách</th><th>Loại</th><th>Trạng thái</th></tr></thead>
              <tbody>
                {leads.recent.map((l) => (
                  <tr key={l.id}>
                    <td className="tiny muted adm-nowrap">{formatDate(l.createdAt, true)}</td>
                    <td><div className="bold" style={{ fontSize: 13 }}>{l.name}</div><span className="tiny">{l.phone}{l.company ? ' · ' + l.company : ''}</span></td>
                    <td><div style={{ fontSize: 12.5 }}>{l.typeLabel}</div>{l.productName ? <div className="tiny muted">{l.productName}{l.quantity ? ' × ' + l.quantity : ''}</div> : null}</td>
                    <td><Chip tone={LEAD_STATUS_TONE[l.status] || 'grey'}>{statuses[l.status] || l.status}</Chip></td>
                  </tr>
                ))}
                {!leads.recent.length ? <tr><td colSpan={4} className="muted tiny" style={{ textAlign: 'center', padding: 24 }}>Chưa có yêu cầu nào.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </section>

        <section className="adm-panel">
          <div className="adm-panel-head"><h2>Theo loại yêu cầu</h2></div>
          <div className="adm-panel-body" style={{ display: 'grid', gap: 10 }}>
            {Object.entries(types).map(([key, label]) => (
              <a key={key} href={'/admin/yeu-cau?type=' + key} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 12px', borderRadius: 10, background: 'var(--bg)', color: 'inherit' }}>
                <span>{label}</span><b>{leads.byType[key] || 0}</b>
              </a>
            ))}
            <div className="tiny muted" style={{ marginTop: 6 }}>Theo trạng thái:</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {Object.entries(statuses).map(([key, label]) => (
                <Chip key={key} tone={LEAD_STATUS_TONE[key] || 'grey'}>{label}: {leads.byStatus[key] || 0}</Chip>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
