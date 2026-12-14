
<script>
	let {
		mode = "record", status = "idle", deckAudio = null,
		canCheck = false, checking = false, elapsed = 0,
		marked = 0, total = 0, lastMark = null, note = "",
		canDownload = false, saveStatus = null,
		canPublish = false, publishing = false,
		onPublish,
		onStart, onPause, onResume, onStop, onReset,
		onDownload, onCheck, onStopCheck
	} = $props();

	function fmt(t) {
		const m = Math.floor(t / 60);
		const s = (t % 60).toFixed(1).padStart(4, "0");
		return `${m}:${s}`;
	}

	const click = (fn) => (e) => { e.currentTarget.blur(); fn?.(); };
	const sync = $derived(mode === "sync");
</script>

<div class="bar">
	<div class="source">
		{#if sync}🎧 {deckAudio} — existing audio
		{:else}🎙 No existing audio — ready to record{/if}
	</div>

	<div class="clock">
		<span class="dot" class:on={status === "recording" || checking} class:sync={sync || checking} class:paused={status === "paused"}></span>
		<span class="time">{fmt(elapsed)}</span>
	</div>

	<div class="info">
		<span>Marked <b class="count">{marked}</b> / {total}</span>
		<span>Last {lastMark === null ? "–" : fmt(lastMark)}</span>
	</div>

	<div class="buttons">
		{#if checking}
			<button onclick={click(onStopCheck)}>■ Stop</button>
		{:else}
			{#if canCheck}<button onclick={click(onCheck)}>▶ Play</button>{/if}

			{#if status === "idle"}
				<button class="start" onclick={click(onStart)}>{sync ? "▶ Play & Mark" : "🎙 Record & Mark"}</button>
			{:else if status === "starting"}
				<button disabled>Starting…</button>
			{:else if status === "recording"}
				<button onclick={click(onPause)}>❚❚ Pause</button>
				<button onclick={click(onStop)}>■ Stop</button>
			{:else if status === "paused"}
				<button onclick={click(onResume)}>▶ Resume</button>
				<button onclick={click(onStop)}>■ Stop</button>
			{/if}

			{#if canDownload}
				<button onclick={click(onDownload)}>⬇ Audio</button>
			{/if}

			{#if canPublish}
				<button class="publish" disabled={publishing} onclick={click(onPublish)}>
					{publishing ? "Publishing…" : "⬆ Publish Recording"}
				</button>
			{/if}

			{#if status !== "idle" && status !== "starting"}
				<button class="reset" onclick={click(onReset)}>Reset</button>
			{/if}
		{/if}
	</div>

	<div class="hint" class:ok={saveStatus === "saved"} class:bad={saveStatus === "error"}>
		{#if checking}
			Playing — highlight follows audio · ↑ ↓ or click a row to jump
		{:else if status === "recording"}
			{#if marked >= total}Last row marked — ↓ / Enter again = Stop
			{:else}↓ / Enter = mark next · ↑ = undo{sync ? " (audio jumps back)" : ""} · click a marked row = go back{/if}
		{:else if status === "paused"}
			Paused — keys off
		{:else if note}
			{note}
		{:else if status === "idle"}
			↑ ↓ browse · {sync ? "Play & Mark starts at row 1" : "Record & Mark starts at row 1"}
		{/if}
	</div>
</div>

<style>
	.bar{flex:0 0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:.6rem 1.25rem;padding:.6rem 1rem;margin-bottom:.5rem;background:#111827;border:1px solid #374151;border-radius:8px}
	.source{font-size:.8rem;color:#9ca3af}
	.clock{display:flex;align-items:center;gap:.5rem}
	.time{font-family:ui-monospace,monospace;font-size:1.3rem;min-width:6ch}
	.dot{width:12px;height:12px;border-radius:50%;background:#4b5563}
	.dot.on{background:#ef4444;animation:pulse 1s infinite}
	.dot.on.sync{background:#22c55e}
	.dot.paused{background:#f59e0b;animation:none}
	@keyframes pulse{50%{opacity:.3}}
	.info{display:flex;gap:1rem;font-size:.85rem;color:#9ca3af}
	.info b{color:#e5e7eb}.info .count{color:#facc15}
	.buttons{display:flex;gap:.5rem;margin-left:auto;flex-wrap:wrap}
	.buttons button{width:auto;margin:0;padding:.4rem .9rem;border-radius:6px;border:1px solid #4b5563;background:#1f2937;color:#e5e7eb;font-size:.85rem;cursor:pointer}
	.buttons button:disabled{opacity:.5;cursor:not-allowed}
	.buttons .start{border-color:#ef4444;color:#fca5a5}
	.buttons .publish{border-color:#16a34a;color:#86efac}
	.buttons .reset{color:#9ca3af}
	.hint{flex-basis:100%;font-size:.78rem;color:#6b7280}
	.hint.ok{color:#86efac}.hint.bad{color:#fca5a5}
</style>
