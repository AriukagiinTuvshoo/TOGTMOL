"use client";

import { useMemo, useState } from "react";
import { useStudy } from "@/hooks/use-study";
import { useI18n } from "@/components/i18n/language-provider";
import { actions } from "@/lib/persistence/actions";
import { engine, PRESETS } from "@/lib/v9/audio-engine";
import { triggerEmojiBurst } from "./emoji-burst";
import type { BondookMood } from "./bondook-widget";

export interface DailyEmotionOption {
  id: string;
  emoji: string;
  label: string;
  labelEn: string;
  burst: string[];
  bondookMood: BondookMood;
  reply: string;
  replyEn: string;
  suggestedFocusMin: number;
  suggestedBreakMin: number;
  presetHint: string;
  actionLabel: string;
  actionLabelEn: string;
}

export const DAILY_EMOTIONS: DailyEmotionOption[] = [
  {
    id: "inspired",
    emoji: "🥰",
    label: "Урамтай",
    labelEn: "Inspired",
    burst: ["🥰", "🌸", "💖", "✨", "🎉"],
    bondookMood: "love",
    reply:
      "Ямар гоё вэ! 🥰 Энэ дулаахан эрч хүчээрээ өнөөдөр хамгийн чухал сэдвээ барьж авъя!",
    replyEn:
      "Love that energy! 🥰 Let's channel this warm momentum into your top topic today!",
    suggestedFocusMin: 35,
    suggestedBreakMin: 7,
    presetHint: "sakura",
    actionLabel: "🌸 35/7 урамтай хэмнэл сонгох",
    actionLabelEn: "🌸 Set 35/7 inspired pace",
  },
  {
    id: "calm",
    emoji: "🌸",
    label: "Тайван",
    labelEn: "Calm",
    burst: ["🌸", "🍃", "🍵", "✨", "🕊️"],
    bondookMood: "happy",
    reply:
      "Тайван сэтгэл хамгийн гүн тогтоодог шүү 🌸 Тогтуун 25 минутаар эхэлцгээе.",
    replyEn:
      "A calm mind retains the deepest 🌸 Let's start with a steady 25-minute session.",
    suggestedFocusMin: 25,
    suggestedBreakMin: 5,
    presetHint: "forest",
    actionLabel: "🍵 25/5 тайван хэмнэл сонгох",
    actionLabelEn: "🍵 Set 25/5 calm pace",
  },
  {
    id: "onfire",
    emoji: "🔥",
    label: "Эрч хүчтэй",
    labelEn: "Energized",
    burst: ["🔥", "🚀", "⚡", "🏆", "✨"],
    bondookMood: "party",
    reply:
      "Хөөх, гал асч байна шүү дээ! 🔥 Өнөөдөр 50 минутын гүн суултаар том ард нь гаръя!",
    replyEn:
      "You're on fire today! 🔥 Let's tackle a 50-minute deep-work block!",
    suggestedFocusMin: 50,
    suggestedBreakMin: 10,
    presetHint: "night",
    actionLabel: "🚀 50/10 гүн фокус тохируулах",
    actionLabelEn: "🚀 Set 50/10 deep focus",
  },
  {
    id: "tired",
    emoji: "🥹",
    label: "Ядарсан",
    labelEn: "Tired",
    burst: ["🫂", "💛", "🕯️", "🍵", "🌙"],
    bondookMood: "sleep",
    reply:
      "Өнөөдөр их хичээсэн байна шүү дээ, нааш ир тэвэрье 🫂 Хүчлэлгүй 15-хан минут зөөлөн хараад амарцгаая.",
    replyEn:
      "You've worked plenty already — big hug 🫂 Let's do a gentle 15 minutes with zero pressure.",
    suggestedFocusMin: 15,
    suggestedBreakMin: 5,
    presetHint: "rain",
    actionLabel: "🕯️ 15/5 зөөлөн хэмнэл + Бороо",
    actionLabelEn: "🕯️ Gentle 15/5 + Rain",
  },
  {
    id: "sleepy",
    emoji: "☕",
    label: "Нойрмог",
    labelEn: "Sleepy",
    burst: ["☕", "🧋", "🌤️", "✨", "🐾"],
    bondookMood: "think",
    reply:
      "Бүлээн ус эсвэл цай балгаад мөрөө зөөлөн эргүүлээрэй ☕ 20 минутын сэргээх фокус хийе!",
    replyEn:
      "Sip warm water or tea and roll your shoulders ☕ Let's try a refreshing 20-minute sprint!",
    suggestedFocusMin: 20,
    suggestedBreakMin: 5,
    presetHint: "cafe",
    actionLabel: "☕ 20/5 сэргээх кафе хэмнэл",
    actionLabelEn: "☕ Refreshing 20/5 café pace",
  },
  {
    id: "blue",
    emoji: "🌧️",
    label: "Тавгүй",
    labelEn: "Heavy",
    burst: ["🌈", "💜", "🫂", "🍀", "✨"],
    bondookMood: "love",
    reply:
      "Зарим өдөр ийм байх огтхон ч буруу биш ээ 💜 Өөрийгөө шүүмжлэлгүй ганцхан жижиг 10 минут л хамт сууя.",
    replyEn:
      "Some days feel heavy, and that's completely okay 💜 Let's sit together for just 10 gentle minutes.",
    suggestedFocusMin: 10,
    suggestedBreakMin: 5,
    presetHint: "rain",
    actionLabel: "💜 10/5 энэрэнгүй жижиг алхам",
    actionLabelEn: "💜 Kind 10/5 tiny step",
  },
];

export function MoodCheckinCard({
  onSelectBondookMood,
  onBondookMessage,
}: {
  onSelectBondookMood?: (m: BondookMood) => void;
  onBondookMessage?: (msg: string) => void;
}) {
  const { data, store, today, run } = useStudy();
  const { language, tx } = useI18n();
  const [editing, setEditing] = useState(false);
  const [justPicked, setJustPicked] = useState(false);

  const moodHistory = useMemo(() => {
    const raw = data.settings.extras.dailyMoodMap;
    return raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, string>)
      : {};
  }, [data.settings.extras.dailyMoodMap]);

  const todayMoodId = moodHistory[today] ?? null;
  const activeOption = DAILY_EMOTIONS.find((x) => x.id === todayMoodId) ?? null;

  const chooseEmotion = async (opt: DailyEmotionOption) => {
    const reply = language === "en" ? opt.replyEn : opt.reply;
    triggerEmojiBurst(opt.burst);
    setJustPicked(true);
    setEditing(false);
    onSelectBondookMood?.(opt.bondookMood);
    onBondookMessage?.(reply);
    await run(async () => {
      await store.mutate((d) => ({
        ...d,
        settings: {
          ...d.settings,
          updatedAt: Date.now(),
          extras: {
            ...d.settings.extras,
            dailyMoodMap: {
              ...(d.settings.extras.dailyMoodMap &&
              typeof d.settings.extras.dailyMoodMap === "object"
                ? (d.settings.extras.dailyMoodMap as Record<string, string>)
                : {}),
              [today]: opt.id,
            },
          },
        },
      }));
    });
  };

  const applyCarePace = async (opt: DailyEmotionOption) => {
    triggerEmojiBurst(["✨", opt.emoji, "🐾"]);
    const matchingPreset = PRESETS.find((p) =>
      p.id.toLowerCase().includes(opt.presetHint),
    );
    if (matchingPreset) {
      engine.applyPreset(matchingPreset.id);
    }
    setJustPicked(false);
    await run(
      async () => {
        await store.mutate(
          actions.settings({
            focusMinutes: opt.suggestedFocusMin,
            shortBreakMinutes: opt.suggestedBreakMin,
          }),
        );
      },
      tx(
        `${opt.emoji} ${opt.suggestedFocusMin}/${opt.suggestedBreakMin} мин хэмнэл тохирууллаа!`,
        `${opt.emoji} Set ${opt.suggestedFocusMin}/${opt.suggestedBreakMin} min rhythm!`,
      ),
    );
  };

  // Calm compact summary bar once today's mood is already logged and acknowledged
  if (activeOption && !editing && !justPicked) {
    const activeLabel =
      language === "en" ? activeOption.labelEn : activeOption.label;
    return (
      <section className="glass flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 ring-1 ring-white/10">
        <div className="flex items-center gap-2 text-xs text-white/85">
          <span>{activeOption.emoji}</span>
          <span className="text-white/55">
            {tx("Өнөөдрийн мэдрэмж:", "Today's mood:")}
          </span>
          <strong className="font-bold text-pink-200">{activeLabel}</strong>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => void applyCarePace(activeOption)}
            className="rounded-xl bg-pink-400/15 px-2.5 py-1 text-[11px] font-bold text-pink-100 ring-1 ring-pink-300/30 transition hover:bg-pink-400/25"
          >
            {language === "en"
              ? activeOption.actionLabelEn
              : activeOption.actionLabel}
          </button>
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="rounded-xl bg-white/8 px-2.5 py-1 text-[11px] font-semibold text-white/70 ring-1 ring-white/10 transition hover:bg-white/15 hover:text-white"
          >
            {tx("Өөрчлөх", "Change")}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="glass rounded-3xl p-3.5 ring-1 ring-white/10 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-pink-300/90">
            {tx("🌸 Сэтгэл санаа", "🌸 Mood check-in")}
          </span>
          <h3 className="text-xs font-bold text-white sm:text-sm">
            {tx(
              "Өнөөдөр та ямархуу мэдрэмжтэй байна вэ?",
              "How are you feeling today?",
            )}
          </h3>
        </div>
        {activeOption && (
          <button
            type="button"
            onClick={() => {
              setEditing(false);
              setJustPicked(false);
            }}
            className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-bold text-pink-200 hover:bg-white/15"
          >
            {activeOption.emoji}{" "}
            {language === "en" ? activeOption.labelEn : activeOption.label} ·{" "}
            {tx("Хураах", "Done")}
          </button>
        )}
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
        {DAILY_EMOTIONS.map((opt) => {
          const selected = todayMoodId === opt.id;
          const optLabel = language === "en" ? opt.labelEn : opt.label;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={selected}
              onClick={() => void chooseEmotion(opt)}
              className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 py-1.5 text-center transition-all active:scale-95 ${
                selected
                  ? "bg-pink-500/25 text-white ring-1 ring-pink-300/60 shadow-lg shadow-pink-500/15"
                  : "bg-white/[0.04] text-white/75 ring-1 ring-white/10 hover:scale-[1.03] hover:bg-white/10"
              }`}
            >
              <span className="text-lg leading-none">{opt.emoji}</span>
              <span className="text-xs font-semibold leading-tight">
                {optLabel}
              </span>
            </button>
          );
        })}
      </div>

      {activeOption && (
        <div className="anim-pop mt-3 flex flex-col justify-between gap-2 rounded-2xl border border-pink-300/20 bg-pink-950/20 p-3 text-xs sm:flex-row sm:items-center">
          <p className="leading-relaxed text-pink-100/95">
            {language === "en" ? activeOption.replyEn : activeOption.reply}
          </p>
          <button
            type="button"
            onClick={() => void applyCarePace(activeOption)}
            className="min-h-[44px] shrink-0 rounded-xl bg-pink-400/25 px-3.5 py-2 text-xs font-bold text-pink-100 ring-1 ring-pink-300/40 transition hover:bg-pink-400/35 lg:min-h-[38px]"
          >
            {language === "en"
              ? activeOption.actionLabelEn
              : activeOption.actionLabel}
          </button>
        </div>
      )}
    </section>
  );
}
