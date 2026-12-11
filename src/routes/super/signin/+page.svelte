
<script>
	import { goto } from "$app/navigation";
	import { send } from "$lib/send";

	let email = $state("");
	let password = $state("");
	let loading = $state(false);
	let error = $state("");

	async function signin() {
		if (loading) return;
		error = "";
		loading = true;

		try {
			const token = await send("admin", "login", { email, password });

			localStorage.setItem("taleem-admin-token", token);
			localStorage.setItem("taleem-admin-email", email);

			window.dispatchEvent(new Event("adminAuthChanged"));

			goto("/super");
		} catch (err) {
			error = err.message || "Sign in failed";
		} finally {
			loading = false;
		}
	}
</script>

<svelte:head>
	<title>Super Admin Sign In | Taleem</title>
</svelte:head>

<div class="page">
	<form class="card" onsubmit={(event) => {
		event.preventDefault();
		signin();
	}}>
		<div class="heading">
			<h2>Super Admin</h2>
			<p>Sign in to Taleem management</p>
		</div>

		<label for="email">Email</label>
		<input id="email" type="email" bind:value={email} placeholder="Email address" required />

		<label for="password">Password</label>
		<input id="password" type="password" bind:value={password} placeholder="Password" required />

		{#if error}
			<p class="error">{error}</p>
		{/if}

		<button type="submit" disabled={loading}>
			{loading ? "Signing In..." : "Sign In"}
		</button>
	</form>
</div>

<style>
	.page {
		min-height: 100vh;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		padding: 2rem 1rem;
		background: #10141d;
		color: #e8edf5;
	}

	.card {
		width: min(100%, 400px);
		padding: 2.25rem;
		box-sizing: border-box;
		border: 1px solid #30394a;
		border-radius: 12px;
		background: #191f2b;
		box-shadow: 0 20px 60px rgba(0, 0, 0, .35);
		display: flex;
		flex-direction: column;
		gap: .85rem;
	}

	.heading {
		text-align: center;
		margin-bottom: 1.25rem;
	}

	h2 {
		margin: 0;
		font-size: 1.65rem;
		font-weight: 700;
		letter-spacing: -.5px;
		color: #f0c674;
	}

	.heading p {
		margin: .5rem 0 0;
		font-size: .9rem;
		color: #929eb0;
	}

	label {
		font-size: .85rem;
		font-weight: 600;
		color: #c5cedb;
	}

	input {
		width: 100%;
		box-sizing: border-box;
		padding: .8rem .9rem;
		border: 1px solid #394457;
		border-radius: 7px;
		background: #111722;
		color: #f1f4f8;
		font-size: .95rem;
		transition: border-color .2s, box-shadow .2s;
	}

	input::placeholder {
		color: #687589;
	}

	input:focus {
		outline: none;
		border-color: #d6ad60;
		box-shadow: 0 0 0 3px rgba(214, 173, 96, .12);
	}

	button {
		width: 100%;
		margin-top: .75rem;
		padding: .85rem 1rem;
		border: 0;
		border-radius: 7px;
		background: #c99e50;
		color: #171b23;
		font-size: .95rem;
		font-weight: 700;
		cursor: pointer;
		transition: background .2s, transform .15s;
	}

	button:hover:not(:disabled) {
		background: #e0b968;
		transform: translateY(-1px);
	}

	button:disabled {
		opacity: .55;
		cursor: not-allowed;
	}

	.error {
		margin: 0;
		color: #ff8585;
		font-size: .88rem;
	}
</style>