import { PrismaClient } from "@prisma/client";

// One client per server process. Next dev hot-reloads modules often; without
// the global cache every reload would open a fresh pool.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// The Vercel Marketplace integration for Prisma Postgres sets DATABASE_URL to
// the direct string (few connections, used by `prisma migrate deploy` at
// build time) and DATABASE_URL_POOLED to the pooled string. Serverless
// functions must use the pooled one; locally DATABASE_URL_POOLED is unset and
// the direct DATABASE_URL is fine.
const runtimeUrl = process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({ datasources: { db: { url: runtimeUrl } } });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = db;
}
