import type { ReactNode } from "react";

import styles from "./primitives.module.css";

export type AlertTone = "info" | "success" | "warning" | "error";

type AlertProps = {
  children: ReactNode;
  title: string;
  tone?: AlertTone;
};

type StatePanelProps = {
  action?: ReactNode;
  message: string;
  title: string;
};

export function Alert({ children, title, tone = "info" }: AlertProps) {
  return (
    <section
      aria-label={title}
      className={[styles.alert, styles[tone]].join(" ")}
      role={tone === "error" ? "alert" : "status"}
    >
      <strong className={styles.alertTitle}>{title}</strong>
      <div className={styles.alertBody}>{children}</div>
    </section>
  );
}

function StatePanel({ action, message, title }: StatePanelProps) {
  return (
    <section aria-label={title} className={styles.statePanel}>
      <strong className={styles.stateTitle}>{title}</strong>
      <p className={styles.stateMessage}>{message}</p>
      {action ? <div className={styles.stateAction}>{action}</div> : null}
    </section>
  );
}

export function EmptyState(props: StatePanelProps) {
  return <StatePanel {...props} />;
}

export function ErrorState({ action, message, title }: StatePanelProps) {
  return (
    <div aria-label={title} role="alert">
      <StatePanel action={action} message={message} title={title} />
    </div>
  );
}

export function LoadingState({ message, title }: Omit<StatePanelProps, "action">) {
  return (
    <div aria-label={title} aria-live="polite" aria-busy="true" role="status">
      <StatePanel message={message} title={title} />
    </div>
  );
}
