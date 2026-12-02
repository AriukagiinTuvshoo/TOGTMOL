"use client";

import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/components/i18n/language-provider";
import { BONDOOK_QUOTES, getBondookQuotes } from "@/lib/v9/focus";
import { triggerEmojiBurst } from "./emoji-burst";

const HEARTS_KEY = "togtmol:bondook:hearts";
const heartListeners = new Set<() => void>();
function subscribeHearts(cb: () => void) {
  heartListeners.add(cb);
  return () => {
    heartListeners.delete(cb);
  };
}
function getHeartsSnapshot(): number {
  if (typeof window === "undefined") return 3;
  try {
    const saved = Number(window.localStorage.getItem(HEARTS_KEY));
    return Number.isFinite(saved) && saved > 0 ? saved : 3;
  } catch {
    return 3;
  }
}
function incrementHearts() {
  const next = getHeartsSnapshot() + 1;
  try {
    window.localStorage.setItem(HEARTS_KEY, String(next));
  } catch {
    /* ignore */
  }
  heartListeners.forEach((fn) => fn());
}

export type BondookMood =
  "happy" | "focus" | "sleep" | "party" | "think" | "love";

const MOOD_PALETTE: Record<
  BondookMood,
  {
    furLight: string;
    furMid: string;
    furDark: string;
    aura: string;
    scarf: string;
    scarfDark: string;
    blush: boolean;
  }
> = {
  happy: {
    furLight: "#e0d7ff",
    furMid: "#c4b5fd",
    furDark: "#7c3aed",
    aura: "rgba(167, 139, 250, 0.34)",
    scarf: "#34d399",
    scarfDark: "#059669",
    blush: true,
  },
  focus: {
    furLight: "#ddd6fe",
    furMid: "#a78bfa",
    furDark: "#5b21b6",
    aura: "rgba(99, 102, 241, 0.36)",
    scarf: "#38bdf8",
    scarfDark: "#0284c7",
    blush: false,
  },
  sleep: {
    furLight: "#c4b5e0",
    furMid: "#8b7fb8",
    furDark: "#4c4270",
    aura: "rgba(99, 102, 241, 0.22)",
    scarf: "#818cf8",
    scarfDark: "#4338ca",
    blush: true,
  },
  party: {
    furLight: "#fef08a",
    furMid: "#fbbf24",
    furDark: "#b45309",
    aura: "rgba(251, 191, 36, 0.38)",
    scarf: "#f43f5e",
    scarfDark: "#be123c",
    blush: true,
  },
  think: {
    furLight: "#e0f2fe",
    furMid: "#93c5fd",
    furDark: "#2563eb",
    aura: "rgba(56, 189, 248, 0.32)",
    scarf: "#a78bfa",
    scarfDark: "#6d28d9",
    blush: false,
  },
  love: {
    furLight: "#fce7f3",
    furMid: "#f9a8d4",
    furDark: "#db2777",
    aura: "rgba(244, 114, 182, 0.38)",
    scarf: "#fb7185",
    scarfDark: "#e11d48",
    blush: true,
  },
};

export function BondookAvatar({
  mood,
  size = 84,
  animate = true,
}: {
  mood: BondookMood;
  size?: number;
  animate?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    if (mood === "sleep") return;
    let blinkTimeout: ReturnType<typeof setTimeout> | null = null;
    const t = setInterval(() => {
      setBlink(true);
      blinkTimeout = setTimeout(() => setBlink(false), 140);
    }, 3400);
    return () => {
      clearInterval(t);
      if (blinkTimeout) clearTimeout(blinkTimeout);
    };
  }, [mood]);

  const p = MOOD_PALETTE[mood];

  return (
    <div
      className={`relative shrink-0 select-none ${animate ? "anim-floaty" : ""}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {/* Soft mood-reactive studio halo */}
      <div
        className="pointer-events-none absolute inset-1 rounded-full blur-md transition-colors duration-500"
        style={{ background: p.aura }}
      />
      <svg
        viewBox="0 0 110 110"
        width={size}
        height={size}
        className="relative drop-shadow-[0_6px_14px_rgba(15,12,41,0.45)]"
      >
        <defs>
          <radialGradient id={`fur-${uid}`} cx="38%" cy="30%" r="72%">
            <stop offset="0%" stopColor={p.furLight} />
            <stop offset="60%" stopColor={p.furMid} />
            <stop offset="100%" stopColor={p.furDark} />
          </radialGradient>
          <linearGradient id={`ear-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#fda4af" />
            <stop offset="100%" stopColor="#f472b6" stopOpacity="0.65" />
          </linearGradient>
          <linearGradient
            id={`scarf-${uid}`}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor={p.scarf} />
            <stop offset="100%" stopColor={p.scarfDark} />
          </linearGradient>
        </defs>

        {/* Ground soft shadow */}
        <ellipse cx="55" cy="99" rx="30" ry="5" fill="rgba(0,0,0,0.28)" />

        {/* Expressive animated tail */}
        <path
          d="M84 77 Q103 72 99 54 Q96 44 89 47 Q84 50 88 57 Q92 66 80 68"
          fill={p.furDark}
          stroke={p.furDark}
          strokeWidth="1.5"
          strokeLinejoin="round"
        >
          {animate && (
            <animateTransform
              attributeName="transform"
              type="rotate"
              values="0 84 72; 9 84 72; 0 84 72"
              dur="2.8s"
              repeatCount="indefinite"
            />
          )}
        </path>

        {/* Left & Right Plush Ears */}
        <path
          d="M24 41 Q19 14 25 12 Q38 14 48 30 Z"
          fill={`url(#fur-${uid})`}
          stroke={p.furDark}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M86 41 Q91 14 85 12 Q72 14 62 30 Z"
          fill={`url(#fur-${uid})`}
          stroke={p.furDark}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M27 35 Q25 21 29 20 Q36 22 42 31 Z"
          fill={`url(#ear-${uid})`}
        />
        <path
          d="M83 35 Q85 21 81 20 Q74 22 68 31 Z"
          fill={`url(#ear-${uid})`}
        />

        {/* Main Plush Head/Body */}
        <ellipse
          cx="55"
          cy="64"
          rx="36"
          ry="31"
          fill={`url(#fur-${uid})`}
          stroke={p.furDark}
          strokeWidth="2.2"
        />

        {/* Soft specular top shine */}
        <ellipse
          cx="43"
          cy="43"
          rx="14"
          ry="6"
          fill="#ffffff"
          opacity="0.22"
          transform="rotate(-14 43 43)"
        />

        {/* Forehead tabby tufts */}
        <path
          d="M44 37 q1.5 6 0 10 M55 35 q1.5 7 0 11 M66 37 q-1.5 6 0 10"
          stroke={p.furDark}
          strokeWidth="2.8"
          strokeLinecap="round"
          fill="none"
          opacity="0.48"
        />

        {/* Cream muzzle & belly */}
        <ellipse
          cx="55"
          cy="76"
          rx="22"
          ry="15"
          fill="#ffffff"
          opacity="0.45"
        />

        {/* Cozy Scarf & Star Charm */}
        <path
          d="M27 83 Q55 94 83 83 Q84 89 79 92 Q55 100 31 92 Q26 89 27 83 Z"
          fill={`url(#scarf-${uid})`}
          stroke={p.scarfDark}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle
          cx="55"
          cy="92"
          r="5"
          fill="#fde047"
          stroke="#ca8a04"
          strokeWidth="1.2"
        />
        <circle cx="53.6" cy="90.6" r="1.4" fill="#ffffff" opacity="0.85" />

        {/* Cute Paws */}
        <ellipse
          cx="35"
          cy="93"
          rx="9"
          ry="6"
          fill={`url(#fur-${uid})`}
          stroke={p.furDark}
          strokeWidth="2"
        />
        <ellipse
          cx="75"
          cy="93"
          rx="9"
          ry="6"
          fill={`url(#fur-${uid})`}
          stroke={p.furDark}
          strokeWidth="2"
        />
        <circle cx="35" cy="93.5" r="2.2" fill="#fda4af" opacity="0.8" />
        <circle cx="75" cy="93.5" r="2.2" fill="#fda4af" opacity="0.8" />

        {/* Expressive Eyes */}
        {mood === "sleep" || blink ? (
          <g stroke="#2e2654" strokeWidth="3" strokeLinecap="round" fill="none">
            <path d="M34 61 Q40 65 46 61" />
            <path d="M64 61 Q70 65 76 61" />
          </g>
        ) : mood === "happy" || mood === "love" ? (
          <g
            stroke="#2e2654"
            strokeWidth="3.4"
            strokeLinecap="round"
            fill="none"
          >
            <path d="M33 62 Q40 53 47 62" />
            <path d="M63 62 Q70 53 77 62" />
          </g>
        ) : (
          <g>
            <ellipse cx="40" cy="60" rx="6" ry="7.2" fill="#231c42" />
            <ellipse cx="70" cy="60" rx="6" ry="7.2" fill="#231c42" />
            {/* Dual studio catchlights */}
            <circle cx="42.2" cy="57" r="2.3" fill="#ffffff" />
            <circle cx="72.2" cy="57" r="2.3" fill="#ffffff" />
            <circle cx="38" cy="63" r="1.1" fill="#c4b5fd" opacity="0.8" />
            <circle cx="68" cy="63" r="1.1" fill="#c4b5fd" opacity="0.8" />
            {mood === "focus" && (
              <g stroke="#2e2654" strokeWidth="2.8" strokeLinecap="round">
                <line x1="32" y1="49" x2="47" y2="52" />
                <line x1="78" y1="49" x2="63" y2="52" />
              </g>
            )}
          </g>
        )}

        {/* Rosy Cheeks */}
        {p.blush && (
          <g fill="#f472b6" opacity="0.52">
            <ellipse cx="29" cy="69" rx="6.5" ry="3.8" />
            <ellipse cx="81" cy="69" rx="6.5" ry="3.8" />
          </g>
        )}

        {/* Nose + Vector Mouth */}
        <path d="M52.5 66 Q55 64.5 57.5 66 L55 68.8 Z" fill="#f472b6" />
        {mood === "party" ? (
          <path
            d="M49 71 Q55 79 61 71 Z"
            fill="#fb7185"
            stroke="#2e2654"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        ) : mood === "focus" ? (
          <path
            d="M50 73 L60 73"
            stroke="#2e2654"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        ) : mood === "think" ? (
          <path
            d="M50 73 Q53 71 55 73 Q57 75 60 73"
            stroke="#2e2654"
            strokeWidth="2.1"
            strokeLinecap="round"
            fill="none"
          />
        ) : mood === "sleep" ? (
          <circle
            cx="55"
            cy="73.5"
            r="2.4"
            fill="#f472b6"
            opacity="0.7"
            stroke="#2e2654"
            strokeWidth="1.5"
          />
        ) : (
          <path
            d="M48.5 71 Q51.7 75 55 71.5 Q58.3 75 61.5 71"
            stroke="#2e2654"
            strokeWidth="2.1"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {/* Delicate Whiskers */}
        <g
          stroke="#ffffff"
          strokeWidth="1.4"
          opacity="0.65"
          strokeLinecap="round"
        >
          <line x1="16" y1="66" x2="28" y2="68" />
          <line x1="16" y1="73" x2="28" y2="71" />
          <line x1="94" y1="66" x2="82" y2="68" />
          <line x1="94" y1="73" x2="82" y2="71" />
        </g>

        {/* Mood Accessories */}
        {mood === "party" && (
          <g>
            <path
              d="M55 4 L43 32 L67 32 Z"
              fill="#f472b6"
              stroke="#be185d"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <circle cx="55" cy="4" r="4.2" fill="#fef08a" />
            <circle cx="51" cy="21" r="2.3" fill="#fde047" />
            <circle cx="59" cy="25" r="2.3" fill="#67e8f9" />
          </g>
        )}
        {mood === "sleep" && (
          <g fill="#ddd6fe" fontWeight="bold">
            <text x="84" y="25" fontSize="11">
              z
            </text>
            <text x="92" y="15" fontSize="15">
              z
            </text>
            <text x="76" y="35" fontSize="9">
              z
            </text>
          </g>
        )}
        {mood === "think" && (
          <g fill="#e0f2fe" opacity="0.92">
            <circle cx="86" cy="36" r="2.6" />
            <circle cx="92" cy="28" r="4" />
            <circle cx="82" cy="43" r="1.8" />
          </g>
        )}
        {mood === "love" && (
          <path
            d="M89 24 C89 20 84 20 84 24 C84 28 89 31 89 31 C89 31 94 28 94 24 C94 20 89 20 89 24 Z"
            fill="#fb7185"
          />
        )}
      </svg>
    </div>
  );
}

export function BondookCard({
  mood,
  message,
  lastReflection,
  level,
  compact = false,
  onMood,
  onOpenChat,
}: {
  mood: BondookMood;
  message?: string;
  lastReflection?: string | null;
  level?: number;
  compact?: boolean;
  onMood?: (m: BondookMood) => void;
  onOpenChat?: () => void;
}) {
  const { language, tx } = useI18n();
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [careMsg, setCareMsg] = useState<string | null>(null);
  const hearts = useSyncExternalStore(
    subscribeHearts,
    getHeartsSnapshot,
    () => 3,
  );

  useEffect(() => {
    const t = setInterval(() => {
      setQuoteIdx((i) => (i + 1) % BONDOOK_QUOTES.length);
    }, 12000);
    return () => clearInterval(t);
  }, []);

  const quotes = getBondookQuotes(language);

  const giveCare = (
    nextMood: BondookMood,
    reaction: string,
    emojis: string[],
  ) => {
    onMood?.(nextMood);
    setCareMsg(reaction);
    triggerEmojiBurst(emojis);
    incrementHearts();
    window.setTimeout(() => setCareMsg(null), 5500);
  };

  const moods: BondookMood[] = [
    "happy",
    "focus",
    "sleep",
    "party",
    "think",
    "love",
  ];
  const moodLabels: Record<BondookMood, string> = {
    happy: "😊",
    focus: "🎯",
    sleep: "😴",
    party: "🎉",
    think: "🤔",
    love: "💜",
  };

  return (
    <div className={`glass rounded-3xl p-4 ${compact ? "" : "md:p-5"}`}>
      <div className="flex items-start gap-3.5">
        <BondookAvatar mood={mood} size={compact ? 68 : 86} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display text-sm font-bold tracking-wide text-white">
              {tx("БОНДООК", "BONDOOK")}
            </span>
            <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300">
              {tx("● хамт байна", "● here with you")}
            </span>
            {typeof level === "number" && (
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-bold text-white/80">
                Lv. {level}
              </span>
            )}
            <span
              className="rounded-full bg-pink-500/20 px-2.5 py-0.5 text-xs font-bold text-pink-200"
              title={tx("Бондоокийн дотносол", "Bondook friendship")}
            >
              💖 {hearts}
            </span>
          </div>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-white/90">
            {careMsg ??
              message ??
              quotes[quoteIdx % quotes.length] ??
              BONDOOK_QUOTES[0]}
          </p>
          {!compact && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  giveCare(
                    "love",
                    tx(
                      "Хэ-хэ, толгой илэхээр ямар дулаахан гоё юм бэ~ 🥰🐾 Хамтдаа хичээе!",
                      "Hehe, head pats feel so warm~ 🥰🐾 Let's study steadily together!",
                    ),
                    ["💕", "🥰", "🐾", "✨"],
                  )
                }
                className="min-h-[38px] rounded-xl bg-pink-500/15 px-3 py-1.5 text-xs font-semibold text-pink-100 ring-1 ring-pink-400/25 transition hover:scale-105 hover:bg-pink-500/25 active:scale-95"
              >
                {tx("👋 Илэх", "👋 Pet")}
              </button>
              <button
                type="button"
                onClick={() =>
                  giveCare(
                    "happy",
                    tx(
                      "Ам-ам! 🍪 Халуун жигнэмэг хамгийн амттай нь! Эрч хүч дүүрлээ ✨",
                      "Nom-nom! 🍪 Warm cookies are the best! Energy recharged ✨",
                    ),
                    ["🍪", "😋", "💛", "✨"],
                  )
                }
                className="min-h-[38px] rounded-xl bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-100 ring-1 ring-amber-400/25 transition hover:scale-105 hover:bg-amber-500/25 active:scale-95"
              >
                {tx("🍪 Жигнэмэг", "🍪 Cookie")}
              </button>
              <button
                type="button"
                onClick={() =>
                  giveCare(
                    "party",
                    tx(
                      "Ммм~ сүүтэй цай! 🧋🎉 Одоо хоёулаа ямар ч хичээлийг дийлнэ ээ!",
                      "Mmm~ warm milk tea! 🧋🎉 We can conquer any chapter now!",
                    ),
                    ["🧋", "🌸", "🎉", "💜"],
                  )
                }
                className="min-h-[38px] rounded-xl bg-purple-500/15 px-3 py-1.5 text-xs font-semibold text-purple-100 ring-1 ring-purple-400/25 transition hover:scale-105 hover:bg-purple-500/25 active:scale-95"
              >
                {tx("🧋 Цай өгөх", "🧋 Tea")}
              </button>
            </div>
          )}
          {lastReflection && (
            <div className="mt-2.5 rounded-2xl bg-white/[.05] px-3 py-2 ring-1 ring-white/10">
              <div className="text-xs font-bold uppercase tracking-wider text-white/55">
                {tx("Сүүлчийн тэмдэглэл", "Latest reflection")}
              </div>
              <p className="mt-0.5 text-xs text-white/85">{lastReflection}</p>
            </div>
          )}
          {!compact && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {moods.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onMood?.(m)}
                    title={tx(`Бондоокийн төлөв: ${m}`, `Bondook mood: ${m}`)}
                    className={`min-h-[38px] min-w-[38px] rounded-xl px-2 py-1 text-base transition-all hover:scale-110 ${
                      mood === m
                        ? "bg-white/20 ring-1 ring-white/35"
                        : "bg-white/5 hover:bg-white/10"
                    }`}
                  >
                    {moodLabels[m]}
                  </button>
                ))}
              </div>
              {onOpenChat && (
                <button
                  type="button"
                  onClick={onOpenChat}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-white/8 px-3 py-1.5 text-xs font-bold text-white/85 ring-1 ring-white/12 transition hover:bg-white/15 hover:text-white"
                >
                  {tx("Бондооктой ярилцах", "Chat with Bondook")}{" "}
                  <ArrowRight size={13} />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
