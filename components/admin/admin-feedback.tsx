import styles from "@/app/admin/admin.module.css";

export function AdminFeedback({ error, notice }: Readonly<{ error?: string; notice?: string }>) {
  if (error) {
    const message =
      error === "standing-history-exists"
        ? "Pro tuto soutěžní edici už existuje historie tabulek. Otevřete existující koncept, případně vytvořte pracovní klon publikovaného snapshotu."
        : error === "invalid" ||
            error === "player-create-invalid" ||
            error === "match-create-invalid"
          ? "Zkontrolujte zadané hodnoty a zkuste to znovu."
          : "Změnu se nepodařilo uložit. Zkontrolujte oprávnění a údaje.";
    return (
      <p className={styles.moduleError} role="alert">
        {message}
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
