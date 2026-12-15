// Phân hệ "Đơn hàng" (/admin/don-hang): đơn khách đặt trên website (không tài khoản).
// Đổi trạng thái (chờ xác nhận → đã xác nhận → đang giao → hoàn tất / huỷ), đánh dấu đã thanh toán, ghi chú.
// API: server/routes/admin/shop-orders.js. Huỷ đơn tự hoàn tồn kho.

import { Icon } from '../../components/icon.tsx';
import { LoadingRow } from '../../components/loading-row.tsx';
import { PageError } from '../../components/page-error.tsx';
import { useLoad } from '../../hooks/use-load.ts';
import { errorMessage, get, patch } from '../../lib/api.ts';
import { formatDate } from '../../lib/format.ts';
import { toast } from '../toast/store.ts';
import { canWrite } from '../../admin/perms.ts';
import { Chip, EmptyRow, ExportBar, Modal, ModuleHead, Pager, SearchBox, collectAll, confirmDialog } from './ui.tsx';

interface OrderItem { productId: string; name: string; thumb: string; price: number; qty: number }
interface ShopOrder {
  id: string; code: string; name: string; phone: string; email: string; address: string; note: string;
  subtotal: number; shippingFee: number; total: number; payment: string; paymentLabel: string; paymentStatus: string;
  status: string; statusLabel: string; createdAt: number; items: OrderItem[];
}
interface OrdersResponse {
  orders: ShopOrder[]; total: number; hasMore: boolean; page: number;
  counts: Record<string, number>; statuses: Record<string, string>; payments: Record<string, string>; paymentStatuses: Record<string, string>;
}

const TONE: Record<string, string> = { pending: 'red', confirmed: 'amber', shipping: 'blue', done: 'green', cancelled: 'grey' };
const money = (n: number) => Math.round(n).toLocaleString('vi-VN') + '₫';

const fetchOrders = (params: Record<string, string | number>) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== '' && v != null) qs.set(k, String(v)); });
  return get<OrdersResponse>('/admin/orders?' + qs.toString());
};

export function ShopOrdersModule({ initialStatus = '' }: { initialStatus?: string }) {
  const [input, setInput] = React.useState('');
  const [q, setQ] = React.useState('');
  const [status, setStatus] = React.useState(initialStatus);
  const [rows, setRows] = React.useState<ShopOrder[]>([]);
  const [page, setPage] = React.useState(1);
  const [hasMore, setHasMore] = React.useState(false);
  const [more, setMore] = React.useState(false);
  const [open, setOpen] = React.useState<ShopOrder | null>(null);
  const writable = canWrite('don-hang');

  const params = (p: number) => ({ page: p, q, status });
  const { data, error, loading, reload } = useLoad<OrdersResponse>(() => fetchOrders(params(1)), [q, status]);

  React.useEffect(() => {
    if (!data) return;
    setRows(data.orders || []);
    setPage(1);
    setHasMore(!!data.hasMore);
  }, [data]);

  if (loading && !data) return <LoadingRow text="Đang tải đơn hàng…" />;
  if (error || !data) return <PageError message={error || 'Vui lòng thử lại.'} />;

  const loadMore = async () => {
    setMore(true);
    try {
      const next = page + 1;
      const result = await fetchOrders(params(next));
      setRows((list) => [...list, ...(result.orders || [])]);
      setPage(next);
      setHasMore(!!result.hasMore);
    } catch (e) {
      toast(errorMessage(e), 'err');
    } finally {
      setMore(false);
    }
  };

  const all = Object.values(data.counts).reduce((s, n) => s + n, 0);

  return (
    <>
      <ModuleHead title="Đơn hàng" sub="Đơn khách đặt trên website. Gọi xác nhận đơn mới, cập nhật trạng thái giao hàng và thanh toán.">
        <SearchBox id="adm-order-search" value={input} onChange={setInput} onSubmit={() => setQ(input.trim())} placeholder="Mã đơn / tên / SĐT" />
        <ExportBar
          filename="nhungviet-don-hang"
          title="Đơn hàng"
          columns={[
            { key: 'code', label: 'Mã đơn' }, { key: 'time', label: 'Thời gian' }, { key: 'name', label: 'Người nhận' },
            { key: 'phone', label: 'SĐT' }, { key: 'address', label: 'Địa chỉ' }, { key: 'items', label: 'Sản phẩm' },
            { key: 'total', label: 'Tổng tiền' }, { key: 'payment', label: 'Thanh toán' }, { key: 'status', label: 'Trạng thái' },
          ]}
          items={rows}
          mapRow={(o: ShopOrder) => ({
            code: o.code, time: formatDate(o.createdAt, true), name: o.name, phone: o.phone, address: o.address,
            items: o.items.map((i) => i.name + ' × ' + i.qty).join('; '), total: String(o.total),
            payment: o.paymentLabel + (o.paymentStatus === 'paid' ? ' (đã TT)' : ''), status: o.statusLabel,
          })}
          loadAll={() => collectAll((p) => fetchOrders(params(p)), 'orders')}
        />
      </ModuleHead>

      <div className="adm-tabs">
        <button type="button" className={!status ? 'active' : ''} onClick={() => setStatus('')}>Tất cả ({all})</button>
        {Object.entries(data.statuses).map(([key, label]) => (
          <button key={key} type="button" className={status === key ? 'active' : ''} onClick={() => setStatus(key)}>
            {label} ({data.counts[key] || 0})
          </button>
        ))}
      </div>

      <section className="adm-panel adm-table-tight">
        <div className="tbl-wrap" style={{ border: 0, borderRadius: 0 }}>
          <table className="tbl">
            <thead>
              <tr><th>Mã đơn</th><th>Khách</th><th>Sản phẩm</th><th>Tổng tiền</th><th>Trạng thái</th><th /></tr>
            </thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id}>
                  <td>
                    <div className="bold" style={{ fontSize: 13 }}>{o.code}</div>
                    <div className="tiny muted adm-nowrap">{formatDate(o.createdAt, true)}</div>
                  </td>
                  <td>
                    <div style={{ fontSize: 13 }}>{o.name}</div>
                    <a className="tiny" href={'tel:' + o.phone}>{o.phone}</a>
                  </td>
                  <td className="tiny" style={{ maxWidth: 260 }}>{o.items.map((i) => i.name.replace(/^Nhung nai Mật ong Đông trùng hạ thảo – /, 'NN Mật ong – ') + ' × ' + i.qty).join(', ')}</td>
                  <td>
                    <b>{money(o.total)}</b>
                    <div className="tiny muted">{o.payment === 'bank' ? 'Chuyển khoản' : 'COD'}{o.paymentStatus === 'paid' ? ' · đã TT' : ''}</div>
                  </td>
                  <td><Chip tone={TONE[o.status] || 'grey'}>{o.statusLabel}</Chip></td>
                  <td><button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(o)}>Chi tiết</button></td>
                </tr>
              ))}
              {!rows.length ? <EmptyRow colSpan={6} text="Chưa có đơn hàng nào trong bộ lọc này." /> : null}
            </tbody>
          </table>
        </div>
        <Pager page={page} hasMore={hasMore} loading={more} onMore={loadMore} total={data.total} />
      </section>

      {open ? (
        <OrderDetail
          order={open}
          data={data}
          writable={writable}
          onClose={() => setOpen(null)}
          onSaved={(o) => { setRows((list) => list.map((x) => (x.id === o.id ? o : x))); setOpen(null); reload(); }}
        />
      ) : null}
    </>
  );
}

function OrderDetail({ order, data, writable, onClose, onSaved }: {
  order: ShopOrder; data: OrdersResponse; writable: boolean; onClose: () => void; onSaved: (o: ShopOrder) => void;
}) {
  const [status, setStatus] = React.useState(order.status);
  const [paymentStatus, setPaymentStatus] = React.useState(order.paymentStatus);
  const [note, setNote] = React.useState(order.note);
  const [busy, setBusy] = React.useState(false);
  const locked = order.status === 'cancelled';

  const save = async () => {
    if (status === 'cancelled' && order.status !== 'cancelled') {
      const ok = await confirmDialog({ title: 'Huỷ đơn ' + order.code + '?', message: 'Tồn kho của các sản phẩm trong đơn sẽ được cộng lại. Đơn đã huỷ không mở lại được.', confirmLabel: 'Huỷ đơn', tone: 'danger' });
      if (!ok) return;
    }
    setBusy(true);
    try {
      const result = await patch<{ order: ShopOrder }>('/admin/orders/' + encodeURIComponent(order.id), { status, paymentStatus, note });
      toast('Đã lưu đơn ' + order.code, 'ok');
      onSaved(result.order);
    } catch (e) {
      toast(errorMessage(e), 'err');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={'Đơn ' + order.code}
      onClose={onClose}
      size="lg"
      footer={
        <>
          <a className="btn btn-ghost" href={'tel:' + order.phone}><Icon name="phone" size={15} /> Gọi khách</a>
          {writable && !locked ? <button type="button" className="btn" disabled={busy} onClick={save}>{busy ? 'Đang lưu…' : 'Lưu'}</button> : null}
        </>
      }
    >
      <div className="grid-2" style={{ marginBottom: 14 }}>
        <div>
          <div className="tiny muted">Người nhận</div>
          <div className="bold">{order.name} · <a href={'tel:' + order.phone}>{order.phone}</a></div>
          {order.email ? <div className="tiny">{order.email}</div> : null}
        </div>
        <div>
          <div className="tiny muted">Địa chỉ giao</div>
          <div>{order.address}</div>
        </div>
      </div>
      <table className="tbl tbl-keep" style={{ marginBottom: 12 }}>
        <thead><tr><th>Sản phẩm</th><th style={{ textAlign: 'right' }}>Đơn giá</th><th style={{ textAlign: 'right' }}>SL</th><th style={{ textAlign: 'right' }}>Thành tiền</th></tr></thead>
        <tbody>
          {order.items.map((i, k) => (
            <tr key={k}>
              <td>{i.name}</td>
              <td style={{ textAlign: 'right' }}>{money(i.price)}</td>
              <td style={{ textAlign: 'right' }}>{i.qty}</td>
              <td style={{ textAlign: 'right' }}>{money(i.price * i.qty)}</td>
            </tr>
          ))}
          <tr><td colSpan={3} className="muted" style={{ textAlign: 'right' }}>Phí giao hàng</td><td style={{ textAlign: 'right' }}>{order.shippingFee ? money(order.shippingFee) : 'Miễn phí'}</td></tr>
          <tr><td colSpan={3} className="bold" style={{ textAlign: 'right' }}>Tổng cộng</td><td className="bold" style={{ textAlign: 'right' }}>{money(order.total)}</td></tr>
        </tbody>
      </table>
      <div className="grid-2">
        <div className="field">
          <label htmlFor="so-status">Trạng thái đơn</label>
          <select id="so-status" className="select" value={status} disabled={!writable || locked} onChange={(e: any) => setStatus(e.target.value)}>
            {Object.entries(data.statuses).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="so-pay">Thanh toán ({order.paymentLabel})</label>
          <select id="so-pay" className="select" value={paymentStatus} disabled={!writable || locked} onChange={(e: any) => setPaymentStatus(e.target.value)}>
            {Object.entries(data.paymentStatuses).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor="so-note">Ghi chú (khách ghi / nhân viên bổ sung)</label>
        <textarea id="so-note" className="textarea" rows={3} value={note} disabled={!writable || locked} onChange={(e: any) => setNote(e.target.value)} />
      </div>
      {locked ? <p className="tiny muted">Đơn đã huỷ — chỉ xem.</p> : null}
    </Modal>
  );
}
