import type { Metadata } from "next";
import type { ReactNode } from "react";

import styles from "./admin.module.css";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

type AdminLayoutProps = Readonly<{ children: ReactNode }>;

export default function AdminLayout({ children }: AdminLayoutProps) {
  return <div className={styles.adminRoot}>{children}</div>;
}
