
import { mapDeckAssets } from "./mapDeckAssets.js";

export function resolveAssetPaths(deck, assetBase) {
  if (!deck) return deck;
  if (!assetBase || typeof assetBase !== "string") {
    throw new TypeError("assetBase must be a non-empty string");
  }

  const base = assetBase.endsWith("/") ? assetBase : `${assetBase}/`;

  function resolvePath(src) {
    if (!src || typeof src !== "string") return src;

    // Already-resolved or embedded assets
    if (/^(https?:|data:|blob:|\/\/)/i.test(src)) return src;
    if (src.startsWith(base) || src.startsWith("/content/")) return src;

    // Legacy image path
    if (src.startsWith("/images/")) {
      return base + src.slice("/images/".length);
    }

    // Other absolute or relative paths
    return base + src.replace(/^\/+/, "");
  }

  return mapDeckAssets(deck, resolvePath);
}
