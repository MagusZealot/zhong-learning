/**
 * Loads the pre-built offline DB from assets/db/hsk.db.
 *
 * Note: plain React Native + sql.js has no built-in asset reader. In an Expo
 * project this would use expo-file-system (FileSystem.readAsStringAsync with
 * encoding: FileSystem.EncodingType.Base64) or react-native-fs. This stub
 * attempts a relative fetch (works when the DB is bundled/copied to the public
 * output) and falls back to an empty in-memory DB so the UI still renders.
 */
export async function loadAssetDb(
  dbPath = "assets/db/hsk.db"
): Promise<Uint8Array | null> {
  try {
    const res = await fetch(dbPath);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}
