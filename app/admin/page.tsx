import { redirect } from "next/navigation";
import Link from "next/link";

import { signOutAdmin } from "@/app/admin/actions";
import { getAdminAccess, getAdminCapabilityAccess } from "@/features/admin/admin-access";

import styles from "./admin.module.css";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [access, staffAccess, settingsAccess] = await Promise.all([
    getAdminAccess(),
    getAdminCapabilityAccess("sports.manage"),
    getAdminCapabilityAccess("settings.manage"),
  ]);

  if (access.status === "unauthenticated") redirect("/admin/login");

  if (access.status === "unavailable") {
    return (
      <main className={styles.page}>
        <section aria-labelledby="admin-unavailable-title" className={styles.loginCard}>
          <p className={styles.eyebrow}>SPARTA Sosnová · Administrace</p>
          <h1 className={styles.title} id="admin-unavailable-title">
            Administrace je dočasně nedostupná
          </h1>
          <p className={styles.description} role="alert">
            Přístupová oprávnění se nepodařilo bezpečně ověřit. Zkuste to prosím později.
          </p>
          <form action={signOutAdmin} className={styles.form}>
            <button className={styles.secondaryLink} type="submit">
              Odhlásit se
            </button>
          </form>
        </section>
      </main>
    );
  }

  if (access.status === "forbidden") {
    return (
      <main className={styles.page}>
        <section aria-labelledby="admin-forbidden-title" className={styles.loginCard}>
          <p className={styles.eyebrow}>SPARTA Sosnová · Administrace</p>
          <h1 className={styles.title} id="admin-forbidden-title">
            K této části nemáte přístup
          </h1>
          <p className={styles.description}>
            Účet nemá aktivní oprávnění pro administrativní přehled.
          </p>
          <form action={signOutAdmin} className={styles.form}>
            <button className={styles.primaryButton} type="submit">
              Odhlásit se
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.dashboard}>
        <header className={styles.dashboardHeader}>
          <div>
            <p className={styles.eyebrow}>SPARTA Sosnová · Administrace</p>
            <h1>Klubový přehled</h1>
            <p className={styles.identity}>
              Přihlášený správce: {access.displayName}
              {access.email ? ` · ${access.email}` : ""}
            </p>
          </div>
          <form action={signOutAdmin} className={styles.compactForm}>
            <button className={styles.secondaryLink} type="submit">
              Odhlásit se
            </button>
          </form>
        </header>

        <section aria-labelledby="admin-status-title" className={styles.panel}>
          <p className={styles.eyebrow}>Stav administrace</p>
          <h2 id="admin-status-title">Klubová data</h2>
          <p>Každý modul kontroluje oprávnění při načtení i znovu při zápisu.</p>
          <div className={styles.moduleGrid}>
            <Link className={styles.secondaryLink} href="/admin/matches">
              Zápasy a výsledky
            </Link>
            <Link className={styles.secondaryLink} href="/admin/standings">
              Historické tabulky
            </Link>
            <Link className={styles.secondaryLink} href="/admin/players">
              Soupiska
            </Link>
            <Link className={styles.secondaryLink} href="/admin/partners">
              Partneři
            </Link>
            {staffAccess.status === "allowed" ? (
              <Link className={styles.secondaryLink} href="/admin/staff">
                Vedení a realizační tým
              </Link>
            ) : null}
            {settingsAccess.status === "allowed" ? (
              <Link className={styles.secondaryLink} href="/admin/settings">
                Veřejné kontakty
              </Link>
            ) : null}
          </div>
        </section>
      </div>
    </main>
  );
}
