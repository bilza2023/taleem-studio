
import { DeckVersion, BackgroundDefaults } from "$lib/taleem-player";

export function normalizeDeck(presentation = {}) {
  return {
    version: presentation.version ?? DeckVersion.V3,
    name: presentation.name ?? "",
    theme: presentation.theme ?? "default",
    audio: presentation.audio ?? null,
    background: {
      ...BackgroundDefaults,
      ...(presentation.background ?? {})
    },
    slides: presentation.slides ?? []
  };
}
