"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Info, Megaphone, Play } from "lucide-react";
import { AdSlot } from "@/components/AdSlot";
import { useStreamTub } from "@/components/StreamTubProvider";
import { HeroSkeleton, PosterCard, RowSkeleton } from "@/components/PosterCard";
import { customItemToMediaItem } from "@/lib/storage";
import type { CatalogPage, MediaItem } from "@/lib/types";

interface RowSpec {
  id: string;
  title: string;
  query: string;
  seeAllHref: string;
}

const CATALOG_ROWS: RowSpec[] = [
  { id: "trending", title: "Trending Now", query: "", seeAllHref: "/browse" },
  { id: "latest", title: "Latest Releases", query: "cat=latest", seeAllHref: "/browse" },
  { id: "hollywood", title: "Hollywood Blockbusters", query: "industry=hollywood", seeAllHref: "/browse?industry=hollywood" },
  { id: "bollywood", title: "Bollywood Hits", query: "industry=bollywood", seeAllHref: "/browse?industry=bollywood" },
  { id: "netflix", title: "Netflix", query: "tag=netflix", seeAllHref: "/browse?tag=netflix" },
  { id: "prime", title: "Prime Video", query: "tag=prime-video", seeAllHref: "/browse?tag=prime-video" },
  { id: "hotstar", title: "JioHotstar", query: "tag=jiohotstar", seeAllHref: "/browse?tag=jiohotstar" },
  { id: "south", title: "South Indian Cinema", query: "tag=south", seeAllHref: "/browse?tag=south" },
  { id: "action", title: "Action & Thrillers", query: "genre=action", seeAllHref: "/browse?genre=action" },
  { id: "korean", title: "Korean Picks", query: "industry=korean", seeAllHref: "/browse?industry=korean" },
  { id: "movies", title: "Movies", query: "type=movie", seeAllHref: "/browse?type=movie" },
  { id: "series", title: "Web Series", query: "type=series", seeAllHref: "/browse?type=series" },
];

const QUICK_PILLS = [
  { label: "Netflix", dot: "#E50914", href: "/browse?tag=netflix" },
  { label: "Prime Video", dot: "#00A8E1", href: "/browse?tag=prime-video" },
  { label: "JioHotstar", dot: "#1F80E0", href: "/browse?tag=jiohotstar" },
  { label: "Hollywood", dot: "#FACC15", href: "/browse?industry=hollywood" },
  { label: "Bollywood", dot: "#FF6B35", href: "/browse?industry=bollywood" },
  { label: "South", dot: "#10B981", href: "/browse?tag=south" },
  { label: "Korean", dot: "#A855F7", href: "/browse?industry=korean" },
  { label: "Action", dot: "#EF4444", href: "/browse?genre=action" },
  { label: "Thriller", dot: "#38BDF8", href: "/browse?genre=thriller" },
  { label: "Comedy", dot: "#FBBF24", href: "/browse?genre=comedy" },
];

export default function HomePage() {
  const router = useRouter();
  const { config, customCatalog, recentlyViewed, trackWatchClick } = useStreamTub();

  const [rowsData, setRowsData] = useState<Record<string, MediaItem[]>>({});
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({ trending: true });
  const [heroIdx, setHeroIdx] = useState(0);

  useEffect(() => {
    let active = true;
    CATALOG_ROWS.forEach(async (row) => {
      setLoadingMap((prev) => ({ ...prev, [row.id]: true }));
      try {
        const res = await fetch(`/api/catalog${row.query ? `?${row.query}` : ""}`);
        if (!res.ok) throw new Error("Failed");
        const data: CatalogPage = await res.json();
        if (active) {
          setRowsData((prev) => ({ ...prev, [row.id]: data.items || [] }));
        }
      } catch {
        if (active) {
          setRowsData((prev) => ({ ...prev, [row.id]: [] }));
        }
      } finally {
        if (active) {
          setLoadingMap((prev) => ({ ...prev, [row.id]: false }));
        }
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const disabledSet = useMemo(() => new Set(config.disabledIds || []), [config.disabledIds]);

  const adminItems = useMemo(
    () =>
      customCatalog
        .filter((c) => !disabledSet.has(c.id))
        .map(customItemToMediaItem),
    [customCatalog, disabledSet],
  );

  const heroItems = useMemo(() => {
    const trending = (rowsData.trending || []).filter((i) => !disabledSet.has(i.id));
    const pinnedAdmin = customCatalog
      .filter((c) => c.featured && !disabledSet.has(c.id))
      .map(customItemToMediaItem);

    const allLoaded = [
      ...adminItems,
      ...Object.values(rowsData).flat(),
    ].filter((i) => !disabledSet.has(i.id));
    const byId = new Map(allLoaded.map((item) => [item.id, item]));
    const pinnedConfig = (config.featuredIds || []).map((id) => byId.get(id)).filter(Boolean) as MediaItem[];

    const combined = [...pinnedAdmin, ...pinnedConfig, ...trending];
    const unique: MediaItem[] = [];
    const seen = new Set<string>();
    for (const item of combined) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        unique.push(item);
      }
      if (unique.length >= 6) break;
    }
    return unique;
  }, [rowsData, customCatalog, adminItems, config.featuredIds, disabledSet]);

  useEffect(() => {
    if (heroItems.length <= 1) return;
    const t = setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % heroItems.length);
    }, 5500);
    return () => clearInterval(t);
  }, [heroItems.length]);

  const activeHero = heroItems[heroIdx % Math.max(1, heroItems.length)];
  const top10 = (rowsData.trending || []).filter((i) => !disabledSet.has(i.id)).slice(0, 10);

  return (
    <div className="px-4 py-4 space-y-6">
      {/* Admin Live Announcement Banner */}
      {config.announcement ? (
        <div className="flex items-center gap-3 rounded-2xl border border-st-accent/45 bg-st-accent/15 px-4 py-3 text-sm text-white">
          <Megaphone className="w-4 h-4 text-st-accent shrink-0" />
          <p className="font-medium">{config.announcement}</p>
        </div>
      ) : null}

      {/* Hero Spotlight Carousel */}
      {activeHero ? (
        <div className="space-y-3">
          <div className="relative h-[320px] sm:h-[390px] w-full overflow-hidden rounded-[22px] border border-st-accent/40 bg-st-elevated shadow-2xl">
            {activeHero.poster ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={activeHero.poster}
                alt={activeHero.title}
                className="h-full w-full object-cover"
              />
            ) : null}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(14,11,26,0.18) 0%, rgba(14,11,26,0.58) 52%, rgba(14,11,26,0.97) 100%)",
              }}
            />

            {heroItems.length > 1 ? (
              <>
                <button
                  onClick={() => setHeroIdx((p) => (p - 1 + heroItems.length) % heroItems.length)}
                  className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 h-9 w-9 items-center justify-center rounded-full bg-black/55 border border-white/20 text-white hover:bg-black/80"
                  aria-label="Previous slide"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setHeroIdx((p) => (p + 1) % heroItems.length)}
                  className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 h-9 w-9 items-center justify-center rounded-full bg-black/55 border border-white/20 text-white hover:bg-black/80"
                  aria-label="Next slide"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            ) : null}

            <div className="absolute bottom-0 inset-x-0 p-5 sm:p-7">
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="rounded-md bg-st-accent px-2 py-0.5 text-[10.5px] font-extrabold text-white">
                  {activeHero.contentType === "series" ? "SERIES" : "MOVIE"}
                </span>
                {activeHero.quality ? (
                  <span className="rounded-md bg-[#14141F]/80 px-2 py-0.5 text-[10.5px] font-semibold text-white">
                    {activeHero.quality}
                  </span>
                ) : null}
                {activeHero.year > 0 ? (
                  <span className="rounded-md bg-[#14141F]/80 px-2 py-0.5 text-[10.5px] font-semibold text-white">
                    {activeHero.year}
                  </span>
                ) : null}
                {activeHero.languageBadges.slice(0, 3).length > 0 ? (
                  <span className="rounded-md bg-[#14141F]/80 px-2 py-0.5 text-[10.5px] font-semibold text-white">
                    {activeHero.languageBadges.slice(0, 3).join(" · ")}
                  </span>
                ) : null}
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-white line-clamp-2 max-w-2xl">
                {activeHero.title}
              </h1>
              {activeHero.genres.length > 0 ? (
                <p className="mt-1 text-xs sm:text-sm text-st-text/80 capitalize">
                  {activeHero.genres.slice(0, 3).map((g) => g.replace(/-/g, " ")).join(" · ")}
                </p>
              ) : null}

              <div className="mt-4 flex items-center gap-3">
                <button
                  onClick={() => {
                    if (activeHero.link) {
                      trackWatchClick(activeHero.id, activeHero.title, activeHero.link);
                      router.push(
                        `/watch?url=${encodeURIComponent(activeHero.link)}&title=${encodeURIComponent(activeHero.title)}&id=${encodeURIComponent(activeHero.id)}`,
                      );
                    } else {
                      router.push(
                        activeHero.contentType === "series"
                          ? `/series/${activeHero.id}`
                          : `/movie/${activeHero.id}`,
                      );
                    }
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-st-accent to-st-violet px-5 py-2.5 text-sm font-extrabold text-white shadow-lg hover:opacity-95"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Play Now
                </button>
                <Link
                  href={
                    activeHero.contentType === "series"
                      ? `/series/${activeHero.id}`
                      : `/movie/${activeHero.id}`
                  }
                  className="inline-flex items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
                >
                  <Info className="w-4 h-4" />
                  Details
                </Link>
              </div>
            </div>
          </div>

          {heroItems.length > 1 ? (
            <div className="flex justify-center gap-1.5">
              {heroItems.map((h, idx) => {
                const selected = idx === heroIdx % heroItems.length;
                return (
                  <button
                    key={h.id}
                    onClick={() => setHeroIdx(idx)}
                    className={`h-1.5 rounded-full transition-all ${
                      selected ? "w-6 bg-st-accent" : "w-1.5 bg-[#3A3554]"
                    }`}
                    aria-label={`Slide ${idx + 1}`}
                  />
                );
              })}
            </div>
          ) : null}
        </div>
      ) : loadingMap.trending ? (
        <HeroSkeleton />
      ) : null}

      {/* Admin Promo Image Banner */}
      {config.bannerUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={config.bannerUrl}
          alt="StreamTub Promo"
          className="w-full h-32 sm:h-40 object-cover rounded-2xl border border-st-border"
        />
      ) : null}

      {/* Ad Placement 1: Home Top */}
      <AdSlot id="home_top" />

      {/* Quick Category Strip */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar py-1">
        {QUICK_PILLS.map((pill) => (
          <Link
            key={pill.label}
            href={pill.href}
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-st-elevated border border-st-border px-3.5 py-2 text-xs font-semibold text-white hover:border-st-accent/60"
          >
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: pill.dot }} />
            {pill.label}
          </Link>
        ))}
      </div>

      {/* Admin Added Exclusives */}
      {adminItems.length > 0 ? (
        <PosterRail title="StreamTub Exclusives" items={adminItems} />
      ) : null}

      {/* Continue Watching */}
      {recentlyViewed.length > 0 ? (
        <PosterRail
          title="Continue Watching"
          items={recentlyViewed.filter((i) => !disabledSet.has(i.id))}
        />
      ) : null}

      {/* Top 10 Ranked Rail */}
      {top10.length >= 3 ? (
        <section className="space-y-3">
          <SectionHeading title="Top 10 Today" seeAllHref="/browse" />
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
            {top10.map((item, idx) => (
              <div key={`top10_${item.id}`} className="relative w-[144px] sm:w-[162px] shrink-0 pl-6">
                <PosterCard item={item} />
                <span
                  className="pointer-events-none absolute left-0 bottom-0 rounded-lg bg-[#0E0B1A]/85 px-1.5 text-5xl font-black text-white leading-none select-none"
                  style={{ WebkitTextStroke: "1px rgba(255,77,109,0.55)" }}
                >
                  {idx + 1}
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* 12 Catalog Rows */}
      {CATALOG_ROWS.map((row, rowIdx) => {
        const items = (rowsData[row.id] || []).filter((i) => !disabledSet.has(i.id));
        const isLoading = loadingMap[row.id];
        return (
          <React.Fragment key={row.id}>
            {!isLoading && items.length === 0 ? null : (
              <section className="space-y-3">
                <SectionHeading title={row.title} seeAllHref={row.seeAllHref} />
                {isLoading ? (
                  <RowSkeleton />
                ) : (
                  <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                    {items.map((item) => (
                      <div key={`${row.id}_${item.id}`} className="w-[126px] sm:w-[152px] shrink-0">
                        <PosterCard item={item} />
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
            {/* Ad Placement 2: Home Mid */}
            {rowIdx === 5 ? <AdSlot id="home_mid" /> : null}
          </React.Fragment>
        );
      })}

      {/* Ad Placement 3: Home Bottom */}
      <AdSlot id="home_bottom" />
    </div>
  );
}

function SectionHeading({ title, seeAllHref }: { title: string; seeAllHref?: string }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        <span className="h-5 w-1 rounded-full bg-st-accent" />
        <h2 className="text-base sm:text-lg font-extrabold text-white">{title}</h2>
      </div>
      {seeAllHref ? (
        <Link
          href={seeAllHref}
          className="text-xs font-bold text-st-accent hover:underline"
        >
          See all →
        </Link>
      ) : null}
    </div>
  );
}

function PosterRail({ title, items }: { title: string; items: MediaItem[] }) {
  return (
    <section className="space-y-3">
      <SectionHeading title={title} />
      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
        {items.map((item) => (
          <div key={item.id} className="w-[126px] sm:w-[152px] shrink-0">
            <PosterCard item={item} />
          </div>
        ))}
      </div>
    </section>
  );
}
