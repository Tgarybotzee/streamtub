"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Bookmark, BookmarkCheck, Play } from "lucide-react";
import { AdSlot } from "@/components/AdSlot";
import { StreamTubLoader } from "@/components/StreamTubLogo";
import { useStreamTub } from "@/components/StreamTubProvider";
import { customItemToSeriesDetail } from "@/lib/storage";
import type { SeriesDetail } from "@/lib/types";

export default function SeriesDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params?.id || "";

  const {
    customCatalog,
    isInWatchlist,
    toggleWatchlist,
    recordRecentView,
    trackTitleView,
    trackWatchClick,
  } = useStreamTub();

  const [series, setSeries] = useState<SeriesDetail | null>(null);
  const [selectedSeason, setSelectedSeason] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (!id) return;

    const custom = customCatalog.find((c) => c.id === id);
    if (custom) {
      const detail = customItemToSeriesDetail(custom);
      setSeries(detail);
      setSelectedSeason(detail.seasons[0]?.season ?? 1);
      setLoading(false);
      trackTitleView(detail.id, detail.title, "series");
      recordRecentView({
        id: detail.id,
        title: detail.title,
        contentType: "series",
        link: detail.seriesUrl,
        genres: detail.genres,
        languages: [],
        languageBadges: [],
        imax: false,
        year: custom.year,
        quality: custom.quality || "HD",
        ageRating: "",
        seasonInfo: `${detail.numberOfSeasons} Seasons`,
        poster: detail.poster,
        posterName: detail.title,
        posterSub: `${detail.numberOfSeasons} Seasons`,
        order: 0,
      });
      return;
    }

    setLoading(true);
    fetch(`/api/series/${encodeURIComponent(id)}`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data: SeriesDetail) => {
        if (!active) return;
        setSeries(data);
        setSelectedSeason(data.seasons[0]?.season ?? 1);
        trackTitleView(data.id, data.title, "series");
        recordRecentView({
          id: data.id,
          title: data.title,
          contentType: "series",
          link: data.seriesUrl,
          genres: data.genres,
          languages: [],
          languageBadges: [],
          imax: false,
          year: 0,
          quality: "",
          ageRating: "",
          seasonInfo: `${data.numberOfSeasons} Seasons`,
          poster: data.poster,
          posterName: data.title,
          posterSub: `${data.numberOfSeasons} Seasons`,
          order: 0,
        });
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : "Failed loading series");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, customCatalog, trackTitleView, recordRecentView]);

  const episodesForSeason = useMemo(() => {
    if (!series) return [];
    return series.episodes.filter((ep) => ep.season === selectedSeason);
  }, [series, selectedSeason]);

  if (loading) return <StreamTubLoader label="Loading series..." />;

  if (error || !series) {
    return (
      <div className="p-6 text-center space-y-3">
        <p className="text-sm text-st-accent">{error || "Series not found"}</p>
        <button onClick={() => router.back()} className="rounded-xl bg-st-surface px-4 py-2 text-xs font-bold text-white">
          Go Back
        </button>
      </div>
    );
  }

  const saved = isInWatchlist(series.id);

  return (
    <div className="pb-12">
      <div className="relative h-[300px] sm:h-[380px] w-full overflow-hidden">
        {series.poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={series.poster} alt={series.title} className="h-full w-full object-cover" />
        ) : null}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(14,11,26,0.45) 0%, rgba(14,11,26,0.22) 35%, rgba(14,11,26,0.88) 80%, #0E0B1A 100%)",
          }}
        />

        <div className="absolute top-4 inset-x-4 flex items-center justify-between">
          <button
            onClick={() => router.back()}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0E0B1A]/70 border border-white/25 text-white"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() =>
              toggleWatchlist({
                id: series.id,
                title: series.title,
                poster: series.poster,
                contentType: "series",
                year: 0,
                quality: "",
                addedAt: Date.now(),
              })
            }
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0E0B1A]/70 border border-white/25 text-white"
            aria-label="Watchlist"
          >
            {saved ? <BookmarkCheck className="w-5 h-5 text-st-accent" /> : <Bookmark className="w-5 h-5" />}
          </button>
        </div>

        <div className="absolute bottom-3 inset-x-4 space-y-2">
          <span className="inline-block rounded-lg bg-st-accent/25 border border-st-accent/50 px-2.5 py-0.5 text-[11px] font-extrabold text-st-accent">
            {series.numberOfSeasons} SEASON{series.numberOfSeasons > 1 ? "S" : ""}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-white">{series.title}</h1>
        </div>
      </div>

      <div className="px-4 mt-4 space-y-5 max-w-4xl">
        {series.genres.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {series.genres.map((g) => (
              <span
                key={g}
                className="rounded-full bg-st-elevated border border-st-border px-3 py-1 text-xs font-medium text-st-text"
              >
                {g}
              </span>
            ))}
          </div>
        ) : null}

        {series.seriesUrl ? (
          <button
            onClick={() => {
              trackWatchClick(series.id, series.title, series.seriesUrl);
              router.push(
                `/watch?url=${encodeURIComponent(series.seriesUrl)}&title=${encodeURIComponent(series.title)}&id=${encodeURIComponent(series.id)}`,
              );
            }}
            className="flex w-full py-3.5 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-st-accent to-st-violet text-sm font-extrabold text-white shadow-lg"
          >
            <Play className="w-5 h-5 fill-current" />
            Open Series Player Page
          </button>
        ) : null}

        {series.description ? (
          <div className="rounded-2xl bg-st-surface border border-st-border p-4 space-y-1.5">
            <h2 className="text-sm font-bold text-white">About Series</h2>
            <p className="text-sm text-st-text/85 leading-relaxed">{series.description}</p>
          </div>
        ) : null}

        {/* Ad Placement 7: Series Detail */}
        <AdSlot id="series_detail" />

        <div className="space-y-3">
          <h2 className="text-base font-extrabold text-white">Episodes</h2>
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {series.seasons.map((s) => {
              const active = s.season === selectedSeason;
              return (
                <button
                  key={s.season}
                  onClick={() => setSelectedSeason(s.season)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-st-accent text-white"
                      : "bg-st-elevated text-st-muted border border-st-border hover:text-white"
                  }`}
                >
                  Season {s.season} ({s.episodeCount})
                </button>
              );
            })}
          </div>

          <div className="space-y-2.5">
            {episodesForSeason.map((ep) => (
              <Link
                key={`${ep.season}-${ep.episode}`}
                href={`/episode/${encodeURIComponent(series.id)}/${ep.season}/${ep.episode}`}
                className="flex items-center gap-3.5 rounded-2xl border border-st-border p-3 transition hover:border-st-accent/70"
                style={{ background: "linear-gradient(90deg, #1F1936 0%, #151126 100%)" }}
              >
                <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-br from-st-accent/25 to-st-violet/25 border border-st-accent/45">
                  <span className="text-sm font-extrabold text-white">E{ep.episode}</span>
                  <span className="text-[10px] font-semibold text-st-accent">S{ep.season}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-bold text-st-accent">
                    S{ep.season} · E{ep.episode}
                    {ep.runtime ? <span className="text-st-muted"> · {ep.runtime}</span> : null}
                  </p>
                  <p className="text-sm font-bold text-white truncate">{ep.title}</p>
                  {ep.description ? (
                    <p className="mt-0.5 text-xs text-st-muted line-clamp-2">{ep.description}</p>
                  ) : null}
                </div>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-st-accent text-white">
                  <Play className="w-4 h-4 fill-current" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
