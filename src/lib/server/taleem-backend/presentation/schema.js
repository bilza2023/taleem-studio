
import { z } from "zod";

const time = z.number().finite().nonnegative();

const item = z.object({
  name: z.string(),
  showAt: time.optional()
});

const slide = z.object({
  type: z.string(),
  start: time,
  end: time,
  data: z.array(item)
}).refine(s => s.end > s.start, {
  path: ["end"],
  message: "Slide end must be greater than start"
});

export const zodPresentation = z.object({
  version: z.literal("presentation-v1"),
  slides: z.array(slide).min(1)
});