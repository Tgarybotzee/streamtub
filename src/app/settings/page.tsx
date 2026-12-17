"use client";

import React, { useState } from "react";
import { Bell, Download, ExternalLink, Shield, Trash2 } from "lucide-react";
import { useStreamTub } from "@/components/StreamTubProvider";
import { clearRecentSearchesStorage } from "@/lib/storage";

export default function SettingsPage() {
  const {
    uid,
    config,
    notifPermission,
    requestNotifPermission,
    clearWatchlist,
    deleteMyData,
  } = useStreamTub();
  const [statusMsg, setStatusMsg] = useState("");

  return (
    <div className="px-4 py-6 max-w-2xl mx-auto space-y-5">
      <h1 className="text-2xl font-black text-white">Settings</h1>

      {statusMsg ? (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-300">
          {statusMsg}
        </div>
      ) : null}

      <div className="rounded-2xl bg-st-surface border border-st-border p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Bell className="w-5 h-5 text-st-accent" />
            <div>
              <p className="text-sm font-bold text-white">Browser Notifications</p>
              <p className="text-xs text-st-muted">Receive alerts pushed from StreamTub Admin</p>
            </div>
          </div>
          <button
            onClick={requestNotifPermission}
            className="rounded-xl bg-st-elevated border border-st-border px-3.5 py-2 text-xs font-bold text-white hover:border-st-accent"
          >
            {notifPermission === "granted"
              ? "Enabled"
              : notifPermission === "denied"
                ? "Blocked in Browser"
                : notifPermission === "unsupported"
                  ? "Unsupported"
                  : "Enable"}
          </button>
        </div>
      </div>

      {config.apkUrl ? (
        <div className="rounded-2xl bg-st-surface border border-st-violet/50 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Download className="w-5 h-5 text-st-violet" />
            <div>
              <p className="text-sm font-bold text-white">
                Android App APK {config.latestVersionName || ""}
              </p>
              <p className="text-xs text-st-muted">
                {config.releaseNotes || "Install the native StreamTub Android app"}
              </p>
            </div>
          </div>
          <a
            href={config.apkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl bg-st-violet px-4 py-2 text-xs font-bold text-white"
          >
            Download
          </a>
        </div>
      ) : null}

      <div className="rounded-2xl bg-st-surface border border-st-border p-4 space-y-3">
        <p className="text-xs font-bold uppercase tracking-wider text-st-muted">Storage &amp; Session</p>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              clearWatchlist();
              setStatusMsg("Watchlist cleared.");
            }}
            className="rounded-xl bg-st-elevated border border-st-border px-3.5 py-2 text-xs font-semibold text-white"
          >
            Clear Watchlist
          </button>
          <button
            onClick={() => {
              clearRecentSearchesStorage();
              setStatusMsg("Recent searches cleared.");
            }}
            className="rounded-xl bg-st-elevated border border-st-border px-3.5 py-2 text-xs font-semibold text-white"
          >
            Clear Search History
          </button>
        </div>
        <p className="text-[11px] text-st-muted">Session UID: {uid || "connecting..."}</p>
      </div>

      <div className="rounded-2xl bg-st-surface border border-st-border p-4 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-st-muted">
          <Shield className="w-4 h-4" />
          Privacy &amp; Support
        </div>
        <div className="flex flex-wrap gap-3">
          {config.privacyPolicyUrl ? (
            <a
              href={config.privacyPolicyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:underline"
            >
              Privacy Policy <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : null}
          {config.contactUrl ? (
            <a
              href={config.contactUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:underline"
            >
              Contact / DMCA <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : null}
        </div>
      </div>

      <button
        onClick={async () => {
          await deleteMyData();
          setStatusMsg("Your Firebase telemetry & local session were deleted.");
        }}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-st-accent/50 bg-st-accent/10 py-3 text-xs font-bold text-st-accent hover:bg-st-accent/20"
      >
        <Trash2 className="w-4 h-4" />
        Delete My Account Data
      </button>
    </div>
  );
}
