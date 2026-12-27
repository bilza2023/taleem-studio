
<svelte:options runes={false} />

<script>
  import Nav from "./components/Nav.svelte";
  import Slides from "./slides/Slides.svelte";
  import SlideSideBar from "./slideSideBar/SlideSideBar.svelte";
  import RightBar from "./rightBar/RightBar.svelte";
  import AssetAssignment from "./components/AssetAssignment.svelte";
  import { slideFactory } from "taleem-core";
  
  import { ReceiveMedia } from "./js/ReceiveMedia.js";

  export let deck = { slides: [] };
  export let currentSlideIndex = -1;
  export let onExport = () => {};
  export let imagesList = async () => [];

  $: if ((deck?.slides?.length ?? 0) > 0 && currentSlideIndex < 0) {
    currentSlideIndex = 0;
  }

  $: currentSlide = deck?.slides?.[currentSlideIndex] ?? null;

  let mode = "edit";
  let availableAssets = [];
  let rightBarVisible = true;
  let editorFocus = "center";
  let leftRegion;
  let centerRegion;
  let rightRegion;
  let leftWidth = 220;
  let resizing = false;

  async function loadAssets() {
    try {
      availableAssets = await imagesList();
    } catch (error) {
      console.error("Unable to load assets:", error);
      availableAssets = [];
    }
  }

  // ============ MEDIA SECTION ============

  const recMedia = new ReceiveMedia();

  recMedia.setMode = (value) => setMode(value);
  recMedia.getDeck = () => deck;
  recMedia.updateDeck = (updatedDeck) => (deck = updatedDeck);

  function setMode(value) {
    mode = value;
    if (value === "media") loadAssets();
  }

  function handleRequestMedia(event) {
    recMedia.request(event.detail);
  }

  function handleReceiveMedia(event) {
    recMedia.receive(event.detail);
  }

  function handleCancelMedia() {
    recMedia.cancel();
  }

  // ============ MEDIA SECTION END ============

  function handleSlideUpdate(event) {
    const { index, slide } = event.detail;
    if (!Number.isInteger(index) || !deck?.slides?.[index] || !slide) return;
    const slides = [...deck.slides];
    slides[index] = slide;
    deck = { ...deck, slides };
  }

  function toggleRightBar() {
    rightBarVisible = !rightBarVisible;
    if (!rightBarVisible && editorFocus === "right") setFocus("center");
  }

  function setFocus(area) {
    editorFocus = area;
  }

  function focusRegion(area) {
    const regions = {
      left: leftRegion,
      center: centerRegion,
      right: rightRegion,
    };
    regions[area]?.focus();
    setFocus(area);
  }

  function handleKeydown(event) {
    if (mode !== "edit" || !event.altKey || event.ctrlKey || event.shiftKey) return;
    const areas = { "1": "left", "2": "center", "3": "right" };
    const area = areas[event.key];
    if (!area) return;
    event.preventDefault();
    focusRegion(area);
  }

  function startResize(event) {
    if (event.button !== 0) return;
    resizing = true;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function resizePanel(event) {
    if (!resizing) return;
    const workspace = event.currentTarget.parentElement.getBoundingClientRect();
    leftWidth = Math.max(160, Math.min(420, event.clientX - workspace.left));
  }

  function stopResize() {
    resizing = false;
  }

  function addSlide(type) {
    const factory = slideFactory[type];
    if (!factory) return;
    const slides = [...(deck.slides ?? [])];
    const insertAt = currentSlideIndex < 0 ? slides.length : currentSlideIndex + 1;
    slides.splice(insertAt, 0, factory());
    deck = { ...deck, slides };
    currentSlideIndex = insertAt;
    setFocus("center");
  }

  function downloadDeck() {
    const blob = new Blob([JSON.stringify(deck, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${deck.name || "presentation"}.taleem`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function saveDeck() {
    try {
      localStorage.setItem(
        `taleem-deck-${deck.slug || deck.name || "untitled"}`,
        JSON.stringify(deck),
      );
      await onExport(deck);
      console.log("Deck saved");
    } catch (error) {
      console.error("Save failed:", error);
    }
  }
</script>

<svelte:window on:keydown={handleKeydown} />

<div class="editor">
  <Nav
    add={addSlide}
    onDownload={downloadDeck}
    onSave={saveDeck}
    onToggleRightBar={toggleRightBar}
  />

  {#if mode === "media"}
    <div class="media-workspace">
      <AssetAssignment
        slide={currentSlide}
        assets={availableAssets}
        requestId={recMedia.requestId}
        on:select={handleReceiveMedia}
        on:close={handleCancelMedia}
      />
    </div>
  {/if}

  <div
    class="editor-workspace"
    class:right-hidden={!rightBarVisible}
    class:media-hidden={mode === "media"}
    style={`--left-width:${leftWidth}px`}
  >
    <div
      bind:this={leftRegion}
      class="region left"
      class:focused={editorFocus === "left"}
      role="region"
      aria-label="Slide sidebar"
      tabindex="0"
      on:click={() => setFocus("left")}
      on:focusin={() => setFocus("left")}
    >
      <SlideSideBar bind:deck bind:currentSlideIndex {imagesList} />
    </div>

    <div
      class="resize-handle"
      class:resizing
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize slide sidebar"
      on:pointerdown={startResize}
      on:pointermove={resizePanel}
      on:pointerup={stopResize}
      on:pointercancel={stopResize}
    ></div>

    <div
      bind:this={centerRegion}
      class="region center"
      class:focused={editorFocus === "center"}
      role="region"
      aria-label="Slide workspace"
      tabindex="0"
      on:click={() => setFocus("center")}
      on:focusin={() => setFocus("center")}
    >
      <Slides
        {deck}
        bind:currentSlideIndex
        {imagesList}
        on:update={handleSlideUpdate}
        on:setMode={handleRequestMedia}
      />
    </div>

    {#if rightBarVisible}
      <div
        bind:this={rightRegion}
        class="region right"
        class:focused={editorFocus === "right"}
        role="region"
        aria-label="Right sidebar"
        tabindex="0"
        on:click={() => setFocus("right")}
        on:focusin={() => setFocus("right")}
      >
        <RightBar bind:deck on:setMode={handleRequestMedia} />
      </div>
    {/if}
  </div>

  {#if mode !== "media"}
    <div class="focus-indicator">Focus: {editorFocus}</div>
  {/if}
</div>

<style>
  * {
    box-sizing: border-box;
  }
  .editor {
    width: 100%;
    height: 100vh;
    min-height: 0;
    margin: 0;
    padding: 0;
    background: #171717;
    color: #e5e5e5;
    font-family: system-ui, sans-serif;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .editor-workspace {
    display: grid;
    grid-template-columns: var(--left-width) 5px minmax(0, 1fr) 280px;
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
  .editor-workspace.right-hidden {
    grid-template-columns: var(--left-width) 5px minmax(0, 1fr) 0;
  }
  .editor-workspace.media-hidden {
    display: none;
  }
  .media-workspace {
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
  .region {
    min-width: 0;
    min-height: 0;
    height: 100%;
    outline: none;
    overflow: hidden;
    border: 1px solid transparent;
  }
  .region.left {
    border-right-color: #333;
  }
  .region.right {
    border-left-color: #333;
  }
  .region.focused {
    border-color: rgba(96, 165, 250, 0.45);
    box-shadow: inset 0 0 0 1px rgba(96, 165, 250, 0.12);
  }
  .resize-handle {
    cursor: col-resize;
    background: #292929;
    position: relative;
    z-index: 5;
    touch-action: none;
  }
  .resize-handle:hover,
  .resize-handle.resizing {
    background: #60a5fa;
  }
  .focus-indicator {
    position: fixed;
    bottom: 8px;
    left: 50%;
    transform: translateX(-50%);
    background: #292929;
    color: #aaa;
    padding: 5px 12px;
    border-radius: 5px;
    font-size: 11px;
    pointer-events: none;
    z-index: 100;
  }
</style>
