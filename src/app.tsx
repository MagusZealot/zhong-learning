import { useState, useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import { openDb } from "./db/sql";
import { loadAssetDb } from "./db/loadAssetDb";
import { Dashboard } from "./screens/Dashboard";
import { WordList } from "./screens/WordList";
import { Reading } from "./screens/Reading";
import { Talking } from "./screens/Talking";
import { Writing } from "./screens/Writing";
import type { Database } from "./db/sql";
import type { Word } from "./hooks/useProgress";

type Tab = "reading" | "writing" | "speaking";
type Screen = "dashboard" | "wordlist" | "study";

const TABS: Record<Tab, string> = {
  reading: "Reading",
  writing: "Writing",
  speaking: "Talking",
};

export default function App() {
  const [tab, setTab] = useState<Tab>("reading");
  const [screen, setScreen] = useState<Screen>("dashboard");
  const [band, setBand] = useState(1);
  const [studyWord, setStudyWord] = useState<Word | null>(null);
  const [db, setDb] = useState<Database | null>(null);
  const [dbLoading, setDbLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setDbLoading(true);
      const bytes = await loadAssetDb();
      const database = await openDb(bytes ?? undefined);
      if (!cancelled) {
        setDb(database);
        setDbLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const onSelectWord = (w: Word) => {
    setStudyWord(w);
    setScreen("study");
  };
  const onBackFromStudy = () => {
    setScreen("wordlist");
    setStudyWord(null);
  };

  if (dbLoading || !db) {
    return (
      <View style={styles.center}>
        <Text>Loading database…</Text>
      </View>
    );
  }

  const studyScreen = () => {
    if (!studyWord) {
      return null;
    }
    if (tab === "reading") {
      return <Reading db={db} word={studyWord} onBack={onBackFromStudy} />;
    }
    if (tab === "writing") {
      return <Writing db={db} word={studyWord} onBack={onBackFromStudy} />;
    }
    if (tab === "speaking") {
      return <Talking db={db} word={studyWord} onBack={onBackFromStudy} />;
    }
    return null;
  };

  return (
    <View style={styles.container}>
      <View style={styles.tabBar}>
        {Object.entries(TABS).map(([key, label]) => (
          <View key={key}>
            <Text
              style={[styles.tabLabel, tab === key && styles.activeTabLabel]}
              onPress={() => setTab(key as Tab)}
            >
              {label}
            </Text>
          </View>
        ))}
      </View>

      {screen === "dashboard" ? (
        <Dashboard
          db={db}
          skillType={tab}
          onSelectBand={(b) => {
            setBand(b);
            setScreen("wordlist");
          }}
        />
      ) : screen === "study" ? (
        (studyScreen() ?? (
          <WordList
            db={db}
            skillType={tab}
            band={band}
            onBack={() => setScreen("dashboard")}
            onSelectWord={onSelectWord}
          />
        ))
      ) : (
        <WordList
          db={db}
          skillType={tab}
          band={band}
          onBack={() => setScreen("dashboard")}
          onSelectWord={onSelectWord}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  tabBar: {
    flexDirection: "row",
    justifyContent: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e5e5",
  },
  tabLabel: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    marginHorizontal: 6,
    fontSize: 14,
    color: "#333",
  },
  activeTabLabel: { color: "#0a7ea6", fontWeight: "700" },
});
