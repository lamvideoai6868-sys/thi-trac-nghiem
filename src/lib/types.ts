export type Role = "candidate" | "organizer" | "admin";

export interface User {
  id: string;
  username: string;
  fullName: string;
  unit: string;
  role: Role;
  active: boolean;
  mustChangePassword?: boolean;
}

export type ContestStatus = "open" | "upcoming" | "closed" | "suspended" | "draft";

export interface Contest {
  id: string;
  title: string;
  summary: string;
  status: ContestStatus;
  startsAt: string;
  endsAt: string;
  durationMinutes: number;
  questionCount: number;
  maxAttempts: number;
  requiresCode: boolean;
  rules: string[];
  /** Số lượt đã dùng và đang có bài làm dở (chỉ bản thật có thông tin này). */
  attemptsUsed?: number;
  hasOpenAttempt?: boolean;
  /** Người xem có tên trong danh sách dự thi hay chỉ đang xem với tư cách quản lý. */
  joined?: boolean;
}

/** Câu hỏi gửi cho thí sinh. Cố ý KHÔNG có trường đáp án đúng. */
export interface ExamQuestion {
  id: string;
  text: string;
  options: { id: string; text: string }[];
}

/** Câu hỏi trong ngân hàng, chỉ phân hệ quản trị được nhận. */
export interface BankQuestion extends ExamQuestion {
  topic: string;
  level: "Dễ" | "Trung bình" | "Khó";
  correctOptionId: string;
}

/** Lượt thi đang làm: đề, hạn nộp tính theo đồng hồ máy chủ, và các câu đã chọn. */
export interface AttemptPaper {
  attemptId: string;
  questions: ExamQuestion[];
  /** Mốc hết giờ theo đồng hồ của máy người thi (đã bù lệch giờ với máy chủ). */
  deadline: number;
  answers: Record<string, string>;
}

export interface NewQuestion {
  topic: string;
  level: BankQuestion["level"];
  text: string;
  options: string[];
  /** Vị trí đáp án đúng, bắt đầu từ 0. */
  correctIndex: number;
}

export interface ExamResult {
  contestId: string;
  score: number;
  correct: number;
  total: number;
  durationSeconds: number;
  submittedAt: string;
}

/** Kết quả theo quy định công bố của cuộc thi. */
export type ResultOutcome =
  | ({ state: "ok" } & ExamResult)
  | { state: "none" }
  | { state: "hidden" }
  | { state: "pending"; availableAt: string };

export interface RankingRow {
  rank: number;
  fullName: string;
  unit: string;
  score: number;
  durationSeconds: number;
}

export interface Statistics {
  participants: number;
  submitted: number;
  averageScore: number;
  byUnit: { unit: string; participants: number; averageScore: number }[];
  byQuestion: { label: string; correctRate: number }[];
}
