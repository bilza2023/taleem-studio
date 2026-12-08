<script>
	///home/bilal-tariq/00--TALEEM/taleem/src/routes/player/+page.svelte
	import { onMount } from "svelte";
	import { page } from "$app/stores";
	import { get } from "svelte/store";
	import { send } from "$lib/send";
	import { loadLesson } from "$lib/utils/player-utils/loadLesson.js";
	import PlayerShell from "$lib/components/playerShell/PlayerShell.svelte";
	import LoadingScreen from "$lib/components/playerShell/LoadingScreen.svelte";
	import Rating from "$lib/components/Rating.svelte";
	import Locked from "$lib/components/Locked.svelte";

	let lesson = null;
	let progress = null;
	let error = null;
	let locked = false;

	const lessonSlug = get(page).url.searchParams.get("lesson");

	function trackEvent(name) {
		send("analytics", "track", { name, slug: lessonSlug }, "user").catch(() => {});
	}

	// paid course, no active subscription
	const isLocked = (e) => e?.status === 403 || /subscription/i.test(e?.message ?? "");

	onMount(() => {
		const controller = new AbortController();
		let loaded = null;

		(async () => {
			try {
				const item = await send("library", "get", { slug: lessonSlug });
				
loaded = await loadLesson(JSON.parse(item.body), {
    slug: lessonSlug,
    strict: false,
    signal: controller.signal,
    onProgress: (p) => (progress = p)
});
////////////////////////////////////////////////
				// console.log("loaded" ,loaded);

				if (controller.signal.aborted) return loaded.destroy();
				lesson = loaded;
				trackEvent("lesson.open");
			} catch (e) {
				if (e?.name === "AbortError") return;
				if (isLocked(e)) {
					locked = true;
					return;
				}
				console.error(e);
				error = e?.message ?? String(e);
			}
		})();

		return () => {
			controller.abort();
			loaded?.destroy();
		};
	});
</script>

{#if locked}
	<Locked />
{:else if lesson}
	<PlayerShell deck={lesson.deck} timer={lesson.timer} />
	<Rating librarySlug={lessonSlug} />
{:else}
	<LoadingScreen {progress} {error} />
{/if}

<!-- <style> block: unchanged, keep yours -->
<style>
	:global(html),
	:global(body) {
		overflow-y: auto !important;
		height: auto !important;
	}

	:global(main) {
		overflow: visible !important;
		height: auto !important;
		min-height: 100vh;
	}

	:global(.player-layout) {
		overflow: visible !important;
		height: auto !important;
		min-height: 100vh;
	}

	/* Re-enable together with Communication / Discussion
	.lesson-interaction {
		width: min(95%, 900px);
		margin: 2rem auto 4rem;
		padding: 1.5rem;
		box-sizing: border-box;
		background: var(--theme-panel);
		color: var(--theme-text);
		border: 1px solid var(--theme-border);
		border-radius: 14px;
	}

	.lesson-interaction :global(textarea) {
		width: 100%;
		box-sizing: border-box;
	}

	.lesson-interaction :global(.communication) {
		margin-top: 0;
	}

	@media (max-width: 600px) {
		.lesson-interaction {
			width: 95%;
			padding: 1rem;
		}
	}
	*/
</style>