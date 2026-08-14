// Design tokens for Knowledge Pin – iOS-native clean, sage green palette.
export const colors = {
  surface: "#F9FAFB",
  onSurface: "#111827",
  surfaceSecondary: "#FFFFFF",
  onSurfaceSecondary: "#374151",
  surfaceTertiary: "#F3F4F6",
  onSurfaceTertiary: "#4B5563",
  surfaceInverse: "#111827",
  onSurfaceInverse: "#FFFFFF",
  brand: "#2B5F4A",
  brandPrimary: "#2B5F4A",
  onBrandPrimary: "#FFFFFF",
  brandSecondary: "#4A7C67",
  brandTertiary: "#E6F0EB",
  onBrandTertiary: "#2B5F4A",
  success: "#059669",
  onSuccess: "#FFFFFF",
  warning: "#D97706",
  error: "#DC2626",
  onError: "#FFFFFF",
  info: "#4B5563",
  border: "#E5E7EB",
  borderStrong: "#D1D5DB",
  divider: "#F3F4F6",
  muted: "#6B7280",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  "2xl": 32,
  "3xl": 48,
};

export const radius = {
  sm: 6,
  md: 12,
  lg: 20,
  pill: 999,
};

export const typography = {
  family: "System", // Plus Jakarta Sans falls back to system to avoid extra font install
  size: { sm: 12, base: 14, lg: 16, xl: 20, "2xl": 24, "3xl": 30 },
  weight: {
    regular: "400" as const,
    medium: "500" as const,
    semibold: "500" as const, // capped per guidelines
  },
};

export const shadow = {
  card: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  floating: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
};
