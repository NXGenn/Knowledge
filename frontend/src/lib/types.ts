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
  syllabus: { title: string; topics: string[] }[];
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

export type ContentType = "pdf" | "note" | "recording";

export interface ContentItem {
  id: string;
  title: string;
  subject: string;
  topic: string;
  type: ContentType;
  storage_path: string; // signed URL / mock URL
  description: string;
  duration_min?: number; // for recordings
  pages?: number; // for pdfs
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
