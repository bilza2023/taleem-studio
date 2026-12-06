
import { z } from "zod";
import { EqLineType, EqSidePanelType } from "../enums/index.js";

// Basic content
export const zodTextContent = z.string();

// Table: array of rows, each containing strings
export const zodTableContent = z.array(
  z.array(z.string())
);

// Chart: array of label/value pairs
export const zodChartItemContent = z.object({
  label: z.string(),
  value: z.number()
});

export const zodChartContent = z.array(zodChartItemContent);

// Progress bar
export const zodProgressContent = z.object({
  label: z.string(),
  value: z.number()
});

// Icon grid item
export const zodIconGridItemContent = z.object({
  icon: z.string(),
  text: z.string()
});

// Image grid item
export const zodImageGridItemContent = z.object({
  image: z.string(),
  caption: z.string().optional()
});

// EQ side-panel item
export const zodEqSidePanelItem = z.object({
  name: z.enum(Object.values(EqSidePanelType)),
  content: z.string()
});

// EQ slide data item
export const zodEqLineItem = z.object({
  name: z.enum(Object.values(EqLineType)),
  content: z.string(),
  showAt: z.number().optional(),
  spItems: z.array(zodEqSidePanelItem).optional()
});

// Common data item fields
export const zodBaseDataItem = z.object({
  name: z.string(),
  content: z.unknown(),
  showAt: z.number().optional()
});
