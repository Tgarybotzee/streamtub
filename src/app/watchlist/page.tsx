"use client";

import React from "react";
import Link from "next/link";
import { Bookmark, Trash2 } from "lucide-react";
import { PosterCard } from "@/components/PosterCard";
import { useStreamTub } from "@/components/StreamTubProvider";
import type { MediaItem } from "@/lib/types";

export default function WatchlistPage() {
  const { watchlist, clearWatchlist } = useStreamTub();

  return (
    <div className="px-4 py-5 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Bookmark className="w-5 h-5 text-st-accent" />
          <h1 className="text-xl font-extrabold text-white">Watchlist ({watchlist.length})</h1>
        </div>
        {watchlist.length > 0 ? (
          <button
            onClick={clearWatchlist}
            className="inline-flex items-center gap-1.5 rounded-xl border border-st-border bg-st-surface px-3 py-1.5 text-xs font-semibold text-st-accent hover:border-st-accent"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear All
          </button>
        ) : null}
      </div>

      {watchlist.length === 0 ? (
        <div className="rounded-3xl bg-st-surface border border-st-border p-10 text-center space-y-3">
          <p className="text-sm text-st-muted">Nothing saved yet. Tap the bookmark icon on any title to save it.</p>
          <Link
            href="/"
            className="inline-block rounded-xl bg-st-accent px-5 py-2.5 text-xs font-bold text-white"
          >
            Explore Movies &amp; Series
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-3.5">
          {watchlist.map((w) => {
            const media: MediaItem = {
              id: w.id,
              title: w.title,
              contentType: w.contentType,
              link: "",
              genres: [],
              languages: [],
              languageBadges: [],
              imax: false,
              year: w.year,
              quality: w.quality,
              ageRating: "",
              seasonInfo: "",
              poster: w.poster,
              posterName: w.title,
              posterSub: w.year > 0 ? String(w.year) : "",
              order: 0,
            };
            return <PosterCard key={w.id} item={media} />;
          })}
        </div>
      )}
    </div>
  );
}
