import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { db } from "@/src/lib/supabase";
import type { ContentItem, ContentType } from "@/src/lib/types";
import { colors, radius, spacing } from "@/src/theme/tokens";

type Filter = "all" | ContentType;

const TYPE_FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pdf", label: "PDFs" },
  { key: "note", label: "Notes" },
  { key: "recording", label: "Videos" },
];

const SUBJECTS = ["All", "Physics", "Chemistry", "Biology"];

function iconFor(type: ContentType) {
  if (type === "pdf") return { name: "file-text" as const, tint: "#DC2626", bg: "#FEE2E2" };
  if (type === "note") return { name: "edit-3" as const, tint: "#D97706", bg: "#FEF3C7" };
  return { name: "play-circle" as const, tint: colors.brand, bg: colors.brandTertiary };
}

export default function LibraryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ type?: Filter }>();
  const [type, setType] = useState<Filter>((params.type as Filter) || "all");
  const [subject, setSubject] = useState<string>("All");
  const [items, setItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const list = await db.getContent({ type, subject });
    setItems(list);
    setLoading(false);
  }, [type, subject]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // sync when incoming params change
  useMemo(() => {
    if (params.type && params.type !== type) setType(params.type as Filter);
  }, [params.type]);

  const openItem = (item: ContentItem) => {
    if (item.type === "pdf") router.push({ pathname: "/viewer/pdf", params: { id: item.id } });
    else if (item.type === "recording")
      router.push({ pathname: "/viewer/video", params: { id: item.id } });
    else router.push({ pathname: "/viewer/note", params: { id: item.id } });
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.stickyHeader}>
        <Text style={styles.title}>Library</Text>

        {/* Type segmented control */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {TYPE_FILTERS.map((t) => {
            const active = t.key === type;
            return (
              <Pressable
                key={t.key}
                testID={`filter-type-${t.key}`}
                onPress={() => setType(t.key)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Subject chip row */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {SUBJECTS.map((s) => {
            const active = s === subject;
            return (
              <Pressable
                key={s}
                testID={`filter-subject-${s}`}
                onPress={() => setSubject(s)}
                style={[styles.subChip, active && styles.subChipActive]}
              >
                <Text style={[styles.subChipText, active && styles.subChipTextActive]}>
                  {s}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : items.length === 0 ? (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyIcon}>
            <Feather name="inbox" size={26} color={colors.muted} />
          </View>
          <Text style={styles.emptyTitle}>No content yet</Text>
          <Text style={styles.emptyText}>
            Nothing available for this filter. Try another subject or type.
          </Text>
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => it.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const ic = iconFor(item.type);
            return (
              <Pressable
                testID={`content-item-${item.id}`}
                onPress={() => openItem(item)}
                style={({ pressed }) => [styles.row, pressed && { opacity: 0.9 }]}
              >
                <View style={[styles.rowIcon, { backgroundColor: ic.bg }]}>
                  <Feather name={ic.name} size={20} color={ic.tint} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.rowMeta} numberOfLines={1}>
                    {item.subject} • {item.topic}
                    {item.type === "recording" && item.duration_min
                      ? ` • ${item.duration_min} min`
                      : item.pages
                      ? ` • ${item.pages} pages`
                      : ""}
                  </Text>
                </View>
                <Feather name="chevron-right" size={18} color={colors.muted} />
              </Pressable>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  stickyHeader: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  title: { fontSize: 26, fontWeight: "500", color: colors.onSurface, marginBottom: spacing.md },
  chipRow: {
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  chip: {
    height: 36,
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    flexShrink: 0,
  },
  chipActive: { backgroundColor: colors.brand, borderColor: colors.brand },
  chipText: { fontSize: 13, color: colors.onSurface, fontWeight: "500" },
  chipTextActive: { color: colors.onBrandPrimary },
  subChip: {
    height: 32,
    paddingHorizontal: spacing.md,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    flexShrink: 0,
  },
  subChipActive: { backgroundColor: colors.brandTertiary, borderColor: colors.brandTertiary },
  subChipText: { fontSize: 12, color: colors.onSurfaceSecondary, fontWeight: "500" },
  subChipTextActive: { color: colors.brand },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { padding: spacing.lg, paddingBottom: 120, gap: spacing.sm },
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
  rowIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTitle: { fontSize: 14, fontWeight: "500", color: colors.onSurface },
  rowMeta: { fontSize: 12, color: colors.muted, marginTop: 2 },
  emptyWrap: {
    flex: 1,
    padding: spacing.xl,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontSize: 16, fontWeight: "500", color: colors.onSurface },
  emptyText: { fontSize: 13, color: colors.muted, textAlign: "center", maxWidth: 260 },
});
