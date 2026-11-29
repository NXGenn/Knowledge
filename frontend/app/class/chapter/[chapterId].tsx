import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { db } from "@/src/lib/supabase";
import type { Chapter, Lecture, Note } from "@/src/lib/types";
import { youtubeThumbnail } from "@/src/lib/youtube";
import { colors, radius, spacing } from "@/src/theme/tokens";

type Tab = "lectures" | "notes";

export default function ChapterScreen() {
  const router = useRouter();
  const { chapterId } = useLocalSearchParams<{ chapterId: string }>();
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [lectures, setLectures] = useState<Lecture[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [tab, setTab] = useState<Tab>("lectures");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!chapterId) return;
    const [ch, lec, nt] = await Promise.all([
      db.getChapterById(chapterId),
      db.getLectures(chapterId),
      db.getNotes(chapterId),
    ]);
    setChapter(ch);
    setLectures(lec);
    setNotes(nt);
    setLoading(false);
  }, [chapterId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable
          testID="chapter-back-button"
          onPress={() => router.back()}
          style={styles.back}
          hitSlop={12}
        >
          <Feather name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>Chapter</Text>
          <Text style={styles.title} numberOfLines={1}>
            {chapter?.name ?? ""}
          </Text>
        </View>
      </View>

      {/* Segmented tabs */}
      <View style={styles.segment}>
        <Pressable
          testID="tab-lectures"
          onPress={() => setTab("lectures")}
          style={[styles.segmentBtn, tab === "lectures" && styles.segmentBtnActive]}
        >
          <Feather
            name="play-circle"
            size={15}
            color={tab === "lectures" ? colors.onBrandPrimary : colors.onSurfaceSecondary}
          />
          <Text style={[styles.segmentText, tab === "lectures" && styles.segmentTextActive]}>
            Lectures
          </Text>
        </Pressable>
        <Pressable
          testID="tab-notes"
          onPress={() => setTab("notes")}
          style={[styles.segmentBtn, tab === "notes" && styles.segmentBtnActive]}
        >
          <Feather
            name="file-text"
            size={15}
            color={tab === "notes" ? colors.onBrandPrimary : colors.onSurfaceSecondary}
          />
          <Text style={[styles.segmentText, tab === "notes" && styles.segmentTextActive]}>
            Notes
          </Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
          {tab === "lectures" ? (
            lectures.length === 0 ? (
              <EmptyState icon="video-off" title="No lectures yet" text="Lectures for this chapter will appear here." />
            ) : (
              lectures.map((l) => (
                <AnimatedCard key={l.id}>
                <Pressable
                  testID={`lecture-item-${l.id}`}
                  onPress={() => router.push({ pathname: "/viewer/video", params: { id: l.id } })}
                  style={({ pressed }) => [styles.lectureCard, pressed && { opacity: 0.92, transform: [{ scale: 0.985 }] }]}
                >
                  <View style={styles.thumbWrap}>
                    {(l.video_provider ?? "youtube") === "youtube" &&
                        (l.video_id ?? l.youtube_video_id) ? (
                          <Image
                            source={{
                              uri: youtubeThumbnail(
                                l.video_id ?? l.youtube_video_id!
                              ),
                            }}
                            style={StyleSheet.absoluteFill}
                            contentFit="cover"
                          />
                        ) : (
                          <View
                            style={[
                              StyleSheet.absoluteFill,
                              styles.thumbFallback,
                            ]}
                          />
                        )}
                    <View style={styles.playOverlay}>
                      <Feather name="play" size={18} color="#FFF" />
                    </View>
                    {l.duration_min != null && (
                      <View style={styles.durationBadge}>
                        <Text style={styles.durationText}>{l.duration_min} min</Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.lectureBody}>
                    <Text style={styles.itemTitle} numberOfLines={2}>
                      {l.title}
                    </Text>
                    {l.description ? (
                      <Text style={styles.itemDesc} numberOfLines={2}>
                        {l.description}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
                </AnimatedCard>
              ))
            )
          ) : notes.length === 0 ? (
            <EmptyState icon="file" title="No notes yet" text="Notes and materials will appear here." />
          ) : (
            notes.map((n) => (
              <AnimatedCard key={n.id}><Pressable
                testID={`note-item-${n.id}`}
                onPress={() => router.push({ pathname: "/viewer/pdf", params: { id: n.id } })}
                style={({ pressed }) => [styles.noteRow, pressed && { opacity: 0.92, transform: [{ scale: 0.985 }] }]}
              >
                <View style={styles.pdfIcon}>
                  <Feather name="file-text" size={20} color="#DC2626" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle} numberOfLines={1}>
                    {n.title}
                  </Text>
                  {n.description ? (
                    <Text style={styles.itemDesc} numberOfLines={1}>
                      {n.description}
                    </Text>
                  ) : null}
                </View>
                <Feather name="download" size={18} color={colors.muted} />
              </Pressable></AnimatedCard>
            ))
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function AnimatedCard({ children }: { children: React.ReactNode }) {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(progress, { toValue: 1, duration: 420, useNativeDriver: true }).start();
  }, [progress]);
  return (
    <Animated.View style={{ opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
      {children}
    </Animated.View>
  );
}

function EmptyState({ icon, title, text }: { icon: any; title: string; text: string }) {
  return (
    <View style={styles.emptyWrap}>
      <View style={styles.emptyIcon}>
        <Feather name={icon} size={26} color={colors.muted} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyText}>{text}</Text>
    </View>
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
  title: { fontSize: 22, fontWeight: "500", color: colors.onSurface, marginTop: 2 },
  segment: {
    flexDirection: "row",
    gap: spacing.xs,
    marginHorizontal: spacing.lg,
    padding: 4,
    backgroundColor: colors.surfaceTertiary,
    borderRadius: radius.md,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 40,
    borderRadius: radius.sm,
  },
  segmentBtnActive: { backgroundColor: colors.brand },
  segmentText: { fontSize: 14, fontWeight: "500", color: colors.onSurfaceSecondary },
  segmentTextActive: { color: colors.onBrandPrimary },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.md, paddingBottom: 120 },
  lectureCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  thumbWrap: { width: 116, height: 96, backgroundColor: "#111827", overflow: "hidden" },
  thumbFallback: { backgroundColor: "#182235" },
  playOverlay: { position: "absolute", width: 42, height: 42, borderRadius: 21, top: "50%", left: "50%", marginTop: -21, marginLeft: -21, backgroundColor: colors.brand, alignItems: "center", justifyContent: "center" },
  durationBadge: {
    position: "absolute",
    bottom: spacing.sm,
    right: spacing.sm,
    backgroundColor: "rgba(0,0,0,0.7)",
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.sm,
  },
  durationText: { color: "#FFF", fontSize: 11, fontWeight: "500" },
  lectureBody: { flex: 1, paddingHorizontal: spacing.md, paddingVertical: spacing.md, justifyContent: "center" },
  itemTitle: { fontSize: 15, fontWeight: "500", color: colors.onSurface },
  itemDesc: { fontSize: 13, color: colors.muted, marginTop: 3 },
  noteRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pdfIcon: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyWrap: { alignItems: "center", justifyContent: "center", gap: spacing.md, paddingVertical: spacing["3xl"] },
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
