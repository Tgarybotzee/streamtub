import React from "react";

export function StreamTubSvgLogo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      role="img"
      aria-label="StreamTub"
      className={className}
    >
      <rect width="120" height="120" rx="26" fill="#0E0B1A" />
      <g transform="translate(60 60) scale(0.8) translate(-60 -57)">
        <circle cx="60" cy="32" r="24" fill="#F5F3FF" />
        <polygon points="53,20 53,44 74,32" fill="#0E0B1A" />
        <path d="M12 58 H108 V66 C108 90 90 106 60 106 C30 106 12 90 12 66 Z" fill="#FF4D6D" />
        <rect x="8" y="54" width="104" height="8" rx="4" fill="#7C5CFF" />
        <path
          d="M24 80 q9 -8 18 0 t18 0 t18 0 t18 0"
          fill="none"
          stroke="#0E0B1A"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function StreamTubLoader({ label = "Loading StreamTub..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-4">
      <div className="relative flex items-center justify-center">
        <div
          className="absolute w-32 h-32 rounded-full opacity-50 blur-2xl animate-pulse"
          style={{
            background: "radial-gradient(circle, rgba(124,92,255,0.65), rgba(255,77,109,0.45), transparent)",
          }}
        />
        <div className="st-float relative rounded-2xl shadow-2xl">
          <StreamTubSvgLogo className="w-20 h-20 rounded-2xl" />
        </div>
      </div>
      <div className="flex items-center gap-2 mt-5">
        <span className="w-2 h-2 rounded-full bg-st-accent animate-bounce" style={{ animationDelay: "0ms" }} />
        <span className="w-2 h-2 rounded-full bg-st-violet animate-bounce" style={{ animationDelay: "150ms" }} />
        <span className="w-2 h-2 rounded-full bg-st-accent animate-bounce" style={{ animationDelay: "300ms" }} />
      </div>
      {label ? <p className="mt-3 text-xs font-medium text-st-muted">{label}</p> : null}
    </div>
  );
}
