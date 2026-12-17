"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  DEFAULT_POPUP_CONFIG,
  DEFAULT_USER_CONFIG,
  deleteAllUserDataRtdb,
  ensureSignedIn,
  recordEventRtdb,
  recordPageViewRtdb,
  subscribeBlocked,
  subscribeCustomCatalog,
  subscribeNotifications,
  subscribePopupConfig,
  subscribeUserConfig,
  syncWatchlistCountRtdb,
  syncWebUserSession,
} from "@/lib/firebaseClient";
import {
  getSeenNotifIds,
  isPopupPasswordUnlocked,
  isPopupVersionDismissed,
  loadRecentlyViewed,
  loadWatchlist,
  markPopupPasswordUnlocked,
  markPopupVersionDismissed,
  normalizeDeepLinkToPath,
  pushRecentlyViewed,
  saveSeenNotifIds,
  saveWatchlist,
} from "@/lib/storage";
import type {
  BroadcastNotification,
  CustomCatalogItem,
  MediaItem,
  PopupConfig,
  UserConfig,
  WatchlistEntry,
} from "@/lib/types";

interface StreamTubContextValue {
  uid: string | null;
  config: UserConfig;
  popup: PopupConfig;
  customCatalog: CustomCatalogItem[];
  isBlocked: boolean;
  activeAlert: BroadcastNotification | null;
  dismissAlert: () => void;
  showPopupModal: boolean;
  isPopupLocked: boolean;
  unlockPopupPassword: () => void;
  dismissPopupModal: () => void;
  watchlist: WatchlistEntry[];
  isInWatchlist: (id: string) => boolean;
  toggleWatchlist: (entry: WatchlistEntry) => void;
  clearWatchlist: () => void;
  recentlyViewed: MediaItem[];
  recordRecentView: (item: MediaItem) => void;
  trackTitleView: (id: string, title: string, type: string) => void;
  trackSearch: (query: string) => void;
  trackWatchClick: (id: string, title: string, url: string) => void;
  deleteMyData: () => Promise<void>;
  notifPermission: NotificationPermission | "unsupported";
  requestNotifPermission: () => Promise<void>;
}

const StreamTubContext = createContext<StreamTubContextValue | null>(null);

export function StreamTubProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [uid, setUid] = useState<string | null>(null);
  const [config, setConfig] = useState<UserConfig>(DEFAULT_USER_CONFIG);
  const [popup, setPopup] = useState<PopupConfig>(DEFAULT_POPUP_CONFIG);
  const [customCatalog, setCustomCatalog] = useState<CustomCatalogItem[]>([]);
  const [isBlocked, setIsBlocked] = useState(false);
  const [activeAlert, setActiveAlert] = useState<BroadcastNotification | null>(null);
  const [dismissedSessionVersion, setDismissedSessionVersion] = useState<number>(-1);
  const [unlockTick, setUnlockTick] = useState(0);

  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<MediaItem[]>([]);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | "unsupported">("default");
  const lastTrackedPathRef = useRef<string>("");

  useEffect(() => {
    setWatchlist(loadWatchlist());
    setRecentlyViewed(loadRecentlyViewed());
    if (typeof window !== "undefined" && "Notification" in window) {
      setNotifPermission(Notification.permission);
    } else {
      setNotifPermission("unsupported");
    }
  }, []);

  useEffect(() => {
    let active = true;
    const unsubs: Array<() => void> = [];

    (async () => {
      const { uid: resolvedUid, isAnonymousAuth } = await ensureSignedIn();
      if (!active) return;
      setUid(resolvedUid);

      const unsubSession = await syncWebUserSession(resolvedUid, isAnonymousAuth);
      unsubs.push(unsubSession);

      unsubs.push(subscribeUserConfig((cfg) => setConfig(cfg)));
      unsubs.push(subscribePopupConfig((p) => setPopup(p)));
      unsubs.push(subscribeCustomCatalog((items) => setCustomCatalog(items)));
      unsubs.push(subscribeBlocked(resolvedUid, (b) => setIsBlocked(b)));
      unsubs.push(
        subscribeNotifications((items) => {
          if (!items.length) return;
          const state = getSeenNotifIds();
          const seenSet = new Set(state.seenIds);
          let candidates = items.filter((n) => !seenSet.has(n.id));

          if (!state.firstSyncDone && items.length > 1) {
            items.slice(0, -1).forEach((old) => seenSet.add(old.id));
            candidates = items.slice(-1).filter((n) => !seenSet.has(n.id));
          }

          if (!candidates.length && !state.firstSyncDone) {
            saveSeenNotifIds(Array.from(seenSet), true);
            return;
          }

          for (const item of candidates) {
            seenSet.add(item.id);
            setActiveAlert(item);
            if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
              try {
                const n = new Notification(item.title || "StreamTub", {
                  body: item.body,
                  icon: "/favicon.svg",
                });
                n.onclick = () => {
                  window.focus();
                  const target = normalizeDeepLinkToPath(item.deepLink);
                  if (target.startsWith("http")) window.open(target, "_blank");
                  else window.location.href = target;
                  n.close();
                };
              } catch {
                // ignore browser notification error
              }
            }
          }
          saveSeenNotifIds(Array.from(seenSet), true);
        }),
      );
    })();

    return () => {
      active = false;
      unsubs.forEach((u) => u());
    };
  }, []);

  // Re-evaluate 24h password expiry every 30s
  useEffect(() => {
    if (!popup.passwordEnabled) return;
    const t = setInterval(() => setUnlockTick((x) => x + 1), 30_000);
    return () => clearInterval(t);
  }, [popup.passwordEnabled]);

  // Track route page views in RTDB
  useEffect(() => {
    if (!uid || !pathname) return;
    if (lastTrackedPathRef.current === pathname) return;
    lastTrackedPathRef.current = pathname;
    const screenName =
      pathname === "/"
        ? "Home"
        : pathname.startsWith("/browse")
          ? "Browse"
          : pathname.startsWith("/search")
            ? "Search"
            : pathname.startsWith("/watchlist")
              ? "Watchlist"
              : pathname.startsWith("/movie/")
                ? "MovieDetail"
                : pathname.startsWith("/series/")
                  ? "SeriesDetail"
                  : pathname.startsWith("/episode/")
                    ? "EpisodeDetail"
                    : pathname.startsWith("/watch")
                      ? "Player"
                      : "Settings";
    recordPageViewRtdb(uid, screenName, { path: pathname });
  }, [uid, pathname]);

  const isPopupLocked = useMemo(() => {
    void unlockTick;
    return popup.passwordEnabled && Boolean(popup.password.trim()) && !isPopupPasswordUnlocked(popup);
  }, [popup, unlockTick]);

  const showPopupModal = useMemo(() => {
    if (isPopupLocked) return true;
    if (!popup.enabled) return false;
    if (popup.showOnce && isPopupVersionDismissed(popup.version)) return false;
    if (popup.dismissible && dismissedSessionVersion === popup.version) return false;
    return true;
  }, [isPopupLocked, popup, dismissedSessionVersion]);

  const unlockPopupPassword = useCallback(() => {
    markPopupPasswordUnlocked(popup.password);
    setDismissedSessionVersion(popup.version);
    setUnlockTick((x) => x + 1);
  }, [popup]);

  const dismissPopupModal = useCallback(() => {
    if (popup.showOnce) {
      markPopupVersionDismissed(popup.version);
    }
    setDismissedSessionVersion(popup.version);
  }, [popup]);

  const isInWatchlist = useCallback(
    (id: string) => watchlist.some((w) => w.id === id),
    [watchlist],
  );

  const toggleWatchlist = useCallback(
    (entry: WatchlistEntry) => {
      setWatchlist((prev) => {
        const exists = prev.some((w) => w.id === entry.id);
        const next = exists ? prev.filter((w) => w.id !== entry.id) : [entry, ...prev];
        saveWatchlist(next);
        if (uid) {
          syncWatchlistCountRtdb(uid, next.length);
          recordEventRtdb(uid, exists ? "watchlist_remove" : "watchlist_add", {
            id: entry.id,
            title: entry.title,
          });
        }
        return next;
      });
    },
    [uid],
  );

  const clearWatchlist = useCallback(() => {
    saveWatchlist([]);
    setWatchlist([]);
    if (uid) syncWatchlistCountRtdb(uid, 0);
  }, [uid]);

  const recordRecentView = useCallback((item: MediaItem) => {
    setRecentlyViewed(pushRecentlyViewed(item));
  }, []);

  const trackTitleView = useCallback(
    (id: string, title: string, type: string) => {
      if (uid) recordEventRtdb(uid, "view", { id, title, type });
    },
    [uid],
  );

  const trackSearch = useCallback(
    (queryText: string) => {
      if (uid && queryText.trim()) recordEventRtdb(uid, "search", { query: queryText.trim() });
    },
    [uid],
  );

  const trackWatchClick = useCallback(
    (id: string, title: string, url: string) => {
      if (uid) recordEventRtdb(uid, "watch_click", { id, title, url });
    },
    [uid],
  );

  const deleteMyData = useCallback(async () => {
    if (uid) await deleteAllUserDataRtdb(uid);
    if (typeof window !== "undefined") window.localStorage.clear();
    setWatchlist([]);
    setRecentlyViewed([]);
  }, [uid]);

  const requestNotifPermission = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
  }, []);

  const value: StreamTubContextValue = {
    uid,
    config,
    popup,
    customCatalog,
    isBlocked,
    activeAlert,
    dismissAlert: () => setActiveAlert(null),
    showPopupModal,
    isPopupLocked,
    unlockPopupPassword,
    dismissPopupModal,
    watchlist,
    isInWatchlist,
    toggleWatchlist,
    clearWatchlist,
    recentlyViewed,
    recordRecentView,
    trackTitleView,
    trackSearch,
    trackWatchClick,
    deleteMyData,
    notifPermission,
    requestNotifPermission,
  };

  return <StreamTubContext.Provider value={value}>{children}</StreamTubContext.Provider>;
}

export function useStreamTub() {
  const ctx = useContext(StreamTubContext);
  if (!ctx) throw new Error("useStreamTub must be used inside StreamTubProvider");
  return ctx;
}
