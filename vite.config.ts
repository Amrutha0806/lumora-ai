// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro (build-only using cloudflare as a default target),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  // Vercel needs a real server bundle, not Vite’s local preview output.
  ...(process.env.LUMORA_DEPLOY_TARGET === "vercel"
    ? {
        nitro: {
          preset: "vercel",
          // Give the 60s pilot provider deadline room for authentication and serialization.
          ...(process.env.VITE_LUMORA_RELEASE_CHANNEL === "pilot"
            ? { vercel: { functions: { maxDuration: 90 } } }
            : {}),
        },
      }
    : {}),
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
