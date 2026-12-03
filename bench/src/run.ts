import { Bench } from "tinybench";
import { createBenchmarkCases } from "./cases";

function getTime(name: string, fallback: number): number {
	const value = Number(process.env[name]);
	return Number.isFinite(value) && value > 0 ? value : fallback;
}

const measurementTime = getTime("BENCH_TIME_MS", 1000);
const warmupTime = getTime("BENCH_WARMUP_MS", 250);
const bench = new Bench({ time: measurementTime, warmupTime });

for (const benchmarkCase of createBenchmarkCases()) {
	bench.add(benchmarkCase.name, benchmarkCase.run);
}

await bench.run();

const completedTasks = bench.tasks.map((task) => {
	const result = task.result;
	if (result.state === "errored") {
		throw result.error;
	}
	if (result.state !== "completed") {
		throw new Error(`El benchmark "${task.name}" no terminó correctamente.`);
	}
	return { name: task.name, result };
});

console.log(
	`Benchmark completado (${measurementTime} ms de medición, ${warmupTime} ms de calentamiento por caso).`,
);
console.table(
	completedTasks.map(({ name, result }) => ({
		caso: name,
		"ops/s": Math.round(result.throughput.mean).toLocaleString("es-ES"),
		"error relativo": `${result.throughput.rme.toFixed(2)}%`,
		muestras: result.latency.samplesCount,
	})),
);
