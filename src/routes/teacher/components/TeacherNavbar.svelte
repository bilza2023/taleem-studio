<script>
  import ThemeToggle from "./ThemeToggle.svelte";

  let {
    profile = {}, theme = "light",
    onThemeChange, onSignOut
  } = $props();

  let name = $derived(profile.name || profile.email?.split("@")[0] || "Teacher");
  let initials = $derived(name.split(/[\s._-]+/).slice(0, 2)
    .map(word => word.charAt(0).toUpperCase()).join(""));
</script>

<header class="navbar">
  <div class="left">
    <a href="/teacher" class="brand">
      <span class="brand-icon">T</span>
      <div>
        <strong>taleem<span class="brand-accent">.</span></strong>
        <small>Teacher Workspace</small>
      </div>
    </a>

    <nav aria-label="Teacher navigation">
      <a href="/teacher" class="active">My Workspace</a>
    </nav>
  </div>

  <div class="right">
    <ThemeToggle {theme} onChange={onThemeChange} />

    <div class="separator"></div>

    <div class="account">
      <span class="avatar">{initials}</span>
      <div class="identity">
        <strong>{name}</strong>
        <small>{profile.email || "Teacher"}</small>
      </div>
    </div>

    <button class="signout" onclick={onSignOut}>Sign out ↗</button>
  </div>
</header>

<style>
  .navbar {
    position:sticky; top:0; z-index:20;
    display:flex; align-items:center; justify-content:space-between;
    gap:18px; min-height:78px; padding:0 36px;
    background:var(--teacher-surface);
    border-bottom:1px solid var(--teacher-border);
  }

  .left,.right,.brand,.account {
    display:flex; align-items:center; gap:12px;
  }

  .left { gap:48px; }
  .right { gap:20px; }

  .brand { text-decoration:none; color:var(--teacher-text); }
  .brand-icon {
    display:grid; place-items:center; width:42px; height:42px;
    background:var(--teacher-accent); color:white;
    font-size:25px; font-weight:800; border-radius:11px;
  }

  .brand strong {
    font-size:23px; line-height:1.05;
    letter-spacing:-1.2px; font-weight:800;
  }

  .brand-accent { color:var(--teacher-accent); }

  small {
    display:block; font-size:11px;
    color:var(--teacher-muted); margin-top:3px;
  }

  nav a {
    text-decoration:none; font-size:13px; font-weight:650;
    color:var(--teacher-accent); padding:10px 15px;
    background:var(--teacher-accent-soft); border-radius:8px;
  }

  .avatar {
    display:grid; place-items:center;
    width:38px; height:38px; border-radius:50%;
    background:var(--teacher-accent-soft);
    color:var(--teacher-accent);
    font-size:13px; font-weight:750;
  }

  .identity strong {
    font-size:13px; color:var(--teacher-text);
    text-transform:capitalize;
  }

  .separator { width:1px; height:30px; background:var(--teacher-border); }

  .signout {
    width:auto; margin:0; padding:9px 13px;
    border:1px solid var(--teacher-border); border-radius:7px;
    color:var(--teacher-muted); background:transparent;
    font-size:12px; cursor:pointer;
  }

  .signout:hover { color:var(--teacher-text); border-color:var(--teacher-muted); }

  @media(max-width:850px) {
    .navbar { padding:12px 16px; min-height:68px; }
    .left,.right { gap:10px; }
    nav,.separator,.identity { display:none; }
  }

  @media(max-width:480px) {
    .brand-icon,.avatar { display:none; }
  }
</style>