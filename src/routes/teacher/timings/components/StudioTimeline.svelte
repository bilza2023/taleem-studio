<script>
  import ItemPreview from "$lib/timings/ItemPreview.svelte";

  let {
    deck = null,
    list = [],
    cursor = 0,
    marks = [],
    onPick
  } = $props();

  let rows = [];

  $effect(() => {
    const row = rows[cursor];

    if (row) row.scrollIntoView({
      block:"center",
      behavior:"smooth"
    });
  });

  function previousTime(target) {
    const slide = deck.slides[target.slide];

    return target.item === null
      ? slide.start
      : slide.data[target.item]?.showAt;
  }

  function formatTime(value) {
    if (typeof value !== "number" || !Number.isFinite(value))
      return "—";

    const m = Math.floor(value / 60);
    const s = (value % 60).toFixed(1).padStart(4,"0");

    return `${String(m).padStart(2,"0")}:${s}`;
  }
</script>

<section class="timeline">

  <header>
    <div>
      <h2>Content Timeline</h2>
      <p>{deck?.slides?.length ?? 0} slides · {list.length} timing targets</p>
    </div>

    <span>Show at</span>
  </header>

  {#if deck}
    <div class="list">
      {#each list as target, i (i)}

        {#if i === 0 || list[i - 1].slide !== target.slide}
          <div class="slide-header">
            <div>
              <strong>Slide {target.slide + 1}</strong>
              <span class="slide-type">{deck.slides[target.slide].type}</span>
            </div>

            <span>Start {formatTime(marks[i] ?? deck.slides[target.slide].start)}</span>
          </div>
        {/if}

        <div
          class="row"
          class:active={cursor === i}
          class:marked={marks[i] !== undefined}
          role="button"
          tabindex="-1"
          bind:this={rows[i]}
          onclick={() => onPick(i)}
          onkeydown={event => {
            if (event.key === " ") {
              event.preventDefault();
              onPick(i);
            }
          }}
        >
          <span class="number">{i + 1}</span>

          <div class="content">
            <ItemPreview slide={deck.slides[target.slide]} index={target.item} />
          </div>

          <span class="time">
            {#if marks[i] !== undefined}
              <span class="tick">✓</span>
            {/if}

            {formatTime(marks[i] ?? previousTime(target))}
          </span>
        </div>

      {/each}
    </div>
  {:else}
    <div class="empty">Deck content unavailable.</div>
  {/if}

</section>

<style>
  .timeline { background:var(--teacher-surface); border:1px solid var(--teacher-border); border-radius:12px; overflow:hidden; box-shadow:var(--teacher-shadow); }
  header { display:flex; align-items:center; justify-content:space-between; gap:15px; padding:17px 20px; background:var(--teacher-surface); border-bottom:1px solid var(--teacher-border); }
  h2 { margin:0 0 4px; font-size:16px; font-weight:700; color:var(--teacher-text); }
  p,header > span { margin:0; color:var(--teacher-muted); font-size:12px; }
  .list { padding-bottom:20vh; }
  .slide-header { display:flex; justify-content:space-between; align-items:center; gap:14px; padding:12px 18px; border-block:1px solid var(--teacher-border); background:var(--teacher-bg); font-size:12px; color:var(--teacher-muted); }
  .slide-header strong { color:var(--teacher-text); font-size:13px; font-weight:700; }
  .slide-header div { display:flex; align-items:center; gap:10px; }
  .slide-type { font-size:11px; }
  .row { display:grid; grid-template-columns:28px minmax(0,1fr) 90px; align-items:start; gap:12px; border-bottom:1px solid var(--teacher-border); border-left:3px solid transparent; padding:14px 16px; color:var(--teacher-text); cursor:pointer; }
  .row:hover { background:var(--teacher-bg); }
  .row.active { background:var(--teacher-accent-soft); border-left-color:var(--teacher-accent); }
  .number { color:var(--teacher-muted); font-size:12px; }
  .content { min-width:0; overflow-wrap:anywhere; font-size:14px; line-height:1.65; }
  .time { font-family:ui-monospace,monospace; font-size:12px; text-align:right; white-space:nowrap; color:var(--teacher-muted); }
  .marked .time,.tick { color:var(--teacher-green); font-weight:600; }
  .tick { margin-right:3px; }
  .active .time { color:var(--teacher-accent); }
  .content :global(.eq-side-panel) { color:var(--teacher-muted); background:var(--teacher-surface); border-color:var(--teacher-border); }
  .content :global(img) { max-width:100%; object-fit:contain; }
  .empty { padding:40px; text-align:center; color:var(--teacher-muted); }
  @media(max-width:600px) { .row { grid-template-columns:18px minmax(0,1fr) 65px; padding:12px 8px; gap:7px; } .time { font-size:10px; } }
</style>