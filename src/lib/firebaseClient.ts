import { getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, onAuthStateChanged, signInAnonymously, type Auth } from "firebase/auth";
import {
  getDatabase,
  increment,
  limitToLast,
  onDisconnect,
  onValue,
  orderByChild,
  push,
  query,
  ref,
  remove,
  serverTimestamp,
  set,
  update,
  get,
  type Database,
} from "firebase/database";
import type {
  AdSlotId,
  AdsConfig,
  BroadcastNotification,
  CustomCatalogItem,
  CustomEpisodeItem,
  PopupConfig,
  UserConfig,
} from "./types";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "AIzaSyATVe7u7yP-VSbwdMW2BY6J3EBV4hJIU7w",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "streamtubb.firebaseapp.com",
  databaseURL:
    process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL || "https://streamtubb-default-rtdb.firebaseio.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "streamtubb",
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "streamtubb.firebasestorage.app",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "795873353619",
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    "1:795873353619:android:c9ff83e0dd363298461266",
};

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Database | null = null;

export function getFirebaseClients(): { app: FirebaseApp; auth: Auth; db: Database } {
  if (!appInstance) {
    appInstance = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
    authInstance = getAuth(appInstance);
    dbInstance = getDatabase(appInstance, firebaseConfig.databaseURL);
  }
  return {
    app: appInstance!,
    auth: authInstance!,
    db: dbInstance!,
  };
}

export const WEB_APP_VERSION_CODE = 1;
export const WEB_APP_VERSION_NAME = "web-1.0.0";

export const DEFAULT_USER_CONFIG: UserConfig = {
  bannerUrl: "",
  announcement: "",
  featuredIds: [],
  disabledIds: [],
  maintenanceMode: false,
  maintenanceMessage: "",
  minVersion: 0,
  cacheTtlMinutes: 60,
  allowedHosts: ["play4u.org", "play2u.site"],
  privacyPolicyUrl: "https://play4u.org/privacy",
  contactUrl: "https://play4u.org/dmca",
  updateEnabled: false,
  latestVersionCode: 1,
  latestVersionName: "",
  apkUrl: "",
  releaseNotes: "",
  forceUpdate: false,
};

export const DEFAULT_POPUP_CONFIG: PopupConfig = {
  enabled: false,
  title: "",
  message: "",
  actionButtonText: "",
  actionUrl: "",
  dismissible: true,
  showOnce: false,
  passwordEnabled: false,
  password: "",
  unlockButtonText: "Unlock Password",
  unlockUrl: "",
  howToButtonText: "How to Open Link",
  howToOpenUrl: "",
  validityHours: 24,
  version: 0,
};

export const ALL_AD_SLOTS: AdSlotId[] = [
  "home_top",
  "home_mid",
  "home_bottom",
  "browse_top",
  "search_top",
  "movie_detail",
  "series_detail",
  "watch_player",
];

export const DEFAULT_ADS_CONFIG: AdsConfig = {
  enabled: true,
  maxPerUser: 2,
  maxPlacements: 8,
  firstOpenOnly: true,
  cooldownHours: 0,
  swEnabled: true,
  swDomain: "5gvci.com",
  swZoneId: "12570155",
  tagScriptEnabled: true,
  tagScriptUrl: "https://quge5.com/88/tag.min.js",
  tagZoneId: "327586",
  enabledSlots: ALL_AD_SLOTS,
  customBannerUrl: "",
  customClickUrl: "",
  campaignVersion: 1,
};

function getOrCreateFallbackUid(): string {
  if (typeof window === "undefined") return "web_ssr";
  const existing = window.localStorage.getItem("streamtub_web_uid");
  if (existing) return existing;
  const created = "web_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
  window.localStorage.setItem("streamtub_web_uid", created);
  return created;
}

export async function ensureSignedIn(): Promise<{ uid: string; isAnonymousAuth: boolean }> {
  const { auth } = getFirebaseClients();
  if (auth.currentUser?.uid) {
    return { uid: auth.currentUser.uid, isAnonymousAuth: true };
  }
  try {
    const cred = await signInAnonymously(auth);
    if (cred.user?.uid) {
      return { uid: cred.user.uid, isAnonymousAuth: true };
    }
  } catch {
    // Fallback to local persisted identity if anonymous sign-in is temporarily unavailable
  }
  return { uid: getOrCreateFallbackUid(), isAnonymousAuth: false };
}

export function subscribeAuthUid(onChange: (uid: string | null) => void): () => void {
  const { auth } = getFirebaseClients();
  return onAuthStateChanged(auth, (user) => onChange(user?.uid ?? null));
}

function getBrowserAndOsLabel(): string {
  if (typeof navigator === "undefined") return "Web Browser";
  const ua = navigator.userAgent;
  const browser = ua.includes("Edg/")
    ? "Edge"
    : ua.includes("Chrome/")
      ? "Chrome"
      : ua.includes("Firefox/")
        ? "Firefox"
        : ua.includes("Safari/")
          ? "Safari"
          : "Browser";
  const os = ua.includes("Android")
    ? "Android Web"
    : ua.includes("iPhone") || ua.includes("iPad")
      ? "iOS Web"
      : ua.includes("Windows")
        ? "Windows"
        : ua.includes("Mac OS")
          ? "macOS"
          : ua.includes("Linux")
            ? "Linux"
            : "Desktop";
  return `${browser} · ${os}`;
}

function getWebNetworkSnapshot(): { internetConnected: boolean; networkType: string } {
  if (typeof navigator === "undefined") return { internetConnected: true, networkType: "Web" };
  const online = navigator.onLine !== false;
  const conn = (navigator as Navigator & { connection?: { effectiveType?: string; type?: string } }).connection;
  const rawType = conn?.type || conn?.effectiveType || "";
  const label = !online
    ? "Offline"
    : rawType.toLowerCase() === "wifi"
      ? "Wi-Fi (Web)"
      : rawType
        ? `Web (${rawType.toUpperCase()})`
        : "Web Online";
  return { internetConnected: online, networkType: label };
}

function getWebEnvInfo() {
  if (typeof window === "undefined") {
    return {
      webOrigin: "",
      currentPath: "/",
      referrer: "Direct",
      screenResolution: "",
      language: "",
      timezone: "",
      userAgent: "",
    };
  }
  return {
    webOrigin: window.location.origin || "",
    currentPath: window.location.pathname || "/",
    referrer: document.referrer || "Direct",
    screenResolution: `${window.screen?.width || 0}x${window.screen?.height || 0}`,
    language: navigator.language || "",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "",
    userAgent: (navigator.userAgent || "").slice(0, 220),
  };
}

export async function syncWebUserSession(uid: string, isAnonymousAuth: boolean): Promise<() => void> {
  const { db } = getFirebaseClients();
  const userRef = ref(db, `users/${uid}`);
  const net = getWebNetworkSnapshot();
  const env = getWebEnvInfo();
  const deviceModel = getBrowserAndOsLabel();
  const now = Date.now();

  try {
    const snap = await get(userRef);
    if (!snap.exists()) {
      await set(userRef, {
        uid,
        platform: "web",
        authType: isAnonymousAuth ? "anonymous" : "fallback",
        firstSeen: now,
        lastSeen: now,
        online: true,
        appStatus: "installed",
        appVersion: WEB_APP_VERSION_NAME,
        manufacturer: "Web",
        deviceModel,
        androidVersion: 0,
        internetConnected: net.internetConnected,
        networkType: net.networkType,
        networkMetered: false,
        hasInternetPermission: true,
        hasNetworkStatePermission: true,
        webOrigin: env.webOrigin,
        currentPath: env.currentPath,
        referrer: env.referrer,
        screenResolution: env.screenResolution,
        language: env.language,
        timezone: env.timezone,
        userAgent: env.userAgent,
        visits: 1,
        pageViews: 0,
        titlesViewed: 0,
        searches: 0,
        watchClicks: 0,
        watchlistCount: 0,
        lastScreen: "Home",
        blocked: false,
      });
      await update(ref(db, "stats"), {
        totalUsers: increment(1),
        totalVisits: increment(1),
      });
      await update(ref(db, "web_stats"), {
        totalWebUsers: increment(1),
        totalWebVisits: increment(1),
      });
    } else {
      await update(userRef, {
        platform: "web",
        lastSeen: now,
        online: true,
        appStatus: "installed",
        appVersion: WEB_APP_VERSION_NAME,
        manufacturer: "Web",
        deviceModel,
        internetConnected: net.internetConnected,
        networkType: net.networkType,
        webOrigin: env.webOrigin,
        currentPath: env.currentPath,
        referrer: env.referrer,
        screenResolution: env.screenResolution,
        language: env.language,
        timezone: env.timezone,
        userAgent: env.userAgent,
        visits: increment(1),
      });
      await update(ref(db, "stats"), { totalVisits: increment(1) });
      await update(ref(db, "web_stats"), { totalWebVisits: increment(1) });
    }

    await set(push(ref(db, `sessions/${uid}`)), {
      startedAt: now,
      appVersion: WEB_APP_VERSION_NAME,
      deviceModel,
      platform: "web",
      webOrigin: env.webOrigin,
    });
  } catch {
    // non-fatal telemetry failure
  }

  const infoRef = ref(db, ".info/connected");
  const unsubConnected = onValue(infoRef, (snap) => {
    if (snap.val() === true) {
      const onlineRef = ref(db, `users/${uid}/online`);
      const lastSeenRef = ref(db, `users/${uid}/lastSeen`);
      onDisconnect(onlineRef).set(false);
      onDisconnect(lastSeenRef).set(serverTimestamp());
      set(onlineRef, true);
    }
  });

  return () => unsubConnected();
}

export function subscribeUserConfig(onConfig: (cfg: UserConfig) => void): () => void {
  const { db } = getFirebaseClients();
  return onValue(ref(db, "config"), (snap) => {
    if (!snap.exists()) {
      onConfig(DEFAULT_USER_CONFIG);
      return;
    }
    const v = snap.val() || {};
    const toList = (raw: unknown): string[] => {
      if (Array.isArray(raw)) return raw.map(String).map((s) => s.trim()).filter(Boolean);
      if (raw && typeof raw === "object") {
        return Object.values(raw as Record<string, unknown>).map(String).map((s) => s.trim()).filter(Boolean);
      }
      if (typeof raw === "string") return raw.split(",").map((s) => s.trim()).filter(Boolean);
      return [];
    };
    onConfig({
      bannerUrl: String(v.bannerUrl || ""),
      announcement: String(v.announcement || ""),
      featuredIds: toList(v.featuredIds),
      disabledIds: toList(v.disabledIds),
      maintenanceMode: Boolean(v.maintenanceMode),
      maintenanceMessage: String(v.maintenanceMessage || ""),
      minVersion: Number(v.minVersion || 0),
      cacheTtlMinutes: Number(v.cacheTtlMinutes || 60),
      allowedHosts: toList(v.allowedHosts).length ? toList(v.allowedHosts) : DEFAULT_USER_CONFIG.allowedHosts,
      privacyPolicyUrl: String(v.privacyPolicyUrl || DEFAULT_USER_CONFIG.privacyPolicyUrl),
      contactUrl: String(v.contactUrl || DEFAULT_USER_CONFIG.contactUrl),
      updateEnabled: Boolean(v.updateEnabled),
      latestVersionCode: Number(v.latestVersionCode || 1),
      latestVersionName: String(v.latestVersionName || ""),
      apkUrl: String(v.apkUrl || ""),
      releaseNotes: String(v.releaseNotes || ""),
      forceUpdate: Boolean(v.forceUpdate),
    });
  });
}

export function subscribePopupConfig(onPopup: (popup: PopupConfig) => void): () => void {
  const { db } = getFirebaseClients();
  return onValue(ref(db, "popup"), (snap) => {
    if (!snap.exists()) {
      onPopup(DEFAULT_POPUP_CONFIG);
      return;
    }
    const v = snap.val() || {};
    onPopup({
      enabled: Boolean(v.enabled),
      title: String(v.title || ""),
      message: String(v.message || ""),
      actionButtonText: String(v.actionButtonText || ""),
      actionUrl: String(v.actionUrl || ""),
      dismissible: v.dismissible === undefined ? true : Boolean(v.dismissible),
      showOnce: Boolean(v.showOnce),
      passwordEnabled: Boolean(v.passwordEnabled),
      password: String(v.password || ""),
      unlockButtonText: String(v.unlockButtonText || "Unlock Password"),
      unlockUrl: String(v.unlockUrl || ""),
      howToButtonText: String(v.howToButtonText || "How to Open Link"),
      howToOpenUrl: String(v.howToOpenUrl || ""),
      validityHours: Math.min(720, Math.max(1, Number(v.validityHours || 24))),
      version: Number(v.version || 0),
    });
  });
}

export function subscribeAdsConfig(onAds: (ads: AdsConfig) => void): () => void {
  const { db } = getFirebaseClients();
  return onValue(ref(db, "ads_config"), (snap) => {
    if (!snap.exists()) {
      onAds(DEFAULT_ADS_CONFIG);
      return;
    }
    const v = snap.val() || {};
    const toList = (raw: unknown): AdSlotId[] => {
      const validSet = new Set<string>(ALL_AD_SLOTS);
      const list = Array.isArray(raw)
        ? raw.map(String)
        : raw && typeof raw === "object"
          ? Object.values(raw as Record<string, unknown>).map(String)
          : typeof raw === "string"
            ? raw.split(",")
            : [];
      return list
        .map((s) => s.trim())
        .filter((s): s is AdSlotId => validSet.has(s))
        .slice(0, 8);
    };

    const parsedSlots = toList(v.enabledSlots);
    onAds({
      enabled: v.enabled === undefined ? true : Boolean(v.enabled),
      maxPerUser: Math.max(0, Number(v.maxPerUser ?? 2)),
      maxPlacements: Math.min(8, Math.max(1, Number(v.maxPlacements ?? 8))),
      firstOpenOnly: v.firstOpenOnly === undefined ? true : Boolean(v.firstOpenOnly),
      cooldownHours: Math.max(0, Number(v.cooldownHours ?? 0)),
      swEnabled: v.swEnabled === undefined ? true : Boolean(v.swEnabled),
      swDomain: String(v.swDomain || "5gvci.com"),
      swZoneId: String(v.swZoneId || "12570155"),
      tagScriptEnabled: v.tagScriptEnabled === undefined ? true : Boolean(v.tagScriptEnabled),
      tagScriptUrl: String(v.tagScriptUrl || "https://quge5.com/88/tag.min.js"),
      tagZoneId: String(v.tagZoneId || "327586"),
      enabledSlots: parsedSlots.length ? parsedSlots : ALL_AD_SLOTS,
      customBannerUrl: String(v.customBannerUrl || ""),
      customClickUrl: String(v.customClickUrl || ""),
      campaignVersion: Number(v.campaignVersion ?? 1),
    });
  });
}

export async function recordAdImpressionRtdb(uid: string, slotId: string) {
  try {
    const { db } = getFirebaseClients();
    const now = Date.now();
    await update(ref(db, "web_stats"), { totalWebAdImpressions: increment(1) });
    await set(push(ref(db, `events/${uid}`)), {
      type: "ad_impression",
      at: now,
      payload: { platform: "web", slot: slotId },
    });
    await set(push(ref(db, "recent_activity")), {
      uid,
      type: "ad_impression",
      at: now,
      payload: { platform: "web", slot: slotId },
    });
  } catch {
    // non-fatal
  }
}

export function subscribeBlocked(uid: string, onBlocked: (blocked: boolean) => void): () => void {
  const { db } = getFirebaseClients();
  let b1 = false;
  let b2 = false;
  const unsub1 = onValue(ref(db, `blocked/${uid}`), (s) => {
    b1 = Boolean(s.val());
    onBlocked(b1 || b2);
  });
  const unsub2 = onValue(ref(db, `users/${uid}/blocked`), (s) => {
    b2 = Boolean(s.val());
    onBlocked(b1 || b2);
  });
  return () => {
    unsub1();
    unsub2();
  };
}

export function subscribeCustomCatalog(onItems: (items: CustomCatalogItem[]) => void): () => void {
  const { db } = getFirebaseClients();
  return onValue(ref(db, "custom_catalog"), (snap) => {
    if (!snap.exists()) {
      onItems([]);
      return;
    }
    const list: CustomCatalogItem[] = [];
    const toList = (raw: unknown): string[] => {
      if (Array.isArray(raw)) return raw.map(String).map((s) => s.trim()).filter(Boolean);
      if (raw && typeof raw === "object") {
        return Object.values(raw as Record<string, unknown>).map(String).map((s) => s.trim()).filter(Boolean);
      }
      if (typeof raw === "string") return raw.split(",").map((s) => s.trim()).filter(Boolean);
      return [];
    };

    snap.forEach((child) => {
      const v = child.val() || {};
      const id = String(v.id || child.key || "").trim();
      const title = String(v.title || "").trim();
      if (!id || !title) return;

      const rawEps = Array.isArray(v.episodes)
        ? v.episodes
        : v.episodes && typeof v.episodes === "object"
          ? Object.values(v.episodes)
          : [];
      const episodes: CustomEpisodeItem[] = rawEps.map((ep: Record<string, unknown>, i: number) => ({
        season: Number(ep?.season || 1),
        episode: Number(ep?.episode || i + 1),
        title: String(ep?.title || `Episode ${i + 1}`),
        streamUrl: String(ep?.streamUrl || ""),
        runtime: String(ep?.runtime || ""),
        description: String(ep?.description || ""),
      }));

      list.push({
        id,
        title,
        contentType: String(v.contentType || "movie").toLowerCase() === "series" ? "series" : "movie",
        streamUrl: String(v.streamUrl || ""),
        posterUrl: String(v.posterUrl || ""),
        backdropUrl: String(v.backdropUrl || ""),
        year: Number(v.year || 0),
        rating: String(v.rating || ""),
        quality: String(v.quality || "HD"),
        runtime: String(v.runtime || ""),
        genres: toList(v.genres),
        languages: toList(v.languages),
        plot: String(v.plot || ""),
        cast: toList(v.cast),
        director: String(v.director || ""),
        platform: String(v.platform || "StreamTub"),
        featured: Boolean(v.featured),
        episodes,
        createdAt: Number(v.createdAt || 0),
      });
    });

    list.sort((a, b) => Number(b.featured) - Number(a.featured) || b.createdAt - a.createdAt);
    onItems(list);
  });
}

export function subscribeNotifications(onBatch: (items: BroadcastNotification[]) => void): () => void {
  const { db } = getFirebaseClients();
  const q = query(ref(db, "admin_notifications"), orderByChild("createdAt"), limitToLast(20));
  return onValue(q, (snap) => {
    const items: BroadcastNotification[] = [];
    snap.forEach((child) => {
      const v = child.val() || {};
      const id = child.key;
      const title = String(v.title || "").trim();
      const body = String(v.body || "").trim();
      if (!id || (!title && !body)) return;
      items.push({
        id,
        title,
        body,
        deepLink: String(v.deepLink || ""),
        imageUrl: String(v.imageUrl || ""),
        createdAt: Number(v.createdAt || 0),
      });
    });
    items.sort((a, b) => a.createdAt - b.createdAt);
    onBatch(items);
  });
}

export async function recordPageViewRtdb(uid: string, screen: string, params: Record<string, string> = {}) {
  try {
    const { db } = getFirebaseClients();
    const now = Date.now();
    const net = getWebNetworkSnapshot();
    const env = getWebEnvInfo();
    await update(ref(db, `users/${uid}`), {
      platform: "web",
      lastScreen: screen,
      currentPath: params.path || env.currentPath,
      webOrigin: env.webOrigin,
      lastSeen: now,
      internetConnected: net.internetConnected,
      networkType: net.networkType,
      pageViews: increment(1),
    });
    await set(push(ref(db, `page_activity/${uid}`)), { screen, at: now, params });
    await set(push(ref(db, "recent_activity")), {
      uid,
      type: "page_view",
      at: now,
      payload: { screen, platform: "web", ...params },
    });
    await update(ref(db, "stats"), { totalPageViews: increment(1) });
    await update(ref(db, "web_stats"), { totalWebPageViews: increment(1) });
  } catch {
    // non-fatal
  }
}

export async function recordEventRtdb(
  uid: string,
  type: "view" | "search" | "watch_click" | "watchlist_add" | "watchlist_remove",
  payload: Record<string, string>,
) {
  try {
    const { db } = getFirebaseClients();
    const now = Date.now();
    const taggedPayload = { platform: "web", ...payload };
    await set(push(ref(db, `events/${uid}`)), { type, at: now, payload: taggedPayload });
    await set(push(ref(db, "recent_activity")), { uid, type, at: now, payload: taggedPayload });

    if (type === "view") {
      await update(ref(db, `users/${uid}`), { titlesViewed: increment(1), lastSeen: now });
      await update(ref(db, "stats"), { totalViews: increment(1) });
      await update(ref(db, "web_stats"), { totalWebViews: increment(1) });
    } else if (type === "search") {
      await update(ref(db, `users/${uid}`), { searches: increment(1), lastSeen: now });
      await update(ref(db, "stats"), { totalSearches: increment(1) });
      await update(ref(db, "web_stats"), { totalWebSearches: increment(1) });
    } else if (type === "watch_click") {
      await update(ref(db, `users/${uid}`), { watchClicks: increment(1), lastSeen: now });
      await update(ref(db, "stats"), { totalWatchClicks: increment(1) });
      await update(ref(db, "web_stats"), { totalWebWatchClicks: increment(1) });
    }
  } catch {
    // non-fatal
  }
}

export async function syncWatchlistCountRtdb(uid: string, count: number) {
  try {
    const { db } = getFirebaseClients();
    await set(ref(db, `users/${uid}/watchlistCount`), count);
  } catch {
    // non-fatal
  }
}

export async function deleteAllUserDataRtdb(uid: string) {
  const { db } = getFirebaseClients();
  await Promise.all([
    remove(ref(db, `users/${uid}`)),
    remove(ref(db, `blocked/${uid}`)),
    remove(ref(db, `events/${uid}`)),
    remove(ref(db, `page_activity/${uid}`)),
    remove(ref(db, `sessions/${uid}`)),
  ]);
}
