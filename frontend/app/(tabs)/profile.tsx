import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/src/lib/auth-context";
import { db } from "@/src/lib/supabase";
import type { Batch, Enrollment, Payment } from "@/src/lib/types";
import { colors, radius, spacing } from "@/src/theme/tokens";

function initials(name: string) {
  const parts = name.trim().split(" ").filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
}
function formatINR(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

export default function ProfileScreen() {
  const router = useRouter();
  const { session, signOut } = useAuth();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [batchMap, setBatchMap] = useState<Record<string, Batch>>({});
  const [payments, setPayments] = useState<Payment[]>([]);

  const load = useCallback(async () => {
    if (!session) return;
    const [enrolls, pays, batches] = await Promise.all([
      db.getMyEnrollments(session.user.id),
      db.getMyPayments(session.user.id),
      db.getBatches(),
    ]);
    setEnrollments(enrolls.filter((e) => e.status === "active"));
    setPayments(pays);
    setBatchMap(Object.fromEntries(batches.map((b) => [b.id, b])));
  }, [session]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (!session) return null;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Profile</Text>

        <View style={styles.userCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials(session.user.full_name)}</Text>
          </View>
          <Text style={styles.userName} testID="profile-user-name">
            {session.user.full_name}
          </Text>
          <Text style={styles.userEmail}>{session.user.email}</Text>
          {session.user.phone && <Text style={styles.userEmail}>{session.user.phone}</Text>}
        </View>

        {/* My batches */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>MY BATCHES</Text>
          {enrollments.length === 0 ? (
            <View style={styles.enrollCard}>
              <Text
                style={styles.enrollText}
                testID="profile-enrollment-status"
              >
                You haven&apos;t purchased any batch yet.
              </Text>
              <Pressable
                testID="profile-browse-button"
                onPress={() => router.push("/(tabs)")}
                style={({ pressed }) => [styles.enrollBtn, pressed && { opacity: 0.9 }]}
              >
                <Text style={styles.enrollBtnText}>Browse batches</Text>
              </Pressable>
            </View>
          ) : (
            enrollments.map((e) => {
              const b = batchMap[e.batch_id];
              return (
                <Pressable
                  key={e.id}
                  testID={`profile-batch-${e.batch_id}`}
                  onPress={() =>
                    router.push({ pathname: "/class/[batchId]/subjects", params: { batchId: e.batch_id } })
                  }
                  style={({ pressed }) => [styles.batchRow, pressed && { opacity: 0.92 }]}
                >
                  <View style={styles.batchIcon}>
                    <Feather name="play-circle" size={20} color={colors.brand} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.batchName} numberOfLines={1}>
                      {b?.name ?? "Batch"}
                    </Text>
                    <View style={styles.activePill}>
                      <View style={styles.activeDot} />
                      <Text style={styles.activeText} testID="profile-enrollment-status">
                        Active
                      </Text>
                    </View>
                  </View>
                  <Feather name="chevron-right" size={18} color={colors.muted} />
                </Pressable>
              );
            })
          )}
        </View>

        {/* Payments */}
        {payments.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>PAYMENTS</Text>
            {payments.map((p) => (
              <View key={p.id} style={styles.payRow} testID={`payment-row-${p.id}`}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.payTitle}>{formatINR(p.amount)}</Text>
                  <Text style={styles.payMeta}>
                    {new Date(p.created_at).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </Text>
                </View>
                <View
                  style={[
                    styles.payBadge,
                    {
                      backgroundColor:
                        p.status === "paid"
                          ? colors.brandTertiary
                          : p.status === "failed"
                          ? "#FEE2E2"
                          : colors.surfaceTertiary,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.payBadgeText,
                      {
                        color:
                          p.status === "paid"
                            ? colors.brand
                            : p.status === "failed"
                            ? colors.error
                            : colors.muted,
                      },
                    ]}
                  >
                    {p.status.toUpperCase()}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>SETTINGS</Text>
          <View style={styles.listWrap}>
            <SettingsRow icon="help-circle" label="Help & Support" testID="settings-support" />
            <SettingsRow icon="shield" label="Privacy Policy" testID="settings-privacy" />
            <SettingsRow icon="info" label="About" testID="settings-about" />
          </View>
        </View>

        <Pressable
          testID="profile-logout-button"
          onPress={async () => {
            await signOut();
            router.replace("/auth/login");
          }}
          style={({ pressed }) => [styles.logout, pressed && { opacity: 0.9 }]}
        >
          <Feather name="log-out" size={16} color={colors.error} />
          <Text style={styles.logoutText}>Sign out</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function SettingsRow({
  icon,
  label,
  testID,
}: {
  icon: React.ComponentProps<typeof Feather>["name"];
  label: string;
  testID: string;
}) {
  return (
    <Pressable testID={testID} style={({ pressed }) => [styles.settingRow, pressed && { opacity: 0.9 }]}>
      <Feather name={icon} size={18} color={colors.onSurfaceSecondary} />
      <Text style={styles.settingLabel}>{label}</Text>
      <Feather name="chevron-right" size={16} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  scroll: { padding: spacing.lg, paddingBottom: 140 },
  title: { fontSize: 26, fontWeight: "500", color: colors.onSurface, marginBottom: spacing.lg },
  userCard: {
    alignItems: "center",
    padding: spacing.xl,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xl,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    backgroundColor: colors.brand,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
  },
  avatarText: { color: colors.onBrandPrimary, fontSize: 24, fontWeight: "500" },
  userName: { fontSize: 18, fontWeight: "500", color: colors.onSurface },
  userEmail: { fontSize: 13, color: colors.muted, marginTop: 2 },
  section: { marginBottom: spacing.xl },
  sectionTitle: { fontSize: 12, fontWeight: "500", color: colors.muted, marginBottom: spacing.md, letterSpacing: 0.6 },
  enrollCard: {
    padding: spacing.lg,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  enrollText: { fontSize: 13, color: colors.onSurfaceSecondary, lineHeight: 19 },
  enrollBtn: {
    alignSelf: "flex-start",
    backgroundColor: colors.brand,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radius.pill,
  },
  enrollBtnText: { color: colors.onBrandPrimary, fontSize: 13, fontWeight: "500" },
  batchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
  },
  batchIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.brandTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  batchName: { fontSize: 15, fontWeight: "500", color: colors.onSurface },
  activePill: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  activeDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.success },
  activeText: { fontSize: 12, color: colors.success, fontWeight: "500" },
  payRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
  },
  payTitle: { fontSize: 15, fontWeight: "500", color: colors.onSurface },
  payMeta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  payBadge: { paddingHorizontal: spacing.md, paddingVertical: 4, borderRadius: radius.pill },
  payBadgeText: { fontSize: 10, fontWeight: "500", letterSpacing: 0.6 },
  listWrap: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  settingLabel: { flex: 1, fontSize: 14, color: colors.onSurface },
  logout: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: "#FEE2E2",
  },
  logoutText: { color: colors.error, fontWeight: "500", fontSize: 14 },
});
