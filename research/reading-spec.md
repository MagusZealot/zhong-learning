# Reading mode spec

## Prompt state

- Shows the target Hanzi only (simplified), plus optional context: HSK band, part of speech.
- Pinyin, meaning, and example sentence are **hidden**.
- Audio is **not** played automatically; the user taps a speaker button to hear the expo-speech zh-CN audio (on-device, offline).

## Reveal timing

- **Default: manual reveal.** The user taps "Reveal" after attempting recall. This keeps the self-grade honest: Again/Hard/Good/Easy is entered after the user has committed to their own answer, which protects SM-2 integrity.
- **Optional auto-reveal:** a toggle setting "Auto-reveal after delay" (default off). When on, Pinyin/meaning are revealed automatically after `AUTO_REVEAL_DELAY_MS = 8000`. The user can still tap "Reveal" early; the timer cancels.
- Reveal also shows the example sentence (see below) and enables the self-grade buttons.

## Self-grade

- Buttons: Again / Hard / Good / Easy.
- On grade: write to `user_progress` (`skill_type='reading'`) via the SM-2 rule in docs/SRS_RULES.md; `next_review_at` drives the due queue (#17).
- Auto-advance to the next card after a short pause, or manual "Next" — the screen stays on the revealed card until the user grades.

## Example-sentence display

- Hidden in prompt state.
- Shown together with Pinyin/meaning on reveal.
- Formatted as three lines:
  1. `example_cn` — example sentence in Hanzi
  2. `example_pinyin` — pinyin of the example
  3. `example_en` — English translation
- Optional toggle "Show example sentences" (default on); when off, the example block is omitted even after reveal.
- Sentences with no data in the seed DB (`example_cn` null) render nothing.

## Acceptance criteria

- [x] Decision recorded (this document)
- [x] Manual reveal default + optional auto-reveal toggle (8s) decided
- [x] Example-sentence display decided (hidden in prompt; CN/pinyin/EN on reveal)
- [x] No schema change required; SM-2 write via docs/SRS_RULES.md
