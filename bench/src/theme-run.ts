import { runBenchmarks } from "./benchmark";
import { createThemeBenchmarkCases } from "./theme-cases";

await runBenchmarks(
	"Benchmark de generación de temas",
	createThemeBenchmarkCases(),
);
