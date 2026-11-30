import { NextResponse } from "next/server";

import { isCapScope, redeemChallenge } from "@/lib/cap";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ scope: string }> },
) {
  const { scope } = await params;
  if (!isCapScope(scope)) {
    return NextResponse.json({ error: "invalid scope" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, reason: "invalid_body" }, { status: 400 });
  }

  try {
    const result = await redeemChallenge(scope, body);
    return NextResponse.json(result, { status: result.success ? 200 : 400 });
  } catch (error) {
    console.error("cap redeem error", error);
    return NextResponse.json({ success: false, reason: "server_error" }, { status: 500 });
  }
}
