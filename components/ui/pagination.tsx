import Link from "next/link";

import styles from "./primitives.module.css";

type PaginationProps = {
  currentPage: number;
  getHref: (page: number) => string;
  label?: string;
  totalPages: number;
};

export function Pagination({
  currentPage,
  getHref,
  label = "Stránkování",
  totalPages,
}: PaginationProps) {
  if (!Number.isInteger(currentPage) || !Number.isInteger(totalPages)) {
    throw new Error("Pagination expects integer page values.");
  }

  if (totalPages < 1 || currentPage < 1 || currentPage > totalPages) {
    throw new Error("Pagination page values are out of range.");
  }

  if (totalPages === 1) {
    return null;
  }

  return (
    <nav aria-label={label}>
      <ul className={styles.paginationList}>
        {currentPage > 1 ? (
          <li>
            <Link className={styles.paginationLink} href={getHref(currentPage - 1)}>
              Předchozí
            </Link>
          </li>
        ) : null}
        <li>
          <span aria-current="page" className={styles.paginationCurrent}>
            Strana {currentPage} z {totalPages}
          </span>
        </li>
        {currentPage < totalPages ? (
          <li>
            <Link className={styles.paginationLink} href={getHref(currentPage + 1)}>
              Další
            </Link>
          </li>
        ) : null}
      </ul>
    </nav>
  );
}
