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
      <aside aria-label="SPARTA Sosnová" className={styles.loginBrand}>
        <div className={styles.loginBrandLockup}>
          <Image
            alt=""
            className={styles.loginLogo}
            height={72}
            priority
            src="/brand/logo-sparta-sosnova-reversed.svg"
            width={72}
          />
          <div className={styles.loginBrandWordmark}>
            <span>SPARTA</span>
            <strong>SOSNOVÁ</strong>
            <span className={styles.loginBrandDescriptor}>Administrace klubového webu</span>
          </div>
        </div>

        <div className={styles.loginBrandMessage}>
          <span aria-hidden="true" className={styles.loginAccent} />
          <p className={styles.loginBrandHeading}>Váš klub. Váš obsah.</p>
          <p>Bezpečný přístup pro oprávněné správce webu.</p>
        </div>

        <p className={styles.loginBrandFootnote}>Přístup je omezen na schválené účty.</p>
      </aside>

      <section aria-labelledby="admin-login-title" className={styles.loginPanel}>
        <div className={styles.loginPanelContent}>
          <div className={styles.loginCard}>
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
          </div>
          <p className={styles.loginPanelFootnote}>Správa přístupu odpovídá klubovým oprávněním.</p>
        </div>
      </section>
    </main>
  );
}
