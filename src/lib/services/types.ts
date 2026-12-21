import type { AttemptPaper, BankQuestion, Contest, NewQuestion, RankingRow, ResultOutcome, Statistics, User } from "@/lib/types";

/**
 * Hợp đồng giữa giao diện và máy chủ. Giao diện chỉ gọi qua đây.
 * Bước sau viết bản Supabase thực hiện đúng hợp đồng này, không phải sửa các trang.
 */
export interface ExamService {
  signIn(username: string, password: string): Promise<User>;
  signOut(): Promise<void>;
  currentUser?(): Promise<User | null>;
  listContests(): Promise<Contest[]>;
  getContest(id: string): Promise<Contest>;
  /** Tạo lượt thi mới (tốn một lượt). Chỉ gọi khi người thi bấm "Bắt đầu". */
  startAttempt(contestId: string, code?: string): Promise<AttemptPaper>;
  /** Khôi phục lượt đang làm dở, KHÔNG bao giờ tạo lượt mới. Trả null nếu không còn lượt nào đang mở. */
  resumeAttempt(contestId: string): Promise<AttemptPaper | null>;
  saveAnswer(attemptId: string, questionId: string, optionId: string): Promise<void>;
  /** Gửi lại toàn bộ đáp án đang giữ ở máy (bù những lần lưu từng câu bị rớt mạng). */
  syncAnswers(attemptId: string, answers: Record<string, string>): Promise<void>;
  /** Đồng bộ đáp án lần cuối rồi nộp. Máy chủ chấm điểm. */
  submitAttempt(attemptId: string, answers: Record<string, string>): Promise<void>;
  getResult(contestId: string): Promise<ResultOutcome>;
  getRanking(contestId?: string): Promise<RankingRow[]>;
  listQuestions(): Promise<BankQuestion[]>;
  createQuestion(input: NewQuestion): Promise<void>;
  listUsers(): Promise<User[]>;
  getStatistics(): Promise<Statistics>;
}
