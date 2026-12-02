"use client";

import { useActionState } from "react";

import { signInAdmin } from "@/app/admin/actions";

import styles from "../admin.module.css";

const initialState = { message: null };

export function AdminLoginForm() {
  const [state, formAction, isPending] = useActionState(signInAdmin, initialState);

  return (
    <form action={formAction} className={styles.form}>
      <div className={styles.field}>
        <label htmlFor="admin-email">E-mail</label>
        <input
          autoComplete="username"
          autoCapitalize="none"
          id="admin-email"
          inputMode="email"
          maxLength={254}
          name="email"
          required
          type="email"
        />
      </div>
      <div className={styles.field}>
        <label htmlFor="admin-password">Heslo</label>
        <input
          autoComplete="current-password"
          id="admin-password"
          maxLength={1024}
          name="password"
          required
          type="password"
        />
      </div>
      {state.message ? (
        <p aria-live="polite" className={styles.error} role="alert">
          {state.message}
        </p>
      ) : null}
      <button className={styles.primaryButton} disabled={isPending} type="submit">
        {isPending ? "Přihlašuji…" : "Přihlásit se"}
      </button>
    </form>
  );
}
