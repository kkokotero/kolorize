import { fileURLToPath } from "node:url";

import { defineConfig } from "vite";

export default defineConfig({
	build: {
		target: "node22",
		outDir: "theme-dist",
		emptyOutDir: true,
		minify: false,
		lib: {
			entry: fileURLToPath(new URL("./src/theme-run.ts", import.meta.url)),
			formats: ["es"],
			fileName: "theme-bench",
		},
	},
});
