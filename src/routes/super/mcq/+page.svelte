
<script>
	import Mcq from "$lib/mcq/Mcq.svelte";
	import mcq from "$lib/mcq/golden-mcq.json";

	function handleFinish(report) {
		console.log("MCQ finished", report);
	}
</script>

<svelte:head>
	<title>MCQ Preview | Taleem Super Admin</title>
</svelte:head>

<div class="super-mcq">
	<div class="page-header">
		<div>
			<h2>MCQ Preview</h2>
			<p>Test and preview the Taleem MCQ player.</p>
		</div>
		<span class="tag">SUPER ADMIN</span>
	</div>

	<div class="mcq-container">
		<Mcq {mcq} onFinish={handleFinish} />
	</div>
</div>

<style>
	:global(body) {
		background: #10141d;
		color: #e8edf5;
	}

	.super-mcq {
		min-height: 100vh;
		padding: 2rem;
		box-sizing: border-box;
		background: #10141d;
		color: #e8edf5;
	}

	.page-header {
		max-width: 1100px;
		margin: 0 auto 1.5rem;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		padding-bottom: 1.25rem;
		border-bottom: 1px solid #30394a;
	}

	.page-header h2 {
		margin: 0;
		font-size: 1.5rem;
		color: #f0c674;
	}

	.page-header p {
		margin: .4rem 0 0;
		color: #929eb0;
		font-size: .9rem;
	}

	.tag {
		padding: .4rem .7rem;
		border: 1px solid #665333;
		border-radius: 5px;
		color: #d6ad60;
		font-size: .7rem;
		font-weight: 700;
		letter-spacing: .08em;
		white-space: nowrap;
	}

	.mcq-container {
		max-width: 1100px;
		margin: 0 auto;
	}

	@media (max-width: 600px) {
		.super-mcq {
			padding: 1rem;
		}
		.page-header h2 {
			font-size: 1.25rem;
		}
	}
</style>
