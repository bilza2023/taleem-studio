///home/bilal-tariq/00--TALEEM/taleem/src/lib/taleem-player/specs/deckSchema.js
import { z } from "zod";
import {
  DeckVersion,
  TaleemPlayerThemes
} from "../enums/index.js";
import { zodSlide } from "./slideSchemas.js";

export const zodBackground = z.object({
  backgroundColor: z.string().optional(),
  backgroundImage: z.string().nullable().optional(),
  backgroundImageOpacity: z.number().min(0).max(1).optional()
});

export const zodDeck = z.object({
  version: z.literal(DeckVersion.V3),
  name: z.string(),
  theme: z.enum(Object.values(TaleemPlayerThemes)),
 audio: z.string().nullable().optional(),
  background: zodBackground.optional(),
  slides: z.array(zodSlide).min(1)
});