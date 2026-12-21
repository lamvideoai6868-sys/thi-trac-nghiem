import { decideAccess } from "@/lib/access";
import { currentAccount } from "@/server/account";
import { toCsv } from "@/server/accounts/csv";
import { supabaseGateway } from "@/server/accounts/gateway";

/** Xuất danh sách tài khoản. Không bao giờ có cột mật khẩu. */
export async function GET(request: Request) {
  const access = decideAccess(await currentAccount(), "staff");
  if (access !== "ok") return new Response("Không có quyền.", { status: access === "login" ? 401 : 403 });
  const q = new URL(request.url).searchParams;
  const gw = await supabaseGateway();
  const rows = await gw.rpc<{ code: string; username: string; full_name: string; organization: string; status: string; roles: string }[]>(
    "account_export", { p_search: q.get("search") ?? "", p_org: q.get("org") || null, p_status: q.get("status") ?? "" });
  const csv = toCsv([
    ["Mã thí sinh", "Tên đăng nhập", "Họ và tên", "Đơn vị", "Trạng thái", "Vai trò"],
    ...rows.map((r) => [r.code, r.username, r.full_name, r.organization, r.status === "active" ? "Hoạt động" : "Đã khóa", r.roles]),
  ]);
  return new Response(csv, { headers: {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": 'attachment; filename="danh-sach-tai-khoan.csv"',
    "Cache-Control": "no-store",
  } });
}
