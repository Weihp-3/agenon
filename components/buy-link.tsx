"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import { buyHrefForSession } from "@/lib/buy-link";

/**
 * Session-aware CTA for the public catalog. The page itself stays cacheable:
 * the session is read in the browser from Auth.js's session endpoint instead
 * of calling auth() during server rendering.
 */
type BuyLinkProps = {
  className: string;
  children: ReactNode | ((hasUser: boolean) => ReactNode);
};

export function BuyLink({ className, children }: BuyLinkProps) {
  const [hasUser, setHasUser] = useState(true);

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
      {typeof children === "function" ? children(hasUser) : children}
    </Link>
  );
}
