import type { ReactNode } from "react";

import { menuFor, pendingCount, unreadCount } from "@/lib/nav";
import { logoutAction } from "@/lib/session-actions";
import type { SessionUser } from "@/lib/auth";

import { AppChrome } from "./app-chrome";

export async function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: ReactNode;
}) {
  const items = menuFor(user.role);
  const [badge, unread] = await Promise.all([
    pendingCount(user.role, user.id),
    unreadCount(user.id),
  ]);

  return (
    <AppChrome items={items} badge={badge} unread={unread} user={user} logoutAction={logoutAction}>
      {children}
    </AppChrome>
  );
}
