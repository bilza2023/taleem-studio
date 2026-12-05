# TaleemUI

TaleemUI is the timeline-driven presentation playback layer. It selects the slide that should be visible at the current playback time and renders it inside a fixed-size presentation scene.

It is separate from **TaleemSlide**, which is responsible for rendering an individual slide. TaleemUI controls *when* a slide is shown; TaleemSlide controls *how* that slide is drawn.

## Rendering

The component hierarchy is:

TaleemUI
└── Scene
    └── Background
        └── TaleemSlide

### TaleemUI.svelte

Inputs:

- `deck` — presentation data; slides are read from `deck.deck`.
- `currentTime` — current playback time, defaulting to `0`.
- `width`, `height` — presentation viewport dimensions.
- `theme` — passed through to TaleemSlide.

TaleemUI finds the active slide using the interval:

`currentTime >= slide.start && currentTime < slide.end`

If a slide matches, it passes that slide, the current time, dimensions and theme to TaleemSlide. If no slide matches, no TaleemSlide is rendered.

### Scene.svelte

Creates a scene with the supplied pixel width and height. Its `overflow: hidden` styling clips content to the scene bounds.

### Background.svelte

Renders the presentation background:

- Background color, defaulting to `#111`.
- Optional background image, using `backgroundImage`.
- Optional image opacity, defaulting to `1`.

Its content slot is layered above the background image.

## Playback state

`js/taleemUi.svelte.js` exports `createPlayerState()`. This is the playback controller and reactive state holder used by the caller; it is separate from the rendering component.

It exposes these state values:

- `presentation`
- `currentTime`
- `PLAYER_WIDTH` and `PLAYER_HEIGHT`
- `deckEndTime`
- `isPlaying`

It exposes these methods:

- `play()`, `pause()`, `stop()`, `seek(time)`, `togglePlay()`
- `startTicker()` and `stopTicker()`
- `load(deck, ASSET_BASE, makeTimer)`
- `setSize(width, height)`
- `destroy()`

The timer and ticker are internal, non-UI objects. `startTicker()` creates a 50 ms interval that reads `timer.now()` into `currentTime`. When the time reaches `deckEndTime`, it pauses the timer and sets the displayed time to `deckEndTime - 0.001`.

The caller controls when the ticker starts and stops. `load()` does not start it automatically.

## Timer abstraction

The playback controller expects a timer object with four methods:

- `play()`
- `pause()`
- `seek(time)`
- `now()`

Two timer implementations are provided:

- `createAudioTimer` wraps a Howler `Howl` instance. Its clock is the audio playback position.
- `createSilentTimer` wraps `taleem-pam`'s `Timer`.

This lets the playback controller use either an audio-backed clock or a silent timer through the same interface.

## Presentation preparation and utilities

`prepareDeck()` prepares a loaded deck and returns:

- `deck` — the deck after asset paths have been resolved.
- `deckEndTime` — the `end` value of the last slide, or `0` for an empty deck.
- `audioFileName` — the deck's audio filename prefixed with `AUDIO_BASE`, when an audio filename exists.

`resolveAssetPaths()` resolves the presentation background image, normal slide image items and EQ side-panel image items. It leaves absolute HTTP(S), `data:` and `blob:` URLs unchanged, and avoids re-prefixing paths already under the configured asset base or `/content/`.

`getPlayerSize()` calculates a 16:9 viewport from the browser window dimensions, reserving 52 pixels for controls.

`getAudioFileName()` reads `deck.audio`, returning `null` when absent. `getDeckEndTime()` reads the final slide's `end` value, returning `0` when the deck has no slides.

## Responsibility boundary

- **TaleemUI** selects and displays the active slide according to presentation time.
- **Playback state** manages the clock, current time and playback controls.
- **TaleemSlide** renders the visual content of one slide.

TaleemSlide can therefore be used independently by another engine, such as the MCQ engine, without using TaleemUI's timeline playback.

## Implementation notes

- `createPlayerState.load()` calls `prepareDeck(deck, ASSET_BASE)` with two arguments, although `prepareDeck()` also declares an `AUDIO_BASE` argument. As currently written, audio URL construction therefore needs attention at the integration point.
- `load()` awaits the caller-provided `makeTimer` function and passes it `prepared.audioFileName`. The caller is responsible for supplying a factory compatible with that call.
- Reaching the end of the deck pauses the timer, but the ticker does not set `isPlaying` to `false`.
- `destroy()` stops the ticker and pauses the timer.