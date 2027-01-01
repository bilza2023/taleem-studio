<script>
  import FreezeReview from './FreezeReview.svelte';
  import fixture from '../../components/subjectExpert.json';

  export let data = {};

  const mock = structuredClone(fixture);
  mock.capabilities.freezeDeck = true;

  // Additional Expert Passed example for the mock queue.
  for (const p of mock.presentations) {
    const v = p.versions.find(v => v.id === p.activeVersionId);
    if (p.id === 'p-002') {
      v.expertDecision = 'pass';
      v.expertOpinion = 'Definitions and examples are correct.';
    }
  }

  let presentations = [], selectedId = null;
  let notice = '', error = '';

  $: source = Array.isArray(data?.presentations) ? data : mock;
  $: presentations = structuredClone(source.presentations);
  $: canFreeze = source.capabilities?.freezeDeck === true;

  $: pending = canFreeze ? presentations.map(p => ({
    ...p, version: pendingVersion(p)
  })).filter(p => p.version) : [];

  $: selected = pending.find(p => p.id === selectedId);

  function pendingVersion(p) {
    if (!p || p.frozenVersionId) return null;
    const v = p.versions.find(v => v.id === p.activeVersionId);

    return v?.submittedAt && v.expertDecision === 'pass'
      && !v.productionRejectedAt ? v : null;
  }

  function openReview(p) {
    selectedId = p.id;
    error = ''; notice = '';
  }

  function back() {
    selectedId = null; error = '';
  }

  function validDeck(body) {
    try {
      const b = typeof body === 'string' ? JSON.parse(body) : body;
      const slides = b?.deck ?? b?.slides;

      return Array.isArray(slides) && slides.length > 0
        && slides.every(s => typeof s?.type === 'string' && s.type.trim());
    } catch { return false; }
  }

  function saveDecision({ detail }) {
    const p = presentations.find(p => p.id === detail.presentationId);
    const v = pendingVersion(p);

    if (!canFreeze || !v || p.id !== selectedId || v.id !== detail.versionId) return;

    error = '';
    const updatedAt = new Date().toISOString();
    const productionOpinion = String(detail.productionOpinion ?? '').trim();

    // MOCK ONLY — replace with production API.
    if (detail.decision === 'freeze') {

      if (!validDeck(v.body)) {
        error = 'Deck validation failed.'; return;
      }

      presentations = presentations.map(x => x.id === p.id ? {
        ...x, frozenVersionId: v.id, updatedAt,
        versions: x.versions.map(y => y.id === v.id
          ? { ...y, productionOpinion, updatedAt } : y)
      } : x);

      notice = p.title + ' — Deck frozen. Ready for Recording Studio.';

    } else if (detail.decision === 'reject') {

      if (!productionOpinion) {
        error = 'Please provide a production rejection reason.'; return;
      }

      const number = Math.max(...p.versions.map(x => x.number)) + 1;

      const successor = {
        id: p.id + '-v' + number, number,
        body: structuredClone(v.body),
        authorId: v.authorId,
        updatedAt, submittedAt: null,
        expertDecision: null, expertOpinion: '',
        productionRejectedAt: null, productionOpinion: ''
      };

      presentations = presentations.map(x => x.id === p.id ? {
        ...x, activeVersionId: successor.id, updatedAt,
        versions: [
          ...x.versions.map(y => y.id === v.id
            ? { ...y, productionRejectedAt: updatedAt, productionOpinion, updatedAt } : y),
          successor
        ]
      } : x);

      notice = p.title + ' — Returned for correction. New draft created.';

    } else return;

    back();
  }
</script>

<section class="page">
  {#if selected}
    {#key selected.version.id}
      <FreezeReview presentation={selected} version={selected.version}
        {canFreeze} {error} on:back={back} on:decision={saveDecision} />
    {/key}
  {:else}
    <header>
      <h1>Deck Freeze</h1>
      <p>{source.course?.title} · {pending.length} ready for Freeze</p>
    </header>

    <div class="list">
      <table>
        <thead>
          <tr>
            <th>Presentation</th>
            <th>Version</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {#each pending as p (p.id)}
            <tr>
              <td class="title">{p.title}</td>
              <td>Version {String(p.version.number).padStart(3, '0')}</td>
              <td><button class="primary" on:click={() => openReview(p)}>Review</button></td>
            </tr>
          {:else}
            <tr><td colspan="3" class="empty">No presentations awaiting Freeze.</td></tr>
          {/each}
        </tbody>
      </table>
    </div>

    {#if notice}<div class="notice" role="status">{notice}</div>{/if}
  {/if}
</section>

<style>
  .page { background:#0b121a; color:#edf3fb; padding:24px 26px; min-height:100%; font:14px/1.45 system-ui,sans-serif; }
  * { box-sizing:border-box; }
  header { margin-bottom:24px; }
  h1 { font-size:32px; letter-spacing:-.6px; margin:0 0 4px; }
  p { color:#aab8c7; margin:0; }
  button { font:inherit; cursor:pointer; border-radius:6px; color:inherit; padding:8px 16px; border:1px solid #465565; background:transparent; }
  .primary { background:#0bcae5; border-color:transparent; color:#05212c; font-weight:700; }
  .primary:hover { background:#55e7fa; }
  .list { border:1px solid #293746; overflow:auto; }
  table { border-collapse:collapse; width:100%; min-width:450px; text-align:left; }
  th { background:#111b25; padding:12px; }
  td { padding:12px; border-bottom:1px solid #293746; }
  td:last-child { text-align:right; }
  .title { font-weight:600; width:60%; }
  .empty { text-align:center; color:#aab8c7; padding:30px; }
  .notice { margin-top:16px; background:#13384a; border:1px solid #27708d; border-radius:6px; padding:12px; }
</style>