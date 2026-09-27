"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";

import styles from "./public-shell.module.css";

export type PublicNavigationItem = {
  current?: boolean;
  href: string;
  label: string;
};

type PublicNavigationProps = {
  items: readonly PublicNavigationItem[];
};

export function PublicNavigation({ items }: PublicNavigationProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const firstLinkRef = useRef<HTMLAnchorElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const navigationId = useId();

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    firstLinkRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        toggleRef.current?.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  function closeMenu() {
    if (isOpen) {
      setIsOpen(false);
      toggleRef.current?.focus();
    }
  }

  return (
    <>
      <button
        aria-controls={navigationId}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Zavřít hlavní navigaci" : "Otevřít hlavní navigaci"}
        className={styles.menuToggle}
        onClick={() => setIsOpen((open) => !open)}
        ref={toggleRef}
        type="button"
      >
        {isOpen ? "Zavřít" : "Menu"}
      </button>
      <nav
        aria-label="Hlavní navigace"
        className={styles.navigation}
        data-open={isOpen ? "true" : "false"}
        id={navigationId}
      >
        <ul className={styles.navigationList}>
          {items.map((item, index) => {
            const isCurrent =
              item.current ??
              (!item.href.includes("#") &&
                (pathname === item.href ||
                  (item.href === "/zapasy" && pathname.startsWith("/zapasy/")) ||
                  (item.href === "/tymy" && pathname.startsWith("/tymy/")) ||
                  (item.href === "/hraci" && pathname.startsWith("/hraci/"))));

            return (
              <li key={item.href}>
                <Link
                  aria-current={isCurrent ? "page" : undefined}
                  className={styles.navigationLink}
                  href={item.href}
                  onClick={closeMenu}
                  prefetch={false}
                  ref={index === 0 ? firstLinkRef : undefined}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
