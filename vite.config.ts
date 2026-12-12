import adapter from "@sveltejs/adapter-static";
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
      adapter: adapter({
        pages: "dist",
      }),
      prerender: {
        handleHttpError: "ignore",
      },
    }),
  ],
});
