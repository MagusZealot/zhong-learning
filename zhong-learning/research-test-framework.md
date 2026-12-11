# Research findings: test framework for SRS + component tests

Ticket: https://github.com/MagusZealot/zhong-learning/issues/64
Map: https://github.com/MagusZealot/zhong-learning/issues/60

## Recommendation

| Decision | Choice |
|---|---|
| Test runner | **Vitest** (Vite-native) |
| Config | `test` block in existing `vite.config.ts` |
| Component library | React Testing Library (`@testing-library/react` + `@testing-library/dom`) |
| DOM assertions | `@testing-library/jest-dom` (`/vitest` variant in setup file) |
| Test env | `jsdom` |
| Test file convention | Colocated: `src/**/*.test.ts` / `*.test.tsx` |
| `test` script | `"test": "vitest run"` |

## Version constraint (critical)

`vitest@5` peer-deps: `vite: ^6.4.0 || ^7 || ^8`, `node: ^22.12 || ^24 || >=26`. Repo is on `vite: ^5.4.0` (Node v26.2.0 ✓).

- Path A (recommended long-term): upgrade Vite to 6/7/8, then `bun add -D vitest@latest jsdom @testing-library/react @testing-library/dom @testing-library/jest-dom@8`.
- Path B (no Vite upgrade): pin `vitest@4` + `@testing-library/jest-dom@7`.

## Vitest vs Jest (for this stack)

- Vitest is powered by Vite; reuses `vite.config.ts` — single transformation pipeline across dev/build/test. Jest needs a second pipeline (not justifiable for a Vite app).
- Vitest provides a Jest-compatible API (`vi.fn`, `vi.mock`, `vi.spyOn`, `describe/it/expect`) — drop-in replacement in most projects.
- Default watch mode with HMR; `vitest run` for CI. Worker-thread parallelism; faster than Jest in most cases.

## Mocking strategy

**`localStorage`**: jsdom implements it; `readProgress`/`writeProgress` work in jsdom env. Clear in setup/`beforeEach` (`localStorage.clear()`).

**`hanzi-writer`**: Heavy DOM/canvas library. Mock the module with `vi.mock('hanzi-writer', ...)`. Do not render the real writer in unit tests.

**`SpeechRecognition` / `webkitSpeechRecognition` / `window.speechSynthesis`**: Not implemented in jsdom. Stub globals directly (do NOT use MSW — MSW mocks HTTP, not browser APIs):
```ts
globalThis.webkitSpeechRecognition = vi.fn(() => ({ start: vi.fn(), stop: vi.fn(), abort: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), onresult: null, onerror: null, onend: null }));
globalThis.SpeechRecognition = globalThis.webkitSpeechRecognition;
globalThis.speechSynthesis = { speak: vi.fn(), cancel: vi.fn(), getVoices: vi.fn(() => []) };
```

**`Date.now()`**: use `vi.setSystemTime(...)` for deterministic `nextReview`/`isDue` assertions.

## Config & setup

`vite.config.ts`:
```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  base: "/zhong-learning/",
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
  },
});
```
`vitest.setup.ts` (root): `import '@testing-library/jest-dom/vitest'` once, plus global mocks (speech APIs, localStorage reset).

## Source URLs

1. https://vitest.dev/guide/
2. https://vitest.dev/guide/why
3. https://vitest.dev/guide/comparisons
4. https://vitest.dev/guide/migration/jest
5. https://vitest.dev/guide/mocking
6. https://vitest.dev/guide/environment
7. https://registry.npmjs.org/vitest/latest
8. https://testing-library.com/docs/react-testing-library/intro/
9. https://testing-library.com/docs/react-testing-library/setup/
10. https://github.com/testing-library/jest-dom
