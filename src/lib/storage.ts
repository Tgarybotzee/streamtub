import type {
  CustomCatalogItem,
  EpisodeDetail,
  MediaItem,
  MovieDetail,
  PopupConfig,
  SeriesDetail,
  WatchlistEntry,
} from "./types";

const WATCHLIST_KEY = "streamtub_watchlist_v1";
const RECENT_KEY = "streamtub_recent_v1";
const SEARCHES_KEY = "streamtub_searches_v1";
const POPUP_KEY = "streamtub_popup_gate_v1";
const NOTIF_SEEN_KEY = "streamtub_notif_seen_v1";

export function loadWatchlist(): WatchlistEntry[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(WATCHLIST_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveWatchlist(items: WatchlistEntry[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(WATCHLIST_KEY, JSON.stringify(items));
}

export function loadRecentlyViewed(): MediaItem[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(RECENT_KEY) || "[]");
  } catch {
    return [];
  }
}

export function pushRecentlyViewed(item: MediaItem): MediaItem[] {
  const current = loadRecentlyViewed().filter((x) => x.id !== item.id);
  const next = [item, ...current].slice(0, 15);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  }
  return next;
}

export function loadRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(window.localStorage.getItem(SEARCHES_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveRecentSearch(q: string): string[] {
  const trimmed = q.trim();
  if (!trimmed) return loadRecentSearches();
  const next = [trimmed, ...loadRecentSearches().filter((x) => x.toLowerCase() !== trimmed.toLowerCase())].slice(0, 10);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(SEARCHES_KEY, JSON.stringify(next));
  }
  return next;
}

export function clearRecentSearchesStorage() {
  if (typeof window !== "undefined") window.localStorage.removeItem(SEARCHES_KEY);
}

export function isPopupPasswordUnlocked(popup: PopupConfig): boolean {
  if (!popup.passwordEnabled || !popup.password.trim()) return true;
  if (typeof window === "undefined") return false;
  try {
    const raw = JSON.parse(window.localStorage.getItem(POPUP_KEY) || "{}");
    if (raw.password !== popup.password.trim() || !raw.unlockedAt) return false;
    const validWindowMs = Math.min(720, Math.max(1, popup.validityHours || 24)) * 3_600_000;
    return Date.now() - Number(raw.unlockedAt) < validWindowMs;
  } catch {
    return false;
  }
}

export function markPopupPasswordUnlocked(password: string) {
  if (typeof window === "undefined") return;
  const raw = safeReadObj(POPUP_KEY);
  window.localStorage.setItem(
    POPUP_KEY,
    JSON.stringify({ ...raw, password: password.trim(), unlockedAt: Date.now() }),
  );
}

export function isPopupVersionDismissed(version: number): boolean {
  if (typeof window === "undefined") return false;
  const raw = safeReadObj(POPUP_KEY);
  return Number(raw.dismissedVersion ?? -1) === version;
}

export function markPopupVersionDismissed(version: number) {
  if (typeof window === "undefined") return;
  const raw = safeReadObj(POPUP_KEY);
  window.localStorage.setItem(POPUP_KEY, JSON.stringify({ ...raw, dismissedVersion: version }));
}

export function getSeenNotifIds(): { firstSyncDone: boolean; seenIds: string[] } {
  if (typeof window === "undefined") return { firstSyncDone: false, seenIds: [] };
  const raw = safeReadObj(NOTIF_SEEN_KEY);
  return {
    firstSyncDone: Boolean(raw.firstSyncDone),
    seenIds: Array.isArray(raw.seenIds) ? raw.seenIds.map(String) : [],
  };
}

export function saveSeenNotifIds(seenIds: string[], firstSyncDone = true) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    NOTIF_SEEN_KEY,
    JSON.stringify({ firstSyncDone, seenIds: seenIds.slice(-120) }),
  );
}

function safeReadObj(key: string): Record<string, unknown> {
  try {
    return JSON.parse(window.localStorage.getItem(key) || "{}");
  } catch {
    return {};
  }
}

export function customItemToMediaItem(item: CustomCatalogItem): MediaItem {
  const seasons = new Set(item.episodes.map((e) => e.season || 1)).size || 1;
  return {
    id: item.id,
    title: item.title,
    contentType: item.contentType,
    link: item.streamUrl,
    search: `${item.title} ${item.genres.join(" ")} ${item.languages.join(" ")} ${item.platform}`,
    genres: item.genres,
    languages: item.languages,
    languageBadges: item.languages.slice(0, 3),
    imax: item.quality.toLowerCase().includes("4k"),
    year: item.year,
    quality: item.quality || "HD",
    ageRating: item.rating,
    seasonInfo: item.contentType === "series" ? `${seasons} Season${seasons > 1 ? "s" : ""}` : "",
    poster: item.posterUrl,
    posterName: item.title,
    posterSub: [item.year > 0 ? String(item.year) : "", item.quality].filter(Boolean).join(" · "),
    order: item.featured ? 0 : 10,
    seriesUrl: item.contentType === "series" ? item.streamUrl : "",
    isCustom: true,
  };
}

export function customItemToMovieDetail(item: CustomCatalogItem): MovieDetail {
  const cast = [
    ...(item.director ? [{ name: item.director, role: "Director" }] : []),
    ...item.cast.map((name) => ({ name, role: "Cast" })),
  ];
  return {
    id: item.id,
    title: item.title,
    year: item.year,
    rating: item.rating,
    runtime: item.runtime,
    overview: item.plot,
    genres: item.genres,
    cast,
    poster: item.posterUrl,
    backdrop: item.backdropUrl || item.posterUrl,
    watchUrl: item.streamUrl,
    providers: item.streamUrl ? [{ name: item.platform || "StreamTub Direct", url: item.streamUrl }] : [],
  };
}

export function customItemToSeriesDetail(item: CustomCatalogItem): SeriesDetail {
  const eps = [...item.episodes].sort((a, b) => a.season - b.season || a.episode - b.episode);
  const seasonNums = Array.from(new Set(eps.map((e) => Math.max(1, e.season)))).sort((a, b) => a - b);
  const seasons = (seasonNums.length ? seasonNums : [1]).map((sNum) => {
    const sEps = eps.filter((e) => (e.season || 1) === sNum);
    return {
      season: sNum,
      href: "",
      url: item.streamUrl,
      title: `Season ${sNum}`,
      episodeCount: sEps.length,
      year: item.year > 0 ? String(item.year) : "",
      episodeUrls: sEps.map((e) => e.streamUrl),
    };
  });

  const episodes = (eps.length
    ? eps
    : [{ season: 1, episode: 1, title: "Episode 1", streamUrl: item.streamUrl, runtime: item.runtime, description: item.plot }]
  ).map((e) => ({
    season: Math.max(1, e.season),
    episode: Math.max(1, e.episode),
    href: "",
    url: e.streamUrl || item.streamUrl,
    title: e.title || `Episode ${e.episode}`,
    description: e.description || item.plot,
    runtime: e.runtime || item.runtime,
  }));

  return {
    id: item.id,
    title: item.title,
    numberOfSeasons: seasons.length,
    genres: item.genres,
    description: item.plot,
    poster: item.backdropUrl || item.posterUrl,
    seriesUrl: item.streamUrl,
    episodeUrlPattern: "",
    latestEpisodeUrl: episodes[episodes.length - 1]?.url || item.streamUrl,
    seasons,
    episodes,
  };
}

export function customItemToEpisodeDetail(
  item: CustomCatalogItem,
  season: number,
  episode: number,
): EpisodeDetail {
  const sorted = [...item.episodes].sort((a, b) => a.season - b.season || a.episode - b.episode);
  const idx = sorted.findIndex((e) => e.season === season && e.episode === episode);
  const match = idx >= 0 ? sorted[idx] : undefined;
  const next = idx >= 0 ? sorted[idx + 1] : undefined;
  return {
    id: item.id,
    season,
    episode,
    url: match?.streamUrl || item.streamUrl,
    episodeName: match?.title || `Episode ${episode}`,
    episodeNumber: String(episode),
    seasonNumber: String(season),
    description: match?.description || item.plot,
    duration: match?.runtime || item.runtime,
    languages: item.languages,
    series: {
      name: item.title,
      numberOfSeasons: Math.max(1, new Set(sorted.map((e) => e.season)).size),
      genres: item.genres,
      url: item.streamUrl,
    },
    nextUrl: next ? `/episode/${item.id}/${next.season}/${next.episode}` : null,
  };
}

export function normalizeDeepLinkToPath(raw: string): string {
  const t = (raw || "").trim();
  if (!t) return "/";
  if (/^tt\d+$/i.test(t)) return `/movie/${t}`;
  if (t.startsWith("streamtub://movie/")) return `/movie/${t.replace("streamtub://movie/", "")}`;
  if (t.startsWith("streamtub://series/")) return `/series/${t.replace("streamtub://series/", "")}`;
  if (t.startsWith("streamtub://episode/")) return `/episode/${t.replace("streamtub://episode/", "")}`;
  if (t.startsWith("http://") || t.startsWith("https://")) return t;
  return "/";
}
