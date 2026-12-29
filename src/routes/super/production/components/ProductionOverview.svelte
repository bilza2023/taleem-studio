<script>
	import { WorkKind, ProductionTab } from "../js/productionViews.js";

	let {
		counts = {},
		onAssign = () => {},
		onView = () => {}
	} = $props();

	let cards = $derived([
		{
			title: "Deck Development",
			kind: WorkKind.DECK,
			tab: ProductionTab.DECKS,
			assignLabel: "Assign Decks",
			viewLabel: "View Decks",
			stats: [
				{ label: "Available", value: counts.AvailableDecks },
				{ label: "Assigned", value: counts.AssignedDecks },
				{ label: "Submitted", value: counts.SubmittedDecks }
			]
		},
		{
			title: "Audio Development",
			kind: WorkKind.AUDIO,
			tab: ProductionTab.AUDIO,
			assignLabel: "Assign Audio",
			viewLabel: "View Audio",
			stats: [
				{ label: "Available", value: counts.AvailableAudios },
				{ label: "Assigned", value: counts.AssignedAudios },
				{ label: "Unreviewed versions", value: counts.UnreviewedVersions }
			]
		},
		{
			title: "Retiming",
			kind: WorkKind.RETIMING,
			tab: ProductionTab.RETIMING,
			assignLabel: "Assign Retiming",
			viewLabel: "View Retiming",
			stats: [
				{ label: "Available", value: counts.AvailableRetimings },
				{ label: "Assigned", value: counts.AssignedRetimings }
			]
		}
	]);
</script>

<div class="overview">
	{#each cards as card (card.kind)}
		<section class="card">
			<h3>{card.title}</h3>

			<div class="stats">
				{#each card.stats as stat}
					<div class="stat">
						<small>{stat.label}</small>
						<strong>{stat.value ?? 0}</strong>
					</div>
				{/each}
			</div>

			<div class="actions">
				<button class="primary" onclick={() => onAssign(card.kind)}>
					+ {card.assignLabel}
				</button>
				<button class="secondary" onclick={() => onView(card.tab)}>
					{card.viewLabel}
				</button>
			</div>
		</section>
	{/each}
</div>

<style>
	.overview { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:18px; }
	.card {
		padding:18px; background:var(--surface);
		border:1px solid var(--border); border-radius:8px;
	}
	h3 { margin:0 0 18px; font-size:18px; color:var(--text); }
	.stats { display:flex; margin-bottom:17px; }
	.stat {
		flex:1; min-width:0; display:flex; flex-direction:column;
		gap:5px; padding:0 12px; border-right:1px solid var(--border);
	}
	.stat:first-child { padding-left:0; }
	.stat:last-child { border-right:0; }
	small { font-size:12px; color:var(--muted); }
	strong { font-size:26px; color:var(--text); }
	.actions {
		display:flex; gap:8px; padding-top:12px;
		border-top:1px solid var(--border);
	}
	button {
		width:auto; margin:0; padding:9px 13px; font-size:13px;
		border:1px solid var(--border); border-radius:5px;
		color:var(--text); cursor:pointer;
	}
	.primary { flex:1; background:var(--accent); }
	.secondary { background:transparent; }
	button:hover { filter:brightness(1.2); }
	@media(max-width:1100px) { .overview { grid-template-columns:1fr; } }
</style>