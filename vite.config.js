import { defineConfig } from "vite";
import vue2 from "@vitejs/plugin-vue2";
import path from "node:path";
import { CAP_AI } from "./src/constants/capabilities.js";

function minitoolClassicEntry() {
  return {
    name: "minitool-classic-entry",
    apply: "build",
    enforce: "post",
    transformIndexHtml(html) {
      return html
        .replace(
          /<script type="module" crossorigin src="([^"]+)"><\/script>/g,
          '<script defer src="$1"></script>'
        )
        .replace(
          /<link rel="stylesheet" crossorigin href="([^"]+)">/g,
          '<link rel="stylesheet" href="$1">'
        );
    },
  };
}

export default defineConfig({
  base: "./",
  publicDir: false,
  plugins: [vue2(), minitoolClassicEntry()],
  define: {
    __CAP_AI__: JSON.stringify(CAP_AI),
  },
  css: {
    preprocessorOptions: {
      scss: {
        api: "modern-compiler",
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
      "@image": path.resolve(__dirname, "src/assets/img"),
      "@style": path.resolve(__dirname, "src/assets/css"),
      "@constants": path.resolve(__dirname, "src/constants/index.js"),
      "@mixin-scss": path.resolve(__dirname, "src/utils/common.scss"),
    },
  },
  build: {
    target: ["es2017", "chrome61"],
    cssTarget: ["chrome61"],
    sourcemap: false,
    modulePreload: false,
    cssCodeSplit: false,
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        format: "iife",
        inlineDynamicImports: true,
        entryFileNames: "app.js",
        assetFileNames: assetInfo => {
          if (assetInfo.name && assetInfo.name.endsWith(".css")) return "style.css";
          return "assets/[name]-[hash][extname]";
        },
      },
    },
  },
});
