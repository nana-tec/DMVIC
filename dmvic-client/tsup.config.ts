import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["cjs", "esm"],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  minify: false,
  external: ["undici"],
  target: "node18",
  outDir: "dist",
  banner: {
    js: "// @dmvic/client - DMVIC TypeScript Client",
  },
});
