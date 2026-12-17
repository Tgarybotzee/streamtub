"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, ChevronRight, Play } from "lucide-react";
import { StreamTubLoader } from "@/components/StreamTubLogo";
import { useStreamTub } from "@/components/StreamTubProvider";
import { customItemToEpisodeDetail } from "@/lib/storage";
import type { EpisodeDetail } from "@/lib/types";

export default function EpisodeDetailPage() {
  const params = useParams<{ id: string; season: string; episode: string }>();
  const router = useRouter();
  const id = params?.id || "";
  const season = Number(params?.season || 1);
  const episode = Number(params?.episode || 1);

  const { customCatalog, trackTitleView, trackWatchClick } = useStreamTub();
  const [ep, setEp] = useState<EpisodeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (!id) return;

    const custom = customCatalog.find((c) => c.id === id);
    if (custom) {
      const detail = customItemToEpisodeDetail(custom, season, episode);
      setEp(detail);
      setLoading(false);
      trackTitleView(detail.id, `${detail.series.name} S${season}E${episode}`, "episode");
      return;
    }

    setLoading(true);
    fetch(`/api/episode/${encodeURIComponent(id)}/${season}/${episode}`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data: EpisodeDetail) => {
        if (!active) return;
        setEp(data);
        trackTitleView(data.id, `${data.series.name} S${season}E${episode}`, "episode");
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : "Failed loading episode");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, season, episode, customCatalog, trackTitleView]);

  if (loading) return <StreamTubLoader label="Loading episode..." />;

  if (error || !ep) {
    return (
      <div className="p-6 text-center space-y-3">
        <p className="text-sm text-st-accent">{error || "Episode not found"}</p>
        <button onClick={() => router.back()} className="rounded-xl bg-st-surface px-4 py-2 text-xs font-bold text-white">
          Go Back
        </button>
      </div>
    );
  }

  function watchEpisode() {
    if (!ep) return;
    trackWatchClick(ep.id, `${ep.series.name} S${ep.season}E${ep.episode}`, ep.url);
    router.push(
      `/watch?url=${encodeURIComponent(ep.url)}&title=${encodeURIComponent(`${ep.series.name} · S${ep.season}E${ep.episode}`)}&id=${encodeURIComponent(ep.id)}`,
    );
  }

  function goNextEpisode() {
    if (!ep?.nextUrl) return;
    if (ep.nextUrl.startsWith("/episode/")) {
      router.push(ep.nextUrl);
      return;
    }
    const m = ep.nextUrl.match(/\/series\/([^/]+)\/s-(\d+)\/ep-(\d+)/);
    if (m) {
      router.push(`/episode/${m[1]}/${Number(m[2])}/${Number(m[3])}`);
    } else {
      trackWatchClick(ep.id, "Next Episode", ep.nextUrl);
      router.push(`/watch?url=${encodeURIComponent(ep.nextUrl)}&title=${encodeURIComponent("Next Episode")}`);
    }
  }

  return (
    <div className="px-4 py-5 space-y-5 max-w-3xl mx-auto">
      <button
        onClick={() => router.back()}
        className="inline-flex items-center gap-2 text-xs font-bold text-st-muted hover:text-white"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Series
      </button>

      {/* Episode Hero Preview Card */}
      <div
        onClick={watchEpisode}
        className="cursor-pointer rounded-3xl border border-st-accent/60 p-6 shadow-2xl space-y-3"
        style={{ background: "linear-gradient(135deg, #2B132D 0%, #1F1936 55%, #14112B 100%)" }}
      >
        <div className="flex items-center justify-between">
          <span className="rounded-lg bg-st-accent/25 border border-st-accent/50 px-2.5 py-1 text-[11px] font-extrabold text-st-accent">
            SEASON {ep.season} · EPISODE {ep.episode}
          </span>
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-st-accent to-st-violet text-white shadow-lg">
            <Play className="w-6 h-6 fill-current" />
          </div>
        </div>

        {ep.series.name ? <p className="text-xs font-bold text-st-violet">{ep.series.name}</p> : null}
        <h1 className="text-2xl font-black text-white">{ep.episodeName}</h1>

        <div className="flex flex-wrap gap-2">
          {ep.duration ? <MetaPill label={ep.duration} /> : null}
          {ep.languages.map((lang) => (
            <MetaPill key={lang} label={lang} />
          ))}
          {ep.series.genres.slice(0, 3).map((g) => (
            <MetaPill key={g} label={g} />
          ))}
        </div>
      </div>

      <button
        onClick={watchEpisode}
        className="flex w-full py-3.5 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-st-accent to-st-violet text-sm font-extrabold text-white shadow-lg"
      >
        <Play className="w-5 h-5 fill-current" />
        Watch Episode
      </button>

      {ep.nextUrl ? (
        <button
          onClick={goNextEpisode}
          className="flex w-full py-3 items-center justify-center gap-1.5 rounded-2xl border border-st-violet/60 bg-st-surface text-sm font-bold text-white hover:border-st-violet"
        >
          <span>Next Episode</span>
          <ChevronRight className="w-4 h-4 text-st-violet" />
        </button>
      ) : null}

      {ep.description ? (
        <div className="rounded-2xl bg-st-surface border border-st-border p-4 space-y-1.5">
          <h2 className="text-sm font-bold text-white">Episode Synopsis</h2>
          <p className="text-sm text-st-text/85 leading-relaxed">{ep.description}</p>
        </div>
      ) : null}
    </div>
  );
}

function MetaPill({ label }: { label: string }) {
  return (
    <span className="rounded-full bg-[#0E0B1A]/65 border border-st-border px-2.5 py-0.5 text-[11.5px] font-medium text-st-text">
      {label}
    </span>
  );
}
