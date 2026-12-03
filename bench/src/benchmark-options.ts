function getPositiveDuration(name: string, fallback: number): number {
	const value = Number(process.env[name]);
	return Number.isFinite(value) && value > 0 ? value : fallback;
}

export const benchmarkOptions = {
	time: getPositiveDuration("BENCH_TIME_MS", 1000),
	warmupTime: getPositiveDuration("BENCH_WARMUP_MS", 250),
};
