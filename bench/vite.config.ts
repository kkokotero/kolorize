import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
	build: {
		target: "node22",
		outDir: "dist",
		emptyOutDir: true,
		minify: false,
		lib: {
			entry: fileURLToPath(new URL("./src/run.ts", import.meta.url)),
			formats: ["es"],
			fileName: "bench",
		},
	},
	test: {
		environment: "node",
		include: ["src/**/*.test.ts"],
		server: {
			deps: {
				inline: ["@material/material-color-utilities"],
			},
		},
	},
});
