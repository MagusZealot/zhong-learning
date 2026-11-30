# zhong-learning

Offline-first HSK 3.0 Chinese learning app (Reading / Writing / Talking) built with React Native + Expo and a pre-bundled SQLite database.

## Tech stack

- React Native 0.75 + Expo
- TypeScript
- sql.js (in-browser/on-device SQLite)
- expo-speech-recognition (Talking mode)
- Jest (tests)

## Prerequisites

- Node.js (LTS)
- [Expo CLI](https://docs.expo.dev/workflow/expo-cli/) (`npm i -g expo-cli`) or use `npx expo`
- For device builds: EAS CLI (`npm i -g eas-cli`) and an Expo account

## Install

```bash
npm install
```

## Seed the database

The app reads a pre-built SQLite file at `assets/db/hsk.db`. Generate it from the HSK 3.0 word dataset:

```bash
node scripts/seed-db.js [input.json] [output.db]
```

- `input.json` — HSK 3.0 words JSON (default: `hsk3_words.json`, from [itsyujay/hsk3-vocabulary](https://github.com/itsyujay/hsk3-vocabulary), CC BY 4.0).
- `output.db` — destination path (default: `assets/db/hsk.db`).

The script writes `vocabulary` and `user_progress` tables plus an index on `hsk3_level`. See `docs/DATABASE.md` for the full schema and field map.

## Run

### Development (Expo Go / dev client)

```bash
npx expo start
```

Then press `w` for web, `i` for iOS simulator, or `a` for Android emulator. Scan the QR code with Expo Go on a physical device.

### EAS development build (Talking mode requires on-device STT)

```bash
eas build --profile development        # physical device
eas build --profile development:simulator  # iOS simulator
```

See `eas.json` for available profiles. The `expo-speech-recognition` plugin configures microphone/speech-recognition permissions in `app.json`.

### Lint & typecheck

```bash
npm run lint
npm run typecheck
npm test
```

## Project layout

```
src/
  app.tsx          # Root tab navigator (Reading / Writing / Talking)
  db/
    sql.ts         # sql.js connection + query/exec helpers
    loadAssetDb.ts # Loads assets/db/hsk.db bytes at runtime
  screens/
    Dashboard.tsx  # Band selection
    WordList.tsx   # Word list for a band/skill
  components/
    ProgressRow.tsx
  hooks/
    useProgress.ts # SM-2 progress updates
scripts/
  seed-db.js       # Builds assets/db/hsk.db from HSK 3.0 JSON
assets/
  db/
    hsk.db         # Pre-built SQLite database (generated, not committed)
docs/
  DATABASE.md      # Schema + seed generation
  SRS_RULES.md     # SM-2 grade mapping (Again / Hard / Good / Easy)
```

## Docs

- `docs/DATABASE.md` — `vocabulary` / `user_progress` schema, field map, seed command.
- `docs/SRS_RULES.md` — SM-2 grade mapping, defaults, status transitions, writing/talking attempt judgment.

## License

HSK 3.0 word data: hsk3-vocabulary by Yujay, CC BY 4.0.
