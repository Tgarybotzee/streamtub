"use client";

import React from "react";
import Link from "next/link";
import type { MediaItem } from "@/lib/types";

export function PosterCard({ item, className = "" }: { item: MediaItem; className?: string }) {
  const href = item.contentType === "series" ? `/series/${item.id}` : `/movie/${item.id}`;
  const badge = item.seasonInfo || (item.contentType === "series" ? "SERIES" : "");

  return (
    <Link
      href={href}
      className={`group relative block aspect-[2/3] w-full overflow-hidden rounded-[14px] bg-st-elevated border border-st-border transition-transform duration-200 hover:scale-[1.03] hover:border-st-accent/70 ${className}`}
    >
      {item.poster ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.poster}
          alt={item.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-st-elevated text-xs text-st-muted px-2 text-center">
          {item.title}
        </div>
      )}

      {(badge || item.quality) && (
        <div className="absolute top-1.5 left-1.5 flex items-center gap-1 flex-wrap">
          {badge ? (
            <span className="rounded-md bg-st-accent px-1.5 py-0.5 text-[10px] font-extrabold text-white shadow">
              {badge}
            </span>
          ) : null}
          {item.quality ? (
            <span className="rounded-md bg-[#0E0B1A]/85 px-1.5 py-0.5 text-[10px] font-semibold text-st-text border border-white/10">
              {item.quality}
            </span>
          ) : null}
        </div>
      )}

      <div
        className="absolute inset-x-0 bottom-0 px-2.5 py-2"
        style={{
          background: "linear-gradient(180deg, transparent 0%, rgba(14,11,26,0.78) 45%, rgba(14,11,26,0.97) 100%)",
        }}
      >
        <p className="text-xs font-semibold text-white leading-tight line-clamp-2">{item.title}</p>
        {(item.posterSub || item.year > 0) && (
          <p className="mt-0.5 text-[10.5px] text-st-muted truncate">
            {item.posterSub || (item.year > 0 ? String(item.year) : "")}
          </p>
        )}
      </div>
    </Link>
  );
}

export function HeroSkeleton() {
  return <div className="w-full h-[310px] sm:h-[380px] rounded-[22px] st-shimmer border border-st-border" />;
}

export function RowSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="flex gap-3 overflow-hidden">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="w-[126px] sm:w-[150px] shrink-0 aspect-[2/3] rounded-[14px] st-shimmer" />
      ))}
    </div>
  );
}
