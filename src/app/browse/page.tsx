"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AdSlot } from "@/components/AdSlot";
import { PosterCard } from "@/components/PosterCard";
import { StreamTubLoader } from "@/components/StreamTubLogo";
import { useStreamTub } from "@/components/StreamTubProvider";
import { customItemToMediaItem } from "@/lib/storage";
import type { CatalogPage } from "@/lib/types";

const TYPE_FILTERS = [
  { value: "", label: "All" },
  { value: "movie", label: "Movies" },
  { value: "series", label: "Series" },
];

const INDUSTRY_FILTERS = [
  { value: "", label: "All Industries" },
  { value: "hollywood", label: "Hollywood" },
  { value: "bollywood", label: "Bollywood" },
  { value: "korean", label: "Korean" },
];

const TAG_FILTERS = [
  { value: "", label: "All Platforms" },
  { value: "netflix", label: "Netflix" },
  { value: "prime-video", label: "Prime Video" },
  { value: "jiohotstar", label: "JioHotstar" },
  { value: "south", label: "South" },
];

const GENRE_FILTERS = [
  { value: "", label: "All Genres" },
  { value: "action", label: "Action" },
  { value: "thriller", label: "Thriller" },
  { value: "comedy", label: "Comedy" },
  { value: "drama", label: "Drama" },
  { value: "horror", label: "Horror" },
  { value: "sci-fi", label: "Sci-Fi" },
];

function BrowseContent() {
  const sp = useSearchParams();
  const router = useRouter();
  const { config, customCatalog } = useStreamTub();

  const type = sp.get("type") || "";
  const industry = sp.get("industry") || "";
  const tag = sp.get("tag") || "";
  const genre = sp.get("genre") || "";
  const page = Number(sp.get("page") || 1) || 1;

  const [data, setData] = useState<CatalogPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const qs = new URLSearchParams();
    if (page > 1) qs.set("page", String(page));
    if (type) qs.set("type", type);
    if (industry) qs.set("industry", industry);
    if (tag) qs.set("tag", tag);
    if (genre) qs.set("genre", genre);

    fetch(`/api/catalog?${qs.toString()}`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((json: CatalogPage) => {
        if (active) setData(json);
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : "Failed loading catalog");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [type, industry, tag, genre, page]);

  function updateParam(key: string, val: string) {
    const next = new URLSearchParams(sp.toString());
    if (val) next.set(key, val);
    else next.delete(key);
    next.delete("page");
    router.push(`/browse?${next.toString()}`);
  }

  function goPage(newPage: number) {
    const next = new URLSearchParams(sp.toString());
    if (newPage > 1) next.set("page", String(newPage));
    else next.delete("page");
    router.push(`/browse?${next.toString()}`);
  }

  const disabledSet = useMemo(() => new Set(config.disabledIds || []), [config.disabledIds]);

  const items = useMemo(() => {
    const remote = (data?.items || []).filter((i) => !disabledSet.has(i.id));
    if (page === 1 && !industry && !tag) {
      const custom = customCatalog
        .filter((c) => !disabledSet.has(c.id))
        .filter((c) => !type || c.contentType === type)
        .filter((c) => !genre || c.genres.some((g) => g.toLowerCase().includes(genre.toLowerCase())))
        .map(customItemToMediaItem);
      const seen = new Set<string>();
      return [...custom, ...remote].filter((item) => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      });
    }
    return remote;
  }, [data, customCatalog, disabledSet, page, type, industry, tag, genre]);

  return (
    <div className="px-4 py-5 space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl bg-st-surface border border-st-border p-4">
        <h1 className="text-xl font-extrabold text-white">{data?.rowTitle || "Browse Catalog"}</h1>

        <FilterStrip
          options={TYPE_FILTERS}
          active={type}
          onSelect={(v) => updateParam("type", v)}
        />
        <FilterStrip
          options={INDUSTRY_FILTERS}
          active={industry}
          onSelect={(v) => updateParam("industry", v)}
        />
        <FilterStrip
          options={TAG_FILTERS}
          active={tag}
          onSelect={(v) => updateParam("tag", v)}
        />
        <FilterStrip
          options={GENRE_FILTERS}
          active={genre}
          onSelect={(v) => updateParam("genre", v)}
        />
      </div>

      {/* Ad Placement 4: Browse Top */}
      <AdSlot id="browse_top" />

      {loading ? (
        <StreamTubLoader label="Loading catalog..." />
      ) : error ? (
        <div className="rounded-2xl bg-st-surface border border-st-accent/40 p-6 text-center">
          <p className="text-sm text-st-accent font-medium">{error}</p>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-st-surface border border-st-border p-10 text-center text-sm text-st-muted">
          No titles match your filters.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-3.5">
            {items.map((item) => (
              <PosterCard key={item.id} item={item} />
            ))}
          </div>

          {data?.pagination && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                disabled={!data.pagination.prev}
                onClick={() => data.pagination.prev && goPage(data.pagination.prev)}
                className="rounded-xl border border-st-border bg-st-surface px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                ← Previous
              </button>
              <span className="text-xs text-st-muted">
                Page {data.pagination.current} of {data.pagination.pages}
              </span>
              <button
                disabled={!data.pagination.next}
                onClick={() => data.pagination.next && goPage(data.pagination.next)}
                className="rounded-xl bg-st-accent px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function FilterStrip({
  options,
  active,
  onSelect,
}: {
  options: Array<{ value: string; label: string }>;
  active: string;
  onSelect: (val: string) => void;
}) {
  return (
    <div className="flex gap-2 overflow-x-auto no-scrollbar">
      {options.map((opt) => {
        const selected = active === opt.value;
        return (
          <button
            key={opt.label}
            onClick={() => onSelect(opt.value)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              selected
                ? "bg-st-accent text-white"
                : "bg-st-elevated text-st-muted border border-st-border hover:text-white"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export default function BrowsePage() {
  return (
    <Suspense fallback={<StreamTubLoader label="Loading browse..." />}>
      <BrowseContent />
    </Suspense>
  );
}
