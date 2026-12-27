
<script>
	import { eqLineArraySchema } from "$lib/taleem-player";
	export let slide;

	let open = false;
	let text = "";
	let error = "";
	let validated = false;
	let parsedLines = null;
	let confirming = false;

	function toggle() {
		if (!open) {
			text = JSON.stringify(slide.data ?? [], null, 2);
			error = "";
			validated = false;
			confirming = false;
		}
		open = !open;
	}

	function cancel() {
		open = false;
		error = "";
		confirming = false;
		validated = false;
	}

	function validate() {
		error = "";
		validated = false;
		confirming = false;

		let parsed;
		try {
			parsed = JSON.parse(text);
		} catch (e) {
			error = "Invalid JSON: " + e.message;
			return;
		}

		const result = eqLineArraySchema.safeParse(parsed);

		if (!result.success) {
			error = result.error.issues
				.map(i => `${i.path.join(".") || "JSON"}: ${i.message}`)
				.join("\n");
			return;
		}

		parsedLines = result.data;
		validated = true;
	}

	function save() {
		if (!validated || !parsedLines) return;

		slide.data = [...parsedLines];
		text = "";
		error = "";
		validated = false;
		confirming = false;
		open = false;
	}
</script>

<div class="eqJsonPaste">
	<button type="button" class="json-button" title="Import EQ slide JSON" on:click={toggle}>
		<span>{ "{ }" }</span> JSON Import
	</button>

	{#if open}
		<div class="panel">
			<div class="panel-header">
				<div>
					<strong>Import EQ Lines</strong>
					<div class="hint">Paste an EQ line array. Do not paste the complete deck.</div>
				</div>
				<button type="button" class="close" on:click={cancel}>✕</button>
			</div>

			<textarea
				bind:value={text}
				spellcheck="false"
				on:input={() => { validated = false; confirming = false; }}
				placeholder={'[\n  {\n    "name": "math",\n    "content": "x^2",\n    "showAt": 5,\n    "spItems": []\n  }\n]'}
			></textarea>

			{#if error}
				<div class="error">
					<strong>Validation failed</strong>
					<div>{error}</div>
				</div>
			{/if}

			{#if validated}
				<div class="success">
					✓ Valid EQ JSON — {parsedLines.length} lines detected.
				</div>
			{/if}

			{#if confirming}
				<div class="confirmation">
					<strong>Replace existing EQ lines?</strong>
					<p>This will replace {slide.data?.length ?? 0} existing lines with {parsedLines.length} imported lines. Other slide properties will remain unchanged.</p>
					<div class="actions">
						<button type="button" on:click={() => confirming = false}>Go Back</button>
						<button type="button" class="replace" on:click={save}>Confirm Replace</button>
					</div>
				</div>
			{:else}
				<div class="actions">
					<button type="button" on:click={cancel}>Cancel</button>
					<button type="button" class="validate" on:click={validate}>Validate JSON</button>
					<button type="button" class="replace" disabled={!validated} on:click={() => confirming = true}>Replace Lines</button>
				</div>
			{/if}
		</div>
	{/if}
</div>

<style>
	.eqJsonPaste{margin-bottom:10px}
	button{padding:5px 10px;cursor:pointer;border:1px solid #405b78;border-radius:4px;background:#243c59;color:#dbeafe;font-size:11px}
	button:hover:not(:disabled){background:#345575}
	button:disabled{opacity:.35;cursor:not-allowed}
	.json-button{background:#203c58;border-color:#52769b;color:#c6e3ff;font-weight:600}
	.json-button span{margin-right:5px}
	.panel{margin-top:8px;padding:12px;background:#172b43;border:1px solid #395b7d;border-radius:6px}
	.panel-header{display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:9px;color:#e2e8f0}
	.hint{margin-top:3px;color:#91abc5;font-size:11px}
	.close{padding:3px 7px}
	textarea{width:100%;min-height:220px;box-sizing:border-box;padding:10px;resize:vertical;background:#0d192e;border:1px solid #385474;border-radius:5px;color:#e2e8f0;font:12px/1.6 monospace}
	textarea:focus{outline:none;border-color:#659bd0}
	.error,.success,.confirmation{margin-top:8px;padding:9px 11px;border-radius:5px;font-size:12px}
	.error{white-space:pre-wrap;overflow-wrap:anywhere;background:#402b35;border:1px solid #9b4c5a;color:#fecaca}
	.success{background:#193b36;border:1px solid #347e69;color:#a7f3d0}
	.confirmation{background:#3b3020;border:1px solid #94713b;color:#fde7b0}
	.confirmation p{margin:6px 0 10px;line-height:1.5}
	.actions{display:flex;justify-content:flex-end;gap:6px;flex-wrap:wrap;margin-top:10px}
	.validate{background:#294e70}
	.replace{background:#285e4c;border-color:#347e69;color:#bbf7d0}
</style>
