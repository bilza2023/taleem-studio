<script>
  let {
    AssignedDecks = [],
    AssignedAudios = [],
    AssignedRetimings = [],
    active = "AssignedDecks",
    onSelect
  } = $props();

  let submitted = $derived(AssignedDecks.filter(d => d.submittedAt).length);

  let cards = $derived([
    {
      key:"AssignedDecks", title:"Deck Development", icon:"▤",
      count:AssignedDecks.length, color:"blue",
      description:`${AssignedDecks.length - submitted} to work on · ${submitted} awaiting review`
    },
    {
      key:"AssignedAudios", title:"Audio Production", icon:"♫",
      count:AssignedAudios.length, color:"green",
      description:"Record and submit audio versions"
    },
    {
      key:"AssignedRetimings", title:"Retiming", icon:"◷",
      count:AssignedRetimings.length, color:"amber",
      description:"Synchronize existing recordings"
    }
  ]);
</script>

<div class="summary">
  {#each cards as card (card.key)}
    <button class="card" class:active={active === card.key}
      onclick={() => onSelect(card.key)} aria-pressed={active === card.key}>

      <div class="card-top">
        <span class={`icon ${card.color}`}>{card.icon}</span>

        {#if active === card.key}
          <span class="selected">● Selected</span>
        {:else}
          <span class="arrow">↗</span>
        {/if}
      </div>

      <div class="count">{card.count}</div>
      <h3>{card.title}</h3>
      <p>{card.description}</p>
    </button>
  {/each}
</div>

<style>
  .summary { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:20px; }

  .card {
    display:flex; flex-direction:column; position:relative;
    align-items:flex-start; text-align:left;
    width:100%; min-width:0; margin:0; padding:23px;
    border:1px solid var(--teacher-border); border-radius:12px;
    background:var(--teacher-surface); color:var(--teacher-text);
    box-shadow:var(--teacher-shadow); cursor:pointer;
    transition:transform .18s,border-color .18s;
  }

  .card:hover { transform:translateY(-2px); border-color:var(--teacher-accent); }
  .card.active { border-color:var(--teacher-accent); box-shadow:0 0 0 1px var(--teacher-accent); }

  .card-top { display:flex; width:100%; justify-content:space-between; align-items:center; }

  .icon {
    display:grid; place-items:center; width:46px; height:46px;
    font-size:25px; border-radius:12px; line-height:1;
  }

  .blue { background:var(--teacher-accent-soft); color:var(--teacher-accent); }
  .green { background:var(--teacher-green-soft); color:var(--teacher-green); }
  .amber { background:var(--teacher-amber-soft); color:var(--teacher-amber); }

  .selected { font-size:11px; color:var(--teacher-accent); font-weight:600; }
  .arrow { font-size:19px; color:var(--teacher-muted); }

  .count { font-size:39px; line-height:1.1; font-weight:750; letter-spacing:-1.5px; margin:23px 0 8px; }

  h3 { margin:0 0 6px; font-size:16px; color:var(--teacher-text); font-weight:700; }
  p { margin:0; font-size:12px; color:var(--teacher-muted); font-weight:400; }

  @media(max-width:768px) {
    .summary { grid-template-columns:1fr; gap:12px; }
    .card { padding:18px; }
    .count { margin:12px 0 5px; font-size:30px; }
  }
</style>