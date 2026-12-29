<script>
  import { onMount } from "svelte";
  import { goto, afterNavigate } from "$app/navigation";
  import { page } from "$app/state";

  import TeacherNavbar from "./components/TeacherNavbar.svelte";
  import { verifyTeacher } from "./js/teacherApi.js";

  let { children } = $props();

  let profile = $state({});
  let authenticated = $state(false);
  let checking = $state(false);
  let theme = $state("light");

  let signin = $derived(page.url.pathname === "/teacher/signin");
  let workspace = $derived(
    page.url.pathname === "/teacher" ||
    page.url.pathname === "/teacher/"
  );

  let verifiedToken = "";
  let checkingToken = "";
  let requestId = 0;

  function updateTheme(value) {
    theme = value;
    localStorage.setItem("taleem-teacher-theme", value);
  }

  function invalidate() {
    requestId++;
    verifiedToken = "";
    checkingToken = "";
    authenticated = false;
    checking = false;
    profile = {};
  }

  async function verify() {
    if (signin) return;

    const token = localStorage.getItem("taleem-admin-token");

    if (!token) {
      invalidate();
      await goto("/teacher/signin", { replaceState: true });
      return;
    }

    if (authenticated && verifiedToken === token) return;
    if (checking && checkingToken === token) return;

    const id = ++requestId;
    checking = true;
    checkingToken = token;
    authenticated = false;

    try {
      const account = await verifyTeacher();

      if (id !== requestId) return;

      profile = {
        ...account,
        email: account.email || localStorage.getItem("taleem-admin-email") || ""
      };

      verifiedToken = token;
      authenticated = true;

    } catch (err) {
      if (id !== requestId) return;

      console.error("Teacher authentication failed:", err);
      authenticated = false;

      await goto("/teacher/signin?reason=access", {
        replaceState: true
      });

    } finally {
      if (id === requestId) {
        checking = false;
        checkingToken = "";
      }
    }
  }

  async function signout() {
    invalidate();

    localStorage.removeItem("taleem-admin-token");
    localStorage.removeItem("taleem-admin-email");

    await goto("/teacher/signin", { replaceState: true });

    window.dispatchEvent(new Event("adminAuthChanged"));
  }

  afterNavigate(() => {
    verify();
  });

  onMount(() => {
    theme = localStorage.getItem("taleem-teacher-theme") === "dark"
      ? "dark" : "light";

    function authChanged() {
      invalidate();
      if (!signin) verify();
    }

    window.addEventListener("adminAuthChanged", authChanged);

    return () => {
      window.removeEventListener("adminAuthChanged", authChanged);
    };
  });
</script>

{#if signin}
  {@render children()}

{:else if !authenticated}

  <div class="auth-loading">
    <div class="spinner"></div>
    <strong>taleem.</strong>
    <span>Opening your workspace...</span>
  </div>

{:else if workspace}

  <div class="teacher-shell" data-theme={theme}>
    <TeacherNavbar
      {profile}
      {theme}
      onThemeChange={updateTheme}
      onSignOut={signout}
    />

    <main class="teacher-main">
      {@render children()}
    </main>
  </div>

{:else}

  {@render children()}

{/if}

<style>
  .teacher-shell {
    --teacher-bg:#f4f6fa;
    --teacher-surface:#ffffff;
    --teacher-border:#e1e5ec;
    --teacher-text:#192333;
    --teacher-muted:#738094;
    --teacher-accent:#4d5bcc;
    --teacher-accent-soft:#eef0ff;
    --teacher-green:#17845d;
    --teacher-green-soft:#e7f6ef;
    --teacher-amber:#a66d18;
    --teacher-amber-soft:#fff4dd;
    --teacher-danger:#be4454;
    --teacher-danger-soft:#fff0f1;
    --teacher-shadow:0 4px 20px rgba(33,45,75,.045);

    min-height:100vh;
    background:var(--teacher-bg);
    color:var(--teacher-text);
    font-family:Inter, "Segoe UI", Arial, sans-serif;
    font-size:14px;
    line-height:1.5;
  }

  .teacher-shell[data-theme="dark"] {
    --teacher-bg:#111521;
    --teacher-surface:#1b2130;
    --teacher-border:#2d3548;
    --teacher-text:#edf0f7;
    --teacher-muted:#9aa6bb;
    --teacher-accent:#9aa5ff;
    --teacher-accent-soft:#30395a;
    --teacher-green:#65d4a6;
    --teacher-green-soft:#203c34;
    --teacher-amber:#e9bc72;
    --teacher-amber-soft:#403627;
    --teacher-danger:#f19ba7;
    --teacher-danger-soft:#442b36;
    --teacher-shadow:0 4px 20px rgba(0,0,0,.12);
  }

  .teacher-main { width:100%; max-width:1600px; padding:34px 40px; margin:auto; }

  .auth-loading {
    min-height:100vh; display:flex; flex-direction:column;
    align-items:center; justify-content:center; gap:15px;
    background:#f4f6fa; color:#192333;
    font-family:Inter, "Segoe UI", sans-serif;
  }

  .auth-loading strong { font-size:26px; font-weight:800; letter-spacing:-1px; }
  .auth-loading span { color:#738094; font-size:13px; }

  .spinner {
    width:35px; height:35px; border:3px solid #e1e5ec;
    border-top-color:#4d5bcc; border-radius:50%;
    animation:spin .8s linear infinite;
  }

  @keyframes spin { to { transform:rotate(360deg); } }

  @media(max-width:768px) {
    .teacher-main { padding:24px 16px; }
  }
</style>