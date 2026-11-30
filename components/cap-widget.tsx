"use client";

import dynamic from "next/dynamic";

import type { CapScope } from "@/lib/cap";

const CapWidgetInner = dynamic(() => import("./cap-widget-inner"), {
  ssr: false,
  loading: () => <div className="h-12" aria-hidden="true" />,
});

export function CapWidget({ scope }: { scope: CapScope }) {
  return (
    <div className="py-1">
      <CapWidgetInner scope={scope} />
    </div>
  );
}
