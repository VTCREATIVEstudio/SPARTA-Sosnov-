import type { HTMLAttributes } from "react";

import styles from "./primitives.module.css";

type StackGap = "2" | "3" | "4" | "6" | "8" | "12";

type StackProps = HTMLAttributes<HTMLDivElement> & {
  gap?: StackGap;
};

function combineClassNames(baseClassName: string, className?: string) {
  return [baseClassName, className].filter(Boolean).join(" ");
}

export function Container({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={combineClassNames(styles.container, className)} {...props} />;
}

export function Section({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return <section className={combineClassNames(styles.section, className)} {...props} />;
}

export function Stack({ className, gap = "4", ...props }: StackProps) {
  return <div className={combineClassNames(styles.stack, className)} data-gap={gap} {...props} />;
}
