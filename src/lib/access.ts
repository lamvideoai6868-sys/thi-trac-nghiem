/** Quy tắc ai được vào đâu. Dùng chung cho máy chủ và giao diện. */
export interface Account {
  id: string;
  username: string;
  full_name: string;
  code: string | null;
  organization: string | null;
  status: "active" | "locked" | "archived";
  must_change_password: boolean;
  roles: string[];
}

export type Area = "signed-in" | "staff" | "admin";
export type Access = "ok" | "login" | "locked" | "change-password" | "forbidden";

export function decideAccess(a: Account | null, area: Area): Access {
  if (!a) return "login";
  if (a.status !== "active") return "locked";
  if (a.must_change_password) return "change-password";
  const admin = a.roles.includes("system_admin");
  if (area === "admin") return admin ? "ok" : "forbidden";
  if (area === "staff") return admin || a.roles.includes("organizer") ? "ok" : "forbidden";
  return "ok";
}

export const loginEmail = (name: string, domain: string) => {
  const v = name.trim().toLowerCase();
  return v.includes("@") ? v : `${v}@${domain}`;
};

export function passwordProblem(password: string): string | null {
  if (password.length < 10) return "Mật khẩu cần ít nhất 10 ký tự.";
  if (!/[a-z]/i.test(password) || !/\d/.test(password)) return "Mật khẩu cần có cả chữ và số.";
  return null;
}
