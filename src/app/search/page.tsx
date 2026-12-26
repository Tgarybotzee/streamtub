"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Search as SearchIcon, Trash2, X } from "lucide-react";
import { AdSlot } from "@/components/AdSlot";
import { PosterCard } from "@/components/PosterCard";
import { StreamTubLoader } from "@/components/StreamTubLogo";
import { useStreamTub } from "@/components/StreamTubProvider";
import {
  clearRecentSearchesStorage,
  customItemToMediaItem,
  loadRecentSearches,
  saveRecentSearch,
} from "@/lib/storage";
import type { MediaItem, SearchResult } from "@/lib/types";

export default function SearchPage() {
  const { config, customCatalog, trackSearch } = useStreamTub();
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<MediaItem[]>([]);
  const [searchedOnce, setSearchedOnce] = useState(false);

  useEffect(() => {
    setRecent(loadRecentSearches());
  }, []);

  const disabledSet = useMemo(() => new Set(config.disabledIds || []), [config.disabledIds]);

  async function runSearch(qText: string) {
    const clean = qText.trim();
    if (!clean) return;
    setQuery(clean);
    setLoading(true);
    setSearchedOnce(true);
    setRecent(saveRecentSearch(clean));
    trackSearch(clean);

    const lower = clean.toLowerCase();
    const customMatches = customCatalog
      .filter((c) => !disabledSet.has(c.id))
      .filter(
        (c) =>
          c.title.toLowerCase().includes(lower) ||
          c.genres.some((g) => g.toLowerCase().includes(lower)) ||
          c.cast.some((a) => a.toLowerCase().includes(lower)),
      )
      .map(customItemToMediaItem);

    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(clean)}`);
      const data: SearchResult = await res.json();
      const remote = (data.items || []).filter((i) => !disabledSet.has(i.id));
      const seen = new Set<string>();
      const merged = [...customMatches, ...remote].filter((i) => {
        if (seen.has(i.id)) return false;
        seen.add(i.id);
        return true;
      });
      setResults(merged);
    } catch {
      setResults(customMatches);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="px-4 py-5 space-y-6">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runSearch(query);
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <SearchIcon className="w-4 h-4 text-st-muted absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search movies, series, actors, genres..."
            className="w-full rounded-2xl bg-st-surface border border-st-border pl-11 pr-10 py-3 text-sm text-white outline-none focus:border-st-accent"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setResults([]);
                setSearchedOnce(false);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-st-muted hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          ) : null}
        </div>
        <button
          type="submit"
          className="rounded-2xl bg-st-accent px-5 py-3 text-sm font-bold text-white hover:opacity-95"
        >
          Search
        </button>
      </form>

      {/* Ad Placement 5: Search Top */}
      <AdSlot id="search_top" />

      {!searchedOnce && recent.length > 0 ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-st-muted">Recent Searches</h2>
            <button
              onClick={() => {
                clearRecentSearchesStorage();
                setRecent([]);
              }}
              className="inline-flex items-center gap-1 text-xs text-st-accent hover:underline"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {recent.map((q) => (
              <button
                key={q}
                onClick={() => runSearch(q)}
                className="rounded-full bg-st-elevated border border-st-border px-3.5 py-1.5 text-xs font-medium text-white hover:border-st-accent/60"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {loading ? (
        <StreamTubLoader label="Searching catalog..." />
      ) : searchedOnce && results.length === 0 ? (
        <div className="rounded-2xl bg-st-surface border border-st-border p-10 text-center text-sm text-st-muted">
          No results found for &ldquo;{query}&rdquo;.
        </div>
      ) : results.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-3.5">
          {results.map((item) => (
            <PosterCard key={item.id} item={item} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
