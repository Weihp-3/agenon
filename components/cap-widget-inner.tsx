"use client";

import "cap-widget";

import type { CapScope } from "@/lib/cap";

export default function CapWidgetInner({ scope }: { scope: CapScope }) {
  return <cap-widget required data-cap-api-endpoint={`/cap/${scope}/`} />;
}
