<script>
  import { onMount, tick } from "svelte";
  import SlideThumbnail from "./SlideThumbnail.svelte";

  export let deck = { slides: [] };
  export let currentSlideIndex = -1;
  export let imagesList = async () => [];

  let images = [];
  let copiedSlide = null;
  let undoStack = [];

  $: background = deck?.background ?? {};
  $: backgroundImageUrl =
    images.find((image) => image.slug === background.backgroundImage)?.url ??
    "";

  const theme = {
    text: "#e5e5e5",
    panel: "#202938",
    border: "#35445b",
    accent: "#60a5fa",
  };

  onMount(async () => {
    try {
      images = await imagesList();
    } catch (error) {
      console.error("SlideSideBar:", error);
    }
  });

  function selectSlide(index) {
    currentSlideIndex = index;
  }

  function getSlideName(slide) {
    return slide.name || slide.title || slide.type || "Untitled Slide";
  }

  async function focusSelected() {
    await tick();
    const buttons = document.querySelectorAll(".slide-list > button");
    buttons[currentSlideIndex]?.focus();
  }

  async function moveSlide(direction) {
    const slides = [...(deck.slides ?? [])];
    const target = currentSlideIndex + direction;

    if (currentSlideIndex < 0 || target < 0 || target >= slides.length) return;

    [slides[currentSlideIndex], slides[target]] = [
      slides[target],
      slides[currentSlideIndex],
    ];

    deck = { ...deck, slides };
    currentSlideIndex = target;
    await focusSelected();
  }

  function copySlide() {
    const slide = deck.slides?.[currentSlideIndex];
    if (!slide) return;
    copiedSlide = JSON.parse(JSON.stringify(slide));
  }

  async function pasteSlide() {
    if (!copiedSlide) return;

    const slides = [...(deck.slides ?? [])];
    const insertAt =
      currentSlideIndex < 0 ? slides.length : currentSlideIndex + 1;

    slides.splice(insertAt, 0, JSON.parse(JSON.stringify(copiedSlide)));
    deck = { ...deck, slides };
    currentSlideIndex = insertAt;
    await focusSelected();
  }

  async function deleteSlide() {
    const slides = [...(deck.slides ?? [])];
    if (currentSlideIndex < 0 || currentSlideIndex >= slides.length) return;

    undoStack = [
      ...undoStack,
      {
        slide: JSON.parse(JSON.stringify(slides[currentSlideIndex])),
        index: currentSlideIndex,
      },
    ];

    slides.splice(currentSlideIndex, 1);
    deck = { ...deck, slides };

    currentSlideIndex = slides.length
      ? Math.min(currentSlideIndex, slides.length - 1)
      : -1;

    await focusSelected();
  }

  async function undoDelete() {
    if (!undoStack.length) return;

    const previous = undoStack[undoStack.length - 1];
    const slides = [...(deck.slides ?? [])];

    slides.splice(previous.index, 0, previous.slide);

    deck = { ...deck, slides };
    currentSlideIndex = previous.index;
    undoStack = undoStack.slice(0, -1);

    await focusSelected();
  }

  function handleKeydown(event) {
    const key = event.key.toLowerCase();
    const modifier = event.ctrlKey || event.metaKey;

    if (modifier && key === "z" && !event.altKey && !event.shiftKey) {
      event.preventDefault();
      undoDelete();
      return;
    }

    if (event.altKey && !modifier && !event.shiftKey) {
      if (key === "arrowup") {
        event.preventDefault();
        moveSlide(-1);
      } else if (key === "arrowdown") {
        event.preventDefault();
        moveSlide(1);
      }
      return;
    }

    if (modifier && !event.altKey && !event.shiftKey) {
      if (key === "c") {
        event.preventDefault();
        copySlide();
      } else if (key === "v") {
        event.preventDefault();
        pasteSlide();
      }
      return;
    }

    if (key === "arrowup") {
      event.preventDefault();
      currentSlideIndex = Math.max(0, currentSlideIndex - 1);
      focusSelected();
    } else if (key === "arrowdown") {
      event.preventDefault();
      currentSlideIndex = Math.min(
        (deck.slides?.length ?? 0) - 1,
        currentSlideIndex + 1,
      );
      focusSelected();
    } else if (key === "delete" || key === "backspace") {
      event.preventDefault();
      deleteSlide();
    }
  }
</script>

<div class="sidebar" on:keydown={handleKeydown}>
  <div class="header">
    <span>Slides</span>
    <span class="count">{deck.slides?.length ?? 0}</span>
  </div>

  <div class="slide-list">
    {#each deck.slides ?? [] as slide, i}
      <button
        type="button"
        class:active={currentSlideIndex === i}
        on:click={() => selectSlide(i)}
      >
        <div class="thumbnail">
          <SlideThumbnail {slide} {theme} {background} {backgroundImageUrl} />
        </div>

        <div class="card-footer">
          <span class="number">#{i + 1}</span>
          <span class="name">{getSlideName(slide)}</span>
        </div>
      </button>
    {/each}

    {#if !deck.slides?.length}
      <div class="empty">No slides yet</div>
    {/if}
  </div>
</div>

<style>
  .sidebar {
    height: 100%;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .slide-list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 14px;
    font-size: 14px;
    font-weight: 600;
    border-bottom: 1px solid #333;
  }

  .count {
    color: #999;
    font-size: 12px;
  }

  button {
    width: 100%;
    padding: 5px;
    display: flex;
    flex-direction: column;
    gap: 5px;
    text-align: left;
    background: #20242c;
    border: 1px solid #475569;
    border-radius: 9px;
    overflow: hidden;
    cursor: pointer;
  }

  button:hover {
    border-color: #94a3b8;
  }

  button.active {
    border: 2px solid #ef6464;
    padding: 4px;
    box-shadow: 0 0 7px rgba(239, 100, 100, 0.25);
  }

  .thumbnail {
    width: 100%;
    aspect-ratio: 16 / 9;
    overflow: hidden;
    position: relative;
    background: #0c0f18;
    pointer-events: none;
  }

  .thumbnail :global(.slide) {
    width: 100%;
    height: 100%;
  }

  .card-footer {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 3px 5px;
  }

  .number {
    color: #93c5fd;
    font-size: 11px;
    font-weight: 700;
  }

  .name {
    color: #ddd;
    font-size: 11px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .unsupported {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #aaa;
    font-size: 12px;
  }

  .empty {
    padding: 20px;
    text-align: center;
    color: #777;
    font-size: 12px;
  }
</style>
