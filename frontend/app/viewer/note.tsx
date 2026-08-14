import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { db } from "@/src/lib/supabase";
import type { ContentItem } from "@/src/lib/types";
import { colors, radius, spacing } from "@/src/theme/tokens";

export default function NoteViewer() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<ContentItem | null>(null);

  useEffect(() => {
    (async () => {
      if (!id) return;
      const c = await db.getContentById(id);
      setItem(c);
    })();
  }, [id]);

  if (!item) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable
          testID="note-back-button"
          onPress={() => router.back()}
          style={styles.iconBtn}
          hitSlop={12}
        >
          <Feather name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          Notes
        </Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.badge}>
          <Feather name="edit-3" size={12} color="#D97706" />
          <Text style={styles.badgeText}>HANDWRITTEN NOTES</Text>
        </View>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.meta}>
          {item.subject} • {item.topic} {item.pages ? `• ${item.pages} pages` : ""}
        </Text>
        <View style={styles.divider} />
        <Text style={styles.content}>{item.description}</Text>
        <Text style={[styles.content, { marginTop: spacing.lg, color: colors.muted, fontStyle: "italic" }]}>
          — Full note preview will be available once real Supabase Storage is connected.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
    backgroundColor: colors.surfaceSecondary,
  },
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 15, fontWeight: "500", color: colors.onSurface },
  body: { padding: spacing.lg, paddingBottom: spacing["3xl"] },
  badge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FEF3C7",
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
    marginBottom: spacing.md,
  },
  badgeText: { fontSize: 10, color: "#D97706", fontWeight: "500", letterSpacing: 0.6 },
  title: { fontSize: 22, fontWeight: "500", color: colors.onSurface, marginBottom: 6 },
  meta: { fontSize: 13, color: colors.muted },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: spacing.lg },
  content: { fontSize: 15, color: colors.onSurfaceSecondary, lineHeight: 24 },
});
