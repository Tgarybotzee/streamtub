"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  DEFAULT_ADS_CONFIG,
  DEFAULT_POPUP_CONFIG,
  DEFAULT_USER_CONFIG,
  deleteAllUserDataRtdb,
  ensureSignedIn,
  recordAdImpressionRtdb,
  recordEventRtdb,
  recordPageViewRtdb,
  subscribeAdsConfig,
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
  tryConsumeAdExposure,
} from "@/lib/storage";
import type {
  AdSlotId,
  AdsConfig,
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
  adsConfig: AdsConfig;
  adsActiveForView: boolean;
  canRenderAdSlot: (slotId: AdSlotId) => boolean;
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

function routeSlotsForPath(pathname: string): AdSlotId[] {
  if (pathname === "/") return ["home_top", "home_mid", "home_bottom"];
  if (pathname.startsWith("/browse")) return ["browse_top"];
  if (pathname.startsWith("/search")) return ["search_top"];
  if (pathname.startsWith("/movie/")) return ["movie_detail"];
  if (pathname.startsWith("/series/")) return ["series_detail"];
  if (pathname.startsWith("/watch")) return ["watch_player"];
  return [];
}

export function StreamTubProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [uid, setUid] = useState<string | null>(null);
  const [config, setConfig] = useState<UserConfig>(DEFAULT_USER_CONFIG);
  const [popup, setPopup] = useState<PopupConfig>(DEFAULT_POPUP_CONFIG);
  const [adsConfig, setAdsConfig] = useState<AdsConfig>(DEFAULT_ADS_CONFIG);
  const [adsReady, setAdsReady] = useState(false);
  const [adsActiveForView, setAdsActiveForView] = useState(false);
  const [customCatalog, setCustomCatalog] = useState<CustomCatalogItem[]>([]);
  const [isBlocked, setIsBlocked] = useState(false);
  const [activeAlert, setActiveAlert] = useState<BroadcastNotification | null>(null);
  const [dismissedSessionVersion, setDismissedSessionVersion] = useState<number>(-1);
  const [unlockTick, setUnlockTick] = useState(0);

  const [watchlist, setWatchlist] = useState<WatchlistEntry[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<MediaItem[]>([]);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | "unsupported">("default");
  const lastTrackedPathRef = useRef<string>("");
  const unlockedAdViewRef = useRef<{ path: string; campaign: number } | null>(null);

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
      unsubs.push(
        subscribeAdsConfig((ads) => {
          setAdsConfig(ads);
          setAdsReady(true);
        }),
      );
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

  useEffect(() => {
    const t = window.setTimeout(() => setAdsReady(true), 2500);
    return () => window.clearTimeout(t);
  }, []);

  const allowedSlotSet = useMemo(() => {
    const maxSlots = Math.min(8, Math.max(1, adsConfig.maxPlacements || 8));
    return new Set<AdSlotId>(adsConfig.enabledSlots.slice(0, maxSlots));
  }, [adsConfig.enabledSlots, adsConfig.maxPlacements]);

  useEffect(() => {
    if (!adsReady || typeof window === "undefined") return;

    const cleanupScripts = () => {
      document.getElementById("streamtub-quge5-tag")?.remove();
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => {
            regs.forEach((r) => {
              if (r.active?.scriptURL?.includes("/sw.js") || r.installing?.scriptURL?.includes("/sw.js")) {
                r.unregister().catch(() => {});
              }
            });
          })
          .catch(() => {});
      }
    };

    if (!adsConfig.enabled || adsConfig.maxPerUser <= 0) {
      unlockedAdViewRef.current = null;
      setAdsActiveForView(false);
      cleanupScripts();
      return;
    }

    const pageSlots = routeSlotsForPath(pathname || "/");
    const hasSlotHere = pageSlots.some((s) => allowedSlotSet.has(s));
    if (!hasSlotHere) {
      setAdsActiveForView(false);
      return;
    }

    const currentUnlocked = unlockedAdViewRef.current;
    const alreadyUnlockedThisView =
      currentUnlocked !== null &&
      currentUnlocked.path === pathname &&
      currentUnlocked.campaign === adsConfig.campaignVersion;

    if (!alreadyUnlockedThisView) {
      const verdict = tryConsumeAdExposure({
        enabled: adsConfig.enabled,
        maxPerUser: adsConfig.maxPerUser,
        firstOpenOnly: adsConfig.firstOpenOnly,
        cooldownHours: adsConfig.cooldownHours,
        campaignVersion: adsConfig.campaignVersion,
      });
      if (!verdict.allowed) {
        setAdsActiveForView(false);
        cleanupScripts();
        return;
      }
      unlockedAdViewRef.current = { path: pathname, campaign: adsConfig.campaignVersion };
      if (uid) {
        const primarySlot = pageSlots.find((s) => allowedSlotSet.has(s)) || "home_top";
        recordAdImpressionRtdb(uid, primarySlot);
      }
    }

    setAdsActiveForView(true);

    if (adsConfig.swEnabled && "serviceWorker" in navigator) {
      const swParams = new URLSearchParams({
        domain: adsConfig.swDomain || "5gvci.com",
        zone: adsConfig.swZoneId || "12570155",
      });
      navigator.serviceWorker
        .register(`/sw.js?${swParams.toString()}`, { scope: "/" })
        .catch(() => {});
    } else if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => {
          regs.forEach((r) => {
            if (r.active?.scriptURL?.includes("/sw.js")) r.unregister().catch(() => {});
          });
        })
        .catch(() => {});
    }

    if (adsConfig.tagScriptEnabled && adsConfig.tagScriptUrl) {
      const existing = document.getElementById("streamtub-quge5-tag") as HTMLScriptElement | null;
      const targetZone = adsConfig.tagZoneId || "327586";
      if (!existing || existing.src !== adsConfig.tagScriptUrl || existing.getAttribute("data-zone") !== targetZone) {
        existing?.remove();
        const s = document.createElement("script");
        s.id = "streamtub-quge5-tag";
        s.src = adsConfig.tagScriptUrl;
        s.setAttribute("data-zone", targetZone);
        s.async = true;
        s.setAttribute("data-cfasync", "false");
        document.body.appendChild(s);
      }
    } else {
      document.getElementById("streamtub-quge5-tag")?.remove();
    }
  }, [adsReady, pathname, adsConfig, allowedSlotSet, uid]);

  const canRenderAdSlot = useCallback(
    (slotId: AdSlotId) => {
      if (!adsConfig.enabled || !adsActiveForView) return false;
      return allowedSlotSet.has(slotId);
    },
    [adsConfig.enabled, adsActiveForView, allowedSlotSet],
  );

  const value: StreamTubContextValue = {
    uid,
    config,
    popup,
    adsConfig,
    adsActiveForView,
    canRenderAdSlot,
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
