import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";

import { db } from "@/src/lib/supabase";
import type { ContentItem } from "@/src/lib/types";
import { colors, spacing } from "@/src/theme/tokens";

export default function VideoViewer() {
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

  const html = `<!DOCTYPE html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body{margin:0;background:#000;display:flex;align-items:center;justify-content:center;height:100vh}
video{width:100%;height:100%;background:#000}
</style></head>
<body>
<video controls autoplay playsinline src="${item.storage_path}"></video>
</body></html>`;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable
          testID="video-back-button"
          onPress={() => router.back()}
          style={styles.iconBtn}
          hitSlop={12}
        >
          <Feather name="arrow-left" size={22} color="#FFF" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={styles.headerSub} numberOfLines={1}>
            {item.subject} • {item.duration_min ?? "—"} min
          </Text>
        </View>
      </View>
      <View style={styles.videoWrap}>
        <WebView
          testID="video-webview"
          originWhitelist={["*"]}
          source={{ html }}
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          style={{ flex: 1, backgroundColor: "#000" }}
        />
      </View>
      <View style={styles.body}>
        <Text style={styles.bodyTitle}>About this class</Text>
        <Text style={styles.bodyText}>{item.description}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#000" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: "#000",
  },
  iconBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontSize: 15, fontWeight: "500", color: "#FFF" },
  headerSub: { fontSize: 12, color: "rgba(255,255,255,0.6)", marginTop: 2 },
  videoWrap: { aspectRatio: 16 / 9, backgroundColor: "#000" },
  body: {
    flex: 1,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    gap: spacing.sm,
  },
  bodyTitle: { fontSize: 15, fontWeight: "500", color: colors.onSurface },
  bodyText: { fontSize: 14, color: colors.onSurfaceSecondary, lineHeight: 21 },
});
