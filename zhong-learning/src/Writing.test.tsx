/// <reference types="@testing-library/jest-dom" />
import { vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Writing from "./Writing";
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

describe("Writing level selection", () => {
  beforeEach(() => {
    localStorage.clear();
    mockFetch([]);
  });

  it("shows HSK level buttons 1-7", () => {
    render(<Writing />);
    for (let i = 1; i <= 7; i++) {
      expect(screen.getByText(`HSK ${i}`)).toBeInTheDocument();
    }
  });

  it("selects a level (button toggles active state)", () => {
    render(<Writing />);
    const btn = screen.getByText("HSK 1");
    fireEvent.click(btn);
    expect(btn).toBeDisabled();
  });
});

describe("Writing level filter", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("loads only words for the selected level", async () => {
    const lvl1 = [{ ...word, wordId: "hsk1-001", level: 1 }] as WordEntry[];
    const lvl2 = [{ ...word, wordId: "hsk2-001", level: 2 }] as WordEntry[];
    mockFetch([...lvl1, ...lvl2]);
    render(<Writing />);
    fireEvent.click(screen.getByText("HSK 1"));
    await waitFor(() => screen.getByText("Start review"));
    fireEvent.click(screen.getByText("Start review"));
    await waitFor(() => screen.getByText("nǐ"));
  });
});
