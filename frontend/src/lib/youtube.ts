// Helpers for YouTube lectures.

export function extractYouTubeId(input: string): string | null {
  if (!input) return null;

  const s = input.trim();

  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;

  const patterns = [
    /(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]{11})/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
  ];

  for (const p of patterns) {
    const m = s.match(p);
    if (m) return m[1];
  }

  return null;
}

export function youtubeThumbnail(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

export function youtubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}?playsinline=1&rel=0&modestbranding=1`;
}

// Bunny Stream player URL
export function bunnyEmbedUrl(
  libraryId: string,
  videoId: string
): string {
  return `https://player.mediadelivery.net/embed/${libraryId}/${videoId}?autoplay=false&preload=true`;
}