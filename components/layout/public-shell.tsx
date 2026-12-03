import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { Container } from "@/components/ui/layout-primitives";

import { PublicNavigation, type PublicNavigationItem } from "./public-navigation";
import styles from "./public-shell.module.css";

type PublicShellProps = {
  brandHref: string;
  children: ReactNode;
  navigation: readonly PublicNavigationItem[];
};

export function PublicShell({ brandHref, children, navigation }: PublicShellProps) {
  return (
    <div className={styles.shell}>
      <a className={styles.skipLink} href="#main-content">
        Přeskočit na hlavní obsah
      </a>
      <header className={styles.header}>
        <Container className={styles.headerRow}>
          <Link aria-label="SPARTA Sosnová" className={styles.brand} href={brandHref}>
            <Image
              alt=""
              className={styles.brandMark}
              height={600}
              loading="eager"
              src="/brand/logo-sparta-sosnova-reversed.svg"
              width={600}
            />
            <span className={styles.brandName}>
              SPARTA
              <span className={styles.brandLocation}>Sosnová</span>
            </span>
          </Link>
          <PublicNavigation items={navigation} />
        </Container>
      </header>
      <main className={styles.main} id="main-content" tabIndex={-1}>
        {children}
      </main>
      <footer className={styles.footer}>
        <Container className={styles.footerRow}>
          <p className={styles.footerIdentity}>SPARTA Sosnová</p>
          <p className={styles.footerMeta}>TJ Sparta Sosnová · založeno 1965</p>
        </Container>
      </footer>
    </div>
  );
}
