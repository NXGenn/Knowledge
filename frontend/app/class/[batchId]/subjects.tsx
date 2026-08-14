import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/src/lib/auth-context";
import { db } from "@/src/lib/supabase";
import type { Batch, Subject } from "@/src/lib/types";
import { colors, radius, spacing } from "@/src/theme/tokens";

export default function SubjectsScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const { batchId } = useLocalSearchParams<{ batchId: string }>();
  const [batch, setBatch] = useState<Batch | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [locked, setLocked] = useState(false);

  const load = useCallback(async () => {
    if (!session || !batchId) return;
    const enr = await db.getEnrollmentForBatch(session.user.id, batchId);
    if (enr?.status !== "active") {
      setLocked(true);
      setLoading(false);
      return;
    }
    const [b, subs] = await Promise.all([db.getBatchById(batchId), db.getSubjects(batchId)]);
    setBatch(b);
    setSubjects(subs);
    // chapter counts per subject
    const entries = await Promise.all(
      subs.map(async (s) => [s.id, (await db.getChapters(s.id)).length] as const)
    );
    setCounts(Object.fromEntries(entries));
    setLoading(false);
  }, [session, batchId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable
          testID="subjects-back-button"
          onPress={() => router.back()}
          style={styles.back}
          hitSlop={12}
        >
          <Feather name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow} numberOfLines={1}>
            {batch?.name ?? "Your class"}
          </Text>
          <Text style={styles.title}>Subjects</Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : locked ? (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyIcon}>
            <Feather name="lock" size={26} color={colors.muted} />
          </View>
          <Text style={styles.emptyTitle}>Purchase required</Text>
          <Text style={styles.emptyText}>Enroll in this batch to access its classes.</Text>
        </View>
      ) : subjects.length === 0 ? (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyIcon}>
            <Feather name="inbox" size={26} color={colors.muted} />
          </View>
          <Text style={styles.emptyTitle}>No subjects yet</Text>
          <Text style={styles.emptyText}>Subjects will appear here once added.</Text>
        </View>
      ) : (
        <FlatList
          data={subjects}
          keyExtractor={(s) => s.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <Pressable
              testID={`subject-item-${item.id}`}
              onPress={() =>
                router.push({ pathname: "/class/subject/[subjectId]", params: { subjectId: item.id } })
              }
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.92 }]}
            >
              <View style={styles.subIcon}>
                <Feather name={item.icon as any} size={22} color={colors.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.subName}>{item.name}</Text>
                <Text style={styles.subMeta}>{counts[item.id] ?? 0} chapters</Text>
              </View>
              <Feather name="chevron-right" size={20} color={colors.muted} />
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  back: { width: 40, height: 40, alignItems: "center", justifyContent: "center", marginLeft: -8 },
  eyebrow: { fontSize: 12, color: colors.muted },
  title: { fontSize: 24, fontWeight: "500", color: colors.onSurface, marginTop: 2 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { padding: spacing.lg, gap: spacing.sm, paddingBottom: 120 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  subIcon: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.brandTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  subName: { fontSize: 16, fontWeight: "500", color: colors.onSurface },
  subMeta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  emptyWrap: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md, padding: spacing.xl },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontSize: 16, fontWeight: "500", color: colors.onSurface },
  emptyText: { fontSize: 13, color: colors.muted, textAlign: "center" },
});
