// Seed data used by the mock Supabase layer. Replace with real Supabase queries
// once you wire EXPO_PUBLIC_SUPABASE_URL + anon key.
import type { Announcement, Batch, ContentItem } from "./types";

export const SEED_BATCH: Batch = {
  id: "batch-2026-neet",
  name: "NEET 2026 Complete Program",
  description:
    "A rigorously designed 10-month coaching program covering Physics, Chemistry and Biology with weekly tests, live doubt sessions and a curated study bank.",
  price: 24999,
  duration: "10 months • 480+ live hours",
  cover_url:
    "https://images.unsplash.com/photo-1649861742672-20152f77c1f5?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA0MTJ8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMHNhZ2UlMjBncmVlbiUyMGdyYWRpZW50JTIwYmFja2dyb3VuZCUyMGNsZWFufGVufDB8fHx8MTc4NjQ3MjAyM3ww&ixlib=rb-4.1.0&q=85",
  syllabus: [
    {
      title: "Physics",
      topics: ["Mechanics", "Thermodynamics", "Optics", "Modern Physics", "Electromagnetism"],
    },
    {
      title: "Chemistry",
      topics: ["Physical Chemistry", "Organic Chemistry", "Inorganic Chemistry", "Coordination Compounds"],
    },
    {
      title: "Biology",
      topics: ["Cell Biology", "Genetics & Evolution", "Human Physiology", "Ecology", "Botany"],
    },
  ],
  created_at: new Date().toISOString(),
};

export const SEED_CONTENT: ContentItem[] = [
  {
    id: "c-1",
    title: "Newton's Laws — Complete Notes",
    subject: "Physics",
    topic: "Mechanics",
    type: "pdf",
    storage_path: "https://www.orimi.com/pdf-test.pdf",
    description: "Detailed handwritten notes covering all three laws with solved examples.",
    pages: 24,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
  },
  {
    id: "c-2",
    title: "Organic Reactions Cheat Sheet",
    subject: "Chemistry",
    topic: "Organic Chemistry",
    type: "note",
    storage_path: "",
    description:
      "Quick reference for named reactions: Aldol, Cannizzaro, Wurtz, Reimer-Tiemann and more. Includes mechanism arrows.",
    pages: 8,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
  },
  {
    id: "c-3",
    title: "Cell Structure — Recorded Class",
    subject: "Biology",
    topic: "Cell Biology",
    type: "recording",
    storage_path:
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    description: "Full class recording covering plant vs animal cells, organelles and functions.",
    duration_min: 62,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 1).toISOString(),
  },
  {
    id: "c-4",
    title: "Thermodynamics Formula Book",
    subject: "Physics",
    topic: "Thermodynamics",
    type: "pdf",
    storage_path: "https://www.orimi.com/pdf-test.pdf",
    description: "All formulas with derivations and NCERT-mapped questions.",
    pages: 32,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 8).toISOString(),
  },
  {
    id: "c-5",
    title: "Genetics — Live Doubt Class",
    subject: "Biology",
    topic: "Genetics & Evolution",
    type: "recording",
    storage_path:
      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    description: "Solved 22 previous year questions on Mendelian and Non-Mendelian inheritance.",
    duration_min: 48,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
  },
  {
    id: "c-6",
    title: "Periodic Trends Summary",
    subject: "Chemistry",
    topic: "Inorganic Chemistry",
    type: "note",
    storage_path: "",
    description:
      "One-page visual summary of atomic radius, ionization enthalpy, electron affinity and electronegativity trends.",
    pages: 3,
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
  },
];

export const SEED_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "a-1",
    title: "Weekly Test #12 — Physics Full Syllabus",
    content:
      "The weekly test will be held on Sunday, 10 AM sharp. Syllabus covers Mechanics, Thermodynamics and Optics. Please log in 10 minutes early.",
    published_at: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
  },
  {
    id: "a-2",
    title: "New Chemistry Recording Uploaded",
    content:
      "A 90-minute recording on Coordination Compounds by Prof. Sharma is now available in the Library under Chemistry → Coordination Compounds.",
    published_at: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString(),
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 30).toISOString(),
  },
  {
    id: "a-3",
    title: "Doubt Session Reschedule",
    content:
      "Tomorrow's Biology doubt session has been moved from 7 PM to 8 PM due to a scheduling conflict. Zoom link remains the same.",
    published_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
    created_at: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
  },
];
