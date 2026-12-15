// Form gửi yêu cầu (không cần tài khoản) → POST /api/leads. Dùng cho: yêu cầu báo giá, quà tặng doanh nghiệp,
// đăng ký KOC / cộng tác viên, liên hệ. Nhân viên xử lý ở /admin/yeu-cau.

import { Icon } from '../../components/icon.tsx';
import { errorMessage } from '../../lib/api.ts';
import { BRAND, HOTLINE_HREF } from '../../lib/brand.ts';
import { LEAD_TYPES } from '../../constants/nv-content.ts';
import { fetchProducts, submitLead } from '../api.ts';
import type { Product } from '../api.ts';
import { cx } from './ui.tsx';
import { useStore } from '../../hooks/use-store.ts';
import { getSession, subscribeSession } from '../../features/auth/store.ts';

interface LeadFormProps {
  /** Loại yêu cầu mặc định (bao-gia | qua-tang | koc | lien-he). */
  type?: string;
  /** Cho khách đổi loại yêu cầu bằng các nút chọn phía trên. */
  choosable?: boolean;
  /** Sản phẩm chọn sẵn (id). */
  productId?: string;
  /** Ẩn ô chọn sản phẩm (vd. đã ở trang chi tiết sản phẩm). */
  hideProduct?: boolean;
  compact?: boolean;
  /** Nguồn (trang) gửi — để nhân viên biết khách gửi từ đâu. */
  source?: string;
}

const EMPTY = { name: '', phone: '', email: '', company: '', area: '', quantity: '', message: '', website: '' };

export function LeadForm({ type = 'bao-gia', choosable = false, productId = '', hideProduct = false, compact = false, source = '' }: LeadFormProps) {
  const [kind, setKind] = React.useState(type);
  const [product, setProduct] = React.useState(productId);
  const [form, setForm] = React.useState(EMPTY);
  const [products, setProducts] = React.useState<Product[]>([]);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState('');
  const [done, setDone] = React.useState(false);

  const session = useStore(subscribeSession, getSession);
  const user = session.user as { name?: string; phone?: string; email?: string } | null;
  // Khách đã đăng nhập: điền sẵn họ tên / SĐT / email (không ghi đè chữ đã gõ).
  React.useEffect(() => {
    if (!user) return;
    setForm((f) => ({ ...f, name: f.name || user.name || '', phone: f.phone || user.phone || '', email: f.email || user.email || '' }));
  }, [user?.email]);
  React.useEffect(() => setKind(type), [type]);
  React.useEffect(() => setProduct(productId), [productId]);

  const wantsProduct = !hideProduct && (kind === 'bao-gia' || kind === 'qua-tang');
  React.useEffect(() => {
    if (!wantsProduct || products.length) return;
    fetchProducts({ pageSize: 40 }).then((data) => setProducts(data.items || [])).catch(() => {});
  }, [wantsProduct]);

  const set = (key: keyof typeof EMPTY) => (event: any) => setForm((f) => ({ ...f, [key]: event.target.value }));

  const submit = async (event: any) => {
    event.preventDefault();
    setError('');
    if (form.name.trim().length < 2) return setError('Vui lòng nhập họ tên.');
    if (!/^(\+?84|0)\d{8,10}$/.test(form.phone.replace(/[\s.()-]/g, ''))) return setError('Số điện thoại chưa đúng (VD: 0938 133 830).');
    if (kind === 'lien-he' && form.message.trim().length < 5) return setError('Vui lòng nhập nội dung cần tư vấn.');
    setBusy(true);
    try {
      await submitLead({
        type: kind,
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        company: form.company.trim(),
        area: form.area.trim(),
        productId: wantsProduct || hideProduct ? product : '',
        quantity: Number(form.quantity) || 0,
        message: form.message.trim(),
        source: source || location.pathname + location.search,
        website: form.website,
      });
      setDone(true);
      setForm(EMPTY);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="rounded-2xl border border-brand-200 bg-brand-50 p-6 text-center animate-fade-in" role="status">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-800 text-gold-300">
          <Icon name="check" size={28} />
        </span>
        <h3 className="mt-3 font-display text-2xl font-bold text-brand-800">Đã nhận yêu cầu của anh/chị</h3>
        <p className="mt-2 text-sm text-stone-600">
          Nhung Việt sẽ liên hệ lại trong giờ làm việc ({BRAND.workHours}). Cần gấp, vui lòng gọi{' '}
          <a href={HOTLINE_HREF} className="font-bold text-brand-800">{BRAND.hotline}</a>.
        </p>
        {kind === 'koc' ? (
          <p className="mt-3 text-sm text-stone-600">
            {user ? (
              <a href="/tai-khoan?tab=koc" className="btn btn-primary mt-2">Theo dõi trạng thái duyệt KOC</a>
            ) : (
              <>Đăng ký tài khoản bằng <b>email vừa nhập</b> để theo dõi trạng thái duyệt tại trang Tài khoản.{' '}
                <a href="/dang-ky?next=%2Ftai-khoan%3Ftab%3Dkoc" className="font-bold text-brand-800 underline">Tạo tài khoản</a></>
            )}
          </p>
        ) : (
          <button type="button" className="btn btn-outline mt-5" onClick={() => setDone(false)}>
            Gửi yêu cầu khác
          </button>
        )}
      </div>
    );
  }

  const showCompany = kind === 'qua-tang';
  const current = LEAD_TYPES.find((t) => t.key === kind);

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      {choosable ? (
        <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Loại yêu cầu">
          {LEAD_TYPES.map((t) => (
            <button
              key={t.key}
              type="button"
              role="radio"
              aria-checked={kind === t.key}
              onClick={() => setKind(t.key)}
              className={cx(
                'rounded-xl border px-3 py-2.5 text-left text-[13px] transition',
                kind === t.key ? 'border-brand-800 bg-brand-800 text-white' : 'border-line bg-white hover:border-brand-300',
              )}
            >
              <b className="block">{t.label}</b>
              <span className={cx('text-xs', kind === t.key ? 'text-white/70' : 'text-stone-500')}>{t.hint}</span>
            </button>
          ))}
        </div>
      ) : null}

      <div className={cx('grid gap-4', !compact && 'sm:grid-cols-2')}>
        <Field label="Họ và tên" required>
          <input className="field-input" value={form.name} onChange={set('name')} autoComplete="name" placeholder="Nguyễn Văn A" />
        </Field>
        <Field label="Số điện thoại" required>
          <input className="field-input" value={form.phone} onChange={set('phone')} type="tel" inputMode="tel" autoComplete="tel" placeholder="0938 133 830" />
        </Field>
        <Field label="Email">
          <input className="field-input" value={form.email} onChange={set('email')} type="email" autoComplete="email" placeholder="ten@congty.vn" />
        </Field>
        {showCompany ? (
          <Field label="Tên công ty">
            <input className="field-input" value={form.company} onChange={set('company')} autoComplete="organization" />
          </Field>
        ) : null}
        {kind === 'koc' ? (
          <>
            <Field label="Kênh / link mạng xã hội">
              <input className="field-input" value={form.company} onChange={set('company')} placeholder="VD: tiktok.com/@tenban" />
            </Field>
            <Field label="Lượt theo dõi">
              <input className="field-input" value={form.area} onChange={set('area')} placeholder="VD: 15.000" />
            </Field>
          </>
        ) : null}
        {wantsProduct ? (
          <Field label="Sản phẩm quan tâm">
            <select className="field-input" value={product} onChange={(event: any) => setProduct(event.target.value)}>
              <option value="">— Chọn sản phẩm —</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </Field>
        ) : null}
        {wantsProduct || hideProduct ? (
          <Field label="Số lượng dự kiến">
            <input className="field-input" value={form.quantity} onChange={set('quantity')} type="number" min={1} inputMode="numeric" placeholder="VD: 50 hộp" />
          </Field>
        ) : null}
      </div>

      <Field label={kind === 'lien-he' ? 'Nội dung cần tư vấn' : 'Ghi chú'} required={kind === 'lien-he'}>
        <textarea
          className="field-input min-h-[110px] resize-y"
          value={form.message}
          onChange={set('message')}
          placeholder={kind === 'qua-tang' ? 'Thời gian cần hàng, yêu cầu in thiệp / logo…' : kind === 'koc' ? 'Lĩnh vực nội dung, kinh nghiệm bán hàng online…' : ''}
        />
      </Field>

      {/* Bẫy bot: người dùng không thấy ô này. */}
      <input type="text" name="website" value={form.website} onChange={set('website')} tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      {error ? (
        <p className="flex items-center gap-2 rounded-xl border border-wine-100 bg-wine-50 px-3.5 py-2.5 text-sm text-wine-700" role="alert">
          <Icon name="circle-alert" size={16} /> {error}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={busy} className="btn btn-primary btn-lg">
          {busy ? 'Đang gửi…' : 'Gửi ' + (current ? current.label.toLowerCase() : 'yêu cầu')}
          {busy ? null : <Icon name="send" size={17} />}
        </button>
        <p className="text-xs text-stone-500">
          Thông tin chỉ dùng để liên hệ tư vấn — xem <a href="/chinh-sach-bao-mat" className="underline">chính sách bảo mật</a>.
        </p>
      </div>
    </form>
  );
}

function Field({ label, required = false, children }: { label: string; required?: boolean; children: any }) {
  return (
    <label className="block">
      <span className="field-label">
        {label}
        {required ? <span className="text-wine-600"> *</span> : null}
      </span>
      {children}
    </label>
  );
}
