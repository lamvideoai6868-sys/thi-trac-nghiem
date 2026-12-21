/** Nghiệp vụ tài khoản. Không phụ thuộc Next hay Supabase để kiểm thử được. */
import { randomInt } from "node:crypto";
import { loginEmail } from "../../lib/access";

export interface Gateway {
  /** Gọi hàm CSDL với quyền của người đang đăng nhập. CSDL tự kiểm tra quyền. */
  rpc<T = unknown>(fn: string, args?: Record<string, unknown>): Promise<T>;
  /** Ba hàm dưới dùng khóa bí mật, chỉ gọi sau khi rpc đã cho phép. */
  createUser(email: string, password: string, createdBy: string): Promise<string>;
  updateUser(id: string, patch: { password?: string; email?: string; ban_duration?: string }): Promise<void>;
  deleteUser(id: string): Promise<void>;
}

/** Lỗi có nội dung an toàn để hiện cho người dùng. */
export class UserError extends Error {}

export interface AccountInput { code: string; fullName: string; orgId: string; organizer?: boolean }
export interface Organization { id: string; code: string; name: string }

export function temporaryPassword(length = 12): string {
  // bỏ các ký tự dễ nhầm: 0 O 1 l I
  const sets = ["abcdefghijkmnpqrstuvwxyz", "ABCDEFGHJKLMNPQRSTUVWXYZ", "23456789"];
  const all = sets.join("");
  const chars = sets.map((s) => s[randomInt(s.length)]);
  while (chars.length < length) chars.push(all[randomInt(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

export function inputProblem(a: AccountInput): string | null {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]{2,31}$/.test(a.code)) return "Mã cần 3 đến 32 ký tự: chữ không dấu, số, dấu . _ -";
  const name = a.fullName.trim();
  if (name.length < 2 || name.length > 100) return "Họ tên cần 2 đến 100 ký tự.";
  if (!a.orgId) return "Chưa chọn đơn vị hoặc đơn vị không thuộc quyền quản lý.";
  return null;
}

export async function createAccount(gw: Gateway, actorId: string, input: AccountInput, domain: string) {
  const problem = inputProblem(input);
  if (problem) throw new UserError(problem);
  await gw.rpc("account_check_create", { p_org: input.orgId, p_code: input.code }); // kiểm tra quyền TRƯỚC
  const password = temporaryPassword();
  const id = await gw.createUser(loginEmail(input.code, domain), password, actorId);
  try {
    await gw.rpc("account_setup", { p_id: id, p_code: input.code, p_full_name: input.fullName, p_org: input.orgId, p_organizer: !!input.organizer });
  } catch (e) {
    await gw.deleteUser(id); // không để lại tài khoản dở dang
    throw e;
  }
  return { id, code: input.code, fullName: input.fullName.trim(), password };
}

export async function updateAccount(gw: Gateway, id: string, input: AccountInput, domain: string) {
  const problem = inputProblem(input);
  if (problem) throw new UserError(problem);
  const args = { p_id: id, p_code: input.code, p_full_name: input.fullName, p_org: input.orgId };
  const oldCode = await gw.rpc<string | null>("account_update", args);
  if (!oldCode) return;
  try {
    await gw.updateUser(id, { email: loginEmail(input.code, domain) });
  } catch (e) {
    await gw.rpc("account_update", { ...args, p_code: oldCode });
    throw e;
  }
}

export async function setLocked(gw: Gateway, id: string, locked: boolean) {
  await gw.rpc("account_set_status", { p_id: id, p_status: locked ? "locked" : "active" }); // chặn quyền ngay
  await gw.updateUser(id, { ban_duration: locked ? "876000h" : "none" }); // chặn đăng nhập, làm mới phiên
}

export async function resetPassword(gw: Gateway, id: string) {
  await gw.rpc("account_assert_manage", { p_id: id });
  const password = temporaryPassword();
  await gw.updateUser(id, { password });
  await gw.rpc("account_mark_reset", { p_id: id }); // bắt đổi lại, ghi nhật ký
  return password;
}

export interface ImportRow { line: number; code: string; fullName: string; orgId: string; organization: string; problem: string | null }

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]/g, "");

export function readImportTable(table: string[][], orgs: Organization[], maxRows = 2000): ImportRow[] {
  const head = (table[0] ?? []).map(plain);
  const column = (...names: string[]) => head.findIndex((h) => names.includes(h));
  const code = column("mathisinh", "macanbo", "ma");
  const name = column("hovaten", "hoten");
  const org = column("madonvi", "donvi");
  if (code < 0 || name < 0 || org < 0) throw new UserError("Dòng đầu phải có ba cột: Mã thí sinh, Họ và tên, Mã đơn vị.");
  const body = table.slice(1).map((r, i) => ({ r, line: i + 2 })).filter(({ r }) => r.some((c) => c?.trim()));
  if (!body.length) throw new UserError("Tệp không có dòng dữ liệu nào.");
  if (body.length > maxRows) throw new UserError(`Mỗi lần nhập tối đa ${maxRows} người.`);
  const seen = new Set<string>();
  return body.map(({ r, line }) => {
    const get = (i: number) => (r[i] ?? "").trim();
    const unit = get(org);
    const found = orgs.find((o) => plain(o.code) === plain(unit)) ?? orgs.find((o) => plain(o.name) === plain(unit));
    const row = { line, code: get(code), fullName: get(name), orgId: found?.id ?? "", organization: found?.name ?? unit };
    let problem = inputProblem(row);
    if (!problem && seen.has(row.code.toLowerCase())) problem = "Mã bị trùng trong tệp.";
    seen.add(row.code.toLowerCase());
    return { ...row, problem };
  });
}

export async function importBatch(gw: Gateway, actorId: string, rows: AccountInput[], domain: string) {
  if (rows.length > 20) throw new UserError("Mỗi đợt tối đa 20 người.");
  const results: { code: string; fullName: string; password?: string; error?: string }[] = [];
  for (const row of rows) {
    const base = { code: String(row.code), fullName: String(row.fullName) };
    try {
      // Nhập từ tệp chỉ tạo thí sinh, không bao giờ cấp quyền
      const made = await createAccount(gw, actorId, { ...base, orgId: String(row.orgId), organizer: false }, domain);
      results.push({ ...base, password: made.password });
    } catch (e) {
      results.push({ ...base, error: e instanceof UserError ? e.message : "Lỗi máy chủ." });
    }
  }
  return results;
}
