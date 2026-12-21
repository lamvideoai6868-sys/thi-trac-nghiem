import { browserClient } from "@/lib/supabase/browser";
import type {
  AttemptPaper, BankQuestion, Contest, ContestStatus, ExamQuestion, NewQuestion, RankingRow, ResultOutcome, Statistics,
} from "@/lib/types";
import type { ExamService } from "./types";

/** Phần thi thật: mọi thao tác gọi hàm trong CSDL. Chấm điểm, chọn đề, kiểm tra quyền đều ở máy chủ. */

interface RpcError { code?: string; message?: string; status?: number }

/** Lỗi do chính hàm SQL chủ động báo (P0001) đã viết sẵn tiếng Việt nên hiện nguyên văn. Lỗi khác thì nói chung chung. */
export function friendlyError(e: RpcError): string {
  if (e.code === "P0001" && e.message) return e.message;
  if (e.code === "42501") return "Bạn không có quyền thực hiện thao tác này.";
  if (e.code === "PGRST301" || e.status === 401) return "Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.";
  if (e.code?.startsWith("23")) return "Dữ liệu không hợp lệ. Hãy tải lại trang và thử lại.";
  if (!e.status || /fetch|network/i.test(e.message ?? "")) return "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.";
  return "Máy chủ gặp lỗi. Thử lại sau ít phút.";
}

export async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  let res;
  try {
    res = await browserClient().rpc(fn, args);
  } catch {
    throw new Error(friendlyError({}));
  }
  if (res.error) throw new Error(friendlyError(res.error));
  return res.data as T;
}

interface ContestRow {
  id: string; title: string; description: string; status: "draft" | "published" | "suspended" | "archived";
  starts_at: string; ends_at: string; duration_minutes: number; max_attempts: number; requires_code: boolean;
  question_count: number; result_visibility: "immediately" | "after_close" | "never"; ranking_visible: boolean;
  joined: boolean; attempts_used: number; has_open_attempt: boolean;
}

const visibilityRule = {
  immediately: "Điểm hiển thị ngay sau khi nộp bài.",
  after_close: "Điểm được công bố sau khi cuộc thi kết thúc.",
  never: "Ban tổ chức không công bố điểm cá nhân.",
} as const;

function contestStatus(c: ContestRow, now = Date.now()): ContestStatus {
  if (c.status === "draft") return "draft";
  if (c.status === "suspended") return "suspended";
  if (c.status === "archived" || now >= Date.parse(c.ends_at)) return "closed";
  return now < Date.parse(c.starts_at) ? "upcoming" : "open";
}

const toContest = (c: ContestRow): Contest => ({
  id: c.id, title: c.title, summary: c.description, status: contestStatus(c),
  startsAt: c.starts_at, endsAt: c.ends_at, durationMinutes: c.duration_minutes, questionCount: c.question_count,
  maxAttempts: c.max_attempts, requiresCode: c.requires_code,
  attemptsUsed: c.attempts_used, hasOpenAttempt: c.has_open_attempt, joined: c.joined,
  rules: [
    `Thời gian làm bài ${c.duration_minutes} phút. Đồng hồ chạy ngay khi bạn bấm bắt đầu và tính theo đồng hồ máy chủ.`,
    `Được thi tối đa ${c.max_attempts} lượt.`,
    ...(c.requires_code ? ["Cần nhập mã dự thi do Ban tổ chức cấp."] : []),
    "Câu trả lời được lưu ngay khi bạn chọn. Hết giờ, hệ thống tự nộp bài.",
    visibilityRule[c.result_visibility],
  ],
});

interface PaperJson {
  attempt_id: string; deadline_at: string; server_now: string;
  questions: { id: string; content: string; selected: string | null; options: { id: string; content: string }[] }[] | null;
}

function toPaper(p: PaperJson): AttemptPaper {
  // Bù lệch đồng hồ: hạn nộp = bây giờ (máy người thi) + thời gian còn lại theo máy chủ.
  const remaining = Date.parse(p.deadline_at) - Date.parse(p.server_now);
  const questions: ExamQuestion[] = (p.questions ?? []).map((q) => ({
    id: q.id, text: q.content, options: q.options.map((o) => ({ id: o.id, text: o.content })),
  }));
  const answers: Record<string, string> = {};
  for (const q of p.questions ?? []) if (q.selected) answers[q.id] = q.selected;
  return { attemptId: p.attempt_id, questions, deadline: Date.now() + remaining, answers };
}

export const examMethods: Pick<ExamService,
  "listContests" | "getContest" | "startAttempt" | "resumeAttempt" | "saveAnswer" | "syncAnswers" | "submitAttempt" | "getResult" |
  "getRanking" | "listQuestions" | "createQuestion" | "getStatistics"> = {
  async listContests() {
    return (await rpc<ContestRow[]>("list_contests")).map(toContest);
  },
  async getContest(id) {
    const rows = await rpc<ContestRow[]>("list_contests", { p_competition: id });
    if (!rows.length) throw new Error("Không tìm thấy cuộc thi, hoặc bạn không có tên trong danh sách dự thi.");
    return toContest(rows[0]);
  },
  async startAttempt(contestId, code) {
    const p = await rpc<PaperJson & { error?: string }>("start_attempt", { p_competition: contestId, p_code: code || null });
    if (p.error) throw new Error(p.error);
    return toPaper(p);
  },
  async resumeAttempt(contestId) {
    const p = await rpc<PaperJson | null>("resume_attempt", { p_competition: contestId });
    return p ? toPaper(p) : null;
  },
  async saveAnswer(attemptId, questionId, optionId) {
    await rpc("save_answer", { p_attempt: attemptId, p_question: questionId, p_option: optionId });
  },
  async syncAnswers(attemptId, answers) {
    await rpc("save_answers", { p_attempt: attemptId, p_answers: answers });
  },
  async submitAttempt(attemptId, answers) {
    // Nếu bài đã được nộp (ví dụ lần nộp trước bị rớt mạng giữa chừng) thì bỏ qua bước gửi đáp án, nộp lại chỉ trả về kết quả cũ.
    try { await rpc("save_answers", { p_attempt: attemptId, p_answers: answers }); }
    catch (e) { if ((e as Error).message !== "Bài đã nộp") throw e; }
    await rpc("submit_attempt", { p_attempt: attemptId });
  },
  async getResult(contestId) {
    const r = await rpc<{
      state: "ok" | "none" | "hidden" | "pending"; available_at?: string; score?: number; correct_count?: number;
      total_count?: number; duration_seconds?: number; submitted_at?: string;
    }>("get_contest_result", { p_competition: contestId });
    if (r.state === "pending") return { state: "pending", availableAt: r.available_at! } satisfies ResultOutcome;
    if (r.state !== "ok") return { state: r.state } as ResultOutcome;
    return {
      state: "ok", contestId, score: Number(r.score), correct: r.correct_count!, total: r.total_count!,
      durationSeconds: r.duration_seconds!, submittedAt: r.submitted_at!,
    };
  },
  async getRanking(contestId) {
    if (!contestId) return [];
    const rows = await rpc<{ hang: number; full_name: string; organization: string | null; score: number; duration_seconds: number }[]>(
      "get_ranking", { p_competition: contestId, p_limit: 100 });
    return rows.map((r): RankingRow => ({
      rank: Number(r.hang), fullName: r.full_name, unit: r.organization ?? "", score: Number(r.score), durationSeconds: r.duration_seconds,
    }));
  },
  async listQuestions() {
    const r = await rpc<{ items: { id: string; text: string; topic: string; level: BankQuestion["level"]; correct_option_id: string | null; options: { id: string; text: string }[] }[] }>("list_bank_questions");
    return r.items.map((q): BankQuestion => ({ id: q.id, text: q.text, topic: q.topic, level: q.level, options: q.options, correctOptionId: q.correct_option_id ?? "" }));
  },
  async createQuestion(q: NewQuestion) {
    await rpc("create_question", {
      p_topic: q.topic, p_content: q.text, p_difficulty: { "Dễ": 1, "Trung bình": 2, "Khó": 3 }[q.level],
      p_options: q.options, p_correct: q.correctIndex + 1,
    });
  },
  async getStatistics() {
    const s = await rpc<{
      participants: number; submitted: number; average_score: number;
      by_unit: { unit: string; participants: number; average_score: number }[];
      by_question: { label: string; correct_rate: number }[];
    }>("contest_statistics");
    return {
      participants: s.participants, submitted: s.submitted, averageScore: Number(s.average_score),
      byUnit: s.by_unit.map((u) => ({ unit: u.unit, participants: u.participants, averageScore: Number(u.average_score) })),
      byQuestion: s.by_question.map((q) => ({ label: q.label, correctRate: q.correct_rate })),
    } satisfies Statistics;
  },
};
