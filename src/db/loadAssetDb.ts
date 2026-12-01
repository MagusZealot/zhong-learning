export async function loadAssetDb(): Promise<Uint8Array | null> {
  const candidates: string[] = [
    "/assets/db/hsk.db",
    "assets/db/hsk.db",
    "./assets/db/hsk.db",
  ];

  // Metro asset require (native only); skip on web where `require` is undefined.
  try {
    // @ts-ignore - Metro require for asset files
    const asset: { uri?: string } | string = require("../../assets/db/hsk.db");
    if (typeof asset === "string") {
      candidates.push(asset);
    } else if (asset?.uri) {
      candidates.push(asset.uri);
    }
  } catch {}

  for (const uri of candidates) {
    try {
      const res = await fetch(uri);
      if (res.ok) {
        const buf = await res.arrayBuffer();
        return new Uint8Array(buf);
      }
    } catch {}
  }
  return null;
}
