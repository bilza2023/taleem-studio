
<script>
    import { getBaseFont } from "../utils/layout.js";

    export let slide;
    export let width = 0;
    export let height = 0;
    export let currentTime = 0;
    export let theme;

    $: table = slide.data.find(x => x.name === "table");
    $: visible = table && currentTime >= table.showAt;
    $: rows = table?.content || [];
    $: headers = rows[0] || [];
    $: body = rows.slice(1);

    $: baseFont = getBaseFont(width, height);
</script>

<section
    class="slide"
    style={`
        --base-font:${baseFont}px;
        --text:${theme.text};
        --panel:${theme.panel};
        --border:${theme.border};
        --accent:${theme.accent};
    `}
>
    <div class="panel" class:visible>
        {#if visible && headers.length}
            <table>
                <thead>
                    <tr>
                        {#each headers as header}
                            <th>{header}</th>
                        {/each}
                    </tr>
                </thead>
                <tbody>
                    {#each body as row}
                        <tr>
                            {#each row as cell}
                                <td>{cell}</td>
                            {/each}
                        </tr>
                    {/each}
                </tbody>
            </table>
        {/if}
    </div>
</section>

<style>
.slide {
    width:100%;
    height:100%;
    display:flex;
    justify-content:center;
    align-items:center;
    padding:calc(var(--base-font)*1.2);
    box-sizing:border-box;
    color:var(--text);
}

.panel {
    width:min(95%,1200px);
    background:var(--panel);
    border:2px solid var(--border);
    border-radius:calc(var(--base-font)*.45);
    padding:calc(var(--base-font));
    box-sizing:border-box;
    opacity:.15;
}

.panel.visible {
    opacity:1;
    border-color:var(--accent);
}

table {
    width:100%;
    border-collapse:collapse;
    font-size:calc(var(--base-font));
}

th, td {
    padding:calc(var(--base-font)*.6);
    border:1px solid var(--border);
    text-align:left;
}

th {
    background:var(--accent);
    color:white;
    font-weight:600;
}

tbody tr:nth-child(even) {
    background:rgba(255,255,255,.04);
}

@media(max-width:700px) {
    table {
        font-size:calc(var(--base-font)*2);
    }
}
</style>
