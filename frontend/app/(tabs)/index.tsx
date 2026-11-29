import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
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
import type { Batch } from "@/src/lib/types";
import { colors, radius, shadow, spacing } from "@/src/theme/tokens";

function BatchEntrance({ children, index }: { children: React.ReactNode; index: number }) {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(value, { toValue: 1, duration: 360, delay: index * 65, useNativeDriver: true }).start();
  }, [value, index]);
  return <Animated.View style={{ opacity: value, transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}>{children}</Animated.View>;
}

function formatINR(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

export default function BatchesScreen() {
  const router = useRouter();
  const { session } = useAuth();
  const [batches, setBatches] = useState<Batch[]>([]);
  const [enrolledIds, setEnrolledIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const load = useCallback(async () => {
    if (!session) return;
    setLoadError(false);
    try {
    const [bs, enrolls] = await Promise.all([
      db.getBatches(),
      db.getMyEnrollments(session.user.id),
    ]);
    setBatches(bs);
    setEnrolledIds(
      new Set(enrolls.filter((e) => e.status === "active").map((e) => e.batch_id))
    );
    setLoading(false);
    setRefreshing(false);
    } catch {
      setLoadError(true);
      setLoading(false);
      setRefreshing(false);
    }
  }, [session]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (!session) return null;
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
        <Animated.View style={styles.header}>
          <Text style={styles.greeting}>Hi {firstName} 👋</Text>
          <Text style={styles.title}>Available Batches</Text>
        </Animated.View>

        {loading ? (
          <View style={styles.skeletonList}><SkeletonBatch/><SkeletonBatch/><SkeletonBatch/></View>
        ) : loadError ? (
          <View style={styles.emptyWrap}><View style={styles.emptyIcon}><Feather name="wifi-off" size={24} color={colors.muted}/></View><Text style={styles.emptyTitle}>Couldn’t load batches</Text><Text style={styles.emptyText}>Check your connection and try again.</Text><Pressable onPress={load} style={styles.retryBtn}><Text style={styles.retryText}>Retry</Text></Pressable></View>
        ) : batches.length === 0 ? (
          <View style={styles.emptyWrap}>
            <View style={styles.emptyIcon}>
              <Feather name="inbox" size={26} color={colors.muted} />
            </View>
            <Text style={styles.emptyTitle}>No batches yet</Text>
            <Text style={styles.emptyText}>New batches will appear here as they open.</Text>
          </View>
        ) : (
          batches.map((b, index) => {
            const enrolled = enrolledIds.has(b.id);
            return (
              <BatchEntrance key={b.id} index={index}><Pressable
                testID={`batch-card-${b.id}`}
                onPress={() => router.push({ pathname: "/batch/[id]", params: { id: b.id } })}
                style={({ pressed }) => [styles.card, pressed && { opacity: 0.96 }]}
              >
                <View style={styles.coverWrap}>
                  <Image source={{ uri: b.cover_url }} style={StyleSheet.absoluteFill} contentFit="cover" />
                  <LinearGradient
                    colors={["rgba(17,24,39,0.05)", "rgba(17,24,39,0.55)"]}
                    style={StyleSheet.absoluteFill}
                  />
                  {enrolled && (
                    <View style={styles.enrolledBadge}>
                      <Feather name="check-circle" size={12} color="#FFF" />
                      <Text style={styles.enrolledBadgeText}>PURCHASED</Text>
                    </View>
                  )}
                </View>

                <View style={styles.cardBody}>
                  <Text style={styles.batchName}>{b.name}</Text>
                  <Text style={styles.batchDesc} numberOfLines={2}>
                    {b.description}
                  </Text>
                  <View style={styles.metaRow}>
                    <View style={styles.metaChip}>
                      <Feather name="clock" size={12} color={colors.muted} />
                      <Text style={styles.metaText}>{b.duration}</Text>
                    </View>
                  </View>

                  <View style={styles.ctaRow}>
                    {!enrolled && <Text style={styles.price}>{formatINR(b.price)}</Text>}
                    {enrolled ? (
                      <Pressable
                        testID={`go-to-class-${b.id}`}
                        onPress={() =>
                          router.push({ pathname: "/class/[batchId]/subjects", params: { batchId: b.id } })
                        }
                        style={({ pressed }) => [styles.ctaBtnFull, pressed && { opacity: 0.9 }]}
                      >
                        <Feather name="play-circle" size={16} color={colors.onBrandPrimary} />
                        <Text style={styles.ctaText}>Go to Class</Text>
                      </Pressable>
                    ) : (
                      <Pressable
                        testID={`purchase-${b.id}`}
                        onPress={() =>
                          router.push({
                            pathname: "/payment",
                            params: { batchId: b.id, amount: String(b.price), batchName: b.name },
                          })
                        }
                        style={({ pressed }) => [styles.ctaBtn, pressed && { opacity: 0.9 }]}
                      >
                        <Text style={styles.ctaText}>Purchase Batch</Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              </Pressable></BatchEntrance>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function SkeletonBatch(){return <View style={styles.skeletonCard}><View style={styles.skeletonCover}/><View style={styles.skeletonBody}><View style={styles.skeletonLine}/><View style={[styles.skeletonLine,styles.skeletonShort]}/><View style={[styles.skeletonLine,{width:"90%"}]}/></View></View>;}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  scroll: { paddingHorizontal: spacing.lg, paddingBottom: 120 },
  header: { paddingTop: spacing.sm, paddingBottom: spacing.lg },
  greeting: { fontSize: 14, color: colors.muted },
  title: { fontSize: 26, fontWeight: "500", color: colors.onSurface, marginTop: 2 },
  center: { paddingVertical: spacing["3xl"], alignItems: "center" },
  card: {
    backgroundColor: colors.surfaceSecondary,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    marginBottom: spacing.lg,
    ...shadow.card,
  },
  coverWrap: { height: 136, backgroundColor: "#000" },
  enrolledBadge: {
    position: "absolute",
    top: spacing.md,
    left: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.success,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  enrolledBadgeText: { color: "#FFF", fontSize: 10, fontWeight: "500", letterSpacing: 0.6 },
  cardBody: { padding: spacing.lg },
  batchName: { fontSize: 18, fontWeight: "500", color: colors.onSurface },
  batchDesc: { fontSize: 13, color: colors.muted, marginTop: 4, lineHeight: 19 },
  metaRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.md },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.surfaceTertiary,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  metaText: { fontSize: 12, color: colors.onSurfaceTertiary },
  ctaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  price: { fontSize: 20, fontWeight: "500", color: colors.onSurface },
  ctaBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    height: 46,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.pill,
    backgroundColor: colors.brand,
  },
  ctaBtnFull: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: colors.brand,
  },
  ctaText: { color: colors.onBrandPrimary, fontSize: 14, fontWeight: "500" },
  retryBtn: { marginTop: spacing.md, paddingHorizontal: spacing.xl, paddingVertical: 11, borderRadius: radius.pill, backgroundColor: colors.brand }, retryText: { color: colors.onBrandPrimary, fontWeight: "600" }, skeletonList: { gap: spacing.md }, skeletonCard: { borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSecondary, overflow: "hidden", marginBottom: spacing.lg }, skeletonCover: { height: 136, backgroundColor: colors.surfaceTertiary }, skeletonBody: { padding: spacing.lg, gap: spacing.sm }, skeletonLine: { height: 13, borderRadius: 7, backgroundColor: colors.surfaceTertiary, width: "75%" }, skeletonShort: { width: "45%" },
  emptyWrap: { padding: spacing.xl, alignItems: "center", gap: spacing.md, marginTop: spacing.xl },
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
