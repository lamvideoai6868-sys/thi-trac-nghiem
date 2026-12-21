import type { ExamService } from "@/lib/services/types";
import type { AttemptPaper, BankQuestion } from "@/lib/types";
import { bank, contests, ranking, statistics, users } from "./data";

const wait = <T,>(value: T, ms = 450) => new Promise<T>((r) => setTimeout(() => r(structuredClone(value)), ms));
const find = (id: string) => {
  const c = contests.find((x) => x.id === id);
  if (!c) throw new Error("Không tìm thấy cuộc thi.");
  return c;
};

// Bản xem trước giữ bài đang làm trong sessionStorage để tải lại trang không mất (bản thật giữ ở máy chủ).
const key = (contestId: string) => `demo-attempt-${contestId}`;
const loadStore = (contestId: string): AttemptPaper | null => {
  try { return JSON.parse(sessionStorage.getItem(key(contestId)) ?? "null"); } catch { return null; }
};
const saveStore = (contestId: string, paper: AttemptPaper) => {
  try { sessionStorage.setItem(key(contestId), JSON.stringify(paper)); } catch {}
};

export const mockService: ExamService = {
  async signIn(username, password) {
    const user = users.find((u) => u.username === username.trim().toLowerCase());
    await wait(null);
    if (!user || password !== "123456") throw new Error("Sai tên đăng nhập hoặc mật khẩu.");
    if (!user.active) throw new Error("Tài khoản đang bị khóa. Liên hệ Ban tổ chức.");
    return user;
  },
  signOut: () => wait(undefined, 100),
  listContests: () => wait(contests),
  getContest: async (id) => wait(find(id)),
  async startAttempt(contestId, code) {
    const c = find(contestId);
    if (c.status !== "open") throw new Error("Cuộc thi hiện không mở.");
    if (c.requiresCode && code?.trim().toUpperCase() !== "MAU123") throw new Error("Mã dự thi không đúng.");
    // Chỉ gửi nội dung câu hỏi và phương án, bỏ đáp án.
    const paper: AttemptPaper = {
      attemptId: `demo-${contestId}`, deadline: Date.now() + c.durationMinutes * 60_000, answers: {},
      questions: bank.map(({ id, text, options }) => ({ id, text, options })),
    };
    saveStore(contestId, paper);
    return wait(paper);
  },
  async resumeAttempt(contestId) {
    const p = loadStore(contestId);
    return wait(p && p.deadline > Date.now() ? p : null, 200);
  },
  async saveAnswer(attemptId, questionId, optionId) {
    const contestId = attemptId.replace("demo-", "");
    const p = loadStore(contestId);
    if (p) saveStore(contestId, { ...p, answers: { ...p.answers, [questionId]: optionId } });
    await wait(undefined, 250);
  },
  syncAnswers: () => wait(undefined, 100),
  async submitAttempt(attemptId) {
    try { sessionStorage.removeItem(key(attemptId.replace("demo-", ""))); } catch {}
    await wait(undefined, 700);
  },
  // Điểm mẫu cố định: trình duyệt không chấm bài.
  getResult: async (contestId) =>
    wait({ state: "ok" as const, contestId: find(contestId).id, score: 8, correct: 4, total: 5, durationSeconds: 312, submittedAt: new Date().toISOString() }),
  getRanking: () => wait(ranking),
  listQuestions: () => wait(bank),
  async createQuestion(q) {
    const id = `new-${Date.now()}`;
    const item: BankQuestion = { id, text: q.text, topic: q.topic, level: q.level, options: q.options.map((text, i) => ({ id: `${id}-${i}`, text })), correctOptionId: `${id}-${q.correctIndex}` };
    bank.unshift(item);
    await wait(undefined, 300);
  },
  listUsers: () => wait(users),
  getStatistics: () => wait(statistics),
};
