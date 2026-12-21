"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Badge, Card, Empty, ErrorBox, Field, Loading, PageHeader, Select, Table } from "@/components/ui";
import { Button, buttonClass } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import type { ImportRow, Organization } from "@/server/accounts/core";
import { toCsv } from "@/server/accounts/csv";
import * as api from "./actions";

/** Mật khẩu tạm chỉ nằm trong bộ nhớ trang, không hiện thành chữ. */
interface Secret { code: string; fullName: string; password: string }
const empty = { id: "", code: "", fullName: "", orgId: "", organizer: false };

function download(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AccountsClient({ myId, isAdmin, orgs }: { myId: string; isAdmin: boolean; orgs: Organization[] }) {
  const toast = useToast();
  const [filter, setFilter] = useState({ search: "", org: "", status: "", page: 0 });
  const [rows, setRows] = useState<api.AccountRow[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<typeof empty | null>(null);
  const [confirm, setConfirm] = useState<{ text: string; go: () => void } | null>(null);
  const [secrets, setSecrets] = useState<Secret[]>([]);
  const [preview, setPreview] = useState<ImportRow[] | null>(null);
  const [report, setReport] = useState<string[]>([]);
  const [progress, setProgress] = useState("");

  const load = useCallback(async () => {
    const r = await api.listAccounts(filter);
    if (r.ok) { setRows(r.data); setError(""); } else setError(r.error);
  }, [filter]);
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [load]);

  async function act<T>(call: Promise<api.Result<T>>, done: string, then?: (data: T) => void) {
    setBusy(true);
    try {
      const r = await call;
      if (!r.ok) return toast("error", r.error);
      toast("success", done);
      then?.(r.data);
      await load();
    } catch { toast("error", "Mất kết nối máy chủ."); }
    finally { setBusy(false); }
  }

  function save(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    const input = { code: form.code.trim(), fullName: form.fullName, orgId: form.orgId, organizer: form.organizer };
    if (form.id) void act(api.updateAccount(form.id, input), "Đã lưu", () => setForm(null));
    else void act(api.createAccount(input), "Đã tạo tài khoản", (a) => { setForm(null); setSecrets([a]); });
  }

  async function choose(file: File | undefined) {
    if (!file) return;
    const data = new FormData();
    data.set("file", file);
    setPreview(null); setReport([]); setBusy(true);
    const r = await api.previewImport(data).catch(() => null);
    setBusy(false);
    if (!r) return toast("error", "Không tải được tệp lên.");
    r.ok ? setPreview(r.data) : toast("error", r.error);
  }

  async function runImport() {
    const valid = (preview ?? []).filter((r) => !r.problem);
    const made: Secret[] = [], failed: string[] = [];
    setBusy(true); setSecrets([]);
    for (let i = 0; i < valid.length; i += 10) {
      setProgress(`Đang tạo ${i + 1}–${Math.min(i + 10, valid.length)} / ${valid.length}`);
      const r = await api.importBatch(valid.slice(i, i + 10)).catch(() => null);
      if (!r || !r.ok) { failed.push(`Dừng ở người thứ ${i + 1}: ${r ? r.error : "mất kết nối"}. Kiểm tra danh sách rồi dùng "Đặt lại mật khẩu" cho người đã tạo mà chưa có phiếu.`); break; }
      for (const x of r.data) x.password ? made.push(x as Secret) : failed.push(`${x.code}: ${x.error}`);
      setSecrets([...made]); // giữ phiếu kể cả khi đợt sau lỗi
    }
    setProgress(""); setBusy(false); setPreview(null); setReport(failed);
    toast(made.length ? "success" : "error", `Đã tạo ${made.length}/${valid.length} tài khoản`);
    await load();
  }

  const total = rows?.[0]?.total ?? 0;
  const orgName = (id: string | null) => orgs.find((o) => o.id === id)?.name;
  const exportUrl = `/quan-tri/tai-khoan/xuat?${new URLSearchParams({ search: filter.search, org: filter.org, status: filter.status })}`;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Quản lý tài khoản" actions={
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setForm({ ...empty, orgId: orgs[0]?.id ?? "" })}>Tạo tài khoản</Button>
          <a className={buttonClass("secondary")} href={exportUrl}>Xuất danh sách</a>
        </div>
      } />

      <Card>
        <label className="block text-sm font-semibold">Nhập danh sách từ Excel hoặc CSV (cột: Mã thí sinh, Họ và tên, Mã đơn vị)
          <input type="file" accept=".xlsx,.csv" disabled={busy} className="mt-2 block w-full text-sm font-normal"
            onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        {preview && (
          <div className="mt-3 flex flex-col gap-2 text-sm">
            <p>{preview.length} dòng: <b>{preview.filter((r) => !r.problem).length}</b> hợp lệ, <b>{preview.filter((r) => r.problem).length}</b> lỗi.</p>
            <ul className="max-h-40 overflow-y-auto text-brand-700">{preview.filter((r) => r.problem).map((r) => <li key={r.line}>Dòng {r.line} ({r.code || "thiếu mã"}): {r.problem}</li>)}</ul>
            <div className="flex gap-2">
              <Button disabled={busy || preview.every((r) => r.problem)} onClick={() => void runImport()}>Tạo các tài khoản hợp lệ</Button>
              <Button variant="secondary" disabled={busy} onClick={() => setPreview(null)}>Hủy</Button>
            </div>
          </div>
        )}
        {progress && <p role="status" className="mt-2 text-sm font-semibold">{progress}. Đừng đóng trang.</p>}
        {report.length > 0 && <ul className="mt-2 max-h-40 overflow-y-auto text-sm text-brand-700">{report.map((t) => <li key={t}>{t}</li>)}</ul>}
      </Card>

      {secrets.length > 0 && (
        <Card className="border-gold-400">
          <p className="font-bold">Mật khẩu tạm của {secrets.length === 1 ? `${secrets[0].code} (${secrets[0].fullName})` : `${secrets.length} tài khoản`}: ••••••••••••</p>
          <p className="mt-1 text-sm text-stone-600">Chỉ lấy được lúc này. Giao riêng cho từng người, xong thì xóa. Người dùng phải đổi ở lần đăng nhập đầu.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {secrets.length === 1 && <Button onClick={() => navigator.clipboard.writeText(secrets[0].password).then(() => toast("success", "Đã sao chép"), () => toast("error", "Trình duyệt không cho sao chép, hãy tải phiếu."))}>Sao chép mật khẩu</Button>}
            <Button variant="secondary" onClick={() => download("phieu-mat-khau-tam.csv", toCsv([["Mã", "Họ và tên", "Mật khẩu tạm"], ...secrets.map((s) => [s.code, s.fullName, s.password])]))}>Tải phiếu mật khẩu</Button>
            <Button variant="secondary" disabled={busy} onClick={() => setSecrets([])}>Đã giao xong, xóa khỏi màn hình</Button>
          </div>
        </Card>
      )}

      {form && (
        <Card>
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-3">
            <Field label="Mã thí sinh" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required />
            <Field label="Họ và tên" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
            <Select label="Đơn vị" value={form.orgId} onChange={(e) => setForm({ ...form, orgId: e.target.value })}>
              <option value="">Chọn đơn vị</option>
              {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </Select>
            {isAdmin && !form.id && (
              <label className="flex items-center gap-2 text-sm sm:col-span-3">
                <input type="checkbox" className="size-5" checked={form.organizer} onChange={(e) => setForm({ ...form, organizer: e.target.checked })} />
                Cấp quyền Ban tổ chức cho đơn vị này
              </label>
            )}
            <div className="flex gap-2 sm:col-span-3">
              <Button type="submit" disabled={busy}>{form.id ? "Lưu thay đổi" : "Tạo"}</Button>
              <Button variant="secondary" onClick={() => setForm(null)}>Hủy</Button>
            </div>
          </form>
        </Card>
      )}

      {confirm && (
        <Card className="border-brand-600">
          <p role="alert" className="font-semibold">{confirm.text}</p>
          <div className="mt-3 flex gap-2">
            <Button variant="danger" disabled={busy} onClick={() => { confirm.go(); setConfirm(null); }}>Đồng ý</Button>
            <Button variant="secondary" onClick={() => setConfirm(null)}>Hủy</Button>
          </div>
        </Card>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Tìm kiếm" value={filter.search} placeholder="Tên hoặc mã" onChange={(e) => setFilter({ ...filter, search: e.target.value, page: 0 })} />
        <Select label="Đơn vị" value={filter.org} onChange={(e) => setFilter({ ...filter, org: e.target.value, page: 0 })}>
          <option value="">Tất cả đơn vị</option>
          {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </Select>
        <Select label="Trạng thái" value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value, page: 0 })}>
          <option value="">Tất cả</option><option value="active">Hoạt động</option><option value="locked">Đã khóa</option>
        </Select>
      </div>

      {error && <ErrorBox message={error} onRetry={() => void load()} />}
      {!rows && !error && <Loading />}
      {rows?.length === 0 && <Empty>Không có tài khoản phù hợp.</Empty>}
      {!!rows?.length && <Table head={["Mã", "Họ và tên", "Đơn vị", "Vai trò", "Trạng thái", "Thao tác"]}
        rows={rows.map((u) => [
          u.code ?? u.username, u.full_name, u.organization ?? orgName(u.organization_id) ?? "Chưa có",
          u.roles.includes("system_admin") ? "Quản trị" : u.roles.includes("organizer") ? "Ban tổ chức" : u.roles ? "Cán bộ quản lý" : "Thí sinh",
          <span key="s" className="flex flex-col items-start gap-1">
            <Badge tone={u.status === "active" ? "green" : "red"}>{u.status === "active" ? "Hoạt động" : "Đã khóa"}</Badge>
            {u.must_change_password && <Badge tone="amber">Chưa đổi mật khẩu</Badge>}
          </span>,
          u.id === myId ? "Tài khoản của bạn" : (
            <span key="a" className="flex gap-2">
              <Button variant="secondary" disabled={busy} onClick={() => setForm({ id: u.id, code: u.code ?? u.username, fullName: u.full_name, orgId: u.organization_id ?? "", organizer: false })}>Sửa</Button>
              <Button variant={u.status === "active" ? "danger" : "secondary"} disabled={busy}
                onClick={() => setConfirm({ text: `${u.status === "active" ? "Khóa" : "Mở khóa"} tài khoản ${u.code ?? u.username}?`, go: () => void act(api.setLocked(u.id, u.status === "active"), "Đã cập nhật") })}>
                {u.status === "active" ? "Khóa" : "Mở"}
              </Button>
              <Button variant="secondary" disabled={busy || secrets.length > 1}
                onClick={() => setConfirm({ text: `Đặt lại mật khẩu cho ${u.code ?? u.username}? Mật khẩu cũ sẽ mất hiệu lực.`, go: () => void act(api.resetPassword(u.id), "Đã đặt lại mật khẩu", (password) => setSecrets([{ code: u.code ?? u.username, fullName: u.full_name, password }])) })}>
                Đặt lại mật khẩu
              </Button>
            </span>
          ),
        ])} />}
      {total > 50 && (
        <div className="flex items-center justify-between text-sm">
          <Button variant="secondary" disabled={filter.page === 0} onClick={() => setFilter({ ...filter, page: filter.page - 1 })}>Trang trước</Button>
          <span>Trang {filter.page + 1} / {Math.ceil(total / 50)} ({total} tài khoản)</span>
          <Button variant="secondary" disabled={(filter.page + 1) * 50 >= total} onClick={() => setFilter({ ...filter, page: filter.page + 1 })}>Trang sau</Button>
        </div>
      )}
    </div>
  );
}
