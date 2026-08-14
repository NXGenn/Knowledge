import { Feather } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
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
import type { Batch, Enrollment } from "@/src/lib/types";
import { colors, radius, shadow, spacing } from "@/src/theme/tokens";

function formatINR(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

export default function BatchScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const [batch, setBatch] = useState<Batch | null>(null);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);

  const load = useCallback(async () => {
    if (!session) return;
    const [b, e] = await Promise.all([db.getBatch(), db.getMyEnrollment(session.user.id)]);
    setBatch(b);
    setEnrollment(e);
  }, [session]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (!batch) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand} />
        </View>
      </SafeAreaView>
    );
  }

  const enrolled = enrollment?.status === "active";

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
              <View style={styles.heroBadge}>
                <Text style={styles.heroBadgeText}>ACTIVE BATCH</Text>
              </View>
              <Text style={styles.heroTitle} testID="batch-title">
                {batch.name}
              </Text>
              <View style={styles.metaRow}>
                <View style={styles.metaChip}>
                  <Feather name="clock" size={12} color="#FFF" />
                  <Text style={styles.metaText}>{batch.duration}</Text>
                </View>
                <View style={styles.metaChip}>
                  <Feather name="tag" size={12} color="#FFF" />
                  <Text style={styles.metaText}>{formatINR(batch.price)}</Text>
                </View>
              </View>
            </View>
          </SafeAreaView>
        </View>

        <View style={styles.body}>
          <Text style={styles.sectionTitle}>About this program</Text>
          <Text style={styles.description}>{batch.description}</Text>

          <Text style={[styles.sectionTitle, { marginTop: spacing.xl }]}>Syllabus</Text>
          {batch.syllabus.map((s) => (
            <View key={s.title} style={styles.syllabusCard} testID={`syllabus-${s.title}`}>
              <View style={styles.syllabusHeader}>
                <View style={styles.syllabusIcon}>
                  <Feather name="book-open" size={16} color={colors.brand} />
                </View>
                <Text style={styles.syllabusTitle}>{s.title}</Text>
              </View>
              <View style={styles.topicList}>
                {s.topics.map((t) => (
                  <View key={t} style={styles.topicRow}>
                    <View style={styles.topicDot} />
                    <Text style={styles.topicText}>{t}</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}

          <Text style={[styles.sectionTitle, { marginTop: spacing.xl }]}>What you'll get</Text>
          {[
            { icon: "video" as const, label: "480+ live class hours" },
            { icon: "file-text" as const, label: "Curated PDFs & handwritten notes" },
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

      {/* Sticky glass footer with CTA */}
      <View style={styles.footerWrap}>
        <BlurView intensity={90} tint="light" style={StyleSheet.absoluteFillObject} />
        <SafeAreaView edges={["bottom"]}>
          <View style={styles.footerInner}>
            <View style={{ flex: 1 }}>
              <Text style={styles.footerLabel}>Program fee</Text>
              <Text style={styles.footerPrice}>{formatINR(batch.price)}</Text>
            </View>
            <Pressable
              testID="batch-enroll-cta"
              disabled={enrolled}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                router.push({
                  pathname: "/payment",
                  params: { batchId: batch.id, amount: String(batch.price) },
                });
              }}
              style={({ pressed }) => [
                styles.footerCta,
                enrolled && { backgroundColor: colors.success },
                pressed && !enrolled && { opacity: 0.9 },
              ]}
            >
              <Text style={styles.footerCtaText}>
                {enrolled ? "You're enrolled" : "Enroll now"}
              </Text>
              {!enrolled && <Feather name="arrow-right" size={16} color={colors.onBrandPrimary} />}
            </Pressable>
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
  hero: {
    height: 320,
    backgroundColor: "#000",
  },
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
  heroBadge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
    marginBottom: spacing.md,
  },
  heroBadgeText: { color: "#FFF", fontSize: 10, fontWeight: "500", letterSpacing: 0.8 },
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
  syllabusCard: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.sm,
  },
  syllabusHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  syllabusIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    backgroundColor: colors.brandTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  syllabusTitle: { fontSize: 15, fontWeight: "500", color: colors.onSurface },
  topicList: { gap: spacing.sm },
  topicRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  topicDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.muted },
  topicText: { fontSize: 13, color: colors.onSurfaceSecondary },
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
  footerCtaText: { color: colors.onBrandPrimary, fontSize: 15, fontWeight: "500" },
});
