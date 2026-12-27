<script>
  import { createEventDispatcher, onDestroy, onMount } from "svelte";
  import SlideAdapter from "./SlideAdapter.svelte";

  export let deck = { slides: [] };
  export let currentSlideIndex = -1;
  export let imagesList = async () => [];

  const dispatch = createEventDispatcher();

  let images = [];
  let previousSlideIndex = currentSlideIndex;

  let viewMode = "player";
  let previewTime = 0;
  let playing = false;
  let previewTimer;

  // delem 
  $: console.log("SLIDES VIEW:", viewMode, "SLIDE:", currentSlideIndex);
  
  $: currentSlide = deck?.slides?.[currentSlideIndex] ?? null;
  $: background = deck?.background ?? {};
  $: backgroundImageUrl =
    images.find((image) => image.slug === background.backgroundImage)?.url ??
    "";

  onMount(async () => {
    try {
      images = await imagesList();
    } catch (error) {
      console.error("Slides: unable to load images", error);
    }
  });

  $: if (currentSlideIndex !== previousSlideIndex) {
    previousSlideIndex = currentSlideIndex;
    stopPreview();
    previewTime = 0;
    if (viewMode === "player") startPreview();
  }

  function handleUpdate(event) {
    dispatch("update", {
      index: currentSlideIndex,
      slide: event.detail,
    });
  }

  function handleSetMode(event) {
    dispatch("setMode", event.detail);
  }

  function stopPreview() {
    clearInterval(previewTimer);
    previewTimer = null;
    playing = false;
  }

  function startPreview() {
    if (playing) return;
    playing = true;
    previewTimer = setInterval(() => {
      previewTime += 1;
    }, 1000);
  }

  function restartPreview() {
    stopPreview();
    previewTime = 0;
    startPreview();
  }

  function showEditor() {
    stopPreview();
    viewMode = "editor";
    previewTime = 0;
  }

  function showPlayer() {
    stopPreview();
    previewTime = 0;
    viewMode = "player";
    startPreview();
  }

  function togglePlayback() {
    if (playing) stopPreview();
    else startPreview();
  }
  function handleKeydown(event) {
    if (!event.altKey || event.ctrlKey || event.shiftKey) return;

    // Don't intercept shortcuts while typing
    if (["INPUT", "TEXTAREA", "SELECT"].includes(event.target?.tagName)) return;

    if (event.key.toLowerCase() === "e") {
      event.preventDefault();
      showEditor();
    }

    if (event.key.toLowerCase() === "p") {
      event.preventDefault();
      showPlayer();
    }
  }
  onDestroy(stopPreview);
</script>

<svelte:window on:keydown={handleKeydown} />
<div class="slides">
  <div class="toolbar">
    <div class="view-switch">
      <button class:active={viewMode === "editor"} on:click={showEditor}>
        Editor
      </button>
      <button class:active={viewMode === "player"} on:click={showPlayer}>
        Preview
      </button>
    </div>

    {#if viewMode === "player"}
      <div class="playback">
        <span>{previewTime}s</span>
        <button on:click={togglePlayback}>{playing ? "Pause" : "Play"}</button>
        <button on:click={restartPreview}>Restart</button>
      </div>
    {/if}
  </div>

  <div class="workspace">
    {#if currentSlide}
      <SlideAdapter
        slide={currentSlide}
        slideIndex={currentSlideIndex}
        {viewMode}
        currentTime={previewTime}
        width={1280}
        height={720}
        {background}
        {backgroundImageUrl}
        theme={{
          text: "#e5e5e5",
          panel: "#202938",
          border: "#35445b",
          accent: "#60a5fa",
        }}
        on:update={handleUpdate}
        on:setMode={handleSetMode}
      />
    {:else}
      <div class="empty">Select a slide to begin editing.</div>
    {/if}
  </div>
</div>

<style>
  .slides {
    width: 100%;
    height: 100%;
    min-height: 0;
    display: flex;
    flex-direction: column;
    background: #171717;
    color: #e5e5e5;
  }
  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    background: #202020;
    border-bottom: 1px solid #333;
  }
  .view-switch,
  .playback {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  button {
    padding: 7px 14px;
    background: #292929;
    color: #ccc;
    border: 1px solid #444;
    border-radius: 5px;
    cursor: pointer;
  }
  button:hover {
    background: #383838;
  }
  button.active {
    background: #263b56;
    border-color: #60a5fa;
    color: white;
  }
  .workspace {
    flex: 1;
    min-height: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    overflow: auto;
  }
  .empty {
    color: #888;
    font-size: 14px;
  }
</style>
