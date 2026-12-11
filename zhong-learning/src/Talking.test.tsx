/// <reference types="@testing-library/jest-dom" />
import { vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Talking from "./Talking";
import type { WordEntry } from "./types";

const word: WordEntry = {
  wordId: "hsk1-001",
  hanzi: "你",
  pinyin: "nǐ",
  english: "you",
  level: 1,
  example_sentence: "你是学生。",
};

const mockFetch = (data: WordEntry[]) => {
  vi.mocked(fetch).mockResolvedValue({ json: async () => data } as unknown as Response);
};

describe("Talking level selection", () => {
  beforeEach(() => {
    localStorage.clear();
    mockFetch([]);
  });

  it("shows HSK level buttons 1-7", () => {
    render(<Talking />);
    for (let i = 1; i <= 7; i++) {
      expect(screen.getByText(`HSK ${i}`)).toBeInTheDocument();
    }
  });

  it("shows export and import buttons", () => {
    render(<Talking />);
    expect(screen.getByText("Export progress")).toBeInTheDocument();
    expect(screen.getByLabelText(/Import progress/i)).toBeInTheDocument();
  });
});

describe("Talking fallback submit schedules progress", () => {
  beforeEach(() => {
    localStorage.clear();
    mockFetch([word]);
  });

  it("writes speaking progress to localStorage on fallback submit", async () => {
    render(<Talking />);
    fireEvent.click(screen.getByText("HSK 1"));
    await waitFor(() => screen.getByText("Start review"));
    fireEvent.click(screen.getByText("Start review"));
    await waitFor(() => screen.getByText("你"));

    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "你" } });
    fireEvent.keyDown(input, { key: "Enter", code: "Enter" });
    await waitFor(() =>
      expect(localStorage.getItem("zhong_progress|hsk1-001|speaking")).not.toBeNull()
    );
    const entry = JSON.parse(localStorage.getItem("zhong_progress|hsk1-001|speaking")!);
    expect(entry.repetitions).toBe(1);
    expect(entry.interval).toBe(6);
  });
});

describe("Talking import round-trip", () => {
  beforeEach(() => {
    localStorage.clear();
    mockFetch([word]);
  });

  it("import restores progress entries and reports count", async () => {
    const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    render(<Talking />);

    const entry = {
      wordId: "hsk1-001",
      skillType: "speaking",
      interval: 3,
      ease: 2.5,
      nextReview: Date.now() + 86_400_000,
      repetitions: 2,
    };
    localStorage.setItem("zhong_progress|hsk1-001|speaking", JSON.stringify(entry));
    localStorage.clear();

    const file = new File(
      [JSON.stringify({ version: 1, exportedAt: Date.now(), progress: { "zhong_progress|hsk1-001|speaking": entry } })],
      "progress.json",
      { type: "application/json" }
    );
    const importInput = screen.getByLabelText(/Import progress/i);
    fireEvent.change(importInput, { target: { files: [file] } });
    await waitFor(() => expect(alertSpy).toHaveBeenCalledWith("Imported 1 entries"));
    expect(localStorage.getItem("zhong_progress|hsk1-001|speaking")).toBe(JSON.stringify(entry));

    alertSpy.mockRestore();
  });

  it("rejects unsupported export version", async () => {
    const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    render(<Talking />);

    const file = new File(
      [JSON.stringify({ version: 2, exportedAt: Date.now(), progress: {} })],
      "progress.json",
      { type: "application/json" }
    );
    const importInput = screen.getByLabelText(/Import progress/i);
    fireEvent.change(importInput, { target: { files: [file] } });
    await waitFor(() => expect(alertSpy).toHaveBeenCalledWith("Unsupported export version"));

    alertSpy.mockRestore();
  });
});
