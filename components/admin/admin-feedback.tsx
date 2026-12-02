import styles from "@/app/admin/admin.module.css";

export function AdminFeedback({ error, notice }: Readonly<{ error?: string; notice?: string }>) {
  if (error) {
    const message =
      error === "invalid"
        ? "Zkontrolujte zadané hodnoty a zkuste to znovu."
        : "Změnu se nepodařilo uložit. Zkontrolujte oprávnění a údaje.";
    return (
      <p className={styles.moduleError} role="alert">
        {message}
      </p>
    );
  }
  if (notice === "saved-audit-warning") {
    return (
      <p className={styles.moduleError} role="alert">
        Změna je uložena, ale auditní záznam se nepodařilo potvrdit. Informujte správce systému.
      </p>
    );
  }
  if (notice === "saved") {
    return (
      <p className={styles.moduleNotice} role="status">
        Změny byly uloženy.
      </p>
    );
  }
  return null;
}
