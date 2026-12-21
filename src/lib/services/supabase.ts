import { loginEmail, type Account } from "@/lib/access";
import type { User } from "@/lib/types";
import { browserClient } from "@/lib/supabase/browser";
import { ACCOUNT_DOMAIN } from "@/lib/supabase/env";

const toUser = (a: Account): User => ({
  id: a.id, username: a.code ?? a.username, fullName: a.full_name, unit: a.organization ?? "",
  role: a.roles.includes("system_admin") ? "admin" : a.roles.includes("organizer") ? "organizer" : "candidate",
  active: a.status === "active", mustChangePassword: a.must_change_password,
});

/** Đăng nhập chạy từ trình duyệt để giới hạn chống dò mật khẩu tính theo máy người dùng. */
export async function currentUser(): Promise<User | null> {
  const supabase = browserClient();
  const { data: session } = await supabase.auth.getSession(); // chỉ để hiển thị; máy chủ tự xác minh
  if (!session.session) return null;
  const { data, error } = await supabase.rpc("account_me");
  if (error) return null;
  const account = data as Account | null;
  if (!account || account.status !== "active") { await supabase.auth.signOut({ scope: "local" }); return null; }
  return toUser(account);
}

export async function signIn(name: string, password: string): Promise<User> {
  const { error } = await browserClient().auth.signInWithPassword({ email: loginEmail(name, ACCOUNT_DOMAIN), password });
  if (error) {
    if (error.status === 429) throw new Error("Thử quá nhiều lần. Đợi vài phút rồi đăng nhập lại.");
    // Một thông báo chung: không cho người lạ biết mã nào có thật
    throw new Error("Tên đăng nhập hoặc mật khẩu không đúng, hoặc tài khoản đã bị khóa.");
  }
  const user = await currentUser();
  if (!user) throw new Error("Tài khoản đã bị khóa hoặc chưa được kích hoạt. Liên hệ Ban tổ chức.");
  return user;
}

export async function signOut(): Promise<void> {
  await browserClient().auth.signOut({ scope: "local" });
}

export async function changePassword(password: string): Promise<void> {
  const { error } = await browserClient().auth.updateUser({ password });
  if (error) throw new Error(error.code === "same_password" ? "Mật khẩu mới phải khác mật khẩu cũ." : "Không đổi được mật khẩu. Đăng nhập lại rồi thử.");
}
