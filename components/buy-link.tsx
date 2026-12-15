"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import { buyHrefForSession } from "@/lib/buy-link";

type BuyLinkProps = {
  className: string;
  /** Rendered for signed-in visitors. */
  children: ReactNode;
  /** Rendered for guests; falls back to children when omitted. */
  guestChildren?: ReactNode;
};

/**
 * Session-aware CTA for the public catalog. The page itself stays cacheable:
 * the session is read in the browser from Auth.js's session endpoint instead
 * of calling auth() during server rendering. Props must stay serializable, so
 * the variants are ReactNodes, never render functions.
 */
export function BuyLink({ className, children, guestChildren }: BuyLinkProps) {
  // Guests are the common case on the public catalog, so they are the default
  // until the session check answers.
  const [hasUser, setHasUser] = useState(false);

  useEffect(() => {
    let active = true;

    fetch("/api/auth/session")
      .then((response) => (response.ok ? response.json() : null))
      .then((session) => {
        if (active) setHasUser(Boolean(session?.user));
      })
      .catch(() => {
        if (active) setHasUser(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <Link href={buyHrefForSession(hasUser)} className={className}>
      {hasUser ? children : (guestChildren ?? children)}
    </Link>
  );
}
