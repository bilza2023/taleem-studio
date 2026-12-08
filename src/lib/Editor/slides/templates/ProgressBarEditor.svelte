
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
.editor{display:flex;flex-direction:column;gap:10px}
.editor label,.timing label{display:flex;flex-direction:column;gap:4px;color:var(--theme-text);font-size:13px}
.editor input{width:100%;box-sizing:border-box;padding:7px;background:#0d192e;color:#e2e8f0;border:1px solid #2b4264;border-radius:4px}
.editor input:focus{outline:none;border-color:#4776ad}
.timing{display:flex;align-items:end;gap:10px}
.timing label{flex:1}
.timing button{padding:7px 10px;background:#0d192e;border:1px solid #2b4264;border-radius:4px;color:#e2e8f0;cursor:pointer}
.timing button:hover{border-color:#4776ad}
</style>
