// Phân hệ "Yêu cầu khách hàng" (/admin/yeu-cau): yêu cầu báo giá, quà tặng doanh nghiệp, đăng ký đại lý, liên hệ
// khách gửi từ website (POST /api/leads). Nhân viên đổi trạng thái, ghi chú cách xử lý. API: server/routes/admin/leads.js.

import { Icon } from '../../components/icon.tsx';
import { LoadingRow } from '../../components/loading-row.tsx';
import { PageError } from '../../components/page-error.tsx';
import { useLoad } from '../../hooks/use-load.ts';
import { del, errorMessage, get, patch } from '../../lib/api.ts';
import { formatDate } from '../../lib/format.ts';
import { toast } from '../toast/store.ts';
import { canWrite } from '../../admin/perms.ts';
import { Chip, EmptyRow, ExportBar, Modal, ModuleHead, Pager, SearchBox, collectAll, confirmDialog } from './ui.tsx';

export interface Lead {
  id: string;
  type: string;
  typeLabel: string;
  name: string;
  phone: string;
  email: string;
  company: string;
  area: string;
  productId: string;
  productName: string;
  quantity: number | null;
  message: string;
  status: string;
  note: string;
  source: string;
  handledBy: string;
  createdAt: number;
  updatedAt: number;
}

interface LeadsResponse {
  leads: Lead[];
  total: number;
  page: number;
  hasMore: boolean;
  counts: Record<string, number>;
  statuses: Record<string, string>;
  /** Nhãn trạng thái cho đăng ký KOC (Chờ duyệt / Đang xem xét / Đã duyệt / Từ chối). */
  kocStatuses?: Record<string, string>;
  types: Record<string, string>;
}

export const LEAD_STATUS_TONE: Record<string, string> = { new: 'red', contacted: 'amber', quoted: 'blue', done: 'green', closed: 'grey' };

const fetchLeads = (params: Record<string, string | number>) => {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== '' && v != null) qs.set(k, String(v)); });
  return get<LeadsResponse>('/admin/leads?' + qs.toString());
};

export function LeadsModule({ initialStatus = '', initialType = '' }: { initialStatus?: string; initialType?: string }) {
  const [input, setInput] = React.useState('');
  const [q, setQ] = React.useState('');
  const [status, setStatus] = React.useState(initialStatus);
  const [type, setType] = React.useState(initialType);
  const [rows, setRows] = React.useState<Lead[]>([]);
  const [page, setPage] = React.useState(1);
  const [hasMore, setHasMore] = React.useState(false);
  const [more, setMore] = React.useState(false);
  const [open, setOpen] = React.useState<Lead | null>(null);
  const writable = canWrite('yeu-cau');

  const params = (p: number) => ({ page: p, q, status, type });
  const { data, error, loading, reload } = useLoad<LeadsResponse>(() => fetchLeads(params(1)), [q, status, type]);

  React.useEffect(() => {
    if (!data) return;
    setRows(data.leads || []);
    setPage(1);
    setHasMore(!!data.hasMore);
  }, [data]);

  if (loading && !data) return <LoadingRow text="Đang tải yêu cầu…" />;
  if (error || !data) return <PageError message={error || 'Vui lòng thử lại.'} />;

  const loadMore = async () => {
    setMore(true);
    try {
      const next = page + 1;
      const result = await fetchLeads(params(next));
      setRows((current) => [...current, ...(result.leads || [])]);
      setPage(next);
      setHasMore(!!result.hasMore);
    } catch (e) {
      toast(errorMessage(e), 'err');
    } finally {
      setMore(false);
    }
  };

  const allCount = Object.values(data.counts).reduce((s, n) => s + n, 0);

  return (
    <>
      <ModuleHead title="Yêu cầu khách hàng" sub="Yêu cầu báo giá, quà tặng doanh nghiệp, đăng ký đại lý và liên hệ gửi từ website.">
        <SearchBox id="adm-lead-search" value={input} onChange={setInput} onSubmit={() => setQ(input.trim())} placeholder="Tên / SĐT / công ty" />
        <ExportBar
          filename="nhungviet-yeu-cau"
          title="Yêu cầu khách hàng"
          columns={[
            { key: 'time', label: 'Thời gian' }, { key: 'type', label: 'Loại' }, { key: 'name', label: 'Họ tên' },
            { key: 'phone', label: 'SĐT' }, { key: 'email', label: 'Email' }, { key: 'company', label: 'Công ty' },
            { key: 'area', label: 'Khu vực' }, { key: 'product', label: 'Sản phẩm' }, { key: 'quantity', label: 'Số lượng' },
            { key: 'message', label: 'Nội dung' }, { key: 'status', label: 'Trạng thái' }, { key: 'note', label: 'Ghi chú' },
          ]}
          items={rows}
          mapRow={(l: Lead) => ({
            time: formatDate(l.createdAt, true), type: l.typeLabel, name: l.name, phone: l.phone, email: l.email,
            company: l.company, area: l.area, product: l.productName, quantity: l.quantity == null ? '' : String(l.quantity),
            message: l.message, status: data.statuses[l.status] || l.status, note: l.note,
          })}
          loadAll={() => collectAll((p) => fetchLeads(params(p)), 'leads')}
        />
      </ModuleHead>

      <div className="adm-tabs">
        <button type="button" className={!status ? 'active' : ''} onClick={() => setStatus('')}>Tất cả ({allCount})</button>
        {Object.entries(data.statuses).map(([key, label]) => (
          <button key={key} type="button" className={status === key ? 'active' : ''} onClick={() => setStatus(key)}>
            {label} ({data.counts[key] || 0})
          </button>
        ))}
        <select
          className="select"
          value={type}
          onChange={(e: any) => setType(e.target.value)}
          style={{ marginLeft: 'auto', width: 'auto', padding: '6px 8px', fontSize: 12.5 }}
          aria-label="Lọc theo loại yêu cầu"
        >
          <option value="">Mọi loại</option>
          {Object.entries(data.types).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </div>

      <section className="adm-panel adm-table-tight">
        <div className="tbl-wrap" style={{ border: 0, borderRadius: 0 }}>
          <table className="tbl">
            <thead>
              <tr>
                <th>Thời gian</th>
                <th>Khách</th>
                <th>Loại / sản phẩm</th>
                <th>Nội dung</th>
                <th>Trạng thái</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((l) => (
                <tr key={l.id}>
                  <td className="tiny muted adm-nowrap">{formatDate(l.createdAt, true)}</td>
                  <td>
                    <div className="bold" style={{ fontSize: 13 }}>{l.name}</div>
                    <a className="tiny" href={'tel:' + l.phone}>{l.phone}</a>
                    {l.company ? <div className="tiny muted">{l.company}</div> : null}
                  </td>
                  <td>
                    <div style={{ fontSize: 12.5 }}>{l.typeLabel}</div>
                    {l.productName ? <div className="tiny muted">{l.productName}{l.quantity ? ' × ' + l.quantity : ''}</div> : l.quantity ? <div className="tiny muted">SL: {l.quantity}</div> : null}
                  </td>
                  <td className="tiny" style={{ maxWidth: 280 }}>{l.message ? l.message.slice(0, 120) + (l.message.length > 120 ? '…' : '') : <span className="muted">—</span>}</td>
                  <td><Chip tone={LEAD_STATUS_TONE[l.status] || 'grey'}>{((l.type === 'koc' && data.kocStatuses) || data.statuses)[l.status] || l.status}</Chip></td>
                  <td><button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(l)}>Chi tiết</button></td>
                </tr>
              ))}
              {!rows.length ? <EmptyRow colSpan={6} text="Chưa có yêu cầu nào trong bộ lọc này." /> : null}
            </tbody>
          </table>
        </div>
        <Pager page={page} hasMore={hasMore} loading={more} onMore={loadMore} total={data.total} />
      </section>

      {open ? (
        <LeadDetail
          lead={open}
          statuses={(open.type === 'koc' && data.kocStatuses) || data.statuses}
          writable={writable}
          onClose={() => setOpen(null)}
          onSaved={(lead) => {
            setRows((list) => list.map((x) => (x.id === lead.id ? lead : x)));
            setOpen(null);
            reload();
          }}
          onDeleted={(id) => {
            setRows((list) => list.filter((x) => x.id !== id));
            setOpen(null);
            reload();
          }}
        />
      ) : null}
    </>
  );
}

function LeadDetail({ lead, statuses, writable, onClose, onSaved, onDeleted }: {
  lead: Lead; statuses: Record<string, string>; writable: boolean;
  onClose: () => void; onSaved: (lead: Lead) => void; onDeleted: (id: string) => void;
}) {
  const [status, setStatus] = React.useState(lead.status);
  const [note, setNote] = React.useState(lead.note);
  const [busy, setBusy] = React.useState(false);

  const save = async () => {
    setBusy(true);
    try {
      const result = await patch<{ lead: Lead }>('/admin/leads/' + encodeURIComponent(lead.id), { status, note });
      toast('Đã lưu yêu cầu.', 'ok');
      onSaved(result.lead);
    } catch (e) {
      toast(errorMessage(e), 'err');
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    const ok = await confirmDialog({ title: 'Xóa yêu cầu này?', message: 'Thông tin khách sẽ bị xóa vĩnh viễn.', confirmLabel: 'Xóa', tone: 'danger' } );
    if (!ok) return;
    try {
      await del('/admin/leads/' + encodeURIComponent(lead.id));
      toast('Đã xóa yêu cầu.', 'ok');
      onDeleted(lead.id);
    } catch (e) {
      toast(errorMessage(e), 'err');
    }
  };

  const rows: [string, any][] = [
    ['Loại yêu cầu', lead.typeLabel],
    ['Họ tên', lead.name],
    ['Số điện thoại', <a href={'tel:' + lead.phone}>{lead.phone}</a>],
    ['Email', lead.email ? <a href={'mailto:' + lead.email}>{lead.email}</a> : ''],
    [lead.type === 'koc' ? 'Kênh MXH' : 'Công ty', lead.company],
    [lead.type === 'koc' ? 'Lượt theo dõi' : 'Khu vực', lead.area],
    ['Sản phẩm', lead.productName],
    ['Số lượng', lead.quantity == null ? '' : String(lead.quantity)],
    ['Gửi lúc', formatDate(lead.createdAt, true)],
    ['Gửi từ trang', lead.source],
  ];

  return (
    <Modal title={'Yêu cầu của ' + lead.name} onClose={onClose}>
      <table className="tbl tbl-keep" style={{ marginBottom: 14 }}>
        <tbody>
          {rows.filter(([, v]) => v).map(([k, v]) => (
            <tr key={k}><td className="muted tiny" style={{ width: 130 }}>{k}</td><td>{v}</td></tr>
          ))}
        </tbody>
      </table>
      {lead.message ? (
        <div style={{ marginBottom: 14 }}>
          <div className="tiny muted" style={{ marginBottom: 4 }}>Nội dung khách gửi</div>
          <div style={{ whiteSpace: 'pre-wrap', background: 'var(--bg)', padding: 12, borderRadius: 10, fontSize: 13.5 }}>{lead.message}</div>
        </div>
      ) : null}
      <div style={{ display: 'grid', gap: 10 }}>
        <label className="tiny bold" htmlFor="lead-status">{lead.type === 'koc' ? 'Duyệt KOC (khách thấy trạng thái này trong tài khoản)' : 'Trạng thái xử lý'}</label>
        <select id="lead-status" className="select" value={status} disabled={!writable} onChange={(e: any) => setStatus(e.target.value)}>
          {Object.entries(statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <label className="tiny bold" htmlFor="lead-note">Ghi chú nội bộ</label>
        <textarea id="lead-note" className="input" rows={3} value={note} disabled={!writable} onChange={(e: any) => setNote(e.target.value)} placeholder="Đã gọi, hẹn gửi báo giá…" />
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 16, justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <a className="btn btn-ghost btn-sm" href={'tel:' + lead.phone}><Icon name="phone" size={14} /> Gọi</a>
          <a className="btn btn-ghost btn-sm" href={'https://zalo.me/' + lead.phone.replace(/\D/g, '')} target="_blank" rel="noopener">Zalo</a>
        </div>
        {writable ? (
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={remove}>Xóa</button>
            <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={save}>{busy ? 'Đang lưu…' : 'Lưu'}</button>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
