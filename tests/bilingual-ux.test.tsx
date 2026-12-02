// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { IDBFactory } from "fake-indexeddb";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppShell } from "@/components/app-shell";
import { fmtDuration, getBondookTips, levelForXp } from "@/lib/v9/focus";
import { roomById, roomLocalized } from "@/lib/v9/rooms";
import {
  CHANNELS,
  PRESETS,
  channelLocalized,
  presetLocalized,
} from "@/lib/v9/audio-engine";

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  window.localStorage.clear();
  window.location.hash = "#/overview";

  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
  window.scrollTo = vi.fn();

  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.setAttribute("open", "");
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute("open");
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Full Bilingual (MN/EN) & Simplified Desk UX", () => {
  it("localizes durations, XP titles, rooms, channels, presets, and Bondook tips cleanly in both MN and EN", () => {
    expect(fmtDuration(3900, "mn")).toBe("1ц 5мин");
    expect(fmtDuration(3900, "en")).toBe("1h 5m");
    expect(levelForXp(0, "mn").title).toBe("Эхлэгч");
    expect(levelForXp(0, "en").title).toBe("Starter");

    const night = roomById("night");
    expect(roomLocalized(night, "mn").name).toBe("Шөнийн өрөө");
    expect(roomLocalized(night, "en").name).toBe("Night Study");
    expect(roomLocalized(night, "en").tagline).toContain("midnight");

    expect(channelLocalized(CHANNELS[0], "en").name).toBe("Rain");
    expect(presetLocalized(PRESETS[0], "en").name).toBe("Deep Night");
    expect(getBondookTips("en")[0].title).toBe("Active Recall");
  });

  it("switches the entire AppShell, navigation, home widgets, and Profile modal cleanly to English with zero Mongolian regressions", async () => {
    render(<AppShell />);

    // Default Mongolian render
    expect(await screen.findByText("Цагийн систем")).toBeInTheDocument();
    expect(screen.getByText("Дууны систем")).toBeInTheDocument();

    // Switch to English via LanguageSwitcher
    const englishButtons = screen.getAllByRole("button", { name: "English" });
    fireEvent.click(englishButtons[0]);

    // Primary nav, Timer, Soundscape, Breathing, Bondook, Daily Plan, Co-Focus, Exam Countdown, Shelf all translate
    const primaryNav = screen.getByRole("navigation", {
      name: "Primary navigation",
    });
    expect(within(primaryNav).getByText("My Room")).toBeInTheDocument();
    expect(within(primaryNav).getByText("Sound")).toBeInTheDocument();
    expect(within(primaryNav).getByText("Timer")).toBeInTheDocument();
    expect(within(primaryNav).getByText("Knowledge")).toBeInTheDocument();
    expect(within(primaryNav).getByText("Goals")).toBeInTheDocument();
    expect(within(primaryNav).getByText("Statistics")).toBeInTheDocument();

    expect(screen.getByText("Focus Timer")).toBeInTheDocument();
    expect(screen.getByText("Soundscape")).toBeInTheDocument();
    expect(screen.getByText("Breathing Reset")).toBeInTheDocument();
    expect(screen.getByText("My Daily Plan")).toBeInTheDocument();
    expect(screen.getByText("Focus together in sync")).toBeInTheDocument();
    expect(screen.getByText("Exam countdown & daily pace")).toBeInTheDocument();
    expect(screen.getByText(/Desk Collectibles \(0h\)/)).toBeInTheDocument();
    expect(screen.getByText("Privacy")).toBeInTheDocument();
    expect(screen.getByText("Terms")).toBeInTheDocument();

    // Profile modal also renders in English and exposes quick LanguageSwitcher
    fireEvent.click(screen.getByRole("button", { name: "Profile & sign in" }));
    expect(
      await screen.findByText("Profile · Account · Preferences"),
    ).toBeInTheDocument();
    expect(screen.getByText(/Instant Local Profile/)).toBeInTheDocument();
  });

  it("lets learners toggle Simple Desk mode to hide lower widgets and persist preference", async () => {
    render(<AppShell />);
    expect(await screen.findByText("Миний төлөвлөгөө")).toBeInTheDocument();

    const simpleBtn = screen.getByRole("button", { name: /Энгийн харагдац/i });
    fireEvent.click(simpleBtn);

    expect(screen.queryByText("Миний төлөвлөгөө")).not.toBeInTheDocument();
    expect(window.localStorage.getItem("togtmol:home:simple")).toBe("1");
    expect(
      screen.getByRole("button", { name: /Бүх хэсгийг харах/i }),
    ).toBeInTheDocument();
  });
});
