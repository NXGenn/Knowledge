import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/src/lib/auth-context";
import { db } from "@/src/lib/supabase";
import type { Batch, Subject } from "@/src/lib/types";
import { colors, radius, shadow, spacing } from "@/src/theme/tokens";

function formatINR(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

export default function BatchDetailScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [batch, setBatch] = useState<Batch | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [enrolled, setEnrolled] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!session || !id) return;
    const [b, subs, enr] = await Promise.all([
      db.getBatchById(id),
      db.getSubjects(id),
      db.getEnrollmentForBatch(session.user.id, id),
    ]);
    setBatch(b);
    setSubjects(subs);
    setEnrolled(enr?.status === "active");
    setLoading(false);
  }, [session, id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (loading || !batch) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Image source={{ uri: batch.cover_url }} style={StyleSheet.absoluteFill} contentFit="cover" />
          <LinearGradient
            colors={["rgba(17,24,39,0.15)", "rgba(17,24,39,0.85)"]}
            style={StyleSheet.absoluteFill}
          />
          <SafeAreaView edges={["top"]} style={{ flex: 1 }}>
            <Pressable
              testID="batch-back-button"
              onPress={() => router.back()}
              style={styles.back}
              hitSlop={12}
            >
              <Feather name="arrow-left" size={22} color="#FFF" />
            </Pressable>
            <View style={styles.heroContent}>
              {enrolled && (
                <View style={styles.enrolledBadge}>
                  <Feather name="check-circle" size={12} color="#FFF" />
                  <Text style={styles.enrolledBadgeText}>PURCHASED</Text>
                </View>
              )}
              <Text style={styles.heroTitle} testID="batch-title">
                {batch.name}
              </Text>
              <View style={styles.metaRow}>
                <View style={styles.metaChip}>
                  <Feather name="clock" size={12} color="#FFF" />
                  <Text style={styles.metaText}>{batch.duration}</Text>
                </View>
                <View style={styles.metaChip}>
                  <Feather name="book" size={12} color="#FFF" />
                  <Text style={styles.metaText}>{subjects.length} subjects</Text>
                </View>
              </View>
            </View>
          </SafeAreaView>
        </View>

        <View style={styles.body}>
          <Text style={styles.sectionTitle}>About this program</Text>
          <Text style={styles.description}>{batch.description}</Text>

          {subjects.length > 0 && (
            <>
              <Text style={[styles.sectionTitle, { marginTop: spacing.xl }]}>Subjects included</Text>
              <View style={styles.subjectGrid}>
                {subjects.map((s) => (
                  <View key={s.id} style={styles.subjectPill} testID={`subject-preview-${s.id}`}>
                    <Feather name={s.icon as any} size={14} color={colors.brand} />
                    <Text style={styles.subjectPillText}>{s.name}</Text>
                  </View>
                ))}
              </View>
            </>
          )}

          <Text style={[styles.sectionTitle, { marginTop: spacing.xl }]}>What you&apos;ll get</Text>
          {[
            { icon: "video" as const, label: "Full recorded lectures per chapter" },
            { icon: "file-text" as const, label: "Handwritten notes & practice sheets" },
            { icon: "clipboard" as const, label: "Weekly tests + detailed analytics" },
            { icon: "message-circle" as const, label: "Live doubt sessions" },
          ].map((f) => (
            <View key={f.label} style={styles.featureRow}>
              <View style={styles.featureIcon}>
                <Feather name={f.icon} size={16} color={colors.brand} />
              </View>
              <Text style={styles.featureText}>{f.label}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Sticky glass footer CTA */}
      <View style={styles.footerWrap}>
        <BlurView intensity={90} tint="light" style={StyleSheet.absoluteFillObject} />
        <SafeAreaView edges={["bottom"]}>
          <View style={styles.footerInner}>
            {!enrolled && (
              <View style={{ flex: 1 }}>
                <Text style={styles.footerLabel}>Program fee</Text>
                <Text style={styles.footerPrice}>{formatINR(batch.price)}</Text>
              </View>
            )}
            {enrolled ? (
              <Pressable
                testID="go-to-class-cta"
                onPress={() =>
                  router.push({ pathname: "/class/[batchId]/subjects", params: { batchId: batch.id } })
                }
                style={({ pressed }) => [styles.footerCtaFull, pressed && { opacity: 0.9 }]}
              >
                <Feather name="play-circle" size={18} color={colors.onBrandPrimary} />
                <Text style={styles.footerCtaText}>Go to Class</Text>
              </Pressable>
            ) : (
              <Pressable
                testID="purchase-cta"
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                  router.push({
                    pathname: "/payment",
                    params: { batchId: batch.id, amount: String(batch.price), batchName: batch.name },
                  });
                }}
                style={({ pressed }) => [styles.footerCta, pressed && { opacity: 0.9 }]}
              >
                <Text style={styles.footerCtaText}>Purchase Batch</Text>
                <Feather name="arrow-right" size={16} color={colors.onBrandPrimary} />
              </Pressable>
            )}
          </View>
        </SafeAreaView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  scroll: { paddingBottom: 140 },
  hero: { height: 300, backgroundColor: "#000" },
  back: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: spacing.lg,
    marginTop: spacing.sm,
  },
  heroContent: { flex: 1, justifyContent: "flex-end", paddingHorizontal: spacing.lg, paddingBottom: spacing.xl },
  enrolledBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.success,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
    marginBottom: spacing.md,
  },
  enrolledBadgeText: { color: "#FFF", fontSize: 10, fontWeight: "500", letterSpacing: 0.6 },
  heroTitle: { color: "#FFF", fontSize: 26, fontWeight: "500" },
  metaRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.md },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  metaText: { color: "#FFF", fontSize: 12, fontWeight: "500" },
  body: { padding: spacing.lg },
  sectionTitle: { fontSize: 16, fontWeight: "500", color: colors.onSurface, marginBottom: spacing.md },
  description: { fontSize: 14, color: colors.onSurfaceSecondary, lineHeight: 21 },
  subjectGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  subjectPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.brandTertiary,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.pill,
  },
  subjectPillText: { fontSize: 13, color: colors.brand, fontWeight: "500" },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  featureIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    backgroundColor: colors.brandTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  featureText: { fontSize: 14, color: colors.onSurface },
  footerWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: "rgba(255,255,255,0.7)",
    ...shadow.floating,
  },
  footerInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  footerLabel: { fontSize: 11, color: colors.muted, letterSpacing: 0.4 },
  footerPrice: { fontSize: 20, color: colors.onSurface, fontWeight: "500", marginTop: 2 },
  footerCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    height: 52,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
    backgroundColor: colors.brand,
  },
  footerCtaFull: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    height: 52,
    borderRadius: radius.pill,
    backgroundColor: colors.brand,
  },
  footerCtaText: { color: colors.onBrandPrimary, fontSize: 15, fontWeight: "500" },
});
