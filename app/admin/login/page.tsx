import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";

import { signOutAdmin } from "@/app/admin/actions";
import { getAdminAccess } from "@/features/admin/admin-access";

import { AdminLoginForm } from "./login-form";
import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const access = await getAdminAccess();

  if (access.status === "allowed") redirect("/admin");

  return (
    <main className={styles.loginPage}>
      <section aria-labelledby="admin-login-title" className={styles.loginCard}>
        <Image
          alt=""
          className={styles.loginLogo}
          height={64}
          priority
          src="/brand/logo-sparta-sosnova-positive.svg"
          width={64}
        />
        <p className={styles.eyebrow}>SPARTA Sosnová · Administrace</p>
        <h1 className={styles.title} id="admin-login-title">
          Přihlášení do klubu
        </h1>
        <p className={styles.description}>Přístup je určený pouze pověřeným správcům klubu.</p>
        {access.status === "forbidden" ? (
          <>
            <p className={styles.notice} role="status">
              Tento účet nemá aktivní oprávnění pro administraci. Obraťte se na správce klubu.
            </p>
            <form action={signOutAdmin} className={styles.form}>
              <button className={styles.primaryButton} type="submit">
                Odhlásit se
              </button>
            </form>
          </>
        ) : (
          <>
            {access.status === "unavailable" ? (
              <p className={styles.notice} role="status">
                Stav přihlášení se nepodařilo ověřit. Zkuste to prosím později.
              </p>
            ) : null}
            <AdminLoginForm />
          </>
        )}
        <p className={styles.identity}>
          <Link href="/">Zpět na veřejný web</Link>
        </p>
      </section>
    </main>
  );
}
