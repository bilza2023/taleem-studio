
<script>
  import Editor from "$lib/teachers-editor/Editor.svelte";
import { onMount } from "svelte";
import { send } from "$lib/send";
import { config } from "$lib/config";
const ASSET_BASE = "/content/images/";

let images = [];

async function imagesList() {
  const data = await send("svg", "list", {
    page: 1,
    pageSize: 200,
    full: true
  });

  const base = config.basePath || "";

  images = data.items.map(svg => ({
    slug: `${base}/content/images/${svg.slug}`,
    url: `${base}/content/images/${svg.slug}`,
    type: "SVG",
    title: svg.title,
    body: svg.body
  }));

  console.log("SVG MEDIA LIST:", images);
  console.log("FIRST SVG:", images[0]);

  return images;
}

onMount(imagesList);

  const deck = {
    version: "deck-v3",
    name: "Golden Deck V1 – Full Schema Coverage",
    theme: "blue",
    audio: "music.opus",
    background: {
      backgroundColor: "#010214",
      backgroundImage: "banner.webp",
      backgroundImageOpacity: 0.09
    },
    slides: [
      { type: "titleAndText", start: 0, end: 10, data: [
        { name: "title", content: "Taleem Project - Golden Deck", showAt: 0 },
        { name: "text", content: "A simple, calm way to present ideas", showAt: 0 }
      ]},
      { type: "bulletList", start: 10, end: 20, data: [
        { name: "heading", content: "Principles of learning", showAt: 10 },
        { name: "bullet", content: "Each slide is carefully prepared information", showAt: 10 },
        { name: "bullet", content: "The system only shows what is written", showAt: 12 },
        { name: "bullet", content: "Nothing changes behind the scenes", showAt: 14 },
        { name: "bullet", content: "The author controls when ideas appear", showAt: 16 },
        { name: "bullet", content: "The same lesson looks the same everywhere", showAt: 18 }
      ]},
      { type: "twoColumnText", start: 20, end: 30, data: [
        { name: "left", content: "taleem-browser shows one complete slide at a time. Each slide appears fully, clear, and ready to read.", showAt: 20 },
        { name: "right", content: "taleem-player shows content gradually, like a video. Ideas appear step by step as the lesson moves forward.", showAt: 20 }
      ]},
      { type: "quoteSlide", start: 30, end: 40, data: [
        { name: "quote", content: "Clarity makes learning easier for everyone.", showAt: 30 },
        { name: "author", content: "— Taleem", showAt: 30 }
      ]},
      { type: "imageSlide", layout: "cover", start: 40, end: 50, data: [
        { name: "image", content: "wood.jpg", showAt: 40 }
      ]},
      { type: "imageWithText", layout: "text-top", start: 50, end: 60, data: [
        { name: "title", content: "Learning with Visual Support", showAt: 50 },
        { name: "image", content: "wood.jpg", showAt: 50 }
      ]},
      { type: "imageAndBullets", layout: "image-left", start: 60, end: 70, data: [
        { name: "image", content: "taleem.webp", showAt: 60 },
        { name: "bullet", content: "First point", showAt: 60 },
        { name: "bullet", content: "Second point", showAt: 63 },
        { name: "bullet", content: "Third point", showAt: 66 }
      ]},
      { type: "table", start: 70, end: 80, data: [{
        name: "table", content: [
          ["Layer", "Role"],
          ["taleem-core", "Schema for JSON"],
          ["taleem-slides", "Render – JSON to HTML"],
          ["taleem-browser", "Index-based presentations"],
          ["taleem-player", "Time-based presentations"]
        ], showAt: 70
      }]},
      { type: "barChart", start: 80, end: 90, data: [{
        name: "chart", content: [
          { label: "Excellent", value: 4 },
          { label: "Good", value: 6 },
          { label: "Average", value: 5 },
          { label: "Needs improvement", value: 2 }
        ], showAt: 80
      }]},
      { type: "progressBar", start: 90, end: 100, data: [{
        name: "progress", content: { label: "Lesson Coverage", value: 60 }, showAt: 90
      }]},
      { type: "iconGrid", columns: 2, start: 100, end: 110, data: [
        { name: "item", content: { icon: "🧠", text: "Focus" }, showAt: 100 },
        { name: "item", content: { icon: "📘", text: "Clarity" }, showAt: 102 },
        { name: "item", content: { icon: "⏱️", text: "Pace" }, showAt: 104 },
        { name: "item", content: { icon: "🎯", text: "Understanding" }, showAt: 106 }
      ]},
      { type: "eq", start: 110, end: 120, data: [
        { name: "heading", content: "Eq Slide - under construction", showAt: 110, spItems: [
          { name: "text", content: "Text content for side panel." },
          { name: "image", content: "wood.jpg" }
        ]},
        { name: "math", content: "(a+b)(a+b)", showAt: 112, spItems: [
          { name: "text", content: "The square means the bracket is multiplied by itself." },
          { name: "image", content: "taleem.webp" }
        ]},
        { name: "math", content: "(a+b)^2", showAt: 114, spItems: [
          { name: "text", content: "The square means the bracket is multiplied by itself." },
          { name: "image", content: "class.webp" }
        ]},
        { name: "math", content: "(a+b)^2", showAt: 116, spItems: [
          { name: "text", content: "some other content" },
          { name: "math", content: "x^33+y^66=z^7" },
          { name: "image", content: "banner.webp" }
        ]},
        { name: "math", content: "(a+b)^2 + (a-b)^34 = z^7", showAt: 118, spItems: [
          { name: "text", content: "This content is a bit longer than others and we shd make it yellow" },
          { name: "math", content: "x^33+y^66=z^7" },
          { name: "image", content: "wood.jpg" }
        ]}
      ]},
      { type: "narrationSlide", start: 120, end: 140, data: [
        { name: "title", content: "Introduction to Physics", showAt: 120 },
        { name: "para", content: "Physics helps us understand the natural world.", showAt: 123 },
        { name: "image", content: "class.webp", showAt: 126 },
        { name: "heading", content: "Understanding Motion", showAt: 130 },
        { name: "para", content: "Motion describes a change in an object's position over time.", showAt: 134 },
        { name: "image", content: "taleem.webp", showAt: 137 }
      ]},
      { type: "imageGrid", columns: 3, start: 140, end: 150, data: [
        { name: "item", content: { image: "taleem.webp", caption: "Physics" }, showAt: 140 },
        { name: "item", content: { image: "class.webp", caption: "Biology" }, showAt: 142 },
        { name: "item", content: { image: "banner.webp", caption: "Chemistry" }, showAt: 144 }
      ]},
      { type: "imageWithText", layout: "text-bottom", start: 150, end: 160, data: [
        { name: "title", content: "Visual Learning", showAt: 150 },
        { name: "image", content: "taleem.webp", showAt: 150 }
      ]},
      { type: "imageWithText", layout: "text-bottom", start: 160, end: 170, data: [
        { name: "image", content: "banner.webp", showAt: 160 },
        { name: "caption", content: "Living organisms and their environments", showAt: 160 }
      ]},
      { type: "imageAndBullets", layout: "image-right", start: 170, end: 180, data: [
        { name: "image", content: "taleem.webp", showAt: 170 },
        { name: "bullet", content: "Matter is made of atoms", showAt: 170 },
        { name: "bullet", content: "Atoms combine to form molecules", showAt: 173 },
        { name: "bullet", content: "Chemical reactions rearrange atoms", showAt: 176 }
      ]},
      { type: "imageSlide", layout: "contain", start: 180, end: 190, data: [
        { name: "image", content: "wood.jpg", showAt: 180 }
      ]}
    ]
  };
</script>

<Editor {deck} {imagesList} />

<style>
  :global(*) { box-sizing: border-box; }
  :global(html, body) {
    margin: 0;
    min-height: 100%;
    background: #171717;
    color: #e5e5e5;
    font-family: Arial, sans-serif;
  }
  :global(body) { min-height: 100vh; }
</style>
