"use client";

import { ExternalLink, Sparkles } from "lucide-react";
import { useStreamTub } from "@/components/StreamTubProvider";
import type { AdSlotId } from "@/lib/types";

const SLOT_LABELS: Record<AdSlotId, string> = {
  home_top: "Featured Sponsor",
  home_mid: "Recommended Partner",
  home_bottom: "Sponsored Discovery",
  browse_top: "Catalog Sponsor",
  search_top: "Search Sponsor",
  movie_detail: "Movie Sponsor",
  series_detail: "Series Sponsor",
  watch_player: "Stream Partner",
};

export function AdSlot({ id, className = "" }: { id: AdSlotId; className?: string }) {
  const { adsConfig, canRenderAdSlot } = useStreamTub();

  if (!canRenderAdSlot(id)) {
    return null;
  }

  const targetUrl = adsConfig.customClickUrl?.trim() || "";
  const bannerUrl = adsConfig.customBannerUrl?.trim() || "";
  const label = SLOT_LABELS[id] || "Sponsored";

  return (
    <aside
      data-ad-slot={id}
      data-zone={adsConfig.tagZoneId || "327586"}
      className={`relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-r from-[#17122B] via-[#1B1533] to-[#141026] p-3.5 shadow-lg ${className}`}
    >
      <div className="mb-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-st-muted">
        <span className="inline-flex items-center gap-1.5 text-st-accent2">
          <Sparkles className="h-3 w-3" />
          Sponsored · {label}
        </span>
        <span className="rounded-md bg-white/5 px-1.5 py-0.5 text-[9px] text-white/60">
          Ad #{id.replace("_", " ")}
        </span>
      </div>

      {bannerUrl ? (
        <a
          href={targetUrl || "#"}
          target={targetUrl ? "_blank" : undefined}
          rel={targetUrl ? "noopener noreferrer sponsored" : undefined}
          className="group block overflow-hidden rounded-xl border border-white/10"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={bannerUrl}
            alt={label}
            className="max-h-28 w-full object-cover transition group-hover:scale-[1.01]"
          />
        </a>
      ) : (
        <div
          id={`st-ad-container-${id}`}
          className="flex min-h-[54px] items-center justify-between gap-3 rounded-xl border border-dashed border-white/15 bg-black/25 px-4 py-2.5"
        >
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">
              StreamTub Partner Spotlight
            </p>
            <p className="truncate text-[11px] text-st-muted">
              Limited promotional placement · keeps streaming free
            </p>
          </div>
          {targetUrl ? (
            <a
              href={targetUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-st-accent/90 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-st-accent"
            >
              Visit <ExternalLink className="h-3 w-3" />
            </a>
          ) : null}
        </div>
      )}
    </aside>
  );
}
