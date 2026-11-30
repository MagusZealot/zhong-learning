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
} from "../hooks/useProgress";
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
  const [loading, setLoading] = useState(true);
  const { fetchSummary } = useProgress(db);

  const load = useCallback(async () => {
    setLoading(true);
    const fetched: Record<number, LevelSummary | null> = {};
    for (let b = 1; b <= 9; b++) {
      fetched[b] = await fetchSummary(skillType, b);
    }
    setSummaries(fetched);
    setLoading(false);
  }, [skillType, fetchSummary]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{skillType} — HSK Dashboard</Text>

      <View style={styles.picker}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((b) => (
          <Pressable
            key={b}
            style={[styles.pill, band === b && styles.activePill]}
            onPress={() => {
              setBand(b);
              onSelectBand(b);
            }}
          >
            <Text
              style={[styles.pillText, band === b && styles.activePillText]}
            >
              {b}
            </Text>
          </Pressable>
        ))}
      </View>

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
  pill: {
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
});
