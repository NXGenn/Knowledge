// Seed data for the mock Supabase layer. Mirrors the hierarchical schema:
//   batches -> subjects -> chapters -> (lectures | notes)
// Replace with real Supabase queries once EXPO_PUBLIC_SUPABASE_URL + anon key exist.
import type {
  Announcement,
  Batch,
  Chapter,
  Lecture,
  Note,
  Subject,
} from "./types";

const now = () => new Date().toISOString();
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
const HR = 3_600_000;
const DAY = 24 * HR;

export const SEED_BATCHES: Batch[] = [
  {
    id: "batch-neet",
    name: "NEET 2026 Complete Program",
    description:
      "A rigorous 10-month coaching program covering Physics, Chemistry and Biology with weekly tests, live doubt sessions and a curated study bank.",
    price: 24999,
    duration: "10 months • 480+ live hours",
    cover_url:
      "https://images.unsplash.com/photo-1649861742672-20152f77c1f5?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA0MTJ8MHwxfHNlYXJjaHwxfHxhYnN0cmFjdCUyMHNhZ2UlMjBncmVlbiUyMGdyYWRpZW50JTIwYmFja2dyb3VuZCUyMGNsZWFufGVufDB8fHx8MTc4NjQ3MjAyM3ww&ixlib=rb-4.1.0&q=85",
    created_at: ago(30 * DAY),
  },
  {
    id: "batch-jee",
    name: "JEE Main 2026 Crash Course",
    description:
      "An intensive 4-month crash course for JEE Main aspirants covering Physics, Chemistry and Mathematics with daily practice problems.",
    price: 14999,
    duration: "4 months • 220+ live hours",
    cover_url:
      "https://images.unsplash.com/photo-1637088059531-4ffcc89d0dd3?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA2MDV8MHwxfHNlYXJjaHwxfHxtaW5pbWFsaXN0JTIwYWJzdHJhY3QlMjBlZHVjYXRpb24lMjBib29rJTIwZGVzayUyMGFyY2hpdGVjdHVyZXxlbnwwfHx8fDE3ODY0NzIwMjN8MA&ixlib=rb-4.1.0&q=85",
    created_at: ago(20 * DAY),
  },
];

export const SEED_SUBJECTS: Subject[] = [
  // NEET
  { id: "sub-neet-phy", batch_id: "batch-neet", name: "Physics", icon: "zap", position: 1, created_at: now() },
  { id: "sub-neet-chem", batch_id: "batch-neet", name: "Chemistry", icon: "droplet", position: 2, created_at: now() },
  { id: "sub-neet-bio", batch_id: "batch-neet", name: "Biology", icon: "heart", position: 3, created_at: now() },
  // JEE
  { id: "sub-jee-phy", batch_id: "batch-jee", name: "Physics", icon: "zap", position: 1, created_at: now() },
  { id: "sub-jee-chem", batch_id: "batch-jee", name: "Chemistry", icon: "droplet", position: 2, created_at: now() },
  { id: "sub-jee-math", batch_id: "batch-jee", name: "Mathematics", icon: "divide", position: 3, created_at: now() },
];

export const SEED_CHAPTERS: Chapter[] = [
  // NEET Physics
  { id: "ch-phy-1", subject_id: "sub-neet-phy", name: "Units & Measurements", position: 1, created_at: now() },
  { id: "ch-phy-2", subject_id: "sub-neet-phy", name: "Kinematics", position: 2, created_at: now() },
  { id: "ch-phy-3", subject_id: "sub-neet-phy", name: "Laws of Motion", position: 3, created_at: now() },
  { id: "ch-phy-4", subject_id: "sub-neet-phy", name: "Work, Energy & Power", position: 4, created_at: now() },
  // NEET Chemistry
  { id: "ch-chem-1", subject_id: "sub-neet-chem", name: "Some Basic Concepts", position: 1, created_at: now() },
  { id: "ch-chem-2", subject_id: "sub-neet-chem", name: "Structure of Atom", position: 2, created_at: now() },
  // NEET Biology
  { id: "ch-bio-1", subject_id: "sub-neet-bio", name: "Cell — The Unit of Life", position: 1, created_at: now() },
  { id: "ch-bio-2", subject_id: "sub-neet-bio", name: "Genetics & Evolution", position: 2, created_at: now() },
  // JEE Physics
  { id: "ch-jphy-1", subject_id: "sub-jee-phy", name: "Rotational Motion", position: 1, created_at: now() },
  // JEE Math
  { id: "ch-jmath-1", subject_id: "sub-jee-math", name: "Sets & Relations", position: 1, created_at: now() },
  { id: "ch-jmath-2", subject_id: "sub-jee-math", name: "Trigonometry", position: 2, created_at: now() },
];

const YT = {
  newtonLaws: "kKKM8Y-u7ds", // CrashCourse: Newton's Laws of Motion
  friction: "fo_pmp5rtzo", // CrashCourse: Friction
  circular: "b6ONhSjJPXo", // CrashCourse: Uniform Circular Motion
  kinematics: "ZM8ECpBuQYE", // CrashCourse: Motion in a Straight Line
  projectile: "M5uOIy-JT2o", // CrashCourse: Projectile Motion
  cell: "8IlzKri08kk", // CrashCourse: Eukaryopolis - The City of Cells
  inertia: "fXW-QjBsruE", // CrashCourse: Torque & Moment of Inertia
};
const PDF_PATH = "samples/pdf-test.pdf"; // key inside the private 'content' bucket

export const SEED_LECTURES: Lecture[] = [
  // Laws of Motion
  { id: "lec-1", chapter_id: "ch-phy-3", title: "Introduction to Newton's Laws", youtube_video_id: YT.newtonLaws, duration_min: 42, description: "The three laws of motion with intuition and everyday examples.", position: 1, created_at: ago(2 * DAY) },
  { id: "lec-2", chapter_id: "ch-phy-3", title: "Friction & Its Applications", youtube_video_id: YT.friction, duration_min: 38, description: "Static vs kinetic friction, laws of friction and problem solving.", position: 2, created_at: ago(1 * DAY) },
  { id: "lec-3", chapter_id: "ch-phy-3", title: "Circular Motion & Banking", youtube_video_id: YT.circular, duration_min: 45, description: "Centripetal force, banking of roads and conical pendulum.", position: 3, created_at: ago(6 * HR) },
  // Kinematics
  { id: "lec-4", chapter_id: "ch-phy-2", title: "Motion in a Straight Line", youtube_video_id: YT.kinematics, duration_min: 50, description: "Displacement, velocity, acceleration and equations of motion.", position: 1, created_at: ago(3 * DAY) },
  { id: "lec-5", chapter_id: "ch-phy-2", title: "Projectile Motion", youtube_video_id: YT.projectile, duration_min: 40, description: "Range, height, time of flight and trajectory equations.", position: 2, created_at: ago(2 * DAY) },
  // Cell Biology
  { id: "lec-6", chapter_id: "ch-bio-1", title: "Prokaryotic vs Eukaryotic Cells", youtube_video_id: YT.cell, duration_min: 55, description: "Structural differences and cell organelles overview.", position: 1, created_at: ago(1 * DAY) },
  // JEE Rotational Motion
  { id: "lec-7", chapter_id: "ch-jphy-1", title: "Moment of Inertia", youtube_video_id: YT.inertia, duration_min: 48, description: "Definition, theorems and standard bodies.", position: 1, created_at: ago(4 * DAY) },
];

export const SEED_NOTES: Note[] = [
  // Laws of Motion
  { id: "note-1", chapter_id: "ch-phy-3", title: "Newton's Laws — Handwritten Notes", storage_path: PDF_PATH, description: "Complete class notes with solved examples.", position: 1, created_at: ago(2 * DAY) },
  { id: "note-2", chapter_id: "ch-phy-3", title: "Free Body Diagram Practice Sheet", storage_path: PDF_PATH, description: "25 FBD problems with answer key.", position: 2, created_at: ago(1 * DAY) },
  // Units & Measurements
  { id: "note-3", chapter_id: "ch-phy-1", title: "Dimensional Analysis Formula Book", storage_path: PDF_PATH, description: "All formulas + significant figures rules.", position: 1, created_at: ago(5 * DAY) },
  // Structure of Atom
  { id: "note-4", chapter_id: "ch-chem-2", title: "Quantum Numbers Summary", storage_path: PDF_PATH, description: "One-page revision sheet.", position: 1, created_at: ago(3 * DAY) },
  // Genetics
  { id: "note-5", chapter_id: "ch-bio-2", title: "Mendelian Genetics Cheat Sheet", storage_path: PDF_PATH, description: "Monohybrid, dihybrid crosses and exceptions.", position: 1, created_at: ago(2 * DAY) },
  // JEE Trigonometry
  { id: "note-6", chapter_id: "ch-jmath-2", title: "Trigonometric Identities Master List", storage_path: PDF_PATH, description: "Every identity you need for JEE.", position: 1, created_at: ago(1 * DAY) },
];

export const SEED_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "a-1",
    title: "Weekly Test #12 — Physics Full Syllabus",
    content:
      "The weekly test will be held on Sunday, 10 AM sharp. Syllabus covers Mechanics, Thermodynamics and Optics. Please log in 10 minutes early.",
    published_at: ago(6 * HR),
    created_at: ago(6 * HR),
  },
  {
    id: "a-2",
    title: "New Chemistry Recording Uploaded",
    content:
      "A recording on Structure of Atom is now available under NEET → Chemistry → Structure of Atom → Lectures.",
    published_at: ago(30 * HR),
    created_at: ago(30 * HR),
  },
  {
    id: "a-3",
    title: "Doubt Session Reschedule",
    content:
      "Tomorrow's Biology doubt session has been moved from 7 PM to 8 PM. Zoom link remains the same.",
    published_at: ago(2 * DAY),
    created_at: ago(2 * DAY),
  },
];
