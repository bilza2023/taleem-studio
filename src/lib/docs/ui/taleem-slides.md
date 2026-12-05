# TaleemSlide

TaleemSlide is Taleem's slide rendering system.

Its fundamental concept is simple:

**A slide is a layout + named content items.**

The slide type determines the layout, while the slide data contains the content required by that layout.

TaleemSlide is responsible for rendering an individual slide. It does not manage presentation playback or decide when a slide becomes active.

## 1. Slide Structure

A slide consists of:

- `type` — identifies the layout/template.
- `data` — contains named content items.

Templates identify their required content using the item's `name`.

For example, a `BulletList` slide uses:
- `heading`
- `bullet` (multiple items)

An `ImageWithTitle` slide uses:
- `title`
- `image`

The same content model supports different layouts without requiring each layout to define a completely different data structure.

## 2. TaleemSlide Dispatcher

`TaleemSlide.svelte` is the central dispatcher.

It receives:

- `slide`
- `theme`
- `currentTime`
- `width`
- `height`

It resolves the requested theme, calculates the base font size and selects the appropriate template using `slide.type`.

### Available Templates

TaleemSlide currently supports 16 slide types:

1. TitleAndSubtitle
2. BulletList
3. TwoColumnText
4. ImageSlide
5. ImageWithTitle
6. ImageWithCaption
7. ImageLeftBulletsRight
8. ImageRightBulletsLeft
9. Table
10. BarChart
11. ProgressBar
12. Quote
13. KeyIdeas
14. Eq
15. FillImage
16. TitleAndPara

Each template owns its layout and content presentation logic.

## 3. Templates

Templates are independent Svelte components.

They receive the slide and extract the content items relevant to their layout.

For example:

### BulletList

Recognizes:
- `heading` — one heading.
- `bullet` — multiple bullet items.

Each bullet has its own `showAt` value.

The template progressively reveals bullets according to `currentTime`.

### ImageWithTitle

Recognizes:
- `title` — one title.
- `image` — one image.

Both elements have independent `showAt` values.

The template controls their visibility according to `currentTime`.

## 4. Progressive Content Display

Taleem has two timing levels:

- `slide.start` and `slide.end` determine when a complete slide is active. This is handled by TaleemUI.
- `item.showAt` determines when an individual content item becomes visible. This is handled by the slide template.

TaleemSlide passes `currentTime` to the selected template. The template decides how to use it for its individual content items.

## 5. Themes and Dimensions

TaleemSlide resolves the requested theme through `TaleemPlayerThemes`, falling back to the default theme.

It also calculates a base font size using `getBaseFont(width, height)`.

The root slide element exposes presentation dimensions, typography and theme values through CSS custom properties.

Templates use these properties to maintain consistent styling and responsive layouts.

Templates can receive dimensions and resolved theme explicitly, or use inherited CSS custom properties.

## 6. Responsibility Boundary

- **TaleemSlide** selects and renders the appropriate slide template.
- **Templates** interpret named content items and arrange them into layouts.
- **TaleemUI** controls presentation playback and selects the active slide according to the timeline.

TaleemSlide is independent of the presentation timeline engine.

It can also be used directly by other systems, such as the MCQ engine, which controls slide selection itself.

## Core Principle

**Content describes WHAT to display.**

**Slide type describes HOW to arrange it.**

**Timing describes WHEN to reveal it.**

This separation allows Taleem to build many visual slide layouts while maintaining a common content model and rendering foundation.