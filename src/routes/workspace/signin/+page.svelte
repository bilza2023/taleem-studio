
<script>
///home/bilal-tariq/00--TALEEM/taleem/src/routes/workspace/signin/+page.svelte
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
      const token = await send("public.auth", "adminLogin", { email, password });

      localStorage.setItem("taleem-admin-token", token);
      localStorage.setItem("taleem-admin-email", email);
      window.dispatchEvent(new Event("adminAuthChanged"));

      goto("/workspace");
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
  <div class="ambient ambient-one"></div>
  <div class="ambient ambient-two"></div>

  <form class="card" onsubmit={(event) => {
    event.preventDefault();
    signin();
  }}>
    <div class="brand-mark">T</div>

    <div class="heading">
      <span class="eyebrow">TALEEM MANAGEMENT</span>
      <h2>Super Admin</h2>
      <p>Welcome back. Sign in to continue.</p>
    </div>

    <div class="field">
      <label for="email">Email address</label>
      <input id="email" type="email" bind:value={email} placeholder="admin@example.com" required autocomplete="username" />
    </div>

    <div class="field">
      <label for="password">Password</label>
      <input id="password" type="password" bind:value={password} placeholder="Enter your password" required autocomplete="current-password" />
    </div>

    {#if error}
      <p class="error">{error}</p>
    {/if}

    <button type="submit" disabled={loading}>
      {loading ? "Signing in..." : "Sign In"}
      {#if !loading}
        <span>→</span>
      {/if}
    </button>

    <div class="footer">
      <span class="status-dot"></span>
      Authorized personnel only
    </div>
  </form>
</div>

<style>
  :global(*) {
    box-sizing: border-box;
  }

  :global(html), :global(body) {
    margin: 0;
    min-height: 100%;
    background: #211d1e;
    color: #eee5e6;
  }

  .page {
    position: relative;
    min-height: 100vh;
    display: grid;
    place-items: center;
    padding: 24px;
    overflow: hidden;
    background: #211d1e;
  }

  .ambient {
    position: absolute;
    width: 420px;
    height: 420px;
    border-radius: 50%;
    filter: blur(110px);
    pointer-events: none;
    opacity: .12;
  }

  .ambient-one {
    top: -220px;
    right: -100px;
    background: #b85f6c;
  }

  .ambient-two {
    bottom: -250px;
    left: -100px;
    background: #803c48;
  }

  .card {
    position: relative;
    z-index: 1;
    width: min(100%, 410px);
    padding: 42px 38px 30px;
    display: flex;
    flex-direction: column;
    gap: 19px;
    background: #2b2426;
    border: 1px solid #49373b;
    border-radius: 15px;
    box-shadow: 0 25px 80px rgba(0, 0, 0, .35);
  }

  .brand-mark {
    width: 46px;
    height: 46px;
    display: grid;
    place-items: center;
    margin: 0 auto;
    border-radius: 12px;
    background: #713c46;
    border: 1px solid #94515c;
    color: #f1c4c8;
    font-size: 25px;
    font-weight: 800;
  }

  .heading {
    text-align: center;
    margin-bottom: 8px;
  }

  .eyebrow {
    display: block;
    margin-bottom: 11px;
    color: #bd858c;
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 2.5px;
  }

  h2 {
    margin: 0;
    color: #f0dfe1;
    font-size: 27px;
    font-weight: 650;
    letter-spacing: -.7px;
  }

  .heading p {
    margin: 9px 0 0;
    color: #a99a9d;
    font-size: 13px;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  label {
    color: #d6c5c8;
    font-size: 12px;
    font-weight: 600;
  }

  input {
    width: 100%;
    padding: 13px 14px;
    border: 1px solid #514044;
    border-radius: 8px;
    background: #211d1e;
    color: #f2e8e9;
    font-size: 14px;
    transition: border-color .2s, box-shadow .2s;
  }

  input::placeholder {
    color: #78696c;
  }

  input:focus {
    outline: none;
    border-color: #bd7781;
    box-shadow: 0 0 0 3px rgba(189, 119, 129, .12);
  }

  button {
    width: 100%;
    margin-top: 4px;
    padding: 13px 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    border: 1px solid #b96e79;
    border-radius: 8px;
    background: #a95765;
    color: #fff1f2;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    transition: background .2s, transform .2s;
  }

  button:hover:not(:disabled) {
    background: #bd6875;
    transform: translateY(-1px);
  }

  button:disabled {
    opacity: .55;
    cursor: not-allowed;
  }

  button span {
    font-size: 18px;
  }

  .error {
    margin: 0;
    padding: 10px 12px;
    border: 1px solid #78434a;
    border-radius: 7px;
    background: #392629;
    color: #f2a3aa;
    font-size: 12px;
  }

  .footer {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding-top: 8px;
    border-top: 1px solid #403337;
    color: #938286;
    font-size: 11px;
  }

  .status-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #bd7781;
    box-shadow: 0 0 8px rgba(189, 119, 129, .5);
  }

  @media (max-width: 480px) {
    .card {
      padding: 34px 24px 25px;
    }
  }
</style>
