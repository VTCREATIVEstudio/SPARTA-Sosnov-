import type { ReactNode } from "react";

import { PublicShell } from "@/components/layout/public-shell";

const foundationNavigation = [
  { current: true, href: "/foundation", label: "Přehled" },
  { href: "/foundation#komponenty", label: "Komponenty" },
  { href: "/foundation#pristupnost", label: "Přístupnost" },
] as const;

export default function PublicFoundationLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <PublicShell brandHref="/foundation" navigation={foundationNavigation}>
      {children}
    </PublicShell>
  );
}
