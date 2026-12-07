// Taleem Player — Public API

// UI
export { default as TaleemUI } from "./taleemUI/TaleemUI.svelte";

// Utilities
export { resolveAssetPaths } from "./utils/resolveAssetPaths.js";
export { preloadImages } from "./utils/preloadImages.js";
export { mapDeckAssets } from "./utils/mapDeckAssets.js";
export { getPlayerSize } from "./utils/getPlayerSize.js";
export { getDeckEndTime } from "./utils/getDeckEndTime.js";
export { getSlideAtTime } from "./utils/getSlideAtTime.js";
export { eqLineArraySchema } from "./specs/slideSchemas.js";
export { validateDeck } from "./specs/index.js";
// Enums
// export { SlideType } from "./enums/index.js";
// export { BackgroundDefaults } from "./enums/index.js";
// Enums
export * from "./enums/index.js";