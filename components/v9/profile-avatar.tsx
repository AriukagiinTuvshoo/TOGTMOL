"use client";

const AVATAR_STYLES: Record<
  string,
  { bg: string; ring: string; glow: string }
> = {
  "🦊": {
    bg: "linear-gradient(135deg, #f97316 0%, #fbbf24 100%)",
    ring: "rgba(251, 191, 36, 0.55)",
    glow: "rgba(249, 115, 22, 0.35)",
  },
  "🐱": {
    bg: "linear-gradient(135deg, #a855f7 0%, #f472b6 100%)",
    ring: "rgba(244, 114, 182, 0.55)",
    glow: "rgba(168, 85, 247, 0.35)",
  },
  "🐻": {
    bg: "linear-gradient(135deg, #b45309 0%, #f59e0b 100%)",
    ring: "rgba(245, 158, 11, 0.5)",
    glow: "rgba(180, 83, 9, 0.35)",
  },
  "🐰": {
    bg: "linear-gradient(135deg, #ec4899 0%, #fbcfe8 100%)",
    ring: "rgba(251, 207, 232, 0.6)",
    glow: "rgba(236, 72, 153, 0.3)",
  },
  "🐼": {
    bg: "linear-gradient(135deg, #334155 0%, #94a3b8 100%)",
    ring: "rgba(226, 232, 240, 0.5)",
    glow: "rgba(148, 163, 184, 0.3)",
  },
  "🐨": {
    bg: "linear-gradient(135deg, #0ea5e9 0%, #94a3b8 100%)",
    ring: "rgba(125, 211, 252, 0.55)",
    glow: "rgba(14, 165, 233, 0.3)",
  },
  "🦉": {
    bg: "linear-gradient(135deg, #4338ca 0%, #818cf8 100%)",
    ring: "rgba(165, 180, 252, 0.55)",
    glow: "rgba(99, 102, 241, 0.38)",
  },
  "🐧": {
    bg: "linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)",
    ring: "rgba(56, 189, 248, 0.55)",
    glow: "rgba(2, 132, 199, 0.35)",
  },
  "🦋": {
    bg: "linear-gradient(135deg, #6366f1 0%, #22d3ee 100%)",
    ring: "rgba(103, 232, 249, 0.55)",
    glow: "rgba(99, 102, 241, 0.35)",
  },
  "🌸": {
    bg: "linear-gradient(135deg, #f43f5e 0%, #f9a8d4 100%)",
    ring: "rgba(251, 113, 133, 0.55)",
    glow: "rgba(244, 63, 94, 0.35)",
  },
  "🧋": {
    bg: "linear-gradient(135deg, #d97706 0%, #fde68a 100%)",
    ring: "rgba(253, 230, 138, 0.55)",
    glow: "rgba(217, 119, 6, 0.32)",
  },
  "🎧": {
    bg: "linear-gradient(135deg, #7c3aed 0%, #38bdf8 100%)",
    ring: "rgba(167, 139, 250, 0.55)",
    glow: "rgba(124, 58, 237, 0.38)",
  },
  "✨": {
    bg: "linear-gradient(135deg, #eab308 0%, #a855f7 100%)",
    ring: "rgba(250, 204, 21, 0.55)",
    glow: "rgba(234, 179, 8, 0.35)",
  },
  "🚀": {
    bg: "linear-gradient(135deg, #2563eb 0%, #06b6d4 100%)",
    ring: "rgba(56, 189, 248, 0.6)",
    glow: "rgba(37, 99, 235, 0.38)",
  },
};

const DEFAULT_STYLE = {
  bg: "linear-gradient(135deg, #6366f1 0%, #a855f7 100%)",
  ring: "rgba(167, 139, 250, 0.55)",
  glow: "rgba(99, 102, 241, 0.35)",
};

export function ProfileAvatarBadge({
  avatar,
  size = "md",
  className = "",
}: {
  avatar: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const style = AVATAR_STYLES[avatar] ?? DEFAULT_STYLE;
  const dims =
    size === "sm"
      ? "h-6 w-6 text-sm rounded-lg"
      : size === "lg"
        ? "h-12 w-12 text-2xl rounded-2xl"
        : "h-9 w-9 text-lg rounded-xl";

  return (
    <span
      className={`relative inline-grid shrink-0 place-items-center select-none overflow-hidden ${dims} ${className}`}
      style={{
        background: style.bg,
        boxShadow: `0 0 0 1.5px ${style.ring}, 0 6px 16px -4px ${style.glow}, inset 0 1px 1px rgba(255,255,255,0.45)`,
      }}
      aria-hidden="true"
    >
      <span
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2"
        style={{
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.34) 0%, transparent 100%)",
        }}
      />
      <span className="relative leading-none drop-shadow-sm">{avatar}</span>
    </span>
  );
}
