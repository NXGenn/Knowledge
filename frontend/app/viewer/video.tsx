import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";

import { db } from "@/src/lib/supabase";
import type { Lecture } from "@/src/lib/types";
import { youtubeEmbedUrl, bunnyEmbedUrl } from "@/src/lib/youtube";
import { colors, spacing } from "@/src/theme/tokens";

const BUNNY_LIBRARY_ID = process.env.EXPO_PUBLIC_BUNNY_LIBRARY_ID;

export default function VideoViewer() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [item, setItem] = useState<Lecture | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    (async () => {
      if (!id) {
        setLoading(false);
        return;
      }

      try {
        const lecture = await db.getLectureById(id);

        if (mounted) {
          setItem(lecture);
        }
      } catch {
        if (mounted) {
          setError("Unable to load this lecture.");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, [id]);

  const entrance = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(entrance, { toValue: 1, duration: 480, useNativeDriver: true }).start();
  }, [entrance]);

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.brand} />
        </View>
      </SafeAreaView>
    );
  }

  if (!item) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <Text style={styles.errorText}>
            {error ?? "Lecture not found."}
          </Text>

          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backText}>Go back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // Resolve provider and video ID.
  const provider = item.video_provider ?? "youtube";

  const videoId =
    item.video_id ?? item.youtube_video_id ?? "";

  let embed: string | null = null;

  if (provider === "bunny") {
    if (BUNNY_LIBRARY_ID && videoId) {
      embed = bunnyEmbedUrl(BUNNY_LIBRARY_ID, videoId);
    }
  } else if (videoId) {
    embed = youtubeEmbedUrl(videoId);
  }

  const html = embed
    ? `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<style>
html,body{
  margin:0;
  padding:0;
  background:#000;
  width:100%;
  height:100%;
  overflow:hidden;
}
.wrap{
  position:relative;
  width:100%;
  height:100%;
}
iframe{
  position:absolute;
  top:0;
  left:0;
  width:100%;
  height:100%;
  border:0;
}
</style>
</head>
<body>
<div class="wrap">
<iframe
  src="${embed}"
  allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
  allowfullscreen
></iframe>
</div>
</body>
</html>`
    : "";

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <Animated.View style={{ flex: 1, opacity: entrance, transform: [{ translateY: entrance.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>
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

          {item.duration_min != null && (
            <Text style={styles.headerSub}>
              {item.duration_min} min
            </Text>
          )}
        </View>
      </View>

      <View testID="video-webview" style={styles.videoWrap}>
        {embed ? (
          <WebView
            originWhitelist={["*"]}
            source={{ html }}
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction
            javaScriptEnabled
            domStorageEnabled
            allowsFullscreenVideo
            style={{ flex: 1, backgroundColor: "#000" }}
          />
        ) : (
          <View style={styles.playerError}>
            <Feather name="video-off" size={40} color="#888" />
            <Text style={styles.playerErrorText}>
              {provider === "bunny"
                ? "Bunny Stream is not configured correctly."
                : "Video is unavailable."}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.body}>
        <Text style={styles.bodyTitle}>About this lecture</Text>

        <Text style={styles.bodyText}>
          {item.description ?? "No description available."}
        </Text>
      </View>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface, },

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
  },

  iconBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },

  headerTitle: {
    fontSize: 15,
    fontWeight: "500",
    color: colors.onSurface,
  },

  headerSub: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },

  videoWrap: { aspectRatio: 16 / 9, backgroundColor: "#000", marginHorizontal: spacing.md, borderRadius: 14, overflow: "hidden" },

  playerError: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    backgroundColor: "#111",
  },

  playerErrorText: {
    color: "#AAA",
    textAlign: "center",
    paddingHorizontal: 20,
  },

  errorText: {
    color: "#FFF",
    fontSize: 16,
    textAlign: "center",
  },

  backButton: {
    marginTop: 20,
    padding: 12,
  },

  backText: {
    color: colors.brand,
    fontWeight: "600",
  },

  body: { flex: 1, paddingHorizontal: spacing.lg, paddingTop: spacing.xl, paddingBottom: spacing.lg, backgroundColor: colors.surface, gap: spacing.md, },

  bodyTitle: {
    fontSize: 20,
    fontWeight: "600",
    color: colors.onSurface,
  },

  bodyText: {
    fontSize: 14,
    color: colors.onSurfaceSecondary,
    lineHeight: 21,
  },
});