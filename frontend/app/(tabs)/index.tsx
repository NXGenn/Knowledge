import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/src/lib/auth-context";
import { db } from "@/src/lib/supabase";
import type { Announcement, Batch, Enrollment } from "@/src/lib/types";
import { colors, radius, shadow, spacing } from "@/src/theme/tokens";

function formatINR(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const h = Math.floor(diff / 3_600_000);
  if (h < 1) return "just now";
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}

export default function HomeScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const [batch, setBatch] = useState<Batch | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!session) return;
    const [b, a, e] = await Promise.all([
      db.getBatch(),
      db.getAnnouncements(),
      db.getMyEnrollment(session.user.id),
    ]);
    setBatch(b);
    setAnnouncements(a.slice(0, 3));
    setEnrollment(e);
    setLoading(false);
    setRefreshing(false);
  }, [session]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (loading || !batch || !session) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand} />
        </View>
      </SafeAreaView>
    );
  }

  const enrolled = enrollment?.status === "active";
  const firstName = session.user.full_name.split(" ")[0];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={colors.brand}
          />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hi {firstName} 👋</Text>
            <Text style={styles.subgreeting}>
              {enrolled ? "Keep the streak going." : "Your journey starts here."}
            </Text>
          </View>
        </View>

        {/* Batch hero */}
        <Pressable
          testID="home-batch-card"
          style={({ pressed }) => [styles.heroWrap, pressed && { opacity: 0.95 }]}
          onPress={() => router.push("/batch")}
        >
          <Image source={{ uri: batch.cover_url }} style={styles.heroImg} contentFit="cover" />
          <LinearGradient
            colors={["rgba(17,24,39,0.05)", "rgba(17,24,39,0.75)"]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.heroContent}>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>
                {enrolled ? "ENROLLED" : "ACTIVE BATCH"}
              </Text>
            </View>
            <Text style={styles.heroTitle}>{batch.name}</Text>
            <Text style={styles.heroMeta}>{batch.duration}</Text>
            {!enrolled && (
              <View style={styles.heroCta}>
                <Text style={styles.heroCtaText}>
                  Enroll for {formatINR(batch.price)}
                </Text>
                <Feather name="arrow-right" size={16} color={colors.onBrandPrimary} />
              </View>
            )}
          </View>
        </Pressable>

        {/* Quick actions */}
        <Text style={styles.sectionTitle}>Quick access</Text>
        <View style={styles.quickRow}>
          {[
            { key: "pdf", label: "PDFs", icon: "file-text" as const },
            { key: "note", label: "Notes", icon: "edit-3" as const },
            { key: "recording", label: "Videos", icon: "play-circle" as const },
          ].map((q) => (
            <Pressable
              key={q.key}
              testID={`quick-${q.key}`}
              style={({ pressed }) => [styles.quickCard, pressed && { opacity: 0.9 }]}
              onPress={() =>
                router.push({ pathname: "/(tabs)/library", params: { type: q.key } })
              }
            >
              <View style={styles.quickIcon}>
                <Feather name={q.icon} size={20} color={colors.brand} />
              </View>
              <Text style={styles.quickLabel}>{q.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Announcements */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent updates</Text>
          <Pressable
            testID="home-see-all-updates"
            onPress={() => router.push("/(tabs)/announcements")}
          >
            <Text style={styles.link}>See all</Text>
          </Pressable>
        </View>

        {announcements.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="bell-off" size={22} color={colors.muted} />
            <Text style={styles.emptyText}>You're all caught up.</Text>
          </View>
        ) : (
          announcements.map((a) => (
            <Pressable
              key={a.id}
              testID={`announcement-card-${a.id}`}
              style={styles.annCard}
              onPress={() =>
                router.push({ pathname: "/announcement/[id]", params: { id: a.id } })
              }
            >
              <View style={styles.annDot} />
              <View style={{ flex: 1 }}>
                <Text style={styles.annTitle} numberOfLines={1}>
                  {a.title}
                </Text>
                <Text style={styles.annSnippet} numberOfLines={2}>
                  {a.content}
                </Text>
                <Text style={styles.annTime}>{timeAgo(a.published_at)}</Text>
              </View>
              <Feather name="chevron-right" size={18} color={colors.muted} />
            </Pressable>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  scroll: { paddingHorizontal: spacing.lg, paddingBottom: 120 },
  header: { paddingTop: spacing.sm, paddingBottom: spacing.lg },
  greeting: { fontSize: 24, fontWeight: "500", color: colors.onSurface },
  subgreeting: { fontSize: 14, color: colors.muted, marginTop: 4 },
  heroWrap: {
    height: 220,
    borderRadius: radius.lg,
    overflow: "hidden",
    marginBottom: spacing.xl,
    ...shadow.card,
  },
  heroImg: { ...StyleSheet.absoluteFillObject },
  heroContent: {
    ...StyleSheet.absoluteFillObject,
    padding: spacing.lg,
    justifyContent: "flex-end",
  },
  heroBadge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.24)",
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
    marginBottom: spacing.sm,
  },
  heroBadgeText: { color: "#FFF", fontSize: 10, fontWeight: "500", letterSpacing: 0.8 },
  heroTitle: { color: "#FFF", fontSize: 20, fontWeight: "500", marginBottom: 4 },
  heroMeta: { color: "rgba(255,255,255,0.85)", fontSize: 13 },
  heroCta: {
    marginTop: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: colors.brand,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radius.pill,
    gap: spacing.sm,
  },
  heroCtaText: { color: colors.onBrandPrimary, fontSize: 14, fontWeight: "500" },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "500",
    color: colors.onSurface,
    marginBottom: spacing.md,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  link: { color: colors.brand, fontSize: 13, fontWeight: "500" },
  quickRow: { flexDirection: "row", gap: spacing.md },
  quickCard: {
    flex: 1,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.lg,
    alignItems: "center",
    gap: spacing.sm,
  },
  quickIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.brandTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  quickLabel: { fontSize: 13, color: colors.onSurface, fontWeight: "500" },
  annCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
  },
  annDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.brand,
  },
  annTitle: { fontSize: 14, fontWeight: "500", color: colors.onSurface },
  annSnippet: { fontSize: 13, color: colors.muted, marginTop: 2 },
  annTime: { fontSize: 11, color: colors.muted, marginTop: 6 },
  empty: {
    alignItems: "center",
    padding: spacing.xl,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.sm,
  },
  emptyText: { color: colors.muted, fontSize: 13 },
});
