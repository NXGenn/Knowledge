// Supabase-shaped client.
//
// When EXPO_PUBLIC_SUPABASE_URL + EXPO_PUBLIC_SUPABASE_ANON_KEY are set, this
// will call the real Supabase (once @supabase/supabase-js is installed).
// Until then, we back it with a local AsyncStorage-based mock that matches
// the exact table shapes defined in the SQL migration under /app/supabase.
//
// Swap-in cost: replace the exports in this file with the real client.

import { storage } from "@/src/utils/storage";
import type {
  Announcement,
  Batch,
  ContentItem,
  Enrollment,
  Payment,
  Profile,
  Session,
} from "./types";
import { SEED_ANNOUNCEMENTS, SEED_BATCH, SEED_CONTENT } from "./seed";

const K = {
  users: "kp.users",
  profiles: "kp.profiles",
  session: "kp.session",
  enrollments: "kp.enrollments",
  payments: "kp.payments",
  batches: "kp.batches",
  content: "kp.content",
  announcements: "kp.announcements",
  seeded: "kp.seeded",
};

async function ensureSeed() {
  const seeded = await storage.getItem<boolean>(K.seeded, false);
  if (seeded) return;
  await storage.setItem(K.batches, [SEED_BATCH] as any);
  await storage.setItem(K.content, SEED_CONTENT as any);
  await storage.setItem(K.announcements, SEED_ANNOUNCEMENTS as any);
  await storage.setItem(K.users, [] as any);
  await storage.setItem(K.profiles, [] as any);
  await storage.setItem(K.enrollments, [] as any);
  await storage.setItem(K.payments, [] as any);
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

  async signUp(input: {
    email: string;
    password: string;
    full_name: string;
    phone?: string;
  }): Promise<Session> {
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

// -------------------- DATA --------------------
export const db = {
  async getBatch(): Promise<Batch> {
    await ensureSeed();
    const batches = await storage.getItem<Batch[]>(K.batches, []);
    return batches[0] ?? SEED_BATCH;
  },

  async getAnnouncements(): Promise<Announcement[]> {
    await ensureSeed();
    const list = await storage.getItem<Announcement[]>(K.announcements, []);
    return [...list].sort(
      (a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime()
    );
  },

  async getContent(filters?: {
    type?: "all" | "pdf" | "note" | "recording";
    subject?: string;
  }): Promise<ContentItem[]> {
    await ensureSeed();
    const list = await storage.getItem<ContentItem[]>(K.content, []);
    let out = [...list];
    if (filters?.type && filters.type !== "all") {
      out = out.filter((c) => c.type === filters.type);
    }
    if (filters?.subject && filters.subject !== "All") {
      out = out.filter((c) => c.subject === filters.subject);
    }
    return out.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  },

  async getContentById(id: string): Promise<ContentItem | null> {
    await ensureSeed();
    const list = await storage.getItem<ContentItem[]>(K.content, []);
    return list.find((c) => c.id === id) ?? null;
  },

  async getMyEnrollment(userId: string): Promise<Enrollment | null> {
    await ensureSeed();
    const list = await storage.getItem<Enrollment[]>(K.enrollments, []);
    return list.find((e) => e.user_id === userId) ?? null;
  },

  async getMyPayments(userId: string): Promise<Payment[]> {
    await ensureSeed();
    const list = await storage.getItem<Payment[]>(K.payments, []);
    return list
      .filter((p) => p.user_id === userId)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },
};

// -------------------- PAYMENTS (mock Razorpay via Edge Function) --------------------
// In production these two functions map 1:1 to Supabase Edge Functions:
//   - create-payment-order   → creates razorpay order + row in `payments`
//   - verify-payment         → verifies signature, marks payment `paid`, activates enrollment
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
    // mock: pretend signature verified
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
    const existing = enrolls.find((e) => e.user_id === userId);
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
