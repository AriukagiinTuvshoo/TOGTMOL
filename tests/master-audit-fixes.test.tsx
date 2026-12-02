// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import React from "react";
import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { StudyProvider, useStudy } from "@/hooks/use-study";
import { AccountProvider } from "@/hooks/use-account";
import { LanguageProvider } from "@/components/i18n/language-provider";
import { ExamCountdown } from "@/components/v9/exam-countdown";
import { AuthModal } from "@/components/v9/auth-modal";
import { KnowledgeGraph } from "@/components/v9/knowledge-graph";
import * as geminiModule from "@/lib/assistant/gemini";

beforeEach(() => {
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
  vi.stubGlobal("indexedDB", new IDBFactory());
  vi.stubGlobal("BroadcastChannel", undefined);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  window.scrollTo = vi.fn();
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function ExamTestHarness({ failMutate }: { failMutate: boolean }) {
  const { store } = useStudy();
  React.useEffect(() => {
    if (!failMutate) return;
    const spy = vi
      .spyOn(store, "mutate")
      .mockRejectedValue(new Error("Хадгалалт түр тасарлаа"));
    return () => spy.mockRestore();
  }, [failMutate, store]);
  return <ExamCountdown />;
}

describe("Master audit regression fixes", () => {
  it("preserves ExamCountdown form input when persistence fails", async () => {
    render(
      <LanguageProvider>
        <StudyProvider>
          <ExamTestHarness failMutate />
        </StudyProvider>
      </LanguageProvider>,
    );

    const openBtn = await screen.findByRole("button", {
      name: /\+ Шалгалт нэмэх/i,
    });
    fireEvent.click(openBtn);

    const titleInput = screen.getByPlaceholderText(/JLPT N2/i);
    fireEvent.change(titleInput, { target: { value: "JLPT N2 Шалгалт" } });

    const dateInput = document.querySelector(
      'input[type="date"]',
    ) as HTMLInputElement;
    expect(dateInput).not.toBeNull();
    fireEvent.change(dateInput, { target: { value: "2026-12-20" } });

    fireEvent.click(screen.getByRole("button", { name: /Хадгалах/i }));

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/JLPT N2/i)).toHaveValue(
        "JLPT N2 Шалгалт",
      );
    });
  });

  it("does not persist Gemini config or enable Online AI when connection test fails", async () => {
    vi.spyOn(geminiModule, "testGeminiConnection").mockResolvedValue({
      ok: false,
      error: "API түлхүүр буруу байна.",
    });

    render(
      <LanguageProvider>
        <StudyProvider>
          <AccountProvider>
            <AuthModal initialTab="gemini" onClose={() => {}} />
          </AccountProvider>
        </StudyProvider>
      </LanguageProvider>,
    );

    const keyInput = await screen.findByPlaceholderText(/AIzaSy/i);
    fireEvent.change(keyInput, { target: { value: "AIzaSyInvalidKey12345" } });

    fireEvent.click(
      screen.getByRole("button", { name: /Хадгалаад Холболт Шалгах/i }),
    );

    await screen.findByText(/API түлхүүр буруу байна/i);
    expect(geminiModule.readGeminiConfig().enabled).toBe(false);
    expect(geminiModule.readGeminiConfig().apiKey).toBe("");
  });

  it("renders Mongolian heading in KnowledgeGraph instead of English Knowledge Map", () => {
    render(
      <LanguageProvider>
        <KnowledgeGraph
          subjects={[]}
          records={[]}
          today="2026-11-28"
          onSelectSubject={() => {}}
          onReviewDeck={() => {}}
        />
      </LanguageProvider>,
    );
    expect(screen.getByText(/Мэдлэгийн зураг/i)).toBeInTheDocument();
    expect(screen.queryByText(/Knowledge Map/i)).not.toBeInTheDocument();
  });
});
