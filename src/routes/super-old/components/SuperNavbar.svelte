
<script>
  export let title = "Super Admin";
  export let collapsed = false;
  export let admin = null;
  export let onToggleSidebar = () => {};
  export let onLogout = () => {};
</script>

<header class="super-navbar">
  <div class="nav-left">
    <button class="toggle-btn" onclick={onToggleSidebar} aria-label="Toggle sidebar">
      <span>{collapsed ? "☰" : "☷"}</span>
    </button>
    <div class="page-title">{title}</div>
    <span class="admin-badge">SUPER ADMIN</span>
  </div>

  <div class="nav-right">
    <div class="account">
      <div class="avatar">
        {admin?.name?.charAt(0)?.toUpperCase() || "S"}
      </div>
      <div class="account-info">
        <span class="account-name">{admin?.name || "Super Admin"}</span>
        <span class="account-role">Platform Administrator</span>
      </div>
    </div>
    <button class="logout-btn" onclick={onLogout}>Logout</button>
  </div>
</header>

<style>
  .super-navbar {
    height: 64px; min-height: 64px; padding: 0 22px;
    display: flex; align-items: center; justify-content: space-between;
    background: #292324; border-bottom: 1px solid #443537;
    color: #eee;
  }
  .nav-left, .nav-right, .account { display: flex; align-items: center; }
  .nav-left { gap: 16px; }
  .nav-right { gap: 22px; }
  .toggle-btn {
    width: 36px; height: 36px; border: 0; border-radius: 7px;
    background: transparent; color: #d9a0a4; font-size: 23px;
    cursor: pointer;
  }
  .toggle-btn:hover { background: #493034; }
  .page-title { font-size: 16px; font-weight: 600; }
  .admin-badge {
    padding: 4px 8px; border-radius: 4px;
    background: #512b30; color: #e8a6ac;
    font-size: 9px; font-weight: 800; letter-spacing: .8px;
  }
  .account { gap: 10px; }
  .avatar {
    width: 34px; height: 34px; border-radius: 50%;
    display: grid; place-items: center;
    background: #66383e; color: #fff; font-weight: 700;
  }
  .account-info { display: flex; flex-direction: column; gap: 2px; }
  .account-name { font-size: 12px; font-weight: 600; }
  .account-role { font-size: 10px; color: #b39a9d; }
  .logout-btn {
    padding: 7px 12px; border: 1px solid #70434a;
    border-radius: 6px; background: transparent;
    color: #e5b1b5; font-size: 12px; cursor: pointer;
  }
  .logout-btn:hover { background: #512b30; color: white; }
  @media (max-width: 600px) {
    .account-info, .admin-badge { display: none; }
    .super-navbar { padding: 0 12px; }
    .nav-right { gap: 10px; }
  }
</style>
