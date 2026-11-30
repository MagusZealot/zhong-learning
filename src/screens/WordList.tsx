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
import { useWords, type Word, type SkillType } from "../hooks/useProgress";

type Props = {
  db: Database;
  skillType: SkillType;
  band: number;
  onBack: () => void;
  onSelectWord?: (word: Word) => void;
};

export function WordList({ db, skillType, band, onBack, onSelectWord }: Props) {
  const [words, setWords] = useState<Word[]>([]);
  const [loading, setLoading] = useState(true);
  const { fetchWords } = useWords(db);

  const load = useCallback(async () => {
    setLoading(true);
    const fetched = await fetchWords(skillType, band);
    setWords(fetched);
    setLoading(false);
  }, [skillType, band, fetchWords]);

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
      <Pressable style={styles.back} onPress={onBack}>
        <Text style={styles.backText}>← Back to {skillType}</Text>
      </Pressable>

      <Text style={styles.title}>
        Band {band} — {skillType}
      </Text>

      <FlatList
        data={words}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Pressable
            style={styles.row}
            onPress={() => {
              onSelectWord?.(item);
            }}
          >
            <Text style={styles.word}>{item.simplified}</Text>
            <Text style={styles.meta}>
              {item.pinyin} · {item.part_of_speech}
            </Text>
            <Text style={styles.def}>{item.definitions}</Text>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 56, paddingHorizontal: 16 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  back: { marginBottom: 8, alignSelf: "flex-start" },
  backText: { fontSize: 14, color: "#0a7ea6" },
  title: { fontSize: 18, fontWeight: "700", marginBottom: 12 },
  row: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e5e5",
  },
  word: { fontSize: 18, fontWeight: "600" },
  meta: { fontSize: 13, color: "#666", marginTop: 2 },
  def: { fontSize: 14, color: "#333", marginTop: 4 },
});
