import { defineConfig } from "vite";
import { engine } from "./scripts/engine.mjs";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
// "demo" builds one self-contained page with the sample team and no sign-in, for showing the design.
export default defineConfig(({ mode }) => ({
  plugins: [react(), engine(), ...(mode === "demo" ? [] : [{ name: "site-head", transformIndexHtml: (h: string) => h.replace(/<meta name="claude:search"[^>]*>\n/, "").replace("<!--site-->", '<link rel="manifest" href="/manifest.webmanifest">\n<link rel="icon" href="/logo.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="/icon-180.png">') }]), ...(mode === "demo" ? [viteSingleFile()] : [])],
  publicDir: mode === "demo" ? false : "public",
  build: { outDir: mode === "demo" ? "dist-demo" : "dist", target: "es2022" }
}));
