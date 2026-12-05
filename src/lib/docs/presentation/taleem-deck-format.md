# Taleem Presentation Format (TPF)

**TPF** is a JSON-based presentation format designed to describe structured, timed, visual presentations.

A Taleem Presentation File (`.tpf`) describes a complete presentation through three fundamental elements:

- **Background** — the presentation background.
- **Slides** — the sequence of slides and their content.
- **Timings** — when slides and individual content items appear.

## 1. The Format

A TPF file is independent of the application that creates, stores or plays it.

It defines the presentation structure, available slide types, content organization, asset references and timing rules.

The format includes a built-in collection of standard slide types covering common presentation layouts. Additional slide types can be introduced by providing their corresponding templates.
## 2. Supported Slide Types

The current Taleem slide system provides 16 built-in slide types:

1. `TitleAndSubtitle` — Title and subtitle
2. `BulletList` — Heading with a list of bullet points
3. `TwoColumnText` — Text arranged in two columns
4. `ImageSlide` — Image-based slide
5. `ImageWithTitle` — Image with a title
6. `ImageWithCaption` — Image with a caption
7. `ImageLeftBulletsRight` — Image on the left, bullets on the right
8. `ImageRightBulletsLeft` — Image on the right, bullets on the left
9. `Table` — Tabular information
10. `BarChart` — Bar chart
11. `ProgressBar` — Progress visualization
12. `Quote` — Quotation
13. `KeyIdeas` — Presentation of key ideas
14. `Eq` — Equation-based slide
15. `FillImage` — Full-slide image
16. `TitleAndPara` — Title with paragraph content

These are the built-in layouts supported by the current TaleemSlide renderer.

The format can be extended with additional slide types, provided the corresponding templates are supplied by the implementation that uses them.

## 3. 2D and 3D Slides

TPF supports two fundamental categories of slides:

- **2D slides:** Display their complete content at once and can be presented without playback timings.
- **3D slides:** Present content progressively through stacked layers. They require timing information to display their content correctly. EQ slides are the primary example.

## 4. The Global Timeline

TPF uses one simple global presentation clock.

There are only two levels of timing:

- `slide.start` and `slide.end` define the visibility interval of a slide.
- `item.showAt` defines when an individual content item appears within a slide.

There are no relative timelines or independent clocks. The entire presentation follows one global timeline.

## 5. Assets

TPF does not own or manage asset storage.

Images and other assets can come from any location. The presentation contains their references, and the authoring or preparation process is responsible for providing correct paths.

Asset resolution and validation are handled through external utilities.

## 6. Production and Playback

TPF separates presentation production from presentation playback.

**Presentation Production** involves creating and preparing the presentation:

- Selecting slide types and arranging content.
- Creating slide data.
- Preparing timings.
- Providing asset references.
- Validating the presentation.
- Exporting the final `.tpf` file.

**Presentation Playback** is deliberately simple:

- Load the TPF file.
- Access its referenced assets.
- Render the background and slides.
- Follow the global timeline.

A compatible player should be able to consume a valid TPF file without knowing how it was created.

## 7. Independent Implementations

TPF is a presentation format, not a presentation player.

TaleemUI is one implementation capable of playing TPF files. Other developers should be able to build their own compatible players using the format specification.

The format defines what a presentation means; individual players decide how to render and present it.

## Core Principle

**The presentation format is the technology. The player is an implementation of that technology.**

Presentation production may be complex, but presentation playback should remain simple.

This documentation defines the Taleem Presentation Format independently of Taleem.help, TaleemUI and TaleemSlide.