import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps } from "react";

import styles from "./primitives.module.css";

export type ActionVariant = "primary" | "secondary" | "ghost";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean;
  loadingLabel?: string;
  variant?: ActionVariant;
};

type ActionLinkProps = ComponentProps<typeof Link> & {
  variant?: ActionVariant;
};

function getActionClassName(variant: ActionVariant, className?: string) {
  return [styles.action, styles[variant], className].filter(Boolean).join(" ");
}

export function Button({
  children,
  className,
  disabled,
  loading = false,
  loadingLabel = "Načítání…",
  type = "button",
  variant = "primary",
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      aria-busy={loading || undefined}
      className={getActionClassName(variant, className)}
      disabled={disabled || loading}
      type={type}
    >
      {loading ? <span aria-hidden="true" className={styles.loadingIndicator} /> : null}
      {loading ? loadingLabel : children}
    </button>
  );
}

export function ActionLink({
  children,
  className,
  variant = "primary",
  ...props
}: ActionLinkProps) {
  return (
    <Link {...props} className={getActionClassName(variant, className)}>
      {children}
    </Link>
  );
}
