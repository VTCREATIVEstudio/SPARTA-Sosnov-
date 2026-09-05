import type { ReactNode } from "react";

import { PublicShell } from "@/components/layout/public-shell";
import { PUBLIC_NAVIGATION } from "@/components/layout/public-shell-config";

export default function PublicLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <PublicShell brandHref="/" navigation={PUBLIC_NAVIGATION}>
      {children}
    </PublicShell>
  );
}
