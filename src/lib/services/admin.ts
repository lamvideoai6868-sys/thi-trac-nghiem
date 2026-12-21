import { DEMO_MODE } from "./mode";
import { rpc } from "./exam";

/** Quản lý cuộc thi và danh sách dự thi (dành cho Ban tổ chức và quản trị). */
export interface OrgOption { id: string; code: string; name: string; parentId: string | null }
export interface CategoryOption { id: string; name: string; total: number; d1: number; d2: number; d3: number }
export interface NewContest {
  title: string; description: string; orgId: string; startsAt: string; endsAt: string; minutes: number; attempts: number;
  visibility: "immediately" | "after_close" | "never"; rankingVisible: boolean; code: string; publish: boolean;
  rules: { categoryId: string; count: number; difficulty: 1 | 2 | 3 | null }[];
}
export interface RosterItem { code: string; fullName: string; unit: string | null; extraAttempts: number; attempts: number; status: string }
export interface Roster { total: number; submitted: number; items: RosterItem[] }
export type ContestState = "draft" | "published" | "suspended" | "archived";

export interface AdminService {
  options(): Promise<{ organizations: OrgOption[]; categories: CategoryOption[] }>;
  createOrganization(code: string, name: string, parentId: string | null): Promise<void>;
  createContest(c: NewContest): Promise<string>;
  setStatus(contestId: string, status: ContestState): Promise<void>;
  reschedule(contestId: string, startsAt: string, endsAt: string): Promise<void>;
  addParticipants(contestId: string, codes: string[], orgIds: string[]): Promise<{ added: number; notFound: string[]; total: number }>;
  roster(contestId: string): Promise<Roster>;
  removeParticipant(contestId: string, code: string): Promise<"removed" | "locked">;
  grantExtraAttempts(contestId: string, code: string, extra: number): Promise<void>;
}

const real: AdminService = {
  async options() {
    const r = await rpc<{ organizations: { id: string; code: string; name: string; parent_id: string | null }[]; categories: CategoryOption[] }>("admin_options");
    return { organizations: r.organizations.map((o) => ({ id: o.id, code: o.code, name: o.name, parentId: o.parent_id })), categories: r.categories };
  },
  async createOrganization(code, name, parentId) { await rpc("create_organization", { p_code: code, p_name: name, p_parent: parentId }); },
  createContest: (c) => rpc<string>("create_contest", {
    p_title: c.title, p_description: c.description, p_org: c.orgId, p_starts: c.startsAt, p_ends: c.endsAt, p_minutes: c.minutes,
    p_attempts: c.attempts, p_visibility: c.visibility, p_ranking: c.rankingVisible, p_code: c.code.trim() || null, p_publish: c.publish,
    p_rules: c.rules.map((r) => ({ category_id: r.categoryId, count: r.count, difficulty: r.difficulty })),
  }),
  async setStatus(id, status) { await rpc("set_contest_status", { p_competition: id, p_status: status }); },
  async reschedule(id, s, e) { await rpc("reschedule_contest", { p_competition: id, p_starts: s, p_ends: e }); },
  async addParticipants(id, codes, orgIds) {
    const r = await rpc<{ added: number; not_found: string[]; total: number }>("add_participants", { p_competition: id, p_codes: codes, p_orgs: orgIds });
    return { added: r.added, notFound: r.not_found, total: r.total };
  },
  async roster(id) {
    const r = await rpc<{ total: number; submitted: number; items: { code: string; full_name: string; unit: string | null; extra_attempts: number; attempts: number; status: string }[] }>(
      "contest_roster", { p_competition: id });
    return { total: r.total, submitted: r.submitted, items: r.items.map((i) => ({ code: i.code, fullName: i.full_name, unit: i.unit, extraAttempts: i.extra_attempts, attempts: i.attempts, status: i.status })) };
  },
  removeParticipant: (id, code) => rpc<"removed" | "locked">("remove_participant", { p_competition: id, p_code: code }),
  async grantExtraAttempts(id, code, extra) { await rpc("grant_extra_attempts", { p_competition: id, p_code: code, p_extra: extra }); },
};

// Bản xem trước: dữ liệu giả trong bộ nhớ, mất khi tải lại trang.
const demoOrgs: OrgOption[] = [{ id: "o1", code: "CAT-MAU", name: "Công an tỉnh Mẫu", parentId: null }, { id: "o2", code: "DV1", name: "Đơn vị mẫu 1", parentId: "o1" }];
const demoRoster: Record<string, RosterItem[]> = {};
const wait = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(structuredClone(v)), 300));
const demo: AdminService = {
  options: () => wait({ organizations: demoOrgs, categories: [
    { id: "c1", name: "Hiến pháp", total: 40, d1: 20, d2: 15, d3: 5 }, { id: "c2", name: "Phòng cháy, chữa cháy", total: 30, d1: 10, d2: 15, d3: 5 }] }),
  async createOrganization(code, name, parentId) { demoOrgs.push({ id: `o${demoOrgs.length + 1}`, code, name, parentId }); await wait(0); },
  async createContest() { return wait(`demo-${Date.now()}`); },
  setStatus: () => wait(undefined),
  reschedule: () => wait(undefined),
  async addParticipants(id, codes) {
    const list = (demoRoster[id] ??= []);
    for (const c of codes) if (c && !list.some((x) => x.code === c)) list.push({ code: c, fullName: `Thí sinh ${c}`, unit: "Đơn vị mẫu 1", extraAttempts: 0, attempts: 0, status: "active" });
    return wait({ added: codes.length, notFound: [], total: list.length });
  },
  roster: (id) => wait({ total: (demoRoster[id] ?? []).length, submitted: 0, items: demoRoster[id] ?? [] }),
  async removeParticipant(id, code) { demoRoster[id] = (demoRoster[id] ?? []).filter((x) => x.code !== code); return wait("removed" as const); },
  grantExtraAttempts: () => wait(undefined),
};

export const adminService: AdminService = DEMO_MODE ? demo : real;
