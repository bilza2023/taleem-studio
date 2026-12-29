<script>
  let {
    source = null,
    progress = 0,
    height = 65,
    bars = 100,
    onDecoded
  } = $props();

  let canvas = $state(null);
  let width = $state(0);
  let peaks = $state([]);
  let loading = $state(false);

  $effect(() => {
    const audioSource = source;
    const barCount = bars;
    let cancelled = false;
    let context = null;
    const controller = new AbortController();

    peaks = [];

    if (!audioSource) {
      loading = false;
      return;
    }

    loading = true;

    async function decode() {
      try {
        let buffer;

        if (audioSource instanceof Blob) {
          buffer = await audioSource.arrayBuffer();
        } else {
          const response = await fetch(audioSource, {
            signal:controller.signal
          });

          if (!response.ok) throw new Error("Audio unavailable.");

          buffer = await response.arrayBuffer();
        }

        if (cancelled) return;

        context = new AudioContext();

        const audio = await context.decodeAudioData(buffer);

        if (cancelled) return;

        const blockSize = Math.max(1, Math.ceil(audio.length / barCount));
        const result = [];

        for (let i = 0; i < barCount; i++) {
          const start = i * blockSize;
          const end = Math.min(start + blockSize, audio.length);

          let peak = 0;

          for (let channel = 0; channel < audio.numberOfChannels; channel++) {
            const samples = audio.getChannelData(channel);

            for (let j = start; j < end; j++) {
              peak = Math.max(peak, Math.abs(samples[j]));
            }
          }

          result.push(peak);
        }

        const maximum = Math.max(...result, 0.01);

        peaks = result.map(value => value / maximum);
        onDecoded?.(audio.duration);

      } catch (err) {
        if (!cancelled) peaks = [];

      } finally {
        if (context && context.state !== "closed")
          await context.close().catch(() => {});

        if (!cancelled) loading = false;
      }
    }

    decode();

    return () => {
      cancelled = true;
      controller.abort();
    };
  });

  $effect(() => {
    if (!canvas || !width) return;

    const ratio = window.devicePixelRatio || 1;
    const context = canvas.getContext("2d");

    canvas.width = width * ratio;
    canvas.height = height * ratio;

    context.scale(ratio, ratio);
    context.clearRect(0, 0, width, height);

    const count = peaks.length || bars;
    const spacing = width / count;
    const barWidth = Math.max(1, spacing * 0.52);
    const played = Math.max(0, Math.min(1, Number(progress) || 0));
    const center = height / 2;

    for (let i = 0; i < count; i++) {
      const amplitude = peaks[i] ?? 0;
      const size = Math.max(2, amplitude * height * 0.85);

      context.fillStyle = !peaks.length
        ? "#aab3c7"
        : i / count <= played ? "#4d5bcc" : "#aab3c7";

      context.fillRect(
        i * spacing + (spacing - barWidth) / 2,
        center - size / 2,
        barWidth,
        size
      );
    }
  });
</script>

<div class="waveform" bind:clientWidth={width} style={`height:${height}px`}>
  <canvas bind:this={canvas} aria-label="Audio waveform"></canvas>
  {#if loading}<span class="loading">Loading waveform…</span>{/if}
</div>

<style>
  .waveform { position:relative; width:100%; min-width:0; overflow:hidden; }
  canvas { display:block; width:100%; height:100%; }
  .loading { position:absolute; inset:0; display:grid; place-items:center; font-size:10px; color:var(--teacher-muted); background:var(--teacher-surface); opacity:.8; }
</style>