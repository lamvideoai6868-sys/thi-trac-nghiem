// DỮ LIỆU MẪU: người, đơn vị, điểm số đều hư cấu. Xóa thư mục lib/mock khi nối máy chủ thật.
import type { BankQuestion, Contest, RankingRow, Statistics, User } from "@/lib/types";

export const users: User[] = [
  { id: "u1", username: "thisinh", fullName: "Thí sinh Mẫu A", unit: "Đơn vị mẫu 1", role: "candidate", active: true },
  { id: "u2", username: "quantri", fullName: "Quản trị viên Mẫu", unit: "Ban tổ chức", role: "admin", active: true },
  { id: "u3", username: "thisinh2", fullName: "Thí sinh Mẫu B", unit: "Đơn vị mẫu 2", role: "candidate", active: true },
  { id: "u4", username: "thisinh3", fullName: "Thí sinh Mẫu C", unit: "Đơn vị mẫu 3", role: "candidate", active: false },
];

const rules = [
  "Mỗi thí sinh chỉ được thi đúng số lượt đã cấp.",
  "Đồng hồ tiếp tục chạy kể cả khi mất kết nối.",
  "Hết giờ, hệ thống tự nộp bài.",
  "Không sử dụng tài liệu trong thời gian làm bài.",
];

export const contests: Contest[] = [
  { id: "phap-luat-2026", title: "Tìm hiểu Hiến pháp và pháp luật", summary: "Kiến thức pháp luật cơ bản dành cho cán bộ, chiến sĩ.", status: "open", startsAt: "2026-12-15T08:00:00+07:00", endsAt: "2026-12-31T17:00:00+07:00", durationMinutes: 10, questionCount: 5, maxAttempts: 2, requiresCode: false, rules },
  { id: "nghiep-vu-q1", title: "Nghiệp vụ phòng cháy, chữa cháy cơ bản", summary: "Cuộc thi có mã dự thi, dành cho đối tượng được chỉ định.", status: "open", startsAt: "2026-12-16T08:00:00+07:00", endsAt: "2026-12-25T17:00:00+07:00", durationMinutes: 8, questionCount: 5, maxAttempts: 1, requiresCode: true, rules },
  { id: "an-ninh-mang", title: "An toàn thông tin trên không gian mạng", summary: "Mở đăng ký trong tháng 1.", status: "upcoming", startsAt: "2027-01-10T08:00:00+07:00", endsAt: "2027-01-20T17:00:00+07:00", durationMinutes: 20, questionCount: 30, maxAttempts: 1, requiresCode: false, rules },
  { id: "giao-thong-2026", title: "Trật tự, an toàn giao thông đường bộ", summary: "Đã kết thúc. Xem bảng xếp hạng.", status: "closed", startsAt: "2026-10-01T08:00:00+07:00", endsAt: "2026-10-31T17:00:00+07:00", durationMinutes: 15, questionCount: 20, maxAttempts: 1, requiresCode: false, rules },
];

const q = (id: string, topic: string, level: BankQuestion["level"], text: string, opts: string[], correct: number): BankQuestion => ({
  id, topic, level, text,
  options: opts.map((t, i) => ({ id: `${id}-${i}`, text: t })),
  correctOptionId: `${id}-${correct}`,
});

export const bank: BankQuestion[] = [
  q("q1", "Hiến pháp", "Dễ", "Hiến pháp hiện hành của Việt Nam được Quốc hội thông qua năm nào?", ["1980", "1992", "2013", "2015"], 2),
  q("q2", "Hiến pháp", "Dễ", "Cơ quan quyền lực nhà nước cao nhất ở Việt Nam là cơ quan nào?", ["Chính phủ", "Quốc hội", "Tòa án nhân dân tối cao", "Viện kiểm sát nhân dân tối cao"], 1),
  q("q3", "Dân sự", "Trung bình", "Người từ đủ bao nhiêu tuổi là người thành niên theo Bộ luật Dân sự 2015?", ["15", "16", "18", "20"], 2),
  q("q4", "PCCC", "Dễ", "Số điện thoại báo cháy tại Việt Nam là số nào?", ["111", "113", "114", "115"], 2),
  q("q5", "An toàn thông tin", "Trung bình", "Cách nào giúp bảo vệ tài khoản tốt nhất?", ["Dùng chung một mật khẩu", "Bật xác thực hai lớp", "Ghi mật khẩu lên màn hình", "Gửi mật khẩu cho đồng nghiệp"], 1),
];

export const ranking: RankingRow[] = [
  [10, 252], [10, 301], [9.5, 280], [9, 265], [9, 330], [8.5, 290], [8, 310],
].map(([score, durationSeconds], i) => ({ rank: i + 1, fullName: `Thí sinh Mẫu ${"DEFGHIK"[i]}`, unit: `Đơn vị mẫu ${(i % 3) + 1}`, score, durationSeconds }));

export const statistics: Statistics = {
  participants: 1248,
  submitted: 1103,
  averageScore: 7.6,
  byUnit: [
    { unit: "Đơn vị mẫu 1", participants: 512, averageScore: 8.1 },
    { unit: "Đơn vị mẫu 2", participants: 430, averageScore: 7.4 },
    { unit: "Đơn vị mẫu 3", participants: 306, averageScore: 7.0 },
  ],
  byQuestion: [92, 85, 61, 97, 74].map((correctRate, i) => ({ label: `Câu ${i + 1}`, correctRate })),
};
