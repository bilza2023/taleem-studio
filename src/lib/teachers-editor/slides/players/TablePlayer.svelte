
<script>
  import { getBaseFont } from '../utils/layout.js';
  import { ContentTypes } from 'taleem-core';

  export let slide;
  export let width = 0;
  export let height = 0;
  export let currentTime = 0;
  export let theme;
  export let background = {};
  export let backgroundImageUrl = '';
  export let displayMode = 'normal';

  $: tableItem = slide?.data?.find(x => x.name === ContentTypes.TABLE);
  $: rows = Array.isArray(tableItem?.content) ? tableItem.content : [];
  $: headers = rows[0] ?? [];
  $: body = rows.slice(1);

  $: baseFont = getBaseFont(width, height, displayMode);
  $: backgroundColor = background?.backgroundColor ?? '#0c0f18';
  $: backgroundOpacity = background?.backgroundImageOpacity ?? 0.4;
</script>

<section class="slide" style={`--base-font:${baseFont}px;--text:${theme?.text};--panel:${theme?.panel};--border:${theme?.border};--accent:${theme?.accent};--background-color:${backgroundColor};`}>
  {#if backgroundImageUrl}
    <div class="background-image" style={`background-image:url("${backgroundImageUrl}");opacity:${backgroundOpacity};`}></div>
  {/if}

  <div class="panel">
    {#if headers.length}
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              {#each headers as header, i (i)}
                <th>{header}</th>
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each body as row, r (r)}
              <tr>
                {#each headers as _, c (c)}
                  <td>{row[c] ?? ''}</td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>

<style>
.slide{position:relative;width:100%;height:100%;display:flex;justify-content:center;align-items:center;padding:calc(var(--base-font)*1.2);box-sizing:border-box;color:var(--text);background:var(--background-color);overflow:hidden}
.background-image{position:absolute;inset:0;background-size:cover;background-position:center;background-repeat:no-repeat;pointer-events:none}
.panel{position:relative;z-index:1;width:min(95%,1200px);max-height:100%;overflow:auto;background:var(--panel);border:2px solid var(--border);border-radius:calc(var(--base-font)*.45);padding:calc(var(--base-font));box-sizing:border-box}
.table-scroll{width:100%;overflow-x:auto}
table{width:100%;border-collapse:collapse;font-size:var(--base-font)}
th,td{padding:calc(var(--base-font)*.6);border:1px solid var(--border);text-align:left;line-height:1.4}
th{background:var(--accent);color:white;font-weight:600}
tbody tr:nth-child(even){background:rgba(255,255,255,.04)}
@media(max-width:700px){table{font-size:calc(var(--base-font)*1.35)}th,td{padding:calc(var(--base-font)*.45)}}
</style>
