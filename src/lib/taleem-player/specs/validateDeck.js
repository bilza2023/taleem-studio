import { zodDeck } from "./deckSchema.js";

export function validateDeck(deck) {
  const result = zodDeck.safeParse(deck);

  if (!result.success) {
    return {
      success: false,
      errors: result.error.issues
    };
  }

  return {
    success: true,
    data: result.data
  };
}