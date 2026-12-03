import styles from "@/app/admin/admin.module.css";

export function EvidenceReferenceField({ id }: Readonly<{ id: string }>) {
  return (
    <div className={styles.field}>
      <label htmlFor={id}>Zdroj potvrzení</label>
      <input
        autoComplete="off"
        id={id}
        maxLength={200}
        minLength={8}
        name="sourceReference"
        placeholder="Dokument + datum nebo SHA-256"
        required
      />
      <span className={styles.moduleMeta}>
        Uveďte schválený zdroj nebo ověřovací referenci. Nevkládejte osobní údaje.
      </span>
    </div>
  );
}
