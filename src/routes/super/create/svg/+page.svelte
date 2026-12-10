<script>
///home/bilal-tariq/00--TALEEM/taleem/src/routes/admin/create/svg/+page.svelte
	import { send } from "$lib/send";

	let form = {
		slug: "",
		title: "",
		body: "",
		tags: "[]"
	};

	let message = "";


async function submit() {
  message = "Saving...";
  try {
    const tags = JSON.parse(form.tags);
    if (!Array.isArray(tags) || !tags.every(t => typeof t === "string")) {
      throw new Error("Tags must be an array of strings.");
    }
    const data = await send("svg", "create", { ...form, tags });
    message = `Created: ${data.slug}`;
  } catch (error) {
    console.error(error);
    message = `Error: ${error.message}`;
  }
}

</script>
<div class="page">
  <h1>Create SVG</h1>

  <form on:submit|preventDefault={submit}>
    <label>
      Slug
      <input bind:value={form.slug} required>
    </label>

    <label>
      Title
      <input bind:value={form.title} required>
    </label>

    <label>
      Tags
      <input bind:value={form.tags} placeholder='["number-line","math"]'>
    </label>

    <label>
      SVG
      <textarea class="body" bind:value={form.body} required></textarea>
    </label>

    <button type="submit">Create SVG</button>
  </form>

  {#if message}
    <p class="message">{message}</p>
  {/if}
</div>

<style>
  .page {
    max-width: 800px;
    color: aliceblue;
    margin: 40px auto;
    padding: 0 24px;
    font-family: system-ui, sans-serif;
  }

  h1 { margin-bottom: 30px; }

  form {
    display: grid;
    gap: 18px;
  }

  label {
    display: grid;
    gap: 6px;
    font-weight: 600;
  }

input, textarea {
  box-sizing: border-box;
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #48404a;
  border-radius: 5px;
  font: inherit;
  font-weight: 400;
  color: #eee;
  background: #302b30;
  caret-color: white;
  color-scheme: dark;
  outline: none;
}

input:focus, textarea:focus {
  border-color: #a66b78;
  box-shadow: 0 0 0 2px #a66b7833;
}

textarea {
  min-height: 90px;
  resize: vertical;
}

textarea.body {
  min-height: 400px;
  font-family: monospace;
  font-size: 13px;
  line-height: 1.5;
}

  button {
    width: fit-content;
    padding: 10px 20px;
    border: 0;
    border-radius: 5px;
    background: #222;
    color: white;
    font: inherit;
    cursor: pointer;
  }

  button:hover { background: #444; }

  .message {
    margin-top: 20px;
    padding: 12px;
    background: #eee;
    color: #222;
    border-radius: 5px;
  }
</style>