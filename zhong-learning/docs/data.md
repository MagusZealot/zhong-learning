# Data schema (public/data/hsk.json)

Source: static file committed to `public/data/hsk.json` (no database, no
IndexedDB). Loaded and filtered in memory in the browser.

Level banding: levels 1–6 individually; level 7 = Bands 7–9.

## Entry shape

```ts
interface WordEntry {
  wordId: string;          // e.g. "hsk1-001"
  hanzi: string;
  pinyin: string;          // with tone marks, e.g. "nǐ hǎo"
  english: string;
  level: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  example_sentence: string;
}
```

## Audio

Audio is generated at runtime with `window.speechSynthesis` (`zh-CN`); no
audio is bundled.

## Example

```json
{
  "wordId": "hsk1-001",
  "hanzi": "你好",
  "pinyin": "nǐ hǎo",
  "english": "hello",
  "level": 1,
  "example_sentence": "你好，我是张三。"
}
```
