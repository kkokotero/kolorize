import { runBenchmarks } from "./benchmark";
import { createBenchmarkCases } from "./cases";

await runBenchmarks("Benchmark", createBenchmarkCases());
