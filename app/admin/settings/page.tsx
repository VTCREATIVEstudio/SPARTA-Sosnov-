import { AdminFeedback } from "@/components/admin/admin-feedback";
import { AdminModuleShell } from "@/components/admin/admin-module-shell";
import { EvidenceReferenceField } from "@/components/admin/evidence-reference-field";
import { requireAdminCapability } from "@/features/admin/require-capability";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { updatePublicContacts } from "../module-actions";
import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Readonly<Record<string, string | string[] | undefined>>>;

export default async function AdminSettingsPage({
  searchParams,
}: Readonly<{ searchParams: SearchParams }>) {
  await requireAdminCapability("settings.manage");
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("site_settings")
    .select("contact")
    .eq("singleton", true)
    .maybeSingle();
  const contact = asRecord(data?.contact);

  return (
    <AdminModuleShell
      title="Veřejné kontakty"
      description="Upravujte pouze potvrzené kontaktní údaje používané na veřejném webu. Přístup má Super Admin prostřednictvím settings.manage."
    >
      <div className={styles.moduleStack}>
        <AdminFeedback error={first(params.error)} notice={first(params.notice)} />
        {error || !data ? (
          <p className={styles.moduleError} role="alert">
            Kontaktní nastavení se nepodařilo načíst. Změny jsou zablokované.
          </p>
        ) : (
          <section aria-labelledby="public-contact-title" className={styles.modulePanel}>
            <h2 id="public-contact-title">Kontaktní údaje klubu</h2>
            <p>
              Po uložení se změny promítnou do stránky Kontakt, klubových údajů a homepage. Změňte
              pouze hodnoty doložené aktuálním schválením vlastníka.
            </p>
            <form action={updatePublicContacts} className={styles.moduleForm}>
              <div className={styles.moduleGrid}>
                <div className={styles.field}>
                  <label htmlFor="contact-address">Ulice a číslo popisné</label>
                  <input
                    autoComplete="street-address"
                    id="contact-address"
                    maxLength={160}
                    name="addressLine"
                    defaultValue={textValue(contact.addressLine)}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="contact-postal-code">PSČ</label>
                  <input
                    autoComplete="postal-code"
                    id="contact-postal-code"
                    maxLength={20}
                    name="postalCode"
                    defaultValue={textValue(contact.postalCode)}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="contact-city">Obec</label>
                  <input
                    autoComplete="address-level2"
                    id="contact-city"
                    maxLength={120}
                    name="city"
                    defaultValue={textValue(contact.city)}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="contact-email">Kontaktní e-mail</label>
                  <input
                    autoComplete="email"
                    id="contact-email"
                    maxLength={254}
                    name="email"
                    type="email"
                    defaultValue={textValue(contact.email)}
                  />
                </div>
                <div className={styles.field}>
                  <label htmlFor="contact-phone">Telefon</label>
                  <input
                    autoComplete="tel"
                    id="contact-phone"
                    maxLength={25}
                    name="phone"
                    type="tel"
                    defaultValue={textValue(contact.phone)}
                  />
                </div>
                <EvidenceReferenceField id="contact-source" />
              </div>
              <div className={styles.moduleActions}>
                <button className={styles.primaryButton} type="submit">
                  Uložit kontakty
                </button>
                <span className={styles.moduleMeta}>
                  Sociální odkazy, SEO a přesměrování se touto stránkou nemění.
                </span>
              </div>
            </form>
          </section>
        )}
      </div>
    </AdminModuleShell>
  );
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function textValue(value: unknown) {
  return typeof value === "string" ? value : "";
}

function first(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}
