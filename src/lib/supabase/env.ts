/** Hai giá trị công khai. Khóa bí mật KHÔNG đặt ở đây. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
/** Đuôi email nội bộ cho tài khoản đăng nhập bằng mã. Đã tạo tài khoản rồi thì không đổi. */
export const ACCOUNT_DOMAIN = process.env.NEXT_PUBLIC_ACCOUNT_DOMAIN || "taikhoan.internal";
