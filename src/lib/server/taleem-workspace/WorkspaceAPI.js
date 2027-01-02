export const WorkspaceAPI = {
  ping() {
    return { ok: true, backend: "taleem-workspace" };
  },

  getProfile(actor) {
    return actor;
  }
};