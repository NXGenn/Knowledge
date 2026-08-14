// Supabase-shaped client.
//
// When EXPO_PUBLIC_SUPABASE_URL + EXPO_PUBLIC_SUPABASE_ANON_KEY are set, this
// will call the real Supabase (once @supabase/supabase-js is installed).
// Until then, we back it with a local AsyncStorage-based mock that matches
// the exact table shapes defined in the SQL migration under /app/supabase.
//
// Content hierarchy: batches -> subjects -> chapters -> (lectures | notes)
// Everything is data-driven: new rows added by an admin appear automatically.

import { storage } from "@/src/utils/storage";
import type {
  Announcement,
  Batch,
  Chapter,
  Enrollment,
  Lecture,
  Note,
  Payment,
  Profile,
  Session,
  Subject,
} from "./types";
import {
  SEED_ANNOUNCEMENTS,
  SEED_BATCHES,
  SEED_CHAPTERS,
  SEED_LECTURES,
  SEED_NOTES,
  SEED_SUBJECTS,
} from "./seed";

const K = {
  users: "kp.users",
  profiles: "kp.profiles",
  session: "kp.session",
  enrollments: "kp.enrollments",
  payments: "kp.payments",
  batches: "kp.batches",
  subjects: "kp.subjects",
  chapters: "kp.chapters",
  lectures: "kp.lectures",
  notes: "kp.notes",
  announcements: "kp.announcements",
  seeded: "kp.seeded.v2",
};

async function ensureSeed() {
  const seeded = await storage.getItem<boolean>(K.seeded, false);
  if (seeded) return;
  await storage.setItem(K.batches, SEED_BATCHES as any);
  await storage.setItem(K.subjects, SEED_SUBJECTS as any);
  await storage.setItem(K.chapters, SEED_CHAPTERS as any);
  await storage.setItem(K.lectures, SEED_LECTURES as any);
  await storage.setItem(K.notes, SEED_NOTES as any);
  await storage.setItem(K.announcements, SEED_ANNOUNCEMENTS as any);
  // preserve existing user/session data if present
  const users = await storage.getItem<any[]>(K.users, []);
  const profiles = await storage.getItem<Profile[]>(K.profiles, []);
  const enrollments = await storage.getItem<Enrollment[]>(K.enrollments, []);
  const payments = await storage.getItem<Payment[]>(K.payments, []);
  await storage.setItem(K.users, users as any);
  await storage.setItem(K.profiles, profiles as any);
  await storage.setItem(K.enrollments, enrollments as any);
  await storage.setItem(K.payments, payments as any);
  await storage.setItem(K.seeded, true);
}

function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
}

// -------------------- AUTH --------------------
export const auth = {
  async getSession(): Promise<Session | null> {
    await ensureSeed();
    return storage.getItem<Session | null>(K.session, null);
  },

  async signUp(input: { email: string; password: string; full_name: string; phone?: string }): Promise<Session> {
    await ensureSeed();
    const users = await storage.getItem<any[]>(K.users, []);
    const profiles = await storage.getItem<Profile[]>(K.profiles, []);
    const email = input.email.trim().toLowerCase();
    if (users.find((u) => u.email === email)) {
      throw new Error("An account with this email already exists.");
    }
    const id = uid("usr");
    users.push({ id, email, password: input.password });
    const profile: Profile = {
      id,
      full_name: input.full_name.trim(),
      email,
      phone: input.phone?.trim() || null,
      role: "student",
      created_at: new Date().toISOString(),
    };
    profiles.push(profile);
    await storage.setItem(K.users, users as any);
    await storage.setItem(K.profiles, profiles as any);
    const session: Session = { user: profile, token: uid("tok") };
    await storage.setItem(K.session, session as any);
    return session;
  },

  async signIn(email: string, password: string): Promise<Session> {
    await ensureSeed();
    const e = email.trim().toLowerCase();
    const users = await storage.getItem<any[]>(K.users, []);
    const user = users.find((u) => u.email === e && u.password === password);
    if (!user) throw new Error("Invalid email or password.");
    const profiles = await storage.getItem<Profile[]>(K.profiles, []);
    const profile = profiles.find((p) => p.id === user.id);
    if (!profile) throw new Error("Profile missing. Contact support.");
    const session: Session = { user: profile, token: uid("tok") };
    await storage.setItem(K.session, session as any);
    return session;
  },

  async signOut() {
    await storage.removeItem(K.session);
  },

  async updateProfile(patch: Partial<Pick<Profile, "full_name" | "phone">>) {
    const session = await this.getSession();
    if (!session) throw new Error("Not signed in");
    const profiles = await storage.getItem<Profile[]>(K.profiles, []);
    const idx = profiles.findIndex((p) => p.id === session.user.id);
    if (idx === -1) throw new Error("Profile not found");
    profiles[idx] = { ...profiles[idx], ...patch };
    await storage.setItem(K.profiles, profiles as any);
    const next: Session = { ...session, user: profiles[idx] };
    await storage.setItem(K.session, next as any);
    return next;
  },
};

const byPos = <T extends { position: number }>(a: T, b: T) => a.position - b.position;

// -------------------- DATA --------------------
export const db = {
  async getBatches(): Promise<Batch[]> {
    await ensureSeed();
    const list = await storage.getItem<Batch[]>(K.batches, []);
    return [...list].sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
  },

  async getBatchById(id: string): Promise<Batch | null> {
    await ensureSeed();
    const list = await storage.getItem<Batch[]>(K.batches, []);
    return list.find((b) => b.id === id) ?? null;
  },

  async getSubjects(batchId: string): Promise<Subject[]> {
    await ensureSeed();
    const list = await storage.getItem<Subject[]>(K.subjects, []);
    return list.filter((s) => s.batch_id === batchId).sort(byPos);
  },

  async getSubjectById(id: string): Promise<Subject | null> {
    await ensureSeed();
    const list = await storage.getItem<Subject[]>(K.subjects, []);
    return list.find((s) => s.id === id) ?? null;
  },

  async getChapters(subjectId: string): Promise<Chapter[]> {
    await ensureSeed();
    const list = await storage.getItem<Chapter[]>(K.chapters, []);
    return list.filter((c) => c.subject_id === subjectId).sort(byPos);
  },

  async getChapterById(id: string): Promise<Chapter | null> {
    await ensureSeed();
    const list = await storage.getItem<Chapter[]>(K.chapters, []);
    return list.find((c) => c.id === id) ?? null;
  },

  async getLectures(chapterId: string): Promise<Lecture[]> {
    await ensureSeed();
    const list = await storage.getItem<Lecture[]>(K.lectures, []);
    return list.filter((l) => l.chapter_id === chapterId).sort(byPos);
  },

  async getLectureById(id: string): Promise<Lecture | null> {
    await ensureSeed();
    const list = await storage.getItem<Lecture[]>(K.lectures, []);
    return list.find((l) => l.id === id) ?? null;
  },

  async getNotes(chapterId: string): Promise<Note[]> {
    await ensureSeed();
    const list = await storage.getItem<Note[]>(K.notes, []);
    return list.filter((n) => n.chapter_id === chapterId).sort(byPos);
  },

  async getNoteById(id: string): Promise<Note | null> {
    await ensureSeed();
    const list = await storage.getItem<Note[]>(K.notes, []);
    return list.find((n) => n.id === id) ?? null;
  },

  async getAnnouncements(): Promise<Announcement[]> {
    await ensureSeed();
    const list = await storage.getItem<Announcement[]>(K.announcements, []);
    return [...list].sort(
      (a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
    );
  },

  // Enrollment state is authoritative from the backend (never hardcoded).
  async getEnrollmentForBatch(userId: string, batchId: string): Promise<Enrollment | null> {
    await ensureSeed();
    const list = await storage.getItem<Enrollment[]>(K.enrollments, []);
    return list.find((e) => e.user_id === userId && e.batch_id === batchId) ?? null;
  },

  async getMyEnrollments(userId: string): Promise<Enrollment[]> {
    await ensureSeed();
    const list = await storage.getItem<Enrollment[]>(K.enrollments, []);
    return list.filter((e) => e.user_id === userId);
  },

  async getMyPayments(userId: string): Promise<Payment[]> {
    await ensureSeed();
    const list = await storage.getItem<Payment[]>(K.payments, []);
    return list
      .filter((p) => p.user_id === userId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },
};

// -------------------- PAYMENTS (mock Razorpay via Edge Functions) --------------------
export const payments = {
  async createOrder(userId: string, batchId: string, amount: number) {
    await ensureSeed();
    const list = await storage.getItem<Payment[]>(K.payments, []);
    const order: Payment = {
      id: uid("pay"),
      user_id: userId,
      batch_id: batchId,
      razorpay_order_id: `order_MOCK_${uid("r")}`,
      razorpay_payment_id: null,
      amount,
      status: "created",
      created_at: new Date().toISOString(),
    };
    list.push(order);
    await storage.setItem(K.payments, list as any);
    return order;
  },

  async verifyAndActivate(
    userId: string,
    batchId: string,
    razorpay_order_id: string
  ): Promise<{ payment: Payment; enrollment: Enrollment }> {
    const payList = await storage.getItem<Payment[]>(K.payments, []);
    const idx = payList.findIndex((p) => p.razorpay_order_id === razorpay_order_id);
    if (idx === -1) throw new Error("Order not found");
    payList[idx] = {
      ...payList[idx],
      status: "paid",
      razorpay_payment_id: `pay_MOCK_${uid("r")}`,
    };
    await storage.setItem(K.payments, payList as any);

    const enrolls = await storage.getItem<Enrollment[]>(K.enrollments, []);
    const existing = enrolls.find((e) => e.user_id === userId && e.batch_id === batchId);
    let enrollment: Enrollment;
    if (existing) {
      existing.status = "active";
      enrollment = existing;
    } else {
      enrollment = {
        id: uid("enr"),
        user_id: userId,
        batch_id: batchId,
        status: "active",
        enrolled_at: new Date().toISOString(),
      };
      enrolls.push(enrollment);
    }
    await storage.setItem(K.enrollments, enrolls as any);
    return { payment: payList[idx], enrollment };
  },
};
