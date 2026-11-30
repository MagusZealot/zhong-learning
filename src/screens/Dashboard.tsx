import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import type { Database } from "../db/sql";
import {
  useProgress,
  type SkillType,
  type LevelSummary,
  fetchDueTotal,
  fetchDueByLevel,
} from "../hooks/useProgress";
import { useBandUnlock } from "../hooks/useBandUnlock";
import { ProgressRow } from "../components/ProgressRow";

type Props = {
  db: Database;
  skillType: SkillType;
  onSelectBand: (band: number) => void;
};

export function Dashboard({ db, skillType, onSelectBand }: Props) {
  const [band, setBand] = useState(1);
  const [summaries, setSummaries] = useState<
    Record<number, LevelSummary | null>
  >({});
  const [dueByLevel, setDueByLevel] = useState<Record<number, number>>({});
  const [dueTotal, setDueTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [cue, setCue] = useState<string | null>(null);
  const { fetchSummary } = useProgress(db);
  const { isUnlocked, loading: unlockLoading } = useBandUnlock(db);

  const load = useCallback(async () => {
    setLoading(true);
    const now = Date.now();
    const fetched: Record<number, LevelSummary | null> = {};
    for (let b = 1; b <= 9; b++) {
      fetched[b] = await fetchSummary(skillType, b);
    }
    const [total, byLevel] = await Promise.all([
      fetchDueTotal(db, now),
      fetchDueByLevel(db, now),
    ]);
    setSummaries(fetched);
    setDueByLevel(byLevel);
    setDueTotal(total);
    setLoading(false);
  }, [skillType, db, fetchSummary]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading || unlockLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const handleSelectBand = (b: number) => {
    if (!isUnlocked(b)) {
      setCue(`Complete band ${b - 1} to unlock`);
      return;
    }
    setCue(null);
    setBand(b);
    onSelectBand(b);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{skillType} — HSK Dashboard</Text>

      {dueTotal > 0 && (
        <View style={styles.totalBadgeContainer}>
          <Text style={styles.totalBadge}>Total due: {dueTotal}</Text>
        </View>
      )}

      <View style={styles.picker}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((b) => {
          const count = dueByLevel[b] ?? 0;
          const enabled = isUnlocked(b);
          return (
            <Pressable
              key={b}
              disabled={!enabled}
              style={[
                styles.pill,
                band === b && styles.activePill,
                !enabled && styles.lockedPill,
              ]}
              onPress={() => handleSelectBand(b)}
            >
              <Text
                style={[
                  styles.pillText,
                  band === b && styles.activePillText,
                  !enabled && styles.lockedPillText,
                ]}
              >
                {b}
              </Text>
              {count > 0 && enabled && (
                <Text style={styles.bandBadge}>{count}</Text>
              )}
            </Pressable>
          );
        })}
      </View>

      {cue && <Text style={styles.cue}>{cue}</Text>}

      <FlatList
        data={[band]}
        keyExtractor={() => "row"}
        renderItem={({ item }) => (
          <ProgressRow band={item} summary={summaries[item] ?? null} />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 56 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  title: {
    fontSize: 20,
    fontWeight: "700",
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  picker: {
    flexDirection: "row",
    paddingHorizontal: 12,
    gap: 8,
    marginBottom: 12,
  },
  totalBadgeContainer: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  totalBadge: {
    fontSize: 18,
    fontWeight: "700",
    color: "#b00020",
  },
  bandBadge: {
    position: "absolute",
    top: -6,
    right: -6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#b00020",
    alignItems: "center",
    justifyContent: "center",
  },
  pill: {
    position: "relative",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    alignItems: "center",
  },
  activePill: { backgroundColor: "#0a7ea6", borderColor: "#0a7ea6" },
  pillText: { fontSize: 14, color: "#333" },
  activePillText: { color: "#fff", fontWeight: "700" },
  lockedPill: {
    opacity: 0.5,
    borderColor: "#999",
  },
  lockedPillText: { color: "#999" },
  cue: {
    paddingHorizontal: 16,
    marginTop: 4,
    fontSize: 12,
    color: "#b00020",
  },
});
