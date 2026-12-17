import adapter from "@sveltejs/adapter-vercel";
import { sveltekit } from "@sveltejs/kit/vite";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [
    tailwindcss(),
    sveltekit({
      // See https://svelte.dev/docs/kit/configuration
      preprocess: vitePreprocess(),
      // Server-rendered on Vercel. Without `runtime`, the adapter uses the Node.js version that ran the build,
      // so pin it to match "engines" in package.json.
      adapter: adapter({ runtime: "nodejs24.x" }),
    }),
  ],
});
