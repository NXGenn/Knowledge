// Real Supabase backend. Active when EXPO_PUBLIC_SUPABASE_* env vars are present.
// Table shapes match /app/supabase/migrations/001_initial.sql exactly.

import { supabase } from "./supabase-client";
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

function sb() {
  if (!supabase) throw new Error("Supabase client not configured");
  return supabase;
}

async function sessionFromSupabase(): Promise<Session | null> {
  const { data } = await sb().auth.getSession();
  const s = data.session;

  if (!s) return null;

  const { data: profile, error } = await sb()
    .from("profiles")
    .select("id, full_name, email, phone, role, created_at")
    .eq("id", s.user.id)
    .single();

  if (error || !profile) return null;

  return {
    user: profile as Profile,
    token: s.access_token,
  };
}

export const auth = {
  async getSession(): Promise<Session | null> {
    return sessionFromSupabase();
  },

  async signUp(input: {
    email: string;
    password: string;
    full_name: string;
    phone?: string;
  }): Promise<Session> {
    const email = input.email.trim().toLowerCase();

    const { error } = await sb().auth.signUp({
      email,
      password: input.password,
      options: {
        data: {
          full_name: input.full_name.trim(),
          phone: input.phone?.trim() ?? "",
        },
      },
    });

    if (error) throw new Error(error.message);

    let session = await sessionFromSupabase();

    if (!session) {
      const { error: sErr } = await sb().auth.signInWithPassword({
        email,
        password: input.password,
      });

      if (sErr) {
        throw new Error(
          "Account created. Please confirm your email, then sign in.",
        );
      }

      session = await sessionFromSupabase();
    }

    if (!session) {
      throw new Error(
        "Account created. Please confirm your email, then sign in.",
      );
    }

    return session;
  },

  async signIn(email: string, password: string): Promise<Session> {
    const { error } = await sb().auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) throw new Error(error.message);

    const session = await sessionFromSupabase();

    if (!session) {
      throw new Error("Could not load your profile.");
    }

    return session;
  },

  async signOut() {
    await sb().auth.signOut();
  },

  async updateProfile(
    patch: Partial<Pick<Profile, "full_name" | "phone">>,
  ) {
    const { data } = await sb().auth.getUser();
    const uid = data.user?.id;

    if (!uid) throw new Error("Not signed in");

    const { error } = await sb()
      .from("profiles")
      .update(patch)
      .eq("id", uid);

    if (error) throw new Error(error.message);

    const session = await sessionFromSupabase();

    if (!session) throw new Error("Profile update failed");

    return session;
  },
};

async function rows<T>(query: any): Promise<T[]> {
  const { data, error } = await query;

  if (error) throw new Error(error.message);

  return (data ?? []) as T[];
}

async function row<T>(query: any): Promise<T | null> {
  const { data, error } = await query.maybeSingle();

  if (error) throw new Error(error.message);

  return (data ?? null) as T | null;
}

export const db = {
  getBatches: () =>
    rows<Batch>(
      sb()
        .from("batches")
        .select("*")
        .order("created_at", { ascending: true }),
    ),

  getBatchById: (id: string) =>
    row<Batch>(
      sb()
        .from("batches")
        .select("*")
        .eq("id", id),
    ),

  getSubjects: (batchId: string) =>
    rows<Subject>(
      sb()
        .from("subjects")
        .select("*")
        .eq("batch_id", batchId)
        .order("position"),
    ),

  getSubjectById: (id: string) =>
    row<Subject>(
      sb()
        .from("subjects")
        .select("*")
        .eq("id", id),
    ),

  getChapters: (subjectId: string) =>
    rows<Chapter>(
      sb()
        .from("chapters")
        .select("*")
        .eq("subject_id", subjectId)
        .order("position"),
    ),

  getChapterById: (id: string) =>
    row<Chapter>(
      sb()
        .from("chapters")
        .select("*")
        .eq("id", id),
    ),

  getLectures: (chapterId: string) =>
    rows<Lecture>(
      sb()
        .from("lectures")
        .select("*")
        .eq("chapter_id", chapterId)
        .order("position"),
    ),

  getLectureById: (id: string) =>
    row<Lecture>(
      sb()
        .from("lectures")
        .select("*")
        .eq("id", id),
    ),

  getNotes: (chapterId: string) =>
    rows<Note>(
      sb()
        .from("notes")
        .select("*")
        .eq("chapter_id", chapterId)
        .order("position"),
    ),

  getNoteById: (id: string) =>
    row<Note>(
      sb()
        .from("notes")
        .select("*")
        .eq("id", id),
    ),

  getAnnouncements: () =>
    rows<Announcement>(
      sb()
        .from("announcements")
        .select("*")
        .order("published_at", { ascending: false }),
    ),

  getEnrollmentForBatch: (userId: string, batchId: string) =>
    row<Enrollment>(
      sb()
        .from("enrollments")
        .select("*")
        .eq("user_id", userId)
        .eq("batch_id", batchId),
    ),

  getMyEnrollments: (userId: string) =>
    rows<Enrollment>(
      sb()
        .from("enrollments")
        .select("*")
        .eq("user_id", userId),
    ),

  getMyPayments: (userId: string) =>
    rows<Payment>(
      sb()
        .from("payments")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
    ),
};

export const storageApi = {
  async getSignedPdfUrl(path: string): Promise<string> {
    const { data, error } = await sb()
      .storage
      .from("content")
      .createSignedUrl(path, 300);

    if (error || !data) {
      throw new Error(error?.message ?? "Could not open PDF");
    }

    return data.signedUrl;
  },
};

export const payments = {
  async createOrder(batchId: string): Promise<{
    order_id: string;
    key_id: string;
    amount: number;
    currency: string;
    simulated?: boolean;
    payment_id?: string;
  }> {
    const { data, error } = await sb().functions.invoke(
      "create-payment-order",
      {
        body: {
          batch_id: batchId,
        },
      },
    );

    if (error) {
      let details = error.message ?? "Could not start payment";

      try {
        const context = (error as any).context;

        if (context instanceof Response) {
          const status = context.status;

          let body = "";

          try {
            body = await context.text();
          } catch {
            // Ignore response parsing errors.
          }

          if (body) {
            try {
              const parsed = JSON.parse(body);

              const serverMessage =
                parsed?.error ??
                parsed?.message ??
                parsed?.details ??
                parsed?.detail;

              if (serverMessage) {
                details = String(serverMessage);
              } else {
                details = body;
              }
            } catch {
              details = body;
            }
          }

          details += ` (HTTP ${status})`;
        } else if (context) {
          const status = context.status ?? context.statusCode;

          if (status !== undefined) {
            details += ` (HTTP ${status})`;
          }

          if (context.body) {
            details += `: ${
              typeof context.body === "string"
                ? context.body
                : JSON.stringify(context.body)
            }`;
          }
        }
      } catch {
        // Keep the original Supabase error if diagnostics fail.
      }

      throw new Error(details);
    }

    if ((data as any)?.error) {
      throw new Error((data as any).error);
    }

    return data as any;
  },

  async verify(input: {
    batchId: string;
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }): Promise<{ ok: boolean }> {
    const { data, error } = await sb().functions.invoke(
      "verify-payment",
      {
        body: {
          batch_id: input.batchId,
          razorpay_order_id: input.razorpay_order_id,
          razorpay_payment_id: input.razorpay_payment_id,
          razorpay_signature: input.razorpay_signature,
        },
      },
    );

    if (error) {
      let details = error.message ?? "Verification failed";

      try {
        const context = (error as any).context;

        if (context instanceof Response) {
          const status = context.status;

          let body = "";

          try {
            body = await context.text();
          } catch {
            // Ignore response parsing errors.
          }

          if (body) {
            try {
              const parsed = JSON.parse(body);

              const serverMessage =
                parsed?.error ??
                parsed?.message ??
                parsed?.details ??
                parsed?.detail;

              if (serverMessage) {
                details = String(serverMessage);
              } else {
                details = body;
              }
            } catch {
              details = body;
            }
          }

          details += ` (HTTP ${status})`;
        } else if (context) {
          const status = context.status ?? context.statusCode;

          if (status !== undefined) {
            details += ` (HTTP ${status})`;
          }

          if (context.body) {
            details += `: ${
              typeof context.body === "string"
                ? context.body
                : JSON.stringify(context.body)
            }`;
          }
        }
      } catch {
        // Keep the original Supabase error if diagnostics fail.
      }

      throw new Error(details);
    }

    if ((data as any)?.error) {
      throw new Error((data as any).error);
    }

    return {
      ok: Boolean((data as any)?.ok ?? true),
    };
  },
};