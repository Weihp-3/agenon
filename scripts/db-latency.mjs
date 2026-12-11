/**
 * Read-only latency probe for the configured Prisma Postgres endpoint.
 * Prints timing only — never the connection string or any query result.
 */
import { performance } from "node:perf_hooks";
import { PrismaClient } from "@prisma/client";

const url = process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not configured.");
  process.exit(1);
}

const db = new PrismaClient({ datasources: { db: { url } } });
try {
  const samples = [];
  for (let i = 0; i < 5; i++) {
    const start = performance.now();
    await db.$queryRaw`SELECT 1`;
    samples.push(Math.round(performance.now() - start));
  }
  console.log(`SELECT 1 latency from this machine: ${samples.join(", ")} ms`);
} catch (error) {
  console.error(`Probe failed: ${error?.code ?? error?.name ?? "unknown error"}`);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
