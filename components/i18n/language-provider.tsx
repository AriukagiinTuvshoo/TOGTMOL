"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import {
  isLanguage,
  readLanguage,
  saveLanguage,
  type Language,
} from "@/lib/i18n/config";
import { translate, type TranslationKey } from "@/lib/i18n/dictionary";
import {
  formatDate,
  formatMonth,
  formatNumber,
  formatTime,
  formatWeekday,
} from "@/lib/i18n/format";

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey) => string;
  tx: (mn: string, en: string) => string;
  formatDate: (
    value: Date | number | string,
    options?: Intl.DateTimeFormatOptions,
  ) => string;
  formatMonth: (value: Date | number | string) => string;
  formatWeekday: (value: Date | number | string, short?: boolean) => string;
  formatTime: (value: Date | number | string) => string;
  formatNumber: (value: number) => string;
};

const Context = createContext<LanguageContextValue | null>(null);
const listeners = new Set<() => void>();

function currentLanguage(): Language {
  if (typeof window === "undefined") return "mn";
  return readLanguage(window.localStorage) ?? "mn";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getServerLanguage() {
  return "mn" as const;
}

function notifyLanguageChange() {
  for (const listener of listeners) listener();
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const language = useSyncExternalStore(
    subscribe,
    currentLanguage,
    getServerLanguage,
  );

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dataset.language = language;
    document.documentElement.dir = "ltr";
    // Titles belong to the route metadata and to the active view in AppShell.
    // Setting one here would win over both, because this effect runs after
    // the child effects that render the current page.
  }, [language]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (
        event.key === "togtmol-language" &&
        (event.newValue === null || isLanguage(event.newValue))
      ) {
        notifyLanguageChange();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setLanguage = useCallback((next: Language) => {
    saveLanguage(
      next,
      typeof window === "undefined" ? undefined : window.localStorage,
    );
    notifyLanguageChange();
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      t: (key) => translate(language, key),
      tx: (mn, en) => (language === "en" ? en : mn),
      formatDate: (value, options) => formatDate(value, language, options),
      formatMonth: (value) => formatMonth(value, language),
      formatWeekday: (value, short) => formatWeekday(value, language, short),
      formatTime: (value) => formatTime(value, language),
      formatNumber: (value) => formatNumber(value, language),
    }),
    [language, setLanguage],
  );

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

const DEFAULT_CONTEXT: LanguageContextValue = {
  language: "mn",
  setLanguage: () => {},
  t: (key) => translate("mn", key),
  tx: (mn) => mn,
  formatDate: (value, options) => formatDate(value, "mn", options),
  formatMonth: (value) => formatMonth(value, "mn"),
  formatWeekday: (value, short) => formatWeekday(value, "mn", short),
  formatTime: (value) => formatTime(value, "mn"),
  formatNumber: (value) => formatNumber(value, "mn"),
};

export function useI18n() {
  return useContext(Context) ?? DEFAULT_CONTEXT;
}
