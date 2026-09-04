import Link from "next/link";

import styles from "./public-shell.module.css";

export type BreadcrumbItem = {
  href?: string;
  label: string;
};

type BreadcrumbsProps = {
  items: readonly BreadcrumbItem[];
};

export function Breadcrumbs({ items }: BreadcrumbsProps) {
  return (
    <nav aria-label="Drobečková navigace" className={styles.breadcrumbs}>
      <ol className={styles.breadcrumbsList}>
        {items.map((item, index) => {
          const isCurrent = index === items.length - 1;

          return (
            <li className={styles.breadcrumbItem} key={`${item.label}-${index}`}>
              {item.href && !isCurrent ? <Link href={item.href}>{item.label}</Link> : null}
              {!item.href || isCurrent ? (
                <span
                  aria-current={isCurrent ? "page" : undefined}
                  className={styles.breadcrumbCurrent}
                >
                  {item.label}
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
