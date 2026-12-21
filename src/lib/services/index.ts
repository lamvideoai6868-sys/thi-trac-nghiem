import type { ExamService } from "./types";
import { mockService } from "@/lib/mock/service";
import { examMethods } from "./exam";
import { currentUser, signIn, signOut } from "./supabase";

export { DEMO_MODE } from "./mode";
import { DEMO_MODE } from "./mode";

/** Bản thật: mọi chức năng đã nối Supabase. Danh sách tài khoản dùng trang quản lý tài khoản riêng (server actions). */
const real: ExamService = {
  signIn, signOut, currentUser,
  ...examMethods,
  listUsers: async () => { throw new Error("Danh sách tài khoản nằm ở trang Quản lý tài khoản."); },
};

export const service: ExamService = DEMO_MODE ? mockService : real;
