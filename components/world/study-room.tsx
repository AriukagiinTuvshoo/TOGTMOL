"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Flame,
  Sparkles,
  Zap,
  Settings2,
  Maximize2,
  LayoutGrid,
  ChevronDown,
} from "lucide-react";
import { useStudy, useClock } from "@/hooks/use-study";
import { useI18n } from "@/components/i18n/language-provider";
import { companionProgress, companionState } from "@/lib/world/progress";
import { clock, currentStreak, formatTime } from "@/lib/calculations/dates";
import { RoomScene } from "./room-scene";
import { StudyTimer } from "@/components/timer/study-timer";
import { ModuleBoundary } from "@/components/ui/module-boundary";
import { DailyKnowledge } from "@/components/dashboard/daily-knowledge";
import { DailyPlan } from "@/components/dashboard/daily-plan";
import { knowledgeIndex } from "@/lib/knowledge/index";
import { Progress } from "@/components/ui/common";
import { Icon } from "@/components/ui/icon";
import { resolveV9RoomId, roomById, roomLocalized } from "@/lib/v9/rooms";
import { BONDOOK_TIPS, fmtDuration, getBondookTips } from "@/lib/v9/focus";
import { PRESETS, engine, presetLocalized } from "@/lib/v9/audio-engine";
import { TimerSystem } from "@/components/v9/timer-system";
import { AudioMixer, useSoundEngine } from "@/components/v9/audio-mixer";
import { Breathing } from "@/components/v9/breathing";
import { BondookCard, type BondookMood } from "@/components/v9/bondook-widget";
import { CoFocusWidget } from "@/components/v9/cofocus-widget";
import { ExamCountdown } from "@/components/v9/exam-countdown";
import { CozyCollectiblesCard } from "@/components/v9/cozy-shelf";
import { ShareCardModal } from "@/components/v9/share-card-modal";
import { MoodCheckinCard } from "@/components/v9/mood-checkin";
import { CozyOnboardingBanner } from "@/components/v9/onboarding-card";
import {
  getActiveSimpleProfileSnapshot,
  subscribeSimpleProfile,
} from "@/lib/v9/simple-profile";
import type { TimerPhase } from "@/types/study";

export function StudyRoom({
  focus = false,
  onCelebrate,
  onDisplayChange,
}: {
  focus?: boolean;
  onCelebrate?: (xp: number, title: string, desc?: string) => void;
  onDisplayChange?: (
    clockText: string,
    phase: TimerPhase,
    running: boolean,
  ) => void;
}) {
  const { data, index, today, navigate, store } = useStudy();
  const { language, tx } = useI18n();
  useClock(false);
  const soundState = useSoundEngine();

  const [timerSaved, setTimerSaved] = useState(false);
  const [mood, setMood] = useState<BondookMood>("happy");
  const [bondookMsg, setBondookMsg] = useState<string | undefined>(undefined);
  const [tipIdx, setTipIdx] = useState(0);
  const [shareOpen, setShareOpen] = useState(false);
  const [simpleDesk, setSimpleDesk] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.localStorage.getItem("togtmol:home:simple") === "1";
    } catch {
      return false;
    }
  });
  const activeProfile = useSyncExternalStore(
    subscribeSimpleProfile,
    getActiveSimpleProfileSnapshot,
    () => null,
  );

  const toggleSimpleDesk = () => {
    setSimpleDesk((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("togtmol:home:simple", next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const state = companionState(data, index, today);
  const world = data.settings.world;
  const room = roomById(resolveV9RoomId(world));
  const roomCopy = roomLocalized(room, language);
  const accent = room.accent;

  const progress = useMemo(() => companionProgress(data, today), [data, today]);
  const reviewCount = useMemo(
    () =>
      knowledgeIndex(data.knowledge, today, data.settings).reviewQueue.length,
    [data.knowledge, data.settings, today],
  );
  const openTasksCount = useMemo(
    () => data.tasks.filter((t) => !t.deletedAt && !t.completed).length,
    [data.tasks],
  );

  const todaySeconds = index.days.get(today)?.seconds ?? 0;
  const daily =
    data.goals.dailyMinutes ??
    Math.max(
      60,
      Math.round(
        (data.goals.weeklyHours * 60) / Math.max(1, data.goals.weeklyDays),
      ) * 2,
    );
  const streak = currentStreak(new Set(index.sortedDates), today);
  const last = [...index.sessions].sort((a, b) => b.endEpoch - a.endEpoch)[0];
  const lastReflection = last
    ? last.note ||
      `${index.subjects.get(last.subjectId)?.name ?? tx("Хичээл", "Study")} · ${clock(last.durationSec * 1000)}`
    : null;

  useEffect(() => {
    const id = setInterval(
      () => setTipIdx((i) => (i + 1) % BONDOOK_TIPS.length),
      15000,
    );
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!focus) return;
    const exit = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]"))
        navigate("overview");
    };
    window.addEventListener("keydown", exit);
    return () => window.removeEventListener("keydown", exit);
  }, [focus, navigate]);

  const handleSessionComplete = useCallback(
    (info: {
      seconds: number;
      score: number;
      xp: number;
      completed: boolean;
    }) => {
      const dur = fmtDuration(info.seconds, language);
      setMood("party");
      setBondookMsg(
        language === "en"
          ? `Awesome! ${dur} of deep work — focus ${info.score}/100. +${info.xp} XP! 🎉`
          : `Гайхалтай! ${dur} гүн ажил — фокус ${info.score}/100. +${info.xp} XP! 🎉`,
      );
      onCelebrate?.(
        info.xp,
        language === "en"
          ? `+${info.xp} XP · Focus ${info.score}/100`
          : `+${info.xp} XP · Фокус ${info.score}/100`,
        language === "en" ? `Studied ${dur}` : `${dur} суралцлаа`,
      );
      setTimeout(() => {
        setMood("happy");
        setBondookMsg(undefined);
      }, 9000);
    },
    [language, onCelebrate],
  );

  const tips = getBondookTips(language);
  const tip = tips[tipIdx % tips.length] ?? BONDOOK_TIPS[0];

  if (focus) {
    return (
      <div className="study-world focus-world space-y-4">
        <div className="world-heading flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="eyebrow text-[11px] font-bold tracking-widest text-white/50">
              {tx("ТӨВЛӨРӨХ ЦАГ", "FOCUS MODE")} · {room.emoji} {roomCopy.name}
            </span>
            <h1 className="font-display text-2xl font-bold text-white md:text-3xl">
              {tx("Яг одоо, нэг алхам.", "Right now, one calm step.")}
            </h1>
          </div>
          <div className="button-row">
            <button
              className="button glass rounded-2xl px-4 py-2.5 text-[13px] font-bold text-white"
              onClick={() => navigate("overview")}
            >
              <Icon name="close" /> {tx("Focus-оос гарах", "Exit focus")}
            </button>
          </div>
        </div>

        <section className="room-stage" aria-label="Study Room">
          <div className="room-art">
            <RoomScene world={world} state={state} />
            <div className="companion-caption">
              <span className="live-dot" />
              <span>
                {tx("Бондоок", "Bondook")} ·{" "}
                {state === "studying"
                  ? tx("хамт суралцаж байна", "studying together")
                  : state === "break"
                    ? tx("цайны завсарлага", "tea break")
                    : state === "paused"
                      ? tx("түр амсхийж байна", "catching a breath")
                      : tx("тантай хамт", "right beside you")}
              </span>
              <span className="level-pill">Lv. {progress.level}</span>
            </div>
          </div>
          <StudyTimer
            key={`${data.activeTimer?.id ?? "new"}:${store.getSnapshot().namespace}`}
            compact
            recentlySaved={timerSaved}
            onSessionSaved={() => setTimerSaved(true)}
            onSessionStarted={() => setTimerSaved(false)}
          />
        </section>

        {/* Quick Ambient Bar in Focus View */}
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.slice(0, 8).map((p) => {
            const isActive = soundState.activePreset === p.id;
            const pCopy = presetLocalized(p, language);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() =>
                  isActive ? engine.stopAll() : engine.applyPreset(p.id)
                }
                className={`flex items-center gap-1.5 rounded-2xl px-3 py-2 text-[11.5px] font-bold ring-1 transition ${
                  isActive
                    ? "text-white"
                    : "bg-white/[.06] text-white/75 ring-white/10 hover:bg-white/12"
                }`}
                style={
                  isActive
                    ? {
                        background: `${accent}30`,
                        borderColor: `${accent}66`,
                      }
                    : undefined
                }
              >
                <span>{p.emoji}</span>
                <span>{pCopy.name}</span>
              </button>
            );
          })}
        </div>

        <div className="daily-strip">
          <div>
            <span>{tx("Өнөөдөр", "Today")}</span>
            <strong>
              {formatTime(todaySeconds)}{" "}
              <small>/ {tx(`${daily}м`, `${daily}m`)}</small>
            </strong>
          </div>
          <div className="daily-progress">
            <Progress
              value={(todaySeconds / (daily * 60)) * 100}
              label={tx("Өнөөдрийн суралцах зорилго", "Today's study goal")}
            />
            <span>
              {todaySeconds >= daily * 60
                ? tx(
                    "Өнөөдрийн зорилгодоо хүрлээ. Амралтаа ч бас бодоорой.",
                    "Daily goal reached. Remember to rest well too.",
                  )
                : tx(
                    "Бага багаар, өөрийн хэмнэлээр.",
                    "Little by little, at your own rhythm.",
                  )}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="v9-overview space-y-5">
      {/* ── Zone 1: Calm Welcome, 30s Onboarding & Quick Mood Check-in ── */}
      <CozyOnboardingBanner />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold leading-tight text-white md:text-[28px]">
            {activeProfile
              ? tx(
                  `${activeProfile.avatar} Сайн уу, ${activeProfile.name}! ✨`,
                  `${activeProfile.avatar} Welcome back, ${activeProfile.name}! ✨`,
                )
              : `${roomCopy.greeting.split(".")[0]}.`}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-[12px] text-white/60 md:text-[13px]">
            <Sparkles size={13} style={{ color: accent }} />
            {roomCopy.tip}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={simpleDesk}
            onClick={toggleSimpleDesk}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-[11.5px] font-bold ring-1 transition ${
              simpleDesk
                ? "bg-amber-400/20 text-amber-200 ring-amber-400/45"
                : "bg-white/[.06] text-white/70 ring-white/10 hover:bg-white/12 hover:text-white"
            }`}
            title={tx(
              "Зөвхөн цаг, дуу, өнөөдрийн товчоог үлдээж бусад картыг хураах",
              "Keep only Timer, Sound & Today summary for zero clutter",
            )}
          >
            <LayoutGrid size={13} />
            {simpleDesk
              ? tx("Бүх хэсгийг харах", "Show all widgets")
              : tx("Энгийн харагдац", "Simple desk")}
          </button>
          <button
            type="button"
            onClick={() => navigate("room")}
            className="flex items-center gap-1.5 rounded-xl bg-white/[.06] px-3 py-2 text-[11.5px] font-bold text-white/70 ring-1 ring-white/10 transition hover:bg-white/12 hover:text-white"
          >
            <Settings2 size={13} /> {tx("Өрөөгөө өөрчлөх", "Customize room")}
          </button>
          <button
            type="button"
            aria-label="Focus mode"
            onClick={() => navigate("focus")}
            className="grid h-9 w-9 place-items-center rounded-xl bg-white/[.06] text-white/75 ring-1 ring-white/10 transition hover:bg-white/12 hover:text-white"
            title={tx("Төвлөрөх горим", "Focus mode")}
          >
            <Maximize2 size={15} />
          </button>
        </div>
      </div>

      <MoodCheckinCard
        onSelectBondookMood={setMood}
        onBondookMessage={setBondookMsg}
      />

      {/* ── Zone 2: Core 3-Column Study Desk ── */}
      <div className="grid gap-3.5 lg:grid-cols-12">
        {/* Column 1: Timer System + Bondook */}
        <div className="space-y-3.5 lg:col-span-5">
          <TimerSystem
            room={room}
            todaySeconds={todaySeconds}
            dailyGoalMinutes={daily}
            onSessionComplete={handleSessionComplete}
            onDisplayChange={onDisplayChange}
          />
          <BondookCard
            mood={data.activeTimer?.running ? "focus" : mood}
            message={bondookMsg}
            lastReflection={lastReflection}
            level={progress.level}
            onMood={setMood}
            onOpenChat={() => navigate("assistant")}
          />
        </div>

        {/* Column 2: 13-Channel Audio System */}
        <div className="space-y-3.5 lg:col-span-4">
          <AudioMixer accent={accent} />
        </div>

        {/* Column 3: Today + Breathing + Focus Tip */}
        <div className="space-y-3.5 lg:col-span-3">
          {/* Today Summary Card */}
          <div className="glass rounded-3xl p-4 md:p-5">
            <div className="text-[11px] font-bold uppercase tracking-widest text-white/45">
              {tx("Өнөөдөр", "Today")}
            </div>
            <div className="mt-1 font-display text-[30px] font-bold leading-tight text-white">
              {fmtDuration(todaySeconds, language)}
            </div>
            <div className="mt-1.5 grid grid-cols-2 gap-2 text-[11.5px] text-white/60">
              <span className="flex items-center gap-1">
                <Flame size={13} className="shrink-0 text-orange-400" />
                <span>
                  {tx(`${streak} өдрийн цуврал`, `${streak}-day streak`)}
                </span>
              </span>
              <span>
                {tx(
                  `${reviewCount} карт хүлээгдэж байна`,
                  `${reviewCount} cards due`,
                )}
              </span>
            </div>
            <div className="mt-3.5 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => navigate("knowledge")}
                className="rounded-2xl bg-white/8 py-2.5 text-[12px] font-bold text-white/85 ring-1 ring-white/10 transition hover:bg-white/14"
              >
                {tx("🃏 Карт давтах", "🃏 Review cards")}
              </button>
              <button
                type="button"
                onClick={() => navigate("goals")}
                className="rounded-2xl bg-white/8 py-2.5 text-[12px] font-bold text-white/85 ring-1 ring-white/10 transition hover:bg-white/14"
              >
                {tx(
                  `🎯 ${openTasksCount} даалгавар`,
                  `🎯 ${openTasksCount} tasks`,
                )}
              </button>
              <button
                type="button"
                onClick={() => setShareOpen(true)}
                className="col-span-2 rounded-2xl bg-indigo-500/20 py-2 text-[12px] font-bold text-indigo-100 ring-1 ring-indigo-400/30 transition hover:bg-indigo-500/30"
              >
                {tx(
                  "📸 7 хоногийн карт хуваалцах",
                  "📸 Share 7-day study card",
                )}
              </button>
            </div>
          </div>

          {/* Breathing Reset Card */}
          <Breathing
            accent={accent}
            onDone={(c) =>
              onCelebrate?.(
                c * 2,
                tx(`Амьсгал +${c * 2} XP`, `Breathing +${c * 2} XP`),
                tx("Төвлөрөл сэргэлээ ✨", "Focus refreshed ✨"),
              )
            }
          />

          {/* Focus Tip Card */}
          <div className="glass rounded-3xl p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-white/45">
              <Zap size={12} style={{ color: accent }} />{" "}
              {tx("Фокус зөвлөгөө", "Focus tip")}
            </div>
            <div className="mt-1.5 text-[13px] font-bold text-white">
              {tip.title}
            </div>
            <div className="mt-0.5 text-[12px] leading-relaxed text-white/60">
              {tip.body}
            </div>
          </div>
        </div>
      </div>

      {/* ── Zone 3: Plan, Knowledge & Study Together (Hidden when user enables Simple Desk) ── */}
      {!simpleDesk ? (
        <div className="space-y-5 pt-1">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-bold uppercase tracking-wider text-white/50">
                {tx(
                  "📋 Өдрийн төлөвлөгөө ба мэдлэгийн давтлага",
                  "📋 Daily Plan & Knowledge Review",
                )}
              </h2>
            </div>
            <div className="grid gap-3.5 lg:grid-cols-2">
              <DailyPlan />
              <ModuleBoundary
                name={tx("Өнөөдрийн мэдлэг", "Today's Knowledge")}
              >
                <DailyKnowledge />
              </ModuleBoundary>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-bold uppercase tracking-wider text-white/50">
                {tx(
                  "🌱 Хамт суралцах, шалгалтын тоолол ба цуглуулга",
                  "🌱 Co-Focus, Exam Pace & Desk Collectibles",
                )}
              </h2>
            </div>
            <div className="grid gap-3.5 lg:grid-cols-3">
              <CoFocusWidget />
              <ExamCountdown compact />
              <CozyCollectiblesCard />
            </div>
          </div>
        </div>
      ) : (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={toggleSimpleDesk}
            className="flex items-center gap-1.5 rounded-2xl bg-white/[.05] px-4 py-2.5 text-xs font-semibold text-white/70 ring-1 ring-white/10 transition hover:bg-white/10 hover:text-white"
          >
            <ChevronDown size={14} />
            {tx(
              "Төлөвлөгөө, Давтлага, Co-Focus болон Шалгалтын тооллыг дэлгэх",
              "Expand Daily Plan, Flashcards, Co-Focus & Exam Countdown",
            )}
          </button>
        </div>
      )}

      {shareOpen && <ShareCardModal onClose={() => setShareOpen(false)} />}
    </div>
  );
}
