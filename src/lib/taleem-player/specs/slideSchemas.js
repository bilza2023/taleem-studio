///home/bilal-tariq/00--TALEEM/taleem/src/lib/taleem-player/specs/slideSchemas.js
import { z } from "zod";
import { SlideType, ContentType } from "../enums/index.js";
import {
  zodTableContent,
  zodChartContent,
  zodProgressContent,
  zodIconGridItemContent,
  zodImageGridItemContent,
  zodEqLineItem
} from "./contentSchemas.js";

const C = ContentType;
const S = SlideType;

const textItem = (...names) => z.object({
  name: z.enum(names),
  content: z.string(),
  showAt: z.number().optional()
});

const imageItem = textItem(C.IMAGE);

const baseSlide = {
  start: z.number(),
  end: z.number()
};

const slide = (type, data, extra = {}) => z.object({
  ...baseSlide,
  type: z.literal(type),
  data: z.array(data),
  ...extra
});

// Text slides
const titleAndText = slide(S.TitleAndText, z.union([
  textItem(C.TITLE),
  textItem(C.TEXT)
]));

const bulletList = slide(S.BulletList, textItem(
  C.HEADING,
  C.BULLET
));

const twoColumnText = slide(S.TwoColumnText, textItem(
  C.LEFT,
  C.RIGHT
));

const quoteSlide = slide(S.Quote, textItem(
  C.QUOTE,
  C.AUTHOR
));

// Image slides
const imageSlide = slide(S.ImageSlide, imageItem, {
  layout: z.string().optional()
});

const imageWithText = slide(S.ImageWithText, textItem(
  C.TITLE,
  C.IMAGE,
  C.CAPTION
), {
  layout: z.string().optional()
});

const imageAndBullets = slide(S.ImageAndBullets, textItem(
  C.TITLE,
  C.IMAGE,
  C.BULLET
), {
  layout: z.string().optional()
});

// Structured data slides
const tableSlide = slide(S.Table, z.object({
  name: z.literal(C.TABLE),
  content: zodTableContent,
  showAt: z.number().optional()
}));

const barChartSlide = slide(S.BarChart, z.object({
  name: z.literal(C.CHART),
  content: zodChartContent,
  showAt: z.number().optional()
}));

const progressBarSlide = slide(S.ProgressBar, z.object({
  name: z.literal(C.PROGRESS),
  content: zodProgressContent,
  showAt: z.number().optional()
}));

// Grid slides
const iconGrid = slide(S.IconGrid, z.object({
  name: z.literal(C.ITEM),
  content: zodIconGridItemContent,
  showAt: z.number().optional()
}), {
  columns: z.number().int().positive().optional()
});

const imageGrid = slide(S.ImageGrid, z.object({
  name: z.literal(C.ITEM),
  content: zodImageGridItemContent,
  showAt: z.number().optional()
}), {
  columns: z.number().int().positive().optional()
});

// Equation slide
const eqSlide = slide(S.Eq, zodEqLineItem);

// Narration slide
const narrationSlide = slide(S.NarrationSlide, textItem(
  C.TITLE,
  C.PARA,
  C.HEADING,
  C.IMAGE
));

export const slideSchemas = [
  titleAndText,
  bulletList,
  twoColumnText,
  quoteSlide,
  imageSlide,
  imageWithText,
  imageAndBullets,
  tableSlide,
  barChartSlide,
  progressBarSlide,
  iconGrid,
  imageGrid,
  eqSlide,
  narrationSlide
];

export const zodSlide = z.discriminatedUnion("type", slideSchemas);
export const eqLineArraySchema = z.array(zodEqLineItem);