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

import { db } from "@/src/lib/supabase";
import type { Chapter, Subject } from "@/src/lib/types";
import { colors, radius, spacing } from "@/src/theme/tokens";

export default function ChaptersScreen() {
  const router = useRouter();
  const { subjectId } = useLocalSearchParams<{ subjectId: string }>();
  const [subject, setSubject] = useState<Subject | null>(null);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [counts, setCounts] = useState<Record<string, { lectures: number; notes: number }>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const load = useCallback(async () => {
    if (!subjectId) return;
    setLoadError(false);
    try {
    const [s, chs] = await Promise.all([db.getSubjectById(subjectId), db.getChapters(subjectId)]);
    setSubject(s);
    setChapters(chs);
    const entries = await Promise.all(
      chs.map(async (c) => {
        const [lec, notes] = await Promise.all([db.getLectures(c.id), db.getNotes(c.id)]);
        return [c.id, { lectures: lec.length, notes: notes.length }] as const;
      })
    );
    setCounts(Object.fromEntries(entries));
    setLoading(false);
    } catch { setLoadError(true); setLoading(false); }
  }, [subjectId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable
          testID="chapters-back-button"
          onPress={() => router.back()}
          style={styles.back}
          hitSlop={12}
        >
          <Feather name="arrow-left" size={22} color={colors.onSurface} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>SUBJECT</Text>
          <Text style={styles.title} numberOfLines={1}>
            {subject?.name ?? ""}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.skeletonList}><SkeletonChapter/><SkeletonChapter/><SkeletonChapter/></View>
      ) : loadError ? (
        <View style={styles.emptyWrap}><Feather name="wifi-off" size={26} color={colors.muted}/><Text style={styles.emptyTitle}>Couldn’t load chapters</Text><Text style={styles.emptyText}>Check your connection and retry.</Text><Pressable onPress={load} style={styles.retryBtn}><Text style={styles.retryText}>Retry</Text></Pressable></View>
      ) : chapters.length === 0 ? (
        <View style={styles.emptyWrap}>
          <View style={styles.emptyIcon}>
            <Feather name="inbox" size={26} color={colors.muted} />
          </View>
          <Text style={styles.emptyTitle}>No chapters yet</Text>
          <Text style={styles.emptyText}>Chapters will appear here once added.</Text>
        </View>
      ) : (
        <FlatList
          data={chapters}
          keyExtractor={(c) => c.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={<View style={styles.listIntro}><Text style={styles.introTitle}>Your learning path</Text><Text style={styles.introText}>{chapters.length} {chapters.length === 1 ? "chapter" : "chapters"} available to explore</Text></View>}
          renderItem={({ item, index }) => {
            const c = counts[item.id] ?? { lectures: 0, notes: 0 };
            return (
              <Pressable
                testID={`chapter-item-${item.id}`}
                onPress={() =>
                  router.push({ pathname: "/class/chapter/[chapterId]", params: { chapterId: item.id } })
                }
                style={({ pressed }) => [styles.row, pressed && { opacity: 0.92, transform: [{ scale: 0.985 }] }]}
              >
                <View style={styles.numBadge}>
                  <Text style={styles.numText}>{index + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.chName}>{item.name}</Text>
                  <View style={styles.metaRow}>
                    <View style={styles.metaItem}>
                      <Feather name="play-circle" size={12} color={colors.muted} />
                      <Text style={styles.metaText}>{c.lectures} lectures</Text>
                    </View>
                    <View style={styles.metaItem}>
                      <Feather name="file-text" size={12} color={colors.muted} />
                      <Text style={styles.metaText}>{c.notes} notes</Text>
                    </View>
                  </View>
                </View>
                <Feather name="chevron-right" size={20} color={colors.muted} />
              </Pressable>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

function SkeletonChapter(){return <View style={styles.skeletonRow}><View style={styles.skeletonBadge}/><View style={{flex:1,gap:8}}><View style={styles.skeletonLine}/><View style={[styles.skeletonLine,{width:"60%",height:10}]}/></View></View>;}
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
  skeletonList:{flex:1,paddingHorizontal:spacing.lg,paddingTop:spacing.sm,gap:spacing.sm},skeletonRow:{flexDirection:"row",alignItems:"center",gap:spacing.md,padding:spacing.lg,backgroundColor:colors.surfaceSecondary,borderRadius:radius.lg,borderWidth:1,borderColor:colors.border},skeletonBadge:{width:36,height:36,borderRadius:radius.pill,backgroundColor:colors.surfaceTertiary},skeletonLine:{height:13,width:"75%",borderRadius:7,backgroundColor:colors.surfaceTertiary},retryBtn:{marginTop:spacing.md,paddingHorizontal:spacing.xl,paddingVertical:10,backgroundColor:colors.brand,borderRadius:radius.pill},retryText:{color:colors.onBrandPrimary,fontWeight:"600"},
  skeletonList:{flex:1,paddingHorizontal:spacing.lg,paddingTop:spacing.sm,gap:spacing.sm},skeletonRow:{flexDirection:"row",alignItems:"center",gap:spacing.md,padding:spacing.lg,backgroundColor:colors.surfaceSecondary,borderRadius:radius.lg,borderWidth:1,borderColor:colors.border},skeletonBadge:{width:36,height:36,borderRadius:radius.pill,backgroundColor:colors.surfaceTertiary},skeletonLine:{height:13,width:"75%",borderRadius:7,backgroundColor:colors.surfaceTertiary},retryBtn:{marginTop:spacing.md,paddingHorizontal:spacing.xl,paddingVertical:10,backgroundColor:colors.brand,borderRadius:radius.pill},retryText:{color:colors.onBrandPrimary,fontWeight:"600"},
  list: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.sm, paddingBottom: 120 },
  listIntro: { paddingBottom: spacing.md },
  introTitle: { fontSize: 18, fontWeight: "600", color: colors.onSurface },
  introText: { fontSize: 13, color: colors.muted, marginTop: 4 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  numBadge: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.brandTertiary,
    alignItems: "center",
    justifyContent: "center",
  },
  numText: { fontSize: 14, fontWeight: "500", color: colors.brand },
  chName: { fontSize: 15, fontWeight: "500", color: colors.onSurface },
  metaRow: { flexDirection: "row", gap: spacing.lg, marginTop: 4 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 12, color: colors.muted },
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
