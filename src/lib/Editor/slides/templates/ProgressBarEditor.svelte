
<script>
  import { ContentType } from "$lib/taleem-player/enums";

  export let slide;
  export let onChange = () => {};

  const C = ContentType;

  $: item = slide.data?.find(item => item.name === C.PROGRESS) ?? {
    name: C.PROGRESS,
    content: { label: "", value: 0 },
    showAt: slide.start ?? 0
  };

  function update(patch) {
    const nextItem = {
      ...item,
      content: { ...item.content, ...patch }
    };
    const exists = slide.data?.some(item => item.name === C.PROGRESS);
    const data = exists
      ? slide.data.map(item => item.name === C.PROGRESS ? nextItem : item)
      : [...(slide.data ?? []), nextItem];

    onChange({ ...slide, data });
  }

  function updateShowAt(value) {
    const nextItem = { ...item, showAt: Number(value) };
    const exists = slide.data?.some(item => item.name === C.PROGRESS);
    const data = exists
      ? slide.data.map(item => item.name === C.PROGRESS ? nextItem : item)
      : [...(slide.data ?? []), nextItem];

    onChange({ ...slide, data });
  }
</script>

<div class="editor">
  <label>
    Label
    <input
      type="text"
      value={item.content?.label ?? ""}
      on:input={e => update({ label: e.currentTarget.value })}
      placeholder="e.g. Lesson Coverage"
    />
  </label>

  <label>
    Progress value
    <input
      type="number"
      min="0"
      max="100"
      value={item.content?.value ?? 0}
      on:input={e => update({ value: Number(e.currentTarget.value) })}
    />
  </label>

  <label>
    Show at (seconds)
    <input
      type="number"
      min="0"
      value={item.showAt ?? slide.start ?? 0}
      on:input={e => updateShowAt(e.currentTarget.value)}
    />
  </label>
</div>

<style>
  .editor { display: grid; gap: 12px; }
  label { display: grid; gap: 5px; font-size: 13px; }
  input { width: 100%; padding: 8px 10px; box-sizing: border-box; }
</style>
