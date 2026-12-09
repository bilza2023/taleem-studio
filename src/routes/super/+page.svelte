<script>
  import SuperDashboard from "./components/SuperDashboard.svelte";

  const stats = {
    courses: "—",
    administrators: "—",
    content: "—",
    students: "—"
  };
</script>

<SuperDashboard {stats} />

<style>
  .state, .error {
    padding: 40px;
    text-align: center;
    font-size: 14px;
  }
  .state { color: #79545a; }
  .error { color: #a33e49; }
</style>
