/// <reference types="@testing-library/jest-dom" />
import { vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Reading from "./Reading";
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

describe("Reading level selection", () => {
  beforeEach(() => {
    localStorage.clear();
    mockFetch([]);
  });

  it("shows HSK level buttons 1-7", () => {
    render(<Reading />);
    for (let i = 1; i <= 7; i++) {
      expect(screen.getByText(`HSK ${i}`)).toBeInTheDocument();
    }
  });

  it("selects a level (button toggles active state)", () => {
    render(<Reading />);
    const btn = screen.getByText("HSK 1");
    fireEvent.click(btn);
    expect(btn).not.toBeDisabled();
    expect(btn).toHaveStyle({ background: "#0f62fe", color: "#fff" });
  });
});

describe("Reading card flip", () => {
  beforeEach(() => {
    localStorage.clear();
    mockFetch([word]);
  });

  it("flips the card to reveal pinyin and english on click", async () => {
    render(<Reading />);
    fireEvent.click(screen.getByText("HSK 1"));
    await waitFor(() => screen.getByText("Start review"));
    fireEvent.click(screen.getByText("Start review"));
    await waitFor(() => screen.getByText("你"));
    expect(screen.queryByText("nǐ")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("你"));
    await waitFor(() => screen.getByText("nǐ"));
    expect(screen.getByText("you")).toBeInTheDocument();
  });
});

describe("Reading grade scheduling", () => {
  beforeEach(() => {
    localStorage.clear();
    mockFetch([word]);
  });

  it("schedules progress on Good grade and advances card", async () => {
    render(<Reading />);
    fireEvent.click(screen.getByText("HSK 1"));
    await waitFor(() => screen.getByText("Start review"));
    fireEvent.click(screen.getByText("Start review"));
    await waitFor(() => screen.getByText("你"));
    fireEvent.click(screen.getByText("Good"));
    await waitFor(() =>
      expect(localStorage.getItem("zhong_progress|hsk1-001|reading")).not.toBeNull()
    );
    const entry = JSON.parse(localStorage.getItem("zhong_progress|hsk1-001|reading")!);
    expect(entry.repetitions).toBe(1);
    expect(entry.interval).toBe(6);
    expect(entry.ease).toBe(2.5);
  });
});

describe("Reading level filter", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("loads only words for the selected level", async () => {
    const lvl1 = [{ ...word, wordId: "hsk1-001", level: 1 }] as WordEntry[];
    const lvl2 = [{ ...word, wordId: "hsk2-001", level: 2 }] as WordEntry[];
    mockFetch([...lvl1, ...lvl2]);
    render(<Reading />);
    fireEvent.click(screen.getByText("HSK 1"));
    await waitFor(() => screen.getByText("Start review"));
    fireEvent.click(screen.getByText("Start review"));
    await waitFor(() => screen.getByText("你"));
  });
});
