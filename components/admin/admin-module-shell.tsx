import Link from "next/link";
import type { ReactNode } from "react";

import { signOutAdmin } from "@/app/admin/actions";

import styles from "@/app/admin/admin.module.css";

export function AdminModuleShell({
  title,
  description,
  children,
}: Readonly<{ title: string; description: string; children: ReactNode }>) {
  return (
    <main className={styles.page}>
      <div className={styles.dashboard}>
        <header className={styles.dashboardHeader}>
          <div>
            <p className={styles.eyebrow}>SPARTA Sosnová · Administrace</p>
            <h1>{title}</h1>
            <p className={styles.description}>{description}</p>
          </div>
          <nav aria-label="Navigace administrace" className={styles.moduleNav}>
            <Link className={styles.secondaryLink} href="/admin">
              Přehled
            </Link>
            <Link className={styles.secondaryLink} href="/">
              Veřejný web
            </Link>
            <form action={signOutAdmin}>
              <button className={styles.secondaryLink} type="submit">
                Odhlásit se
              </button>
            </form>
          </nav>
        </header>
        {children}
      </div>
    </main>
  );
}
