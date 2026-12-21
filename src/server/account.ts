import "server-only";
import { redirect } from "next/navigation";
import { decideAccess, type Account, type Area } from "@/lib/access";
import { serverClient } from "@/lib/supabase/server";

/** Xác minh phiên với máy chủ Auth rồi đọc trạng thái, vai trò mới nhất trong CSDL. */
export async function currentAccount(): Promise<Account | null> {
  const supabase = await serverClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const me = await supabase.rpc("account_me");
  return me.error ? null : (me.data as Account | null);
}

/** Đặt ở đầu mỗi trang cần bảo vệ. */
export async function requirePage(area: Area): Promise<Account> {
  const account = await currentAccount();
  const access = decideAccess(account, area);
  if (access === "login" || access === "locked") redirect("/dang-nhap");
  if (access === "change-password") redirect("/doi-mat-khau");
  if (access === "forbidden") redirect("/");
  return account!;
}
