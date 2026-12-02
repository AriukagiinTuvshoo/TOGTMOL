"use client";

import { useMemo, useRef, useState } from "react";
import {
  Award,
  TrendingUp,
  Download,
  Upload,
  ShieldCheck,
  Database,
} from "lucide-react";
import { useStudy } from "@/hooks/use-study";
import { useI18n } from "@/components/i18n/language-provider";
import { downloadJson } from "@/components/ui/common";
import { shiftDate } from "@/lib/calculations/dates";
import { fmtDuration, levelForXp } from "@/lib/v9/focus";
import { resolveV9RoomId, roomById } from "@/lib/v9/rooms";
import { ShareCardModal } from "@/components/v9/share-card-modal";

export function StatsV9Banner() {
  const { data, index, today } = useStudy();
  const { language, tx } = useI18n();
  const [shareOpen, setShareOpen] = useState(false);
  const room = roomById(resolveV9RoomId(data.settings.world));
  const accent = room.accent;

  const summary = useMemo(() => {
    const activeSessions = data.sessions.filter((s) => !s.deletedAt);
    const totalXp = activeSessions.reduce((acc, s) => {
      const base = Math.floor(s.durationSec / 60) * 2;
      return acc + base + (s.durationSec >= 1200 ? 15 : 5);
    }, 0);
    const level = levelForXp(totalXp, language);

    const days: { date: string; sec: number }[] = [];
    for (let i = 55; i >= 0; i--) {
      const key = shiftDate(today, -i);
      const sec = index.days.get(key)?.seconds ?? 0;
      days.push({ date: key, sec });
    }
    return {
      totalXp,
      level,
      days,
      totalSec: index.totalSeconds,
      sessionCount: activeSessions.length,
    };
  }, [data.sessions, index.days, index.totalSeconds, language, today]);

  const heat = (sec: number) =>
    sec === 0
      ? "heat-0"
      : sec < 1500
        ? "heat-1"
        : sec < 3600
          ? "heat-2"
          : sec < 7200
            ? "heat-3"
            : "heat-4";

  return (
    <div className="space-y-3">
      <div className="glass overflow-hidden rounded-3xl p-4">
        <div className="flex items-center gap-3.5">
          <div
            className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl font-display text-xl font-bold text-white"
            style={{
              background: `linear-gradient(135deg, ${accent}, ${accent}66)`,
              boxShadow: `0 6px 24px ${accent}55`,
            }}
          >
            {summary.level.level}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Award size={15} style={{ color: accent }} />
              <span className="font-display text-[14px] font-bold text-white">
                {tx("Түвшин", "Level")} {summary.level.level} ·{" "}
                {summary.level.title}
              </span>
            </div>
            <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${(summary.level.into / summary.level.needed) * 100}%`,
                  background: `linear-gradient(90deg, ${accent}, #fff)`,
                }}
              />
            </div>
            <div className="mt-1 text-[11px] text-white/55">
              {tx(
                `${summary.totalXp} XP нийт · дараагийн түвшин хүртэл ${summary.level.needed - summary.level.into} XP`,
                `${summary.totalXp} XP total · ${summary.level.needed - summary.level.into} XP to next level`,
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="min-h-[40px] shrink-0 rounded-2xl bg-indigo-500/25 px-3.5 py-2 text-xs font-bold text-indigo-100 ring-1 ring-indigo-400/35 transition hover:bg-indigo-500/35"
          >
            {tx("📸 Карт хуваалцах", "📸 Share card")}
          </button>
        </div>
      </div>
      {shareOpen && <ShareCardModal onClose={() => setShareOpen(false)} />}

      <div className="glass rounded-3xl p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp size={16} style={{ color: accent }} />
            <span className="text-[13px] font-bold text-white">
              {tx(
                "Идэвхийн зураглал — 8 долоо хоног",
                "Activity Heatmap — 8 Weeks",
              )}
            </span>
          </div>
          <span className="text-[11px] text-white/50">
            {tx(
              `Нийт ${fmtDuration(summary.totalSec, "mn")} · ${summary.sessionCount} сесс`,
              `Total ${fmtDuration(summary.totalSec, "en")} · ${summary.sessionCount} sessions`,
            )}
          </span>
        </div>
        <div className="grid grid-cols-[repeat(8,minmax(0,1fr))] gap-1.5 sm:grid-cols-[repeat(14,minmax(0,1fr))]">
          {summary.days.map((d) => (
            <div
              key={d.date}
              title={`${d.date}: ${fmtDuration(d.sec, language)}`}
              className={`aspect-square rounded-[6px] ${heat(d.sec)} transition hover:scale-110`}
            />
          ))}
        </div>
        <div className="mt-2 flex items-center gap-1.5 text-[10px] text-white/45">
          <span>{tx("Бага", "Less")}</span>
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className={`h-2.5 w-2.5 rounded-[4px] heat-${i}`} />
          ))}
          <span>{tx("Их", "More")}</span>
        </div>
      </div>
    </div>
  );
}

export function StatsV9Backup() {
  const { data, store, run, today } = useStudy();
  const { tx } = useI18n();
  const room = roomById(resolveV9RoomId(data.settings.world));
  const accent = room.accent;

  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const show = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(null), 4500);
  };

  const doExport = () => {
    try {
      downloadJson(store.exportData(), `togtmol-backup-${today}.json`);
      show(
        tx(
          "✅ JSON нөөц татагдлаа — аюулгүй газарт хадгалаарай.",
          "✅ JSON backup downloaded — keep it in a safe place.",
        ),
      );
    } catch {
      show(tx("❌ Нөөц бэлдэхэд алдаа гарлаа.", "❌ Could not export backup."));
    }
  };

  const doImport = async (file: File) => {
    setBusy(true);
    try {
      const raw = await file.text();
      const ok = await run(
        () => store.importData(raw),
        tx(
          "JSON нөөцийг амжилттай нэгтгэлээ.",
          "Backup JSON merged into your data.",
        ),
      );
      if (ok) {
        show(
          tx(
            "✅ JSON нөөц амжилттай сэргээгдэж нэгтгэгдлээ.",
            "✅ Backup JSON restored and merged.",
          ),
        );
      } else {
        show(
          tx(
            "❌ Файл унших эсвэл JSON формат буруу байна.",
            "❌ Invalid backup JSON file.",
          ),
        );
      }
    } catch {
      show(
        tx(
          "❌ Файл унших эсвэл JSON формат буруу байна.",
          "❌ Invalid backup JSON file.",
        ),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="glass rounded-3xl p-4">
      <div className="flex items-center gap-2">
        <Database size={16} style={{ color: accent }} />
        <span className="text-[13px] font-bold text-white">
          {tx("JSON нөөц ба сэргээлт", "JSON Backup & Restore")}
        </span>
        <span className="ml-auto flex items-center gap-1 text-[11px] text-emerald-300">
          <ShieldCheck size={12} /> {tx("Зөвхөн таны төхөөрөмж", "On-device")}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={doExport}
          disabled={busy}
          className="flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-[12px] font-bold text-white transition hover:scale-[1.02] disabled:opacity-50"
          style={{
            background: `linear-gradient(135deg, ${accent}, ${accent}88)`,
          }}
        >
          <Download size={14} />{" "}
          {tx("JSON нөөц татаж авах", "Download JSON backup")}
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className="flex items-center gap-1.5 rounded-2xl bg-white/8 px-4 py-2.5 text-[12px] font-bold text-white/80 ring-1 ring-white/12 transition hover:bg-white/15 disabled:opacity-50"
        >
          <Upload size={14} /> {tx("Нөөцөөс сэргээх", "Restore backup")}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void doImport(f);
            e.target.value = "";
          }}
        />
      </div>
      {msg && (
        <div className="anim-pop mt-2.5 rounded-xl bg-black/30 px-3 py-2 text-[12px] font-bold text-white/85 ring-1 ring-white/10">
          {msg}
        </div>
      )}
      <p className="mt-2 text-[11px] leading-snug text-white/45">
        {tx(
          "Бүх хичээл, тэмдэглэл, FSRS/SM-2 карт, сорил, сесс, зорилгыг нэг JSON файл болгон татах ба өөр төхөөрөмж дээр аюулгүй нэгтгэнэ.",
          "Exports all subjects, notes, FSRS/SM-2 flashcards, quizzes, sessions, and goals into a single portable JSON file.",
        )}
      </p>
    </div>
  );
}
