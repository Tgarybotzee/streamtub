"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Bookmark,
  Compass,
  Download,
  Eye,
  EyeOff,
  ExternalLink,
  HelpCircle,
  Home,
  KeyRound,
  Lock,
  Search,
  Settings,
  ShieldAlert,
  Wrench,
  X,
} from "lucide-react";
import { normalizeDeepLinkToPath } from "@/lib/storage";
import { useStreamTub } from "./StreamTubProvider";
import { StreamTubSvgLogo } from "./StreamTubLogo";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    config,
    popup,
    isBlocked,
    activeAlert,
    dismissAlert,
    showPopupModal,
    isPopupLocked,
    unlockPopupPassword,
    dismissPopupModal,
    notifPermission,
    requestNotifPermission,
    deleteMyData,
  } = useStreamTub();

  const [passwordInput, setPasswordInput] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [passError, setPassError] = useState("");

  if (isBlocked) {
    return (
      <div className="min-h-screen bg-st-bg flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl bg-st-surface border border-st-accent/50 p-7 text-center shadow-2xl">
          <div className="mx-auto mb-4 w-14 h-14 rounded-2xl bg-st-accent/20 flex items-center justify-center text-st-accent">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-extrabold text-white">Access Suspended</h1>
          <p className="mt-2 text-sm text-st-muted">
            Your device/session has been restricted by the StreamTub Administrator.
          </p>
          <button
            onClick={() => deleteMyData().then(() => window.location.reload())}
            className="mt-5 w-full rounded-xl border border-st-border py-2.5 text-xs font-semibold text-st-muted hover:text-white"
          >
            Clear Local Session &amp; Delete Data
          </button>
        </div>
      </div>
    );
  }

  if (config.maintenanceMode) {
    return (
      <div className="min-h-screen bg-st-bg flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl bg-st-surface border border-amber-400/40 p-7 text-center shadow-2xl">
          <div className="mx-auto mb-4 w-14 h-14 rounded-2xl bg-amber-400/15 flex items-center justify-center text-amber-400">
            <Wrench className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-extrabold text-white">Maintenance in Progress</h1>
          <p className="mt-2 text-sm text-st-muted">
            {config.maintenanceMessage || "StreamTub is upgrading servers. Please check back shortly."}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-5 rounded-xl bg-st-accent px-5 py-2.5 text-sm font-bold text-white"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const navItems = [
    { href: "/", label: "Home", icon: Home },
    { href: "/browse", label: "Browse", icon: Compass },
    { href: "/search", label: "Search", icon: Search },
    { href: "/watchlist", label: "Watchlist", icon: Bookmark },
  ];

  return (
    <div className="min-h-screen bg-st-bg text-st-text pb-20 md:pb-8">
      {/* Top Navbar */}
      <header
        className="sticky top-0 z-40 border-b border-st-border/70 backdrop-blur-md"
        style={{ background: "linear-gradient(180deg, rgba(21,17,38,0.96) 0%, rgba(14,11,26,0.9) 100%)" }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 gap-3">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2.5 shrink-0">
              <StreamTubSvgLogo className="w-8 h-8 rounded-[9px]" />
              <div className="flex items-center gap-1">
                <span className="text-base sm:text-lg font-black tracking-wide text-white">STREAM</span>
                <span className="rounded-md bg-st-accent/20 border border-st-accent/50 px-1.5 py-0.5 text-[11px] font-extrabold text-st-accent">
                  TUB
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                      active
                        ? "bg-st-accent/15 text-white border border-st-accent/40"
                        : "text-st-muted hover:text-white hover:bg-st-elevated"
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? "text-st-accent" : ""}`} />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {config.updateEnabled && config.apkUrl ? (
              <a
                href={config.apkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-st-violet/20 border border-st-violet/50 px-3 py-1.5 text-xs font-bold text-white hover:bg-st-violet/30"
              >
                <Download className="w-3.5 h-3.5 text-st-violet" />
                Android APK {config.latestVersionName || ""}
              </a>
            ) : null}

            {notifPermission === "default" ? (
              <button
                onClick={requestNotifPermission}
                title="Enable Alerts"
                className="inline-flex items-center gap-1.5 rounded-full bg-st-elevated border border-st-border px-3 py-1.5 text-xs font-semibold text-amber-300 hover:border-amber-400/60"
              >
                <Bell className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Allow Alerts</span>
              </button>
            ) : null}

            <Link
              href="/search"
              className="inline-flex items-center gap-1.5 rounded-full bg-st-elevated border border-st-border px-3 py-1.5 text-xs font-medium text-st-text hover:border-st-accent/50"
            >
              <Search className="w-3.5 h-3.5 text-st-muted" />
              <span>Search</span>
            </Link>

            <Link
              href="/settings"
              aria-label="Settings"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-st-elevated border border-st-border text-st-text hover:border-st-accent/50"
            >
              <Settings className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Live Push Alert Banner */}
      {activeAlert && (
        <div className="fixed top-16 right-4 left-4 md:left-auto md:w-[390px] z-50 animate-in fade-in slide-in-from-top-3">
          <div className="flex items-start gap-3 rounded-2xl bg-[#181529]/95 backdrop-blur-md border border-st-accent p-3.5 shadow-2xl">
            <div className="mt-0.5 rounded-xl bg-st-accent/20 p-2 text-st-accent shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <button
              onClick={() => {
                const target = normalizeDeepLinkToPath(activeAlert.deepLink);
                dismissAlert();
                if (target.startsWith("http")) window.open(target, "_blank");
                else router.push(target);
              }}
              className="flex-1 text-left"
            >
              <p className="text-sm font-bold text-white line-clamp-1">{activeAlert.title || "StreamTub Alert"}</p>
              {activeAlert.body ? (
                <p className="mt-0.5 text-xs text-st-muted line-clamp-2">{activeAlert.body}</p>
              ) : null}
            </button>
            <button onClick={dismissAlert} className="text-st-muted hover:text-white p-1">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto max-w-7xl">{children}</main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-st-border bg-[#0E0B1A]/95 backdrop-blur-md">
        <div className="grid grid-cols-4 py-1.5">
          {navItems.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-col items-center justify-center gap-0.5 py-1"
              >
                <div
                  className={`rounded-full px-3.5 py-1 transition ${
                    active ? "bg-st-accent/20 text-st-accent scale-110" : "text-st-muted"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span className={`text-[10.5px] ${active ? "font-bold text-white" : "font-medium text-st-muted"}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Admin Popup & 24-Hour Password Unlock Modal */}
      {showPopupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div
            className="w-full max-w-md rounded-3xl border border-st-accent/60 p-6 shadow-2xl"
            style={{ background: "linear-gradient(180deg, #1F1936 0%, #0E0B1A 100%)" }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-st-accent to-st-violet text-white">
                  {isPopupLocked ? <Lock className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-white">
                    {popup.title || (isPopupLocked ? "Access Locked" : "Important Notice")}
                  </h2>
                  {isPopupLocked ? (
                    <p className="text-xs font-semibold text-amber-400">
                      Key valid for {popup.validityHours} hours
                    </p>
                  ) : null}
                </div>
              </div>

              {!isPopupLocked && popup.dismissible ? (
                <button onClick={dismissPopupModal} className="text-st-muted hover:text-white p-1">
                  <X className="w-5 h-5" />
                </button>
              ) : null}
            </div>

            {popup.message ? (
              <p className="mt-3 text-sm text-st-text/90 whitespace-pre-line leading-relaxed">{popup.message}</p>
            ) : null}

            {popup.actionUrl ? (
              <a
                href={popup.actionUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/40 bg-cyan-400/10 py-2.5 text-sm font-bold text-cyan-300 hover:bg-cyan-400/20"
              >
                <ExternalLink className="w-4 h-4" />
                {popup.actionButtonText || "Open Link"}
              </a>
            ) : null}

            {isPopupLocked ? (
              <div className="mt-4 rounded-2xl bg-st-bg/80 border border-st-border p-4 space-y-3">
                <div className="relative">
                  <input
                    type={showPass ? "text" : "password"}
                    value={passwordInput}
                    onChange={(e) => {
                      setPasswordInput(e.target.value);
                      setPassError("");
                    }}
                    placeholder="Paste 24h unlock password..."
                    className="w-full rounded-xl bg-st-surface border border-st-border px-3.5 py-2.5 pr-10 text-sm text-white outline-none focus:border-st-accent"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-2.5 text-st-muted hover:text-white"
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {passError ? <p className="text-xs font-medium text-st-accent">{passError}</p> : null}

                <button
                  onClick={() => {
                    if (passwordInput.trim() === popup.password.trim()) {
                      setPassError("");
                      unlockPopupPassword();
                    } else {
                      setPassError(`Incorrect password. Click '${popup.unlockButtonText}' below to get today's key.`);
                    }
                  }}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-st-accent py-2.5 text-sm font-bold text-white hover:opacity-95"
                >
                  <KeyRound className="w-4 h-4" />
                  Verify &amp; Unlock
                </button>

                {popup.unlockUrl ? (
                  <a
                    href={popup.unlockUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-400/50 py-2 text-xs font-bold text-amber-300 hover:bg-amber-400/10"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    {popup.unlockButtonText || "Unlock Password"}
                  </a>
                ) : null}

                {popup.howToOpenUrl ? (
                  <a
                    href={popup.howToOpenUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-1.5 py-1 text-xs font-semibold text-cyan-300 hover:underline"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    {popup.howToButtonText || "How to Open Link"}
                  </a>
                ) : null}
              </div>
            ) : popup.dismissible ? (
              <button
                onClick={dismissPopupModal}
                className="mt-4 w-full py-2 text-xs font-semibold text-st-muted hover:text-white"
              >
                Dismiss
              </button>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
