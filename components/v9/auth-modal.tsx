"use client";

import { useEffect, useRef, useState } from "react";
import {
  Cloud,
  Sparkles,
  Mic,
  KeyRound,
  CheckCircle2,
  ExternalLink,
  Volume2,
  Trash2,
  Download,
  Upload,
  LogOut,
  RefreshCw,
  Mail,
} from "lucide-react";
import { Modal, downloadJson } from "@/components/ui/common";
import { LanguageSwitcher } from "@/components/i18n/language-switcher";
import { useI18n } from "@/components/i18n/language-provider";
import { useAccount } from "@/hooks/use-account";
import { useStudy } from "@/hooks/use-study";
import {
  GEMINI_MODELS,
  clearGeminiConfig,
  probeGeminiServerStatus,
  readGeminiConfig,
  subscribeGeminiConfig,
  testGeminiConnection,
  writeGeminiConfig,
  type GeminiDeviceConfig,
  type GeminiModelId,
} from "@/lib/assistant/gemini";
import {
  TTS_PRESETS,
  speakText,
  type TtsVoicePreset,
} from "@/lib/voice/speech-engine";
import {
  PROFILE_AVATARS,
  loginOrCreateSimpleProfile,
  namespaceForProfile,
  readActiveSimpleProfile,
  readSimpleProfiles,
  setActiveSimpleProfileId,
  subscribeSimpleProfile,
  updateActiveProfileMeta,
  type SimpleProfile,
} from "@/lib/v9/simple-profile";
import { triggerEmojiBurst } from "./emoji-burst";
import { ProfileAvatarBadge } from "./profile-avatar";

export type AuthModalTab = "account" | "gemini" | "voice";

export function AuthModal({
  initialTab = "account",
  onClose,
}: {
  initialTab?: AuthModalTab;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<AuthModalTab>(initialTab);
  const {
    client,
    user,
    error: authError,
    sync,
    connect,
    logout,
    syncEnabled,
  } = useAccount();
  const { store, today, run } = useStudy();
  const { language, tx, t } = useI18n();
  const restoreInputRef = useRef<HTMLInputElement | null>(null);
  const [cloudBackupMsg, setCloudBackupMsg] = useState("");

  // Simple Local Profile state (Name + Password + Cute Avatar)
  const [activeProfile, setActiveProfile] = useState<SimpleProfile | null>(() =>
    readActiveSimpleProfile(),
  );
  const [savedProfiles, setSavedProfiles] = useState<SimpleProfile[]>(() =>
    readSimpleProfiles(),
  );
  const [profName, setProfName] = useState("");
  const [profPass, setProfPass] = useState("");
  const [profAvatar, setProfAvatar] = useState<string>("🦊");
  const [profMotto, setProfMotto] = useState("");
  const [adoptGuest, setAdoptGuest] = useState(true);
  const [profBusy, setProfBusy] = useState(false);

  // Account form state
  const [authMode, setAuthMode] = useState<"login" | "signup" | "magic">(
    "login",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState("");
  const [localError, setLocalError] = useState("");

  // Gemini state
  const [geminiCfg, setGeminiCfg] = useState<GeminiDeviceConfig>(() =>
    readGeminiConfig(),
  );
  const [keyDraft, setKeyDraft] = useState(() => readGeminiConfig().apiKey);
  const [serverHasGemini, setServerHasGemini] = useState(false);
  const [testBusy, setTestBusy] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Voice TTS state
  const [ttsPreset, setTtsPreset] = useState<TtsVoicePreset>(() => {
    if (typeof window === "undefined") return "warm";
    return (
      (window.localStorage.getItem("togtmol:tts:preset") as TtsVoicePreset) ||
      "warm"
    );
  });

  useEffect(() => {
    let alive = true;
    void probeGeminiServerStatus().then((res) => {
      if (alive) setServerHasGemini(res.configuredOnServer);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(
    () =>
      subscribeGeminiConfig(() => {
        setGeminiCfg(readGeminiConfig());
      }),
    [],
  );

  useEffect(
    () =>
      subscribeSimpleProfile(() => {
        setActiveProfile(readActiveSimpleProfile());
        setSavedProfiles(readSimpleProfiles());
      }),
    [],
  );

  const handleSimpleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError("");
    setAuthNotice("");
    setProfBusy(true);
    try {
      const wasGuest = store.getSnapshot().namespace === "guest";
      const guestSnapshot =
        wasGuest && adoptGuest ? JSON.stringify(store.exportData()) : null;
      const res = await loginOrCreateSimpleProfile({
        name: profName,
        password: profPass,
        avatar: profAvatar,
        motto: profMotto,
      });
      if (!res.ok) {
        setLocalError(res.error);
        return;
      }
      await store.switchNamespace(namespaceForProfile(res.profile.id), true);
      if (res.isNew && guestSnapshot) {
        await store.importData(guestSnapshot);
      }
      triggerEmojiBurst([res.profile.avatar, "🎉", "✨", "💖", "🌸"]);
      setProfPass("");
      setAuthNotice(
        res.isNew
          ? tx(
              `${res.profile.avatar} "${res.profile.name}" профайл үүслээ! Таны бүх мэдээлэл тусдаа хадгалагдана ✨`,
              `${res.profile.avatar} Profile "${res.profile.name}" created! Your study space is saved separately ✨`,
            )
          : tx(
              `Тавтай морил, ${res.profile.avatar} ${res.profile.name}! ✨`,
              `Welcome back, ${res.profile.avatar} ${res.profile.name}! ✨`,
            ),
      );
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : tx("Профайл нээхэд алдаа гарлаа.", "Could not open profile."),
      );
    } finally {
      setProfBusy(false);
    }
  };

  const handleSimpleProfileLogout = async () => {
    setProfBusy(true);
    setLocalError("");
    try {
      setActiveSimpleProfileId(null);
      await store.switchNamespace("guest", true);
      setAuthNotice(
        tx("Зочны горим руу шилжлээ 👋", "Switched back to guest mode 👋"),
      );
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : tx("Алдаа гарлаа.", "Something went wrong."),
      );
    } finally {
      setProfBusy(false);
    }
  };

  const runAuth = async (fn: () => Promise<void>, doneNotice?: string) => {
    setAuthBusy(true);
    setLocalError("");
    setAuthNotice("");
    try {
      await fn();
      if (doneNotice) setAuthNotice(doneNotice);
    } catch (e) {
      setLocalError(
        e instanceof Error
          ? e.message
          : tx("Алдаа гарлаа.", "Something went wrong."),
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveAndTestGemini = async () => {
    const cleanKey = keyDraft.trim();
    if (!cleanKey && !serverHasGemini) {
      setTestResult({
        ok: false,
        message: tx(
          "Эхлээд Google AI Studio API түлхүүрээ оруулна уу.",
          "Please enter your Google AI Studio API key first.",
        ),
      });
      return;
    }
    setTestBusy(true);
    setTestResult(null);
    const res = await testGeminiConnection({
      apiKey: cleanKey,
      model: geminiCfg.model,
    });
    if (res.ok) {
      writeGeminiConfig({
        apiKey: cleanKey,
        enabled: true,
        model: geminiCfg.model,
      });
      // Mark aiEnabled = true in StudyStore only after a verified connection
      await store.mutate(
        (d) => ({
          ...d,
          settings: {
            ...d.settings,
            updatedAt: Date.now(),
            extras: { ...d.settings.extras, aiEnabled: true },
          },
        }),
        { reportError: false, reportBusy: false },
      );
    }
    setTestBusy(false);
    setTestResult({
      ok: res.ok,
      message: res.ok
        ? tx(
            `Амжилттай холбогдлоо (${res.model}): "${res.reply}"`,
            `Connected (${res.model}): "${res.reply}"`,
          )
        : res.error || tx("Холбогдож чадсангүй.", "Connection failed."),
    });
  };

  return (
    <Modal
      title={tx(
        "Профайл · Бүртгэл · Тохиргоо",
        "Profile · Account · Preferences",
      )}
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Quick Language Bar right inside Profile/Preferences */}
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/[0.04] px-3.5 py-2 ring-1 ring-white/10">
          <span className="text-xs font-semibold text-white/75">
            🌐 {t("lang.label")}
          </span>
          <LanguageSwitcher compact />
        </div>

        {/* Top Segmented Tabs */}
        <div
          className="grid grid-cols-3 gap-1.5 rounded-2xl bg-black/25 p-1.5 ring-1 ring-white/10"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === "account"}
            onClick={() => setTab("account")}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
              tab === "account"
                ? "v9-tab-active bg-amber-400 text-slate-950"
                : "text-white/75 hover:bg-white/10"
            }`}
          >
            <Cloud size={14} /> {tx("Нэвтрэх", "Profile")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "voice"}
            onClick={() => setTab("voice")}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
              tab === "voice"
                ? "v9-tab-active bg-amber-400 text-slate-950"
                : "text-white/75 hover:bg-white/10"
            }`}
          >
            <Mic size={14} /> {tx("Хоолой", "Voice")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "gemini"}
            onClick={() => setTab("gemini")}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition ${
              tab === "gemini"
                ? "v9-tab-active bg-amber-400 text-slate-950"
                : "text-white/60 hover:bg-white/10"
            }`}
            aria-label={tx("Google AI (Сонголтоор)", "Google AI (Optional)")}
            title={tx(
              "Заавал биш — Тогтмол нь AI-гүйгээр бүрэн ажиллана",
              "Optional — TOGTMOL works 100% offline without AI",
            )}
          >
            <Sparkles size={14} /> {tx("AI (Дараа)", "AI (Optional)")}
          </button>
        </div>

        {/* TAB 1: ACCOUNT & SIMPLE PROFILE LOGIN */}
        {tab === "account" && (
          <div className="space-y-3.5">
            {(localError || authError) && (
              <p
                role="alert"
                className="rounded-xl bg-red-500/15 px-3 py-2 text-xs text-red-200 ring-1 ring-red-400/30"
              >
                {localError || authError}
              </p>
            )}
            {authNotice && (
              <p
                role="status"
                className="rounded-xl bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200 ring-1 ring-emerald-400/30"
              >
                {authNotice}
              </p>
            )}

            {/* ── PRIMARY: SUPER-SIMPLE INSTANT PROFILE ── */}
            {activeProfile ? (
              <div className="space-y-3 rounded-3xl border border-pink-400/30 bg-gradient-to-br from-indigo-950/60 via-purple-950/40 to-pink-950/35 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <ProfileAvatarBadge
                      avatar={activeProfile.avatar}
                      size="lg"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-base font-extrabold text-white">
                          {activeProfile.name}
                        </span>
                        <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 text-xs font-bold text-emerald-300">
                          {tx("✓ Идэвхтэй", "✓ Active")}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-pink-200/90">
                        {activeProfile.motto}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={profBusy}
                    onClick={() => void handleSimpleProfileLogout()}
                    className="min-h-[44px] rounded-xl bg-white/10 px-3.5 py-2 text-xs font-bold text-white/85 ring-1 ring-white/15 hover:bg-white/20 lg:min-h-[38px]"
                  >
                    {tx("Гарах", "Sign out")}
                  </button>
                </div>

                {/* Quick Avatar Changer */}
                <div>
                  <div className="mb-2 text-xs font-semibold text-white/75">
                    {tx("Дүрсээ солих:", "Choose avatar:")}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {PROFILE_AVATARS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        aria-label={tx(`Аватар ${em}`, `Avatar ${em}`)}
                        onClick={() => {
                          updateActiveProfileMeta({ avatar: em });
                          triggerEmojiBurst([em, "✨", "💖"]);
                        }}
                        className={`grid min-h-[44px] min-w-[44px] place-items-center rounded-2xl p-1 transition ${
                          activeProfile.avatar === em
                            ? "bg-pink-500/25 ring-2 ring-pink-300 scale-105"
                            : "bg-white/5 hover:scale-105 hover:bg-white/15"
                        }`}
                      >
                        <ProfileAvatarBadge avatar={em} size="md" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => void handleSimpleProfileSubmit(e)}
                className="space-y-3 rounded-3xl border border-indigo-400/30 bg-indigo-950/30 p-4"
              >
                <div>
                  <div className="text-xs font-extrabold text-indigo-200">
                    {tx(
                      "✨ Хялбар Профайл · Нэр ба нууц үгээр шууд орох",
                      "✨ Instant Local Profile · Sign in with Name & Passcode",
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                    {tx(
                      "И-мэйл баталгаажуулалт шаардахгүй — өөрийн нэр, нууц үгээ оруулаад шууд хувийн суралцах өрөөгөө үүсгээрэй!",
                      "No email verification needed — pick a name and passcode to keep your own separate study space on this device.",
                    )}
                  </p>
                </div>

                {/* Existing Saved Profiles Quick-Tap Chips */}
                {savedProfiles.length > 0 && (
                  <div className="space-y-1">
                    <span className="text-[10.5px] font-semibold text-slate-400">
                      {tx(
                        "Хадгалсан профайлууд (дарж сонгоно уу):",
                        "Saved profiles (tap to select):",
                      )}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {savedProfiles.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setProfName(p.name);
                            setProfAvatar(p.avatar);
                            setProfMotto(p.motto);
                          }}
                          className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ring-1 transition ${
                            profName.toLocaleLowerCase() ===
                            p.name.toLocaleLowerCase()
                              ? "bg-amber-400 text-slate-950 ring-amber-300"
                              : "bg-white/8 text-white ring-white/15 hover:bg-white/15"
                          }`}
                        >
                          <span>{p.avatar}</span>
                          <span>{p.name}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Cute Avatar Picker */}
                <div>
                  <span className="mb-1 block text-[11px] font-semibold text-slate-300">
                    {tx("Хөөрхөн дүрсээ сонгоорой:", "Pick an avatar:")}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {PROFILE_AVATARS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setProfAvatar(em)}
                        className={`grid h-9 w-9 place-items-center rounded-xl text-lg transition ${
                          profAvatar === em
                            ? "bg-amber-400/30 ring-2 ring-amber-300 scale-105"
                            : "bg-white/5 hover:bg-white/15"
                        }`}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-slate-200">
                    {tx("Таны нэр", "Your name")}
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={40}
                      value={profName}
                      onChange={(e) => setProfName(e.target.value)}
                      placeholder={tx("Жишээ: Түвшөө", "e.g. Alex")}
                      className="mt-1 w-full rounded-xl bg-black/40 px-3 py-2 text-base text-white ring-1 ring-white/15 sm:text-xs"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-slate-200">
                    {tx("Нууц үг (4+ тэмдэгт)", "Passcode (4+ chars)")}
                    <input
                      type="password"
                      required
                      minLength={4}
                      value={profPass}
                      onChange={(e) => setProfPass(e.target.value)}
                      placeholder="••••"
                      className="mt-1 w-full rounded-xl bg-black/40 px-3 py-2 text-base text-white ring-1 ring-white/15 sm:text-xs"
                    />
                  </label>
                </div>

                <label className="block text-xs font-semibold text-slate-200">
                  {tx(
                    "Миний уриа үг (заавал биш)",
                    "Personal motto (optional)",
                  )}
                  <input
                    type="text"
                    maxLength={80}
                    value={profMotto}
                    onChange={(e) => setProfMotto(e.target.value)}
                    placeholder={tx(
                      "Өдөр бүр 1% илүү 🌱",
                      "1% better every day 🌱",
                    )}
                    className="mt-1 w-full rounded-xl bg-black/40 px-3 py-2 text-base text-white ring-1 ring-white/15 sm:text-xs"
                  />
                </label>

                <label className="flex cursor-pointer items-center gap-2 text-[11.5px] text-slate-300">
                  <input
                    type="checkbox"
                    checked={adoptGuest}
                    onChange={(e) => setAdoptGuest(e.target.checked)}
                  />
                  <span>
                    {tx(
                      "Одоо байгаа хичээл, тэмдэглэлүүдээ энэ профайл руу авч орох",
                      "Bring current guest subjects & notes into this profile",
                    )}
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={profBusy}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-amber-400/20 transition hover:bg-amber-300 disabled:opacity-50"
                >
                  {profBusy
                    ? tx("Нээж байна...", "Opening...")
                    : tx(
                        `🚀 ${profAvatar} Профайлаар шууд орох`,
                        `🚀 ${profAvatar} Enter with profile`,
                      )}
                </button>
              </form>
            )}

            {client && user ? (
              <div className="space-y-2.5">
                {!syncEnabled ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      className="button primary"
                      disabled={authBusy}
                      onClick={() =>
                        void runAuth(
                          () => connect(true),
                          tx(
                            "Локал түүхийг бүртгэлтэй нэгтгэлээ!",
                            "Merged local study history with your cloud account!",
                          ),
                        )
                      }
                    >
                      {tx("Локал өгөгдөлтэй нэгтгэх", "Merge local data")}
                    </button>
                    <button
                      type="button"
                      className="button"
                      disabled={authBusy}
                      onClick={() =>
                        void runAuth(
                          () => connect(false),
                          tx(
                            "Cloud бүртгэлийн өгөгдлийг ачааллаа.",
                            "Loaded cloud account data.",
                          ),
                        )
                      }
                    >
                      {tx("Зөвхөн Cloud өгөгдөл нээх", "Open cloud data only")}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="button primary flex w-full items-center justify-center gap-2"
                    disabled={authBusy}
                    onClick={() =>
                      void runAuth(
                        sync,
                        tx(
                          "Cloud синк амжилттай дууслаа!",
                          "Cloud sync complete!",
                        ),
                      )
                    }
                  >
                    <RefreshCw size={15} />{" "}
                    {tx("Одоо Cloud Sync хийх", "Sync with Cloud now")}
                  </button>
                )}
                <button
                  type="button"
                  className="button flex w-full items-center justify-center gap-2"
                  disabled={authBusy}
                  onClick={() =>
                    void runAuth(
                      logout,
                      tx("Бүртгэлээс амжилттай гарлаа.", "Signed out."),
                    )
                  }
                >
                  <LogOut size={15} /> {tx("Бүртгэлээс гарах", "Sign out")}
                </button>
              </div>
            ) : client ? (
              <details className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <summary className="cursor-pointer text-xs font-bold text-slate-300">
                  {tx(
                    "☁️ И-мэйл / Cloud Sync бүртгэлээр холбох (нэмэлт)",
                    "☁️ Connect Email / Cloud Sync account (optional)",
                  )}
                </summary>
                <div className="mt-3 space-y-3">
                  <div className="segmented">
                    <button
                      type="button"
                      aria-pressed={authMode === "login"}
                      onClick={() => setAuthMode("login")}
                    >
                      {tx("Нэвтрэх", "Sign in")}
                    </button>
                    <button
                      type="button"
                      aria-pressed={authMode === "signup"}
                      onClick={() => setAuthMode("signup")}
                    >
                      {tx("Бүртгүүлэх", "Sign up")}
                    </button>
                    <button
                      type="button"
                      aria-pressed={authMode === "magic"}
                      onClick={() => setAuthMode("magic")}
                    >
                      Magic Link
                    </button>
                  </div>

                  <form
                    className="form-stack"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void runAuth(async () => {
                        if (authMode === "magic") {
                          const { error } = await client.auth.signInWithOtp({
                            email,
                            options: {
                              emailRedirectTo: window.location.origin,
                            },
                          });
                          if (error) throw new Error(error.message);
                          setAuthNotice(
                            tx(
                              "И-мэйл рүү тань нэвтрэх линк илгээлээ. Шуудангаа шалгана уу!",
                              "Magic link sent! Please check your email.",
                            ),
                          );
                          return;
                        }
                        const res =
                          authMode === "login"
                            ? await client.auth.signInWithPassword({
                                email,
                                password,
                              })
                            : await client.auth.signUp({
                                email,
                                password,
                                options: {
                                  emailRedirectTo: window.location.origin,
                                },
                              });
                        if (res.error) throw new Error(res.error.message);
                        setPassword("");
                        if (authMode === "signup" && !res.data.session) {
                          setAuthNotice(
                            tx(
                              "Бүртгэл баталгаажуулах захидлаа шалгана уу.",
                              "Please check your inbox to confirm your account.",
                            ),
                          );
                        }
                      });
                    }}
                  >
                    <label>
                      {tx("И-мэйл хаяг", "Email address")}
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="student@example.com"
                      />
                    </label>
                    {authMode !== "magic" && (
                      <label>
                        {tx("Нууц үг", "Password")}
                        <input
                          type="password"
                          required
                          minLength={8}
                          autoComplete={
                            authMode === "login"
                              ? "current-password"
                              : "new-password"
                          }
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={tx(
                            "8 ба түүнээс дээш тэмдэгт",
                            "8 or more characters",
                          )}
                        />
                      </label>
                    )}
                    <button className="button primary full" disabled={authBusy}>
                      {authMode === "login"
                        ? tx("Нэвтрэх", "Sign in")
                        : authMode === "signup"
                          ? tx("Бүртгүүлэх", "Sign up")
                          : tx("И-мэйл линк илгээх", "Send magic link")}
                    </button>
                  </form>

                  <div className="auth-divider">{tx("эсвэл", "or")}</div>
                  <button
                    type="button"
                    className="button full flex items-center justify-center gap-2"
                    disabled={authBusy}
                    onClick={() =>
                      void runAuth(async () => {
                        const { error } = await client.auth.signInWithOAuth({
                          provider: "google",
                          options: { redirectTo: window.location.origin },
                        });
                        if (error) throw new Error(error.message);
                      })
                    }
                  >
                    <Mail size={15} />{" "}
                    {tx("Google хаягаар үргэлжлүүлэх", "Continue with Google")}
                  </button>
                </div>
              </details>
            ) : null}

            {/* 1-Tap Google Drive / iCloud / Mobile File Backup & Restore */}
            <div className="rounded-2xl border border-indigo-400/25 bg-indigo-950/25 p-3.5 text-xs">
              <div className="mb-1.5 font-bold text-indigo-200">
                {tx(
                  "☁️ Google Drive / Утас хооронд 1-товчоор нөөцлөх",
                  "☁️ 1-Tap Backup to Google Drive / Files",
                )}
              </div>
              <p className="mb-2.5 text-[11px] leading-relaxed text-slate-300">
                {language === "en" ? (
                  <>
                    Save all subjects, flashcards, and notes directly to{" "}
                    <b>Google Drive</b>, <b>iCloud Files</b>, or your phone
                    without creating an account.
                  </>
                ) : (
                  <>
                    Бүртгэл үүсгэлгүйгээр бүх хичээл, карт, тэмдэглэлээ{" "}
                    <b>Google Drive</b>, <b>iCloud Files</b> эсвэл утас руугаа
                    хадгалж, шинэ төхөөрөмж дээр сэргээнэ.
                  </>
                )}
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={async () => {
                    const exported = store.exportData();
                    const jsonStr = JSON.stringify(exported, null, 2);
                    const fileName = `togtmol-backup-${today}.json`;
                    try {
                      if (navigator.share) {
                        const file = new File([jsonStr], fileName, {
                          type: "application/json",
                        });
                        if (
                          !navigator.canShare ||
                          navigator.canShare({ files: [file] })
                        ) {
                          await navigator.share({
                            title: tx(
                              "TOGTMOL Study OS Нөөц",
                              "TOGTMOL Study OS Backup",
                            ),
                            text: tx(
                              "Google Drive эсвэл Files руу хадгалаарай",
                              "Save to Google Drive or Files",
                            ),
                            files: [file],
                          });
                          setCloudBackupMsg(
                            tx(
                              "✓ Drive / Утас руу амжилттай хуваалцлаа!",
                              "✓ Shared to Drive / Files!",
                            ),
                          );
                          return;
                        }
                      }
                    } catch {
                      /* fallback to direct file download */
                    }
                    downloadJson(exported, fileName);
                    setCloudBackupMsg(
                      tx(
                        "✓ JSON нөөц файл татагдлаа!",
                        "✓ Backup JSON downloaded!",
                      ),
                    );
                  }}
                  className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-indigo-500/25 px-3 py-2 font-bold text-indigo-100 ring-1 ring-indigo-400/35 hover:bg-indigo-500/35"
                >
                  <Download size={14} />{" "}
                  {tx("Drive / Утас руу хадгалах", "Save to Drive / Device")}
                </button>
                <button
                  type="button"
                  onClick={() => restoreInputRef.current?.click()}
                  className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-white/8 px-3 py-2 font-bold text-slate-100 ring-1 ring-white/15 hover:bg-white/15"
                >
                  <Upload size={14} /> {tx("Нөөцөөс сэргээх", "Restore backup")}
                </button>
              </div>
              <input
                ref={restoreInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const raw = await file.text();
                  const ok = await run(
                    () => store.importData(raw),
                    tx(
                      "Нөөц файлыг амжилттай сэргээж нэгтгэлээ! 🎉",
                      "Backup restored and merged! 🎉",
                    ),
                  );
                  setCloudBackupMsg(
                    ok
                      ? tx(
                          "✓ Нөөц файл амжилттай сэргээгдлээ!",
                          "✓ Backup restored!",
                        )
                      : tx(
                          "✕ Файлын бүтэц буруу байна.",
                          "✕ Invalid backup file.",
                        ),
                  );
                  e.target.value = "";
                }}
              />
              {cloudBackupMsg && (
                <p className="mt-2 text-[11px] font-semibold text-emerald-300">
                  {cloudBackupMsg}
                </p>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: GOOGLE AI STUDIO (GEMINI) */}
        {tab === "gemini" && (
          <div className="space-y-3.5">
            <div className="rounded-2xl bg-amber-400/10 p-3.5 text-xs leading-relaxed ring-1 ring-amber-400/30">
              <div className="flex items-center justify-between gap-2 font-bold text-amber-200">
                <span className="flex items-center gap-1.5">
                  <Sparkles size={14} />{" "}
                  {tx(
                    "Бондоок × Google AI Studio (Gemini)",
                    "Bondook × Google AI Studio (Gemini)",
                  )}
                </span>
                {geminiCfg.enabled && (geminiCfg.apiKey || serverHasGemini) && (
                  <span className="flex items-center gap-1 rounded-full bg-emerald-400/20 px-2 py-0.5 text-[10px] text-emerald-300">
                    <CheckCircle2 size={11} /> {tx("Идэвхтэй", "Active")}
                  </span>
                )}
              </div>
              <p className="mt-1.5 opacity-85">
                {tx(
                  "Сонголтоор Google AI Studio холбосноор Бондоок Чат, AI Флашкарт, AI Сорил болон Ухаалаг Төлөвлөгөө нээгдэнэ.",
                  "Optionally connect Google AI Studio to unlock Bondook AI Chat, Flashcard & Quiz generation, and Smart Planning.",
                )}
              </p>
            </div>

            {serverHasGemini && !keyDraft && (
              <div className="rounded-xl bg-emerald-500/15 px-3 py-2 text-xs text-emerald-200 ring-1 ring-emerald-400/30">
                {tx(
                  "✓ Сервер дээр GEMINI_API_KEY тохируулагдсан байна. Шууд холболт шалгаж идэвхжүүлж болно.",
                  "✓ Server GEMINI_API_KEY detected. You can test & activate directly or enter your own key.",
                )}
              </div>
            )}

            <label className="block space-y-1.5 text-xs font-semibold">
              <span className="flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <KeyRound size={13} />{" "}
                  {tx(
                    "Google AI Studio API Түлхүүр",
                    "Google AI Studio API Key",
                  )}
                </span>
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-[11px] text-amber-300 hover:underline"
                >
                  {tx("Үнэгүй түлхүүр авах", "Get free API key")}{" "}
                  <ExternalLink size={11} />
                </a>
              </span>
              <input
                type="password"
                value={keyDraft}
                onChange={(e) => setKeyDraft(e.target.value)}
                placeholder={tx(
                  "AIzaSy... эсвэл AQ.Ab8RN6...",
                  "AIzaSy... or AQ.Ab8RN6...",
                )}
                autoComplete="off"
                className="w-full rounded-xl bg-black/35 px-3 py-2.5 font-mono text-xs ring-1 ring-white/15"
              />
              <small className="block text-[11px] font-normal opacity-65">
                {tx(
                  "Түлхүүр зөвхөн таны энэ төхөөрөмжийн хөтөчид хадгалагдах ба үүлэн серверт хэзээ ч хуулагдахгүй.",
                  "Stored strictly in this browser's localStorage and never synced to cloud storage.",
                )}
              </small>
            </label>

            <label className="block space-y-1.5 text-xs font-semibold">
              <span>
                {tx("Загвар (Gemini Model) сонгох", "Select Gemini Model")}
              </span>
              <select
                value={geminiCfg.model}
                onChange={(e) =>
                  writeGeminiConfig({ model: e.target.value as GeminiModelId })
                }
                className="w-full rounded-xl bg-black/35 px-3 py-2 text-xs ring-1 ring-white/15"
              >
                {GEMINI_MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label} — {m.desc}
                  </option>
                ))}
              </select>
            </label>

            {testResult && (
              <p
                role={testResult.ok ? "status" : "alert"}
                className={`rounded-xl px-3 py-2.5 text-xs ${
                  testResult.ok
                    ? "bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-400/35"
                    : "bg-red-500/15 text-red-200 ring-1 ring-red-400/35"
                }`}
              >
                {testResult.message}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={testBusy}
                onClick={() => void handleSaveAndTestGemini()}
                className="button primary flex-1"
              >
                {testBusy
                  ? tx("Шалгаж байна…", "Testing…")
                  : tx(
                      "⚡ Хадгалаад Холболт Шалгах",
                      "⚡ Save & Test Connection",
                    )}
              </button>
              {(geminiCfg.apiKey || geminiCfg.enabled) && (
                <button
                  type="button"
                  onClick={() => {
                    clearGeminiConfig();
                    setKeyDraft("");
                    setTestResult({
                      ok: true,
                      message: tx(
                        "Төхөөрөмж дээрх Google AI түлхүүрийг устгалаа.",
                        "Removed Google AI key from this device.",
                      ),
                    });
                  }}
                  className="button flex items-center gap-1"
                >
                  <Trash2 size={14} /> {tx("Устгах", "Remove")}
                </button>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: VOICE & TTS SETTINGS */}
        {tab === "voice" && (
          <div className="space-y-3.5">
            <div className="rounded-2xl bg-white/5 p-3.5 text-xs leading-relaxed ring-1 ring-white/10">
              <div className="font-bold">
                {tx(
                  "🎙️ TOGTMOL Voice OS (Монгол · Англи · Япон)",
                  "🎙️ TOGTMOL Voice OS (Mongolian · English · Japanese)",
                )}
              </div>
              <p className="mt-1 opacity-80">
                {tx(
                  "Дээд мөрний 🎙️ товч эсвэл Alt + V дарж хаанаас ч дуу хоолойгоор таймер удирдах, орчны дуу солих, даалгавар/тэмдэглэл бичих боломжтой.",
                  "Press 🎙️ in the header or Alt + V anywhere to control the timer, switch soundscapes, or dictate notes.",
                )}
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold">
                {tx(
                  "🔊 Бондоокийн унших хоолойн өнгө (TTS Preset)",
                  "🔊 Bondook Voice Tone (TTS Preset)",
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {TTS_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setTtsPreset(p.id);
                      try {
                        window.localStorage.setItem("togtmol:tts:preset", p.id);
                      } catch {
                        /* ignore */
                      }
                    }}
                    className={`rounded-xl px-3 py-2.5 text-left text-xs font-semibold ring-1 transition ${
                      ttsPreset === p.id
                        ? "bg-amber-400/20 text-amber-200 ring-amber-400/50"
                        : "bg-white/5 ring-white/10 hover:bg-white/10"
                    }`}
                  >
                    <div>{p.label}</div>
                    <div className="text-[10.5px] opacity-60">
                      {tx(
                        `Хурд ${p.rate}x · Өнгө ${p.pitch}`,
                        `Rate ${p.rate}x · Pitch ${p.pitch}`,
                      )}
                    </div>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  speakText(
                    language === "en"
                      ? "Hi! I'm Bondook. Let's have a calm, focused study session today!"
                      : "Сайн уу? Би Бондоок байна. Өнөөдөр хоёулаа тайван, төвлөрөлтэй суралцъя!",
                    {
                      preset: ttsPreset,
                      lang: language === "en" ? "en-US" : "mn-MN",
                    },
                  )
                }
                className="button small flex items-center gap-1.5"
              >
                <Volume2 size={14} />{" "}
                {tx("Хоолой сонсож шалгах", "Preview voice")}
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
