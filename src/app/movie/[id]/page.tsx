"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Bookmark, BookmarkCheck, Play, Share2, Star } from "lucide-react";
import { AdSlot } from "@/components/AdSlot";
import { StreamTubLoader } from "@/components/StreamTubLogo";
import { useStreamTub } from "@/components/StreamTubProvider";
import { customItemToMovieDetail } from "@/lib/storage";
import type { MovieDetail } from "@/lib/types";

export default function MovieDetailPage() {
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

  const [movie, setMovie] = useState<MovieDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (!id) return;

    const custom = customCatalog.find((c) => c.id === id);
    if (custom) {
      const detail = customItemToMovieDetail(custom);
      setMovie(detail);
      setLoading(false);
      trackTitleView(detail.id, detail.title, "movie");
      recordRecentView({
        id: detail.id,
        title: detail.title,
        contentType: "movie",
        link: detail.watchUrl,
        genres: detail.genres,
        languages: [],
        languageBadges: [],
        imax: false,
        year: detail.year,
        quality: custom.quality || "HD",
        ageRating: "",
        seasonInfo: "",
        poster: detail.poster,
        posterName: detail.title,
        posterSub: detail.year > 0 ? String(detail.year) : "",
        order: 0,
      });
      return;
    }

    setLoading(true);
    fetch(`/api/movie/${encodeURIComponent(id)}`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data: MovieDetail) => {
        if (!active) return;
        setMovie(data);
        trackTitleView(data.id, data.title, "movie");
        recordRecentView({
          id: data.id,
          title: data.title,
          contentType: "movie",
          link: data.watchUrl,
          genres: data.genres,
          languages: [],
          languageBadges: [],
          imax: false,
          year: data.year,
          quality: "",
          ageRating: "",
          seasonInfo: "",
          poster: data.poster,
          posterName: data.title,
          posterSub: data.year > 0 ? String(data.year) : "",
          order: 0,
        });
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : "Failed loading movie");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, customCatalog, trackTitleView, recordRecentView]);

  if (loading) return <StreamTubLoader label="Loading title..." />;

  if (error || !movie) {
    return (
      <div className="p-6 text-center space-y-3">
        <p className="text-sm text-st-accent">{error || "Title not found"}</p>
        <button onClick={() => router.back()} className="rounded-xl bg-st-surface px-4 py-2 text-xs font-bold text-white">
          Go Back
        </button>
      </div>
    );
  }

  const saved = isInWatchlist(movie.id);

  function openWatch(url: string) {
    if (!url || !movie) return;
    trackWatchClick(movie.id, movie.title, url);
    router.push(`/watch?url=${encodeURIComponent(url)}&title=${encodeURIComponent(movie.title)}&id=${encodeURIComponent(movie.id)}`);
  }

  return (
    <div className="pb-12">
      {/* 340px Hero Backdrop Header */}
      <div className="relative h-[340px] sm:h-[420px] w-full overflow-hidden">
        {(movie.backdrop || movie.poster) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={movie.backdrop || movie.poster}
            alt={movie.title}
            className="h-full w-full object-cover"
          />
        ) : null}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(14,11,26,0.45) 0%, rgba(14,11,26,0.22) 35%, rgba(14,11,26,0.86) 80%, #0E0B1A 100%)",
          }}
        />

        <div className="absolute top-4 inset-x-4 flex items-center justify-between">
          <button
            onClick={() => router.back()}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0E0B1A]/70 border border-white/25 text-white hover:bg-[#0E0B1A]"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={() =>
                toggleWatchlist({
                  id: movie.id,
                  title: movie.title,
                  poster: movie.poster || movie.backdrop,
                  contentType: "movie",
                  year: movie.year,
                  quality: "",
                  addedAt: Date.now(),
                })
              }
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0E0B1A]/70 border border-white/25 text-white"
              aria-label="Watchlist"
            >
              {saved ? <BookmarkCheck className="w-5 h-5 text-st-accent" /> : <Bookmark className="w-5 h-5" />}
            </button>
            <button
              onClick={() => {
                if (navigator.share) {
                  navigator.share({ title: movie.title, url: window.location.href }).catch(() => {});
                } else {
                  navigator.clipboard?.writeText(window.location.href);
                }
              }}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0E0B1A]/70 border border-white/25 text-white"
              aria-label="Share"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="absolute bottom-3 inset-x-4 flex items-end gap-4">
          {(movie.poster || movie.backdrop) ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={movie.poster || movie.backdrop}
              alt={movie.title}
              className="w-24 sm:w-32 aspect-[2/3] rounded-[14px] object-cover border border-st-border shadow-2xl shrink-0"
            />
          ) : null}
          <div className="flex-1 min-w-0 space-y-2 pb-1">
            <h1 className="text-2xl sm:text-3xl font-black text-white leading-tight line-clamp-3">
              {movie.title}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              {movie.rating ? (
                <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400/15 border border-amber-400/40 px-2 py-0.5 text-xs font-bold text-amber-300">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  {movie.rating}
                </span>
              ) : null}
              {movie.year > 0 ? (
                <span className="rounded-lg bg-st-elevated border border-st-border px-2 py-0.5 text-xs font-semibold text-st-text">
                  {movie.year}
                </span>
              ) : null}
              {movie.runtime ? (
                <span className="rounded-lg bg-st-elevated border border-st-border px-2 py-0.5 text-xs font-semibold text-st-text">
                  {movie.runtime}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* Body Content */}
      <div className="px-4 mt-4 space-y-5 max-w-4xl">
        {movie.genres.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {movie.genres.map((g) => (
              <span
                key={g}
                className="rounded-full bg-st-elevated border border-st-border px-3 py-1 text-xs font-medium text-st-text"
              >
                {g}
              </span>
            ))}
          </div>
        ) : null}

        <button
          onClick={() => openWatch(movie.watchUrl)}
          className="flex w-full h-13 py-3.5 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-st-accent to-st-violet text-sm font-extrabold text-white shadow-xl hover:opacity-95"
        >
          <Play className="w-5 h-5 fill-current" />
          Where to Watch / Stream Now
        </button>

        {movie.providers.length > 0 ? (
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-st-muted">Available Mirrors</p>
            <div className="grid sm:grid-cols-2 gap-2">
              {movie.providers.map((p, idx) => (
                <button
                  key={`${p.name}_${idx}`}
                  onClick={() => openWatch(p.url)}
                  className="flex items-center justify-center gap-2 rounded-xl border border-st-border bg-st-surface py-2.5 text-sm font-semibold text-white hover:border-st-accent"
                >
                  <Play className="w-4 h-4 text-st-accent fill-current" />
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {movie.overview ? (
          <div className="rounded-2xl bg-st-surface border border-st-border p-4 space-y-1.5">
            <h2 className="text-sm font-bold text-white">Storyline</h2>
            <p className="text-sm text-st-text/85 leading-relaxed">{movie.overview}</p>
          </div>
        ) : null}

        {/* Ad Placement 6: Movie Detail */}
        <AdSlot id="movie_detail" />

        {movie.cast.length > 0 ? (
          <div className="space-y-3">
            <h2 className="text-base font-extrabold text-white">Cast &amp; Crew</h2>
            <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
              {movie.cast.slice(0, 12).map((member, idx) => (
                <div
                  key={`${member.name}_${idx}`}
                  className="flex items-center gap-3 w-48 shrink-0 rounded-2xl bg-st-elevated border border-st-border p-3"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-st-accent to-st-violet text-sm font-extrabold text-white">
                    {member.name.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{member.name}</p>
                    {member.role ? <p className="text-[11px] text-st-muted truncate">{member.role}</p> : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
