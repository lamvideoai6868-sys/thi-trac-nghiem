"use server";
/** Mỗi hàm ở đây là một cửa vào máy chủ: ai cũng gọi được, nên hàm nào cũng tự kiểm tra quyền. */
import { decideAccess, type Account } from "@/lib/access";
import { ACCOUNT_DOMAIN } from "@/lib/supabase/env";
import { currentAccount } from "@/server/account";
import * as core from "@/server/accounts/core";
import { parseCsv } from "@/server/accounts/csv";
import { supabaseGateway } from "@/server/accounts/gateway";
import { parseXlsx } from "@/server/accounts/xlsx";

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

async function run<T>(work: (gw: core.Gateway, me: Account) => Promise<T>): Promise<Result<T>> {
  try {
    const me = await currentAccount();
    if (decideAccess(me, "staff") !== "ok") return { ok: false, error: "Phiên đã hết hạn hoặc bạn không có quyền. Hãy đăng nhập lại." };
    return { ok: true, data: await work(await supabaseGateway(), me!) };
  } catch (e) {
    if (e instanceof core.UserError) return { ok: false, error: e.message };
    console.error(e);
    return { ok: false, error: "Máy chủ gặp lỗi. Thử lại sau." };
  }
}

export interface AccountRow {
  id: string; username: string; full_name: string; code: string | null; organization_id: string | null;
  organization: string | null; status: string; must_change_password: boolean; roles: string; total: number;
}
const PAGE = 50;

export async function listAccounts(f: { search: string; org: string; status: string; page: number }) {
  return run((gw) => gw.rpc<AccountRow[]>("account_list", {
    p_search: f.search, p_org: f.org || null, p_status: f.status, p_limit: PAGE, p_offset: f.page * PAGE,
  }));
}
export async function createAccount(input: core.AccountInput) {
  return run((gw, me) => core.createAccount(gw, me.id, input, ACCOUNT_DOMAIN));
}
export async function updateAccount(id: string, input: core.AccountInput) {
  return run((gw) => core.updateAccount(gw, id, input, ACCOUNT_DOMAIN));
}
export async function setLocked(id: string, locked: boolean) {
  return run((gw) => core.setLocked(gw, id, locked));
}
export async function resetPassword(id: string) {
  return run((gw) => core.resetPassword(gw, id));
}
export async function previewImport(form: FormData) {
  return run(async (gw) => {
    const file = form.get("file");
    if (!(file instanceof File)) throw new core.UserError("Chưa chọn tệp.");
    if (file.size > 900_000) throw new core.UserError("Tệp quá lớn (tối đa 900 KB). Hãy chia nhỏ danh sách.");
    const bytes = Buffer.from(await file.arrayBuffer());
    const name = file.name.toLowerCase();
    let table: string[][];
    if (name.endsWith(".xlsx")) {
      try { table = parseXlsx(bytes); } catch { throw new core.UserError("Không đọc được tệp Excel. Hãy lưu lại dạng .xlsx."); }
    } else if (name.endsWith(".csv")) {
      try { table = parseCsv(new TextDecoder("utf-8", { fatal: true }).decode(bytes)); }
      catch { throw new core.UserError("Hãy lưu tệp dạng 'CSV UTF-8' để không lỗi tiếng Việt."); }
    } else throw new core.UserError("Chỉ nhận tệp .xlsx hoặc .csv.");
    return core.readImportTable(table, await gw.rpc<core.Organization[]>("account_organizations"));
  });
}
export async function importBatch(rows: core.AccountInput[]) {
  return run((gw, me) => core.importBatch(gw, me.id, rows, ACCOUNT_DOMAIN));
}
