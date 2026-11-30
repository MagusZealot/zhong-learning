import { View, Text, StyleSheet } from "react-native";
import type { LevelSummary } from "../hooks/useProgress";

type Props = {
  band: number;
  summary: LevelSummary | null;
};

export function ProgressRow({ band, summary }: Props) {
  const total = summary?.total ?? 0;
  const mastered = summary?.mastered ?? 0;
  const pct = total > 0 ? Math.round((mastered / total) * 100) : 0;

  return (
    <View style={styles.row}>
      <Text style={styles.band}>Band {band}</Text>
      <Text style={styles.count}>
        {mastered} / {total} mastered ({pct}%)
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e5e5",
  },
  band: {
    fontSize: 16,
    fontWeight: "600",
  },
  count: {
    fontSize: 14,
    color: "#666",
  },
});
