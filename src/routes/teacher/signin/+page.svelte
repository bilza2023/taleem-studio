<script>
  import { goto } from "$app/navigation";
  import { page } from "$app/state";
  import { send } from "$lib/send";
  import { verifyTeacher } from "../js/teacherApi.js";

  let email = $state("");
  let password = $state("");
  let loading = $state(false);
  let error = $state("");

  async function signin(event) {
    event.preventDefault();
    if (loading) return;

    loading = true;
    error = "";

    let token = null;

    try {
      token = await send("public.auth", "adminLogin", {
        email: email.trim(), password
      });

      localStorage.setItem("taleem-admin-token", token);
      localStorage.setItem("taleem-admin-email", email.trim());

      await verifyTeacher();

      window.dispatchEvent(new Event("adminAuthChanged"));
      await goto("/teacher");

    } catch (err) {
      if (token && localStorage.getItem("taleem-admin-token") === token) {
        localStorage.removeItem("taleem-admin-token");
        localStorage.removeItem("taleem-admin-email");
      }

      error = err.message || "Unable to sign in.";

    } finally {
      loading = false;
    }
  }
</script>

<svelte:head>
  <title>Teacher Sign In | Taleem</title>
</svelte:head>

<div class="signin-page" data-theme="light">

  <section class="brand-side">
    <a href="/" class="wordmark">taleem<span>.</span></a>

    <div class="brand-content">
      <div class="illustration" aria-hidden="true">
        <div class="paper paper-back"></div>
        <div class="paper paper-front">
          <div class="paper-heading"></div>
          <div class="paper-line"></div>
          <div class="paper-line short"></div>
          <div class="paper-chart">
            <i></i><i></i><i></i><i></i><i></i>
          </div>
        </div>
        <div class="checkmark">✓</div>
      </div>

      <h1>Great lessons.<br />Greater impact.</h1>
      <p>Create educational content that makes a difference in the lives of students.</p>
    </div>

    <small>© Taleem.help</small>
  </section>

  <section class="form-side">
    <form onsubmit={signin}>

      <div class="form-brand">T</div>

      <h2>Welcome back</h2>
      <p>Sign in to your teacher workspace.</p>

      <div class="field">
        <label for="email">Email address</label>
        <input id="email" type="email" bind:value={email}
          placeholder="you@taleem.help" autocomplete="username" required />
      </div>

      <div class="field">
        <label for="password">Password</label>
        <input id="password" type="password" bind:value={password}
          placeholder="Enter your password" autocomplete="current-password" required />
      </div>

      {#if error || page.url.searchParams.get("reason") === "access"}
        <div class="error" role="alert">
          {error || "Please sign in with an authorized teacher account."}
        </div>
      {/if}

      <button type="submit" disabled={loading}>
        {loading ? "Signing in..." : "Sign in to workspace →"}
      </button>

    </form>
  </section>
</div>

<style>
  .signin-page {
    min-height:100vh; display:grid; grid-template-columns:1fr 1fr;
    background:white; color:#192333;
    font-family:Inter, "Segoe UI", Arial, sans-serif;
  }

  .brand-side {
    display:flex; flex-direction:column; justify-content:space-between;
    background:linear-gradient(145deg,#293786,#5867d6);
    color:white; padding:45px 60px; min-height:100vh;
  }

  .wordmark {
    color:white; font-size:34px; font-weight:850; text-decoration:none;
    letter-spacing:-2px;
  }

  .wordmark span { color:#a9b5ff; }

  .brand-content { max-width:510px; margin:30px auto; width:100%; }

  .brand-content h1 {
    color:white; font-size:clamp(35px,4vw,58px); line-height:1.15;
    letter-spacing:-2px; font-weight:750; margin:35px 0 20px;
  }

  .brand-content p { color:#d9dfff; font-size:17px; line-height:1.7; }
  .brand-side small { color:#b8c2f8; font-size:12px; }

  .illustration { position:relative; width:240px; height:180px; }

  .paper {
    position:absolute; width:185px; height:150px;
    border-radius:12px; box-shadow:0 18px 35px rgba(11,15,65,.25);
  }

  .paper-back {
    top:8px; left:36px; background:#a3b0f6; transform:rotate(9deg);
  }

  .paper-front {
    top:18px; left:12px; background:white;
    transform:rotate(-7deg); padding:22px;
  }

  .paper-heading { height:12px; width:78%; background:#5363d3; border-radius:4px; margin-bottom:13px; }
  .paper-line { width:100%; height:5px; border-radius:3px; background:#dfe3ef; margin-bottom:8px; }
  .paper-line.short { width:70%; }

  .paper-chart { display:flex; gap:9px; align-items:flex-end; height:55px; margin-top:13px; }
  .paper-chart i { flex:1; background:#8997ef; height:35%; border-radius:3px 3px 0 0; }
  .paper-chart i:nth-child(2) { height:50%; }
  .paper-chart i:nth-child(3) { height:67%; }
  .paper-chart i:nth-child(4) { height:78%; }
  .paper-chart i:nth-child(5) { height:100%; background:#5363d3; }

  .checkmark {
    position:absolute; right:0; bottom:0; display:grid; place-items:center;
    background:#b5f2cf; color:#176c42; width:54px; height:54px;
    border-radius:50%; font-size:29px; font-weight:800;
    box-shadow:0 12px 25px rgba(0,0,0,.15);
  }

  .form-side { display:grid; place-items:center; padding:40px; }

  form { width:min(100%,390px); margin:0; }

  .form-brand {
    display:grid; place-items:center; width:45px; height:45px;
    background:#eef0ff; color:#4d5bcc; border-radius:11px;
    font-size:24px; font-weight:800; margin-bottom:25px;
  }

  h2 { font-size:30px; font-weight:750; letter-spacing:-.9px; margin:0 0 8px; color:#192333; }
  form > p { color:#738094; font-size:14px; margin:0 0 32px; }
  .field { margin-bottom:20px; }

  label { display:block; font-size:13px; font-weight:600; color:#344055; margin-bottom:8px; }

  input {
    width:100%; margin:0; padding:13px 14px; min-height:46px;
    border-radius:8px; border:1px solid #d9dfeb;
    background:#fafbfe; color:#192333; font-size:14px;
  }

  input:focus {
    outline:none; border-color:#4d5bcc;
    box-shadow:0 0 0 3px #eef0ff;
  }

  button {
    width:100%; margin:10px 0 0; padding:14px;
    border:0; border-radius:8px; background:#4d5bcc;
    color:white; font-size:14px; font-weight:650; cursor:pointer;
  }

  button:hover:not(:disabled) { background:#3d49b5; }
  button:disabled { opacity:.6; cursor:not-allowed; }

  .error {
    background:#fff0f1; color:#be4454; border:1px solid #f0ccd2;
    border-radius:6px; padding:12px; font-size:13px; margin-bottom:14px;
  }

  @media(max-width:800px) {
    .signin-page { grid-template-columns:1fr; }
    .brand-side { min-height:220px; padding:25px; }
    .brand-content { margin:20px 0 0; }
    .brand-content h1 { font-size:30px; margin:0 0 10px; }
    .brand-content p { font-size:14px; }
    .illustration,.brand-side small { display:none; }
    .form-side { padding:45px 24px; }
  }
</style>