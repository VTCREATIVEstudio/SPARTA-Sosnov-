import type { TableHTMLAttributes } from "react";

import styles from "./primitives.module.css";

type ResponsiveTableProps = TableHTMLAttributes<HTMLTableElement> & {
  label: string;
};

export function ResponsiveTable({ className, label, ...props }: ResponsiveTableProps) {
  return (
    <div aria-label={label} className={styles.tableRegion} role="region" tabIndex={0}>
      <table className={[styles.table, className].filter(Boolean).join(" ")} {...props} />
    </div>
  );
}
