/**
 * Read-only smoke load test for a deployed Warung Mama Zaviyar instance.
 *
 * Usage:
 *   node scripts/perf-smoke.mjs
 *   BASE_URL=https://example.com VU=5 DURATION_S=45 node scripts/perf-smoke.mjs
 *
 * Only GETs public pages. Never point this at a database-seeding or write flow.
 */
import { performance } from "node:perf_hooks";

const BASE_URL = process.env.BASE_URL ?? "https://www.mama-zaviyar.web.id";
const VU = Number(process.env.VU ?? 5);
const DURATION_S = Number(process.env.DURATION_S ?? 45);
const THINK_MS = Number(process.env.THINK_MS ?? 500);
const PATHS = ["/", "/produk", "/login"];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function percentile(sorted, p) {
  if (sorted.length === 0) return null;
  const index = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[index];
}

const byPath = new Map(PATHS.map((path) => [path, { ok: [], failed: 0 }]));
const started = performance.now();
let sequence = 0;

async function worker() {
  while (performance.now() - started < DURATION_S * 1000) {
    const path = PATHS[sequence++ % PATHS.length];
    const bucket = byPath.get(path);
    const requestStart = performance.now();
    try {
      const response = await fetch(new URL(path, BASE_URL), {
        signal: AbortSignal.timeout(15000),
        redirect: "manual",
      });
      await response.arrayBuffer();
      const ms = Math.round(performance.now() - requestStart);
      if (response.ok) bucket.ok.push(ms);
      else bucket.failed++;
    } catch {
      bucket.failed++;
    }
    await sleep(THINK_MS);
  }
}

await Promise.all(Array.from({ length: VU }, () => worker()));

console.log(`\nperf-smoke: ${BASE_URL} | ${VU} VU | ${DURATION_S}s | ${new Date().toISOString()}`);
let totalFailures = 0;
for (const [path, bucket] of byPath) {
  const samples = [...bucket.ok].sort((a, b) => a - b);
  totalFailures += bucket.failed;
  console.log(
    [
      path.padEnd(8),
      `requests=${samples.length + bucket.failed}`,
      `failed=${bucket.failed}`,
      `p50=${percentile(samples, 50) ?? "-"}ms`,
      `p95=${percentile(samples, 95) ?? "-"}ms`,
      `p99=${percentile(samples, 99) ?? "-"}ms`,
      `max=${samples.at(-1) ?? "-"}ms`,
    ].join("  "),
  );
}
console.log(`\nTotal failures: ${totalFailures}`);
