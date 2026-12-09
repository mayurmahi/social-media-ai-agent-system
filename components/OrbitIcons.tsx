import React from "react";

export function GradientDefs() {
  return (
    <svg
      width="0"
      height="0"
      style={{ position: "absolute" }}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="igG" cx=".3" cy="1.07" r="1.5">
          <stop offset="0" stopColor="#fdf497" />
          <stop offset=".08" stopColor="#fdf497" />
          <stop offset=".45" stopColor="#fd5949" />
          <stop offset=".65" stopColor="#d6249f" />
          <stop offset=".95" stopColor="#285AEB" />
        </radialGradient>
        <linearGradient id="webG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#38bdf8" />
          <stop offset="1" stopColor="#6366f1" />
        </linearGradient>
        <linearGradient id="gVio" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c084fc" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
        <linearGradient id="gPink" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff85b3" />
          <stop offset="1" stopColor="#e11d48" />
        </linearGradient>
        <linearGradient id="gOrng" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fb923c" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id="gMint" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#34d399" />
          <stop offset="1" stopColor="#059669" />
        </linearGradient>
        <linearGradient id="gSky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#60a5fa" />
          <stop offset="1" stopColor="#2563eb" />
        </linearGradient>
        <linearGradient id="gGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fde047" />
          <stop offset="1" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function YouTubeBrandIcon() {
  return (
    <svg width="26" height="20" viewBox="0 0 28 20">
      <rect width="28" height="20" rx="5.5" fill="#FF0000" />
      <polygon points="11.5,5.5 11.5,14.5 19.5,10" fill="#FFFFFF" />
    </svg>
  );
}

export function InstagramBrandIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24">
      <rect width="24" height="24" rx="6.5" fill="url(#igG)" />
      <rect
        x="4.5"
        y="4.5"
        width="15"
        height="15"
        rx="4.2"
        fill="none"
        stroke="#fff"
        strokeWidth="1.8"
      />
      <circle
        cx="12"
        cy="12"
        r="3.6"
        fill="none"
        stroke="#fff"
        strokeWidth="1.8"
      />
      <circle cx="16.4" cy="7.6" r="1.1" fill="#fff" />
    </svg>
  );
}

export function LinkedInBrandIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24">
      <rect width="24" height="24" rx="5" fill="#0A66C2" />
      <circle cx="7.4" cy="7.3" r="1.45" fill="#fff" />
      <rect x="6.1" y="10" width="2.6" height="8" rx=".4" fill="#fff" />
      <path
        d="M11 10h2.5v1.15h.05c.35-.66 1.25-1.35 2.55-1.35 2.7 0 3.2 1.75 3.2 4.05V18h-2.6v-3.65c0-.88-.02-2-1.22-2-1.22 0-1.4.95-1.4 1.94V18H11v-8z"
        fill="#fff"
      />
    </svg>
  );
}

export function WebBrandIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" fill="url(#webG)" />
      <ellipse
        cx="12"
        cy="12"
        rx="4.5"
        ry="9.6"
        fill="none"
        stroke="#e0f2fe"
        strokeWidth="1.3"
      />
      <line
        x1="2.4"
        y1="9"
        x2="21.6"
        y2="9"
        stroke="#e0f2fe"
        strokeWidth="1.2"
      />
      <line
        x1="2.4"
        y1="15"
        x2="21.6"
        y2="15"
        stroke="#e0f2fe"
        strokeWidth="1.2"
      />
      <circle
        cx="17.5"
        cy="6.5"
        r="2.6"
        fill="#fbbf24"
        stroke="#150a2a"
        strokeWidth="1"
      />
    </svg>
  );
}

export function AgentIcon({
  index,
  size,
}: {
  index: number;
  size?: number;
}) {
  const props = size ? { width: size, height: size } : {};
  switch (index) {
    case 0:
      return (
        <svg viewBox="0 0 24 24" {...props}>
          <rect x="8.5" y="2" width="7" height="11.5" rx="3.5" fill="url(#gVio)" />
          <path
            d="M5.5 11.5a6.5 6.5 0 0 0 13 0"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            x1="12"
            y1="18"
            x2="12"
            y2="21.5"
            stroke="#fbbf24"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 1:
      return (
        <svg viewBox="0 0 24 24" {...props}>
          <path d="M15.5 3.5l5 5-10 10H5.5v-5l10-10z" fill="url(#gPink)" />
          <path d="M13.5 5.5l5 5" stroke="#fde047" strokeWidth="2" />
          <polygon points="5.5,13.5 10.5,18.5 4.5,19.5" fill="#fde047" />
        </svg>
      );
    case 2:
      return (
        <svg viewBox="0 0 24 24" {...props}>
          <rect x="2" y="5" width="15" height="14" rx="3" fill="url(#gOrng)" />
          <polygon points="17,10 22,7 22,17 17,14" fill="#fbbf24" />
          <polygon points="7.5,9 7.5,15 12.5,12" fill="#fff" />
        </svg>
      );
    case 3:
      return (
        <svg viewBox="0 0 24 24" {...props}>
          <circle cx="12" cy="12" r="9.5" fill="url(#gGold)" />
          <circle cx="12" cy="12" r="6.5" fill="#1b0e36" />
          <polyline
            points="12 8 12 12 15 13.8"
            fill="none"
            stroke="#fde047"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 4:
      return (
        <svg viewBox="0 0 24 24" {...props}>
          <polygon
            points="22 3 2 10.5 9.5 13.5 12.5 21 22 3"
            fill="url(#gMint)"
          />
          <polygon points="22 3 9.5 13.5 12.5 21" fill="#059669" />
          <circle cx="7" cy="17" r="2" fill="#fbbf24" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" {...props}>
          <path
            d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8l-4 3.5V6a2 2 0 0 1 2-2z"
            fill="url(#gSky)"
          />
          <circle cx="8.5" cy="11" r="1.3" fill="#fde047" />
          <circle cx="12" cy="11" r="1.3" fill="#ffffff" />
          <circle cx="15.5" cy="11" r="1.3" fill="#a7f3d0" />
        </svg>
      );
  }
}

export function YouItemIcon({ index }: { index: number }) {
  switch (index) {
    case 0:
      return (
        <svg width="16" height="16" viewBox="0 0 24 24">
          <rect x="8.5" y="2" width="7" height="11.5" rx="3.5" fill="url(#gVio)" />
          <path
            d="M5.5 11.5a6.5 6.5 0 0 0 13 0"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            x1="12"
            y1="18"
            x2="12"
            y2="21.5"
            stroke="#fbbf24"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            x1="8.5"
            y1="21.5"
            x2="15.5"
            y2="21.5"
            stroke="#fbbf24"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 1:
      return (
        <svg width="16" height="16" viewBox="0 0 24 24">
          <rect x="2.5" y="3.5" width="19" height="17" rx="4" fill="url(#gPink)" />
          <circle cx="8" cy="9" r="2" fill="#fde047" />
          <path
            d="M4 18.5l5.2-5.5 3.6 3.5 3.2-3 4 5H4z"
            fill="#fce7f3"
          />
        </svg>
      );
    case 2:
      return (
        <svg width="16" height="16" viewBox="0 0 24 24">
          <rect x="3" y="4.5" width="18" height="16.5" rx="3.5" fill="url(#gOrng)" />
          <path
            d="M3 8a3.5 3.5 0 0 1 3.5-3.5h11A3.5 3.5 0 0 1 21 8v1.5H3V8z"
            fill="#ef4444"
          />
          <rect x="7.5" y="2" width="2" height="4" rx="1" fill="#fff" />
          <rect x="14.5" y="2" width="2" height="4" rx="1" fill="#fff" />
          <path
            d="M8.5 15l2.2 2.2 4.8-4.6"
            fill="none"
            stroke="#fff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    default:
      return (
        <svg width="16" height="16" viewBox="0 0 24 24">
          <path
            d="M12 2.2l8 3.2v5.8c0 5.3-3.4 9.2-8 10.8-4.6-1.6-8-5.5-8-10.8V5.4l8-3.2z"
            fill="url(#gMint)"
          />
          <path
            d="M8.5 12.2l2.4 2.4 4.8-4.8"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

export function DepartmentIcon({ index }: { index: number }) {
  switch (index) {
    case 0:
      return (
        <svg width="15" height="15" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="3" fill="#fbbf24" />
          <path
            d="M17.5 6.5a7.8 7.8 0 0 1 0 11M6.5 17.5a7.8 7.8 0 0 1 0-11"
            fill="none"
            stroke="#a78bfa"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M20.2 3.8a11.5 11.5 0 0 1 0 16.4M3.8 20.2a11.5 11.5 0 0 1 0-16.4"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 1:
      return <AgentIcon index={1} size={15} />;
    case 2:
      return (
        <svg width="15" height="15" viewBox="0 0 24 24">
          <path
            d="M12 2.5C6.8 2.5 2.5 6.5 2.5 11.5c0 4.8 4 8.5 8.8 8.5.9 0 1.5-.6 1.5-1.4 0-.4-.2-.8-.4-1.1-.2-.3-.3-.6-.3-1 0-.9.7-1.6 1.6-1.6H16c3 0 5.5-2.3 5.5-5.3C21.5 5.4 17.2 2.5 12 2.5z"
            fill="url(#gOrng)"
          />
          <circle cx="7.5" cy="10.5" r="1.4" fill="#ff3b6b" />
          <circle cx="10.5" cy="6.8" r="1.4" fill="#fde047" />
          <circle cx="15" cy="6.8" r="1.4" fill="#34d399" />
          <circle cx="17.2" cy="10.5" r="1.4" fill="#60a5fa" />
        </svg>
      );
    case 3:
      return <AgentIcon index={2} size={15} />;
    case 4:
      return <AgentIcon index={3} size={15} />;
    case 5:
      return <AgentIcon index={4} size={15} />;
    case 6:
      return <AgentIcon index={5} size={15} />;
    default:
      return (
        <svg width="15" height="15" viewBox="0 0 24 24">
          <rect x="3" y="13" width="4.2" height="7.5" rx="1.2" fill="#60a5fa" />
          <rect x="9.8" y="8" width="4.2" height="12.5" rx="1.2" fill="#ff6b9d" />
          <rect x="16.6" y="4" width="4.2" height="16.5" rx="1.2" fill="#34d399" />
        </svg>
      );
  }
}
