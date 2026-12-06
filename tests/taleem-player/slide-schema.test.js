import { describe, it, expect } from "vitest";
import { zodSlide } from "../../src/lib/taleem-player/specs/index.js";

const slides = [
  {
    type: "titleAndText",
    data: [{ name: "title", content: "Introduction" }, { name: "text", content: "Welcome" }]
  },
  {
    type: "bulletList",
    data: [{ name: "heading", content: "Features" }, { name: "bullet", content: "First point" }]
  },
  {
    type: "twoColumnText",
    data: [{ name: "left", content: "Left side" }, { name: "right", content: "Right side" }]
  },
  {
    type: "quoteSlide",
    data: [{ name: "quote", content: "Learning is important" }, { name: "author", content: "Taleem" }]
  },
  {
    type: "imageSlide",
    layout: "cover",
    data: [{ name: "image", content: "image.webp" }]
  },
  {
    type: "imageWithText",
    layout: "text-top",
    data: [{ name: "title", content: "Title" }, { name: "image", content: "image.webp" }]
  },
  {
    type: "imageAndBullets",
    layout: "image-left",
    data: [{ name: "image", content: "image.webp" }, { name: "bullet", content: "Point" }]
  },
  {
    type: "table",
    data: [{ name: "table", content: [["Name", "Role"], ["Taleem", "Education"]] }]
  },
  {
    type: "barChart",
    data: [{ name: "chart", content: [{ label: "A", value: 10 }, { label: "B", value: 20 }] }]
  },
  {
    type: "progressBar",
    data: [{ name: "progress", content: { label: "Progress", value: 60 } }]
  },
  {
    type: "iconGrid",
    columns: 2,
    data: [{ name: "item", content: { icon: "📘", text: "Learning" } }]
  },
  {
    type: "imageGrid",
    columns: 2,
    data: [{ name: "item", content: { image: "image.webp", caption: "Image" } }]
  },
  {
    type: "eq",
    data: [{ name: "math", content: "a + b", spItems: [{ name: "text", content: "Explanation" }] }]
  },
  {
    type: "narrationSlide",
    data: [{ name: "title", content: "Introduction" }, { name: "para", content: "Narration text" }]
  }
].map(slide => ({ start: 0, end: 10, ...slide }));

describe("Taleem Player - Slide Schemas", () => {
  it.each(slides)("accepts a valid $type slide", slide => {
    expect(zodSlide.safeParse(slide).success).toBe(true);
  });

  it("rejects an unknown slide type", () => {
    const result = zodSlide.safeParse({
      type: "unknown",
      start: 0,
      end: 10,
      data: []
    });

    expect(result.success).toBe(false);
  });

  it("rejects non-numeric slide timing", () => {
    const result = zodSlide.safeParse({
      type: "titleAndText",
      start: "zero",
      end: 10,
      data: [{ name: "title", content: "Hello" }]
    });

    expect(result.success).toBe(false);
  });

  it("rejects invalid table content", () => {
    const result = zodSlide.safeParse({
      type: "table",
      start: 0,
      end: 10,
      data: [{ name: "table", content: "not a table" }]
    });

    expect(result.success).toBe(false);
  });

  it("rejects invalid chart values", () => {
    const result = zodSlide.safeParse({
      type: "barChart",
      start: 0,
      end: 10,
      data: [{ name: "chart", content: [{ label: "A", value: "ten" }] }]
    });

    expect(result.success).toBe(false);
  });

  it("rejects invalid EQ line types", () => {
    const result = zodSlide.safeParse({
      type: "eq",
      start: 0,
      end: 10,
      data: [{ name: "unknown", content: "a + b" }]
    });

    expect(result.success).toBe(false);
  });
});