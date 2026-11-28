export type Role = "student" | "admin";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: Role;
  created_at: string;
}

export interface Batch {
  id: string;
  name: string;
  description: string;
  price: number; // INR
  duration: string;
  cover_url: string;
  created_at: string;
}

export type EnrollmentStatus = "pending" | "active" | "expired";

export interface Enrollment {
  id: string;
  user_id: string;
  batch_id: string;
  status: EnrollmentStatus;
  enrolled_at: string;
}

export type PaymentStatus = "created" | "paid" | "failed";

export interface Payment {
  id: string;
  user_id: string;
  batch_id: string;
  razorpay_order_id: string;
  razorpay_payment_id: string | null;
  amount: number;
  status: PaymentStatus;
  created_at: string;
}

// -------- Content hierarchy: Batch -> Subject -> Chapter -> Lecture/Note --------
export interface Subject {
  id: string;
  batch_id: string;
  name: string;
  icon: string; // Feather icon name
  position: number;
  created_at: string;
}

export interface Chapter {
  id: string;
  subject_id: string;
  name: string;
  position: number;
  created_at: string;
}

export interface Lecture {
  id: string;
  chapter_id: string;
  title: string;

  // New video fields (Supabase)
  video_id?: string;
  video_provider?: "youtube" | "bunny";

  // Legacy field (mock data / older records)
  youtube_video_id?: string;

  duration_min: number | null;
  description: string | null;
  position: number;
  created_at: string;
}

export interface Note {
  id: string;
  chapter_id: string;
  title: string;
  storage_path: string; // key inside the private Supabase Storage bucket 'content'
  description: string | null;
  position: number;
  created_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  published_at: string;
  created_at: string;
}

export interface Session {
  user: Profile;
  token: string;
}
