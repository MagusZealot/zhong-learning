import { useCallback, useEffect, useState } from "react";
import type { Database } from "../db/sql";
import {
  computeBandReadingMastery,
  deriveUnlockedBands,
} from "../db/bandUnlock";

export type BandUnlock = {
  isUnlocked: (band: number) => boolean;
  unlockedBands: number[];
  masteryPct: (band: number) => number;
  loading: boolean;
};

export function useBandUnlock(db: Database): BandUnlock {
  const [masteryPcts, setMasteryPcts] = useState<Record<number, number>>({});
  const [unlockedBands, setUnlockedBands] = useState<number[]>([1]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const pcts: Record<number, number> = {};
    for (let b = 1; b <= 9; b++) {
      pcts[b] = await computeBandReadingMastery(db, b);
    }
    setMasteryPcts(pcts);
    setUnlockedBands(deriveUnlockedBands(pcts));
    setLoading(false);
  }, [db]);

  useEffect(() => {
    load();
  }, [load]);

  const isUnlocked = useCallback(
    (band: number) => unlockedBands.includes(band),
    [unlockedBands]
  );

  const masteryPct = useCallback(
    (band: number) => masteryPcts[band] ?? 0,
    [masteryPcts]
  );

  return { isUnlocked, unlockedBands, masteryPct, loading };
}
