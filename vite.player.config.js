
import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { fileURLToPath } from "node:url";

const libPath = fileURLToPath(new URL("./src/lib", import.meta.url));

export default defineConfig({
  plugins: [
    svelte({
      compilerOptions: {
        css: "injected",
        customElement: ({ filename }) =>
          filename.endsWith("/TaleemUI.svelte")
      }
    })
  ],
  resolve: {
    alias: {
      "$lib": libPath
    }
  },
  build: {
    outDir: "static/player/dist",
    emptyOutDir: true,
    assetsInlineLimit: Infinity,
    lib: {
      entry: "static/player/player.js",
      formats: ["es"],
      fileName: () => "taleem-player.js",
      cssFileName: "taleem-player"
    }
  }
});
