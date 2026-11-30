import { NextResponse } from "next/server";

import { createChallenge, isCapScope } from "@/lib/cap";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ scope: string }> },
) {
  const { scope } = await params;
  if (!isCapScope(scope)) {
    return NextResponse.json({ error: "invalid scope" }, { status: 400 });
  }

  try {
    return NextResponse.json(await createChallenge(scope));
  } catch (error) {
    console.error("cap challenge error", error);
    return NextResponse.json({ error: "challenge unavailable" }, { status: 500 });
  }
}
