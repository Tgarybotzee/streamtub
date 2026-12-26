"use client";

import React, { Suspense, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ExternalLink, Maximize2 } from "lucide-react";
import { AdSlot } from "@/components/AdSlot";
import { StreamTubLoader } from "@/components/StreamTubLogo";

function WatchPlayerContent() {
  const sp = useSearchParams();
  const router = useRouter();
  const url = sp.get("url") || "";
  const title = sp.get("title") || "StreamTub Player";
  const containerRef = useRef<HTMLDivElement>(null);

  const isDirectVideo = /\.(mp4|webm|mkv|m3u8)(\?|$)/i.test(url);

  function goFullscreen() {
    const el = containerRef.current;
    if (el?.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  }

  if (!url) {
    return (
      <div className="p-6 text-center space-y-3">
        <p className="text-sm text-st-accent">Missing stream URL.</p>
        <button onClick={() => router.back()} className="rounded-xl bg-st-surface px-4 py-2 text-xs font-bold text-white">
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="px-4 py-4 space-y-4 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => router.back()}
          className="inline-flex items-center gap-2 rounded-xl bg-st-surface border border-st-border px-3.5 py-2 text-xs font-bold text-white hover:border-st-accent"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <h1 className="text-sm sm:text-base font-extrabold text-white truncate flex-1 text-center">
          {title}
        </h1>

        <div className="flex items-center gap-2">
          <button
            onClick={goFullscreen}
            className="inline-flex items-center gap-1.5 rounded-xl bg-st-surface border border-st-border px-3 py-2 text-xs font-semibold text-white hover:border-st-violet"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Fullscreen
          </button>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-st-accent px-3.5 py-2 text-xs font-bold text-white"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Open Player Tab
          </a>
        </div>
      </div>

      <div
        ref={containerRef}
        className="relative aspect-video w-full overflow-hidden rounded-2xl border border-st-border bg-black shadow-2xl"
      >
        {isDirectVideo ? (
          <video src={url} controls autoPlay playsInline className="h-full w-full" />
        ) : (
          <iframe
            src={url}
            title={title}
            allowFullScreen
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
            className="h-full w-full border-0"
          />
        )}
      </div>

      <p className="text-center text-xs text-st-muted">
        If the embedded frame stays blank due to host restrictions, tap &ldquo;Open Player Tab&rdquo; above to play directly.
      </p>

      {/* Ad Placement 8: Watch Player */}
      <AdSlot id="watch_player" />
    </div>
  );
}

export default function WatchPage() {
  return (
    <Suspense fallback={<StreamTubLoader label="Preparing player..." />}>
      <WatchPlayerContent />
    </Suspense>
  );
}
