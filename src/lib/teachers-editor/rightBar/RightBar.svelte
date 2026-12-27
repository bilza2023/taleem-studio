<script>
  import { createEventDispatcher } from 'svelte';
  import BackgroundPanels from './BackgroundPanels.svelte';

  export let deck;
  const dispatch = createEventDispatcher();

  function handleSetMode(event) {
    console.log("RIGHTBAR RECEIVED:", event.detail);
    dispatch('setMode', event.detail);
  }
</script>

<div class="right-bar">
  <BackgroundPanels bind:deck on:setMode={handleSetMode} />
</div>