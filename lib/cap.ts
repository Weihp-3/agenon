import { createHash } from "node:crypto";

import { generateChallenge, validateChallenge } from "capjs-core";

import { db } from "./db";

export const CAP_SCOPES = ["signup", "login", "forgot-password"] as const;
export type CapScope = (typeof CAP_SCOPES)[number];

export function isCapScope(value: string): value is CapScope {
  return (CAP_SCOPES as readonly string[]).includes(value);
}

function secret(): string {
  const value = process.env.CAP_SECRET;
  if (!value) throw new Error("CAP_SECRET belum diset");
  return value;
}

/** Atomic replay protection: the first caller inserts the nonce, later ones get P2002. */
export async function consumeNonce(signature: string, ttlMs: number): Promise<boolean> {
  try {
    await db.cache.create({
      data: {
        key: `cap:nonce:${signature}`,
        value: "1",
        expiration: Math.ceil((Date.now() + ttlMs) / 1000),
      },
    });
    return true;
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "P2002") {
      return false;
    }
    throw error;
  }
}

export async function createChallenge(scope: CapScope) {
  return generateChallenge(secret(), {
    format: 2,
    protocols: ["hashwx", "instrumentation"],
    scope,
  });
}

export async function redeemChallenge(scope: CapScope, body: unknown) {
  const result = await validateChallenge(
    secret(),
    body as Parameters<typeof validateChallenge>[1],
    {
      scope,
      consumeNonce,
    },
  );

  if (result.success) {
    await db.cache.upsert({
      where: { key: `cap-token:${scope}:${result.tokenKey}` },
      create: {
        key: `cap-token:${scope}:${result.tokenKey}`,
        value: String(result.expires),
        expiration: Math.ceil(result.expires / 1000),
      },
      update: {
        value: String(result.expires),
        expiration: Math.ceil(result.expires / 1000),
      },
    });
  }

  return result;
}

/** Verify a submitted token once, then delete it so it cannot be replayed. */
export async function verifyCapToken(token: unknown, scope: CapScope): Promise<boolean> {
  if (typeof token !== "string" || !token) return false;

  const [id, value] = token.split(":");
  if (!id || !value) return false;

  const tokenKey = `${id}:${createHash("sha256").update(value).digest("hex")}`;

  try {
    const stored = await db.cache.delete({
      where: { key: `cap-token:${scope}:${tokenKey}` },
    });
    const expires = Number(stored.value);
    if (!Number.isFinite(expires) || expires < Date.now()) return false;
    return true;
  } catch {
    return false;
  }
}
