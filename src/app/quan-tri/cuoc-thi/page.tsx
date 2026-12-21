"use client";
import { useEffect, useState, type FormEvent } from "react";
import { statusBadge } from "@/components/exam/ContestCard";
import { useSession } from "@/components/layout/Session";
import { Badge, Card, Empty, ErrorBox, Field, Loading, PageHeader, Select, Table } from "@/components/ui";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { formatDate } from "@/lib/format";
import { DEMO_MODE, service } from "@/lib/services";
import { adminService, type ContestState, type NewContest, type Roster } from "@/lib/services/admin";
import { useAsync } from "@/lib/useAsync";

const toIso = (local: string) => new Date(local).toISOString();
const toLocal = (iso: string) => { const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
const stateLabel: Record<ContestState, string> = { draft: "Bản nháp", published: "Đang mở", suspended: "Tạm dừng", archived: "Lưu trữ" };

export default function ContestsAdminPage() {
  const { user } = useSession();
  const toast = useToast();
  const contests = useAsync(() => service.listContests());
  const options = useAsync(() => adminService.options());
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<string>();
  const [orgForm, setOrgForm] = useState(false);

  if (contests.loading || options.loading) return <Loading />;
  if (!contests.data) return <ErrorBox message={contests.error ?? "Không tải được cuộc thi."} onRetry={contests.retry} />;
  if (!options.data) return <ErrorBox message={options.error ?? "Không tải được danh mục."} onRetry={options.retry} />;
  const { organizations, categories } = options.data;
  const current = contests.data.find((c) => c.id === selected);

  return (
    <>
      <PageHeader title="Cuộc thi" description="Tạo cuộc thi, quản lý danh sách dự thi."
        actions={<div className="flex gap-2">
          {user?.role === "admin" && <Button variant="secondary" onClick={() => setOrgForm(!orgForm)}>Thêm đơn vị</Button>}
          <Button onClick={() => setCreating(!creating)}>{creating ? "Đóng" : "Tạo cuộc thi"}</Button>
        </div>} />
      {orgForm && <OrgForm orgs={organizations} done={() => { setOrgForm(false); options.retry(); toast("success", "Đã thêm đơn vị."); }} />}
      {creating && <ContestForm orgs={organizations} categories={categories}
        done={(id) => { setCreating(false); contests.retry(); setSelected(id); toast("success", "Đã tạo cuộc thi. Hãy thêm danh sách dự thi rồi bấm Mở cuộc thi."); }} />}
      {contests.data.length === 0 ? <Empty>Chưa có cuộc thi nào.</Empty> : (
        <Table head={["Cuộc thi", "Trạng thái", "Bắt đầu", "Kết thúc", ""]}
          rows={contests.data.map((c) => [c.title, statusBadge[c.status], formatDate(c.startsAt), formatDate(c.endsAt),
            <Button key="b" variant="secondary" onClick={() => setSelected(c.id === selected ? undefined : c.id)}>{c.id === selected ? "Thu gọn" : "Quản lý"}</Button>])} />
      )}
      {current && <ContestPanel key={current.id} id={current.id} title={current.title} starts={current.startsAt} ends={current.endsAt}
        orgs={organizations} onChanged={contests.retry} />}
    </>
  );
}

function OrgForm({ orgs, done }: { orgs: { id: string; name: string }[]; done: () => void }) {
  const [f, setF] = useState({ code: "", name: "", parent: "" });
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setErr("");
    try { await adminService.createOrganization(f.code, f.name, f.parent || null); done(); } catch (x) { setErr((x as Error).message); setBusy(false); }
  }
  return (
    <Card className="mb-6"><form onSubmit={submit} className="grid gap-3 sm:grid-cols-3">
      <Field label="Mã đơn vị" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} required />
      <Field label="Tên đơn vị" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />
      <Select label="Thuộc đơn vị cấp trên" value={f.parent} onChange={(e) => setF({ ...f, parent: e.target.value })}>
        <option value="">(Không có)</option>{orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</Select>
      {err && <div className="sm:col-span-3"><ErrorBox message={err} /></div>}
      <Button type="submit" disabled={busy} className="sm:col-span-3">{busy ? "Đang lưu…" : "Lưu đơn vị"}</Button>
    </form></Card>
  );
}

function ContestForm({ orgs, categories, done }: { orgs: { id: string; name: string }[]; categories: { id: string; name: string; total: number; d1: number; d2: number; d3: number }[]; done: (id: string) => void }) {
  const [f, setF] = useState({ title: "", description: "", orgId: orgs[0]?.id ?? "", startsAt: "", endsAt: "", minutes: 30, attempts: 1,
    visibility: "after_close" as NewContest["visibility"], rankingVisible: false, code: "", publish: false });
  const [rules, setRules] = useState<{ categoryId: string; count: number; difficulty: "" | "1" | "2" | "3" }[]>([{ categoryId: categories[0]?.id ?? "", count: 10, difficulty: "" }]);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const total = rules.reduce((s, r) => s + (Number(r.count) || 0), 0);
  const avail = (r: (typeof rules)[number]) => { const c = categories.find((x) => x.id === r.categoryId); return !c ? 0 : r.difficulty ? c[`d${r.difficulty}` as "d1"] : c.total; };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!f.startsAt || !f.endsAt) return setErr("Chọn thời gian bắt đầu và kết thúc.");
    setBusy(true); setErr("");
    try {
      const id = await adminService.createContest({ ...f, startsAt: toIso(f.startsAt), endsAt: toIso(f.endsAt),
        rules: rules.map((r) => ({ categoryId: r.categoryId, count: Number(r.count), difficulty: r.difficulty ? (Number(r.difficulty) as 1 | 2 | 3) : null })) });
      done(id);
    } catch (x) { setErr((x as Error).message); setBusy(false); }
  }
  return (
    <Card className="mb-6"><form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><Field label="Tên cuộc thi" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required /></div>
      <div className="sm:col-span-2"><Field label="Mô tả ngắn" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
      <Select label="Đơn vị tổ chức" value={f.orgId} onChange={(e) => setF({ ...f, orgId: e.target.value })}>{orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</Select>
      <Field label="Mã dự thi (để trống nếu không cần, ít nhất 6 ký tự)" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} autoComplete="off" />
      <Field label="Bắt đầu" type="datetime-local" value={f.startsAt} onChange={(e) => setF({ ...f, startsAt: e.target.value })} required />
      <Field label="Kết thúc" type="datetime-local" value={f.endsAt} onChange={(e) => setF({ ...f, endsAt: e.target.value })} required />
      <Field label="Thời gian làm bài (phút)" type="number" min={1} max={300} value={f.minutes} onChange={(e) => setF({ ...f, minutes: Number(e.target.value) })} required />
      <Field label="Số lượt thi tối đa" type="number" min={1} max={20} value={f.attempts} onChange={(e) => setF({ ...f, attempts: Number(e.target.value) })} required />
      <Select label="Công bố điểm cho thí sinh" value={f.visibility} onChange={(e) => setF({ ...f, visibility: e.target.value as NewContest["visibility"] })}>
        <option value="immediately">Ngay sau khi nộp bài</option><option value="after_close">Sau khi cuộc thi kết thúc</option><option value="never">Không công bố</option></Select>
      <div className="space-y-2 pt-6 text-sm font-semibold">
        <label className="flex items-center gap-2"><input type="checkbox" className="size-5" checked={f.rankingVisible} onChange={(e) => setF({ ...f, rankingVisible: e.target.checked })} />Thí sinh xem được xếp hạng (sau khi kết thúc)</label>
        <label className="flex items-center gap-2"><input type="checkbox" className="size-5" checked={f.publish} onChange={(e) => setF({ ...f, publish: e.target.checked })} />Mở cuộc thi ngay (nếu không, lưu bản nháp)</label>
      </div>
      <fieldset className="space-y-3 sm:col-span-2"><legend className="mb-1 font-bold">Cấu trúc đề: {total} câu</legend>
        {rules.map((r, i) => (
          <div key={i} className="grid items-end gap-2 sm:grid-cols-[minmax(0,2fr)_6rem_9rem_auto]">
            <Select label="Lĩnh vực" value={r.categoryId} onChange={(e) => setRules(rules.map((x, j) => j === i ? { ...x, categoryId: e.target.value } : x))}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.total} câu)</option>)}</Select>
            <Field label="Số câu" type="number" min={1} max={200} value={r.count} onChange={(e) => setRules(rules.map((x, j) => j === i ? { ...x, count: Number(e.target.value) } : x))} />
            <Select label="Độ khó" value={r.difficulty} onChange={(e) => setRules(rules.map((x, j) => j === i ? { ...x, difficulty: e.target.value as "" } : x))}>
              <option value="">Mọi độ khó</option><option value="1">Dễ</option><option value="2">Trung bình</option><option value="3">Khó</option></Select>
            <div className="flex items-center gap-2 pb-2 text-sm">
              <span className={r.count > avail(r) ? "font-semibold text-brand-600" : "text-stone-600"}>Có {avail(r)}</span>
              {rules.length > 1 && <Button type="button" variant="secondary" onClick={() => setRules(rules.filter((_, j) => j !== i))}>Bỏ</Button>}
            </div>
          </div>))}
        {rules.length < categories.length && <Button type="button" variant="secondary" onClick={() => setRules([...rules, { categoryId: categories.find((c) => !rules.some((r) => r.categoryId === c.id))!.id, count: 5, difficulty: "" }])}>Thêm lĩnh vực</Button>}
        {categories.length === 0 && <p className="text-brand-700">Ngân hàng chưa có câu hỏi đã duyệt. Hãy thêm câu hỏi trước.</p>}
      </fieldset>
      {err && <div className="sm:col-span-2"><ErrorBox message={err} /></div>}
      <Button type="submit" disabled={busy || categories.length === 0} className="sm:col-span-2">{busy ? "Đang tạo…" : "Tạo cuộc thi"}</Button>
    </form></Card>
  );
}

function ContestPanel({ id, title, starts, ends, orgs, onChanged }: { id: string; title: string; starts: string; ends: string; orgs: { id: string; name: string }[]; onChanged: () => void }) {
  const toast = useToast();
  const roster = useAsync(() => adminService.roster(id), id);
  const [codes, setCodes] = useState(""); const [orgIds, setOrgIds] = useState<string[]>([]);
  const [times, setTimes] = useState({ s: toLocal(starts), e: toLocal(ends) });
  const [search, setSearch] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => setTimes({ s: toLocal(starts), e: toLocal(ends) }), [starts, ends]);

  async function run(fn: () => Promise<string | void>) {
    setBusy(true);
    try { const m = await fn(); if (m) toast("success", m); roster.retry(); onChanged(); }
    catch (e) { toast("error", (e as Error).message); }
    finally { setBusy(false); }
  }
  const setStatus = (s: ContestState) => run(async () => { await adminService.setStatus(id, s); return `Đã chuyển sang: ${stateLabel[s]}.`; });
  const add = () => run(async () => {
    const list = codes.split(/[\s,;]+/).map((c) => c.trim()).filter(Boolean);
    const r = await adminService.addParticipants(id, list, orgIds);
    setCodes(""); setOrgIds([]);
    if (r.notFound.length) toast("info", `Không tìm thấy hoặc ngoài quyền quản lý: ${r.notFound.slice(0, 10).join(", ")}${r.notFound.length > 10 ? "…" : ""}`);
    return `Đã thêm ${r.added} người. Tổng: ${r.total}.`;
  });
  const items = roster.data?.items.filter((i) => `${i.code} ${i.fullName}`.toLowerCase().includes(search.toLowerCase())) ?? [];

  return (
    <Card className="mt-6 space-y-6" >
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Trạng thái cuộc thi">
        <Button disabled={busy} onClick={() => setStatus("published")}>Mở cuộc thi</Button>
        <Button disabled={busy} variant="secondary" onClick={() => setStatus("suspended")}>Tạm dừng</Button>
        <Button disabled={busy} variant="secondary" onClick={() => setStatus("draft")}>Về bản nháp</Button>
        <Button disabled={busy} variant="secondary" onClick={() => confirm("Lưu trữ cuộc thi? Thí sinh sẽ không còn thấy cuộc thi này.") && setStatus("archived")}>Lưu trữ</Button>
      </div>
      <div className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <Field label="Bắt đầu" type="datetime-local" value={times.s} onChange={(e) => setTimes({ ...times, s: e.target.value })} />
        <Field label="Kết thúc" type="datetime-local" value={times.e} onChange={(e) => setTimes({ ...times, e: e.target.value })} />
        <Button disabled={busy} variant="secondary" onClick={() => run(async () => { await adminService.reschedule(id, toIso(times.s), toIso(times.e)); return "Đã đổi lịch thi."; })}>Lưu lịch</Button>
      </div>
      <div className="space-y-3">
        <h3 className="font-bold">Thêm thí sinh vào danh sách dự thi</h3>
        <label className="block text-sm font-semibold">Mã cán bộ hoặc mã đăng nhập (mỗi mã một dòng, hoặc cách nhau bằng dấu phẩy)
          <textarea rows={4} className="mt-1 block w-full rounded-lg border border-stone-300 p-3 font-mono text-base" value={codes} onChange={(e) => setCodes(e.target.value)} /></label>
        {orgs.length > 0 && <fieldset><legend className="text-sm font-semibold">Hoặc thêm toàn bộ thí sinh của đơn vị (gồm đơn vị cấp dưới)</legend>
          <div className="mt-1 flex flex-wrap gap-3">{orgs.map((o) => (
            <label key={o.id} className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-5" checked={orgIds.includes(o.id)}
              onChange={(e) => setOrgIds(e.target.checked ? [...orgIds, o.id] : orgIds.filter((x) => x !== o.id))} />{o.name}</label>))}</div></fieldset>}
        <Button disabled={busy || (!codes.trim() && orgIds.length === 0)} onClick={add}>Thêm vào danh sách</Button>
      </div>
      <div className="space-y-3">
        <h3 className="font-bold">Danh sách dự thi {roster.data && <span className="font-normal text-stone-600">({roster.data.total} người, {roster.data.submitted} đã nộp bài)</span>}</h3>
        {roster.loading && <Loading />}
        {roster.error && <ErrorBox message={roster.error} onRetry={roster.retry} />}
        {roster.data && roster.data.items.length > 0 && <>
          <Field label="Tìm theo mã hoặc tên" value={search} onChange={(e) => setSearch(e.target.value)} />
          <Table head={["Mã", "Họ và tên", "Đơn vị", "Đã thi", "Lượt thêm", "Trạng thái", ""]}
            rows={items.map((i) => [i.code, i.fullName, i.unit ?? "", i.attempts, i.extraAttempts,
              i.status === "active" ? <Badge key="s" tone="green">Dự thi</Badge> : <Badge key="s" tone="gray">Đã khóa</Badge>,
              <div key="a" className="flex gap-2">
                <Button variant="secondary" disabled={busy} onClick={() => { const v = prompt(`Số lượt thi thêm cho ${i.fullName} (0 đến 10):`, String(i.extraAttempts)); if (v !== null) void run(async () => { await adminService.grantExtraAttempts(id, i.code, Number(v)); return "Đã cập nhật lượt thêm."; }); }}>Thêm lượt</Button>
                <Button variant="secondary" disabled={busy} onClick={() => confirm(`Rút ${i.fullName} khỏi danh sách? Nếu đã có bài, chỉ khóa, kết quả vẫn giữ.`) && void run(async () => (await adminService.removeParticipant(id, i.code)) === "locked" ? "Đã khóa (thí sinh đã có bài làm, kết quả được giữ)." : "Đã rút khỏi danh sách.")}>Rút</Button>
              </div>])} />
          {roster.data.items.length >= 500 && <p className="text-sm text-stone-600">Chỉ hiện 500 người đầu tiên. Dùng ô tìm kiếm hoặc xuất báo cáo.</p>}
        </>}
        {roster.data && roster.data.items.length === 0 && <Empty>Chưa có ai trong danh sách.</Empty>}
      </div>
      {DEMO_MODE && <p className="text-sm text-amber-800">Bản xem trước: dữ liệu giả, mất khi tải lại trang.</p>}
    </Card>
  );
}
