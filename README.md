# Hệ thống thi tìm hiểu pháp luật và nghiệp vụ

Next.js 16, TypeScript, Tailwind, Supabase (Auth, PostgreSQL, RLS), Vercel.

- Triển khai từng bước: `../HUONG-DAN-TRIEN-KHAI.md`
- SQL và bài kiểm thử: `../csdl/` (xem `../csdl/kiem-thu/README.md`)
- Chạy thử giao diện với dữ liệu mẫu: `cp .env.example .env.local`, đặt `NEXT_PUBLIC_DEMO_MODE=true`, `npm install`, `npm run dev`. Mật khẩu mẫu `123456`, mã dự thi mẫu `MAU123`.
- Bản thật: `NEXT_PUBLIC_DEMO_MODE=false` và các biến Supabase trong `.env.example`.

Nguyên tắc: đáp án đúng không bao giờ gửi xuống trình duyệt; chọn đề, chấm điểm, kiểm tra quyền và đếm lượt thi đều ở CSDL; khóa bí mật chỉ ở `src/lib/supabase/admin.ts`.
