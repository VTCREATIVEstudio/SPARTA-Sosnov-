import { AdminFeedback } from "@/components/admin/admin-feedback";
import { AdminModuleShell } from "@/components/admin/admin-module-shell";
import { EvidenceReferenceField } from "@/components/admin/evidence-reference-field";
import { requireAdminCapability } from "@/features/admin/require-capability";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { createPartner, updatePartner } from "../module-actions";
import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Readonly<Record<string, string | string[] | undefined>>>;

export default async function AdminPartnersPage({
  searchParams,
}: Readonly<{ searchParams: SearchParams }>) {
  await requireAdminCapability("partners.manage");
  const params = await searchParams;
  const supabase = await createSupabaseServerClient();
  const [partnerResult, tierResult] = await Promise.all([
    supabase
      .from("partners")
      .select("id, name, slug, partner_tier_id, website_url, description, display_order, is_active")
      .order("display_order", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("partner_tiers")
      .select("id, name, slug, display_order")
      .eq("is_active", true)
      .order("display_order", { ascending: true }),
  ]);
  const partners = partnerResult.data ?? [];
  const tiers = tierResult.data ?? [];
  const error = first(params.error);

  return (
    <AdminModuleShell
      title="Partneři"
      description="Upravujte zveřejněné kontaktní údaje, pořadí a aktivitu partnerů. Neaktivní záznamy zůstávají v databázi jako archiv."
    >
      <div className={styles.moduleStack}>
        <AdminFeedback error={error} notice={first(params.notice)} />
        {partnerResult.error || tierResult.error ? (
          <p className={styles.moduleError} role="alert">
            Seznam partnerů se nepodařilo načíst.
          </p>
        ) : null}

        <section aria-labelledby="partner-list-title" className={styles.modulePanel}>
          <h2 id="partner-list-title">Evidence partnerů</h2>
          {partners.length ? (
            <div className={styles.moduleStack}>
              {partners.map((partner) => (
                <form action={updatePartner} className={styles.moduleForm} key={partner.id}>
                  <input name="id" type="hidden" value={partner.id} />
                  <div className={styles.moduleGrid}>
                    <div className={styles.field}>
                      <label htmlFor={`partner-name-${partner.id}`}>Název</label>
                      <input
                        id={`partner-name-${partner.id}`}
                        maxLength={160}
                        name="name"
                        required
                        defaultValue={partner.name}
                      />
                    </div>
                    <div className={styles.field}>
                      <label htmlFor={`partner-slug-${partner.id}`}>Interní slug</label>
                      <input
                        id={`partner-slug-${partner.id}`}
                        maxLength={100}
                        name="slug"
                        pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                        required
                        defaultValue={partner.slug}
                      />
                    </div>
                    <div className={styles.field}>
                      <label htmlFor={`partner-tier-${partner.id}`}>Kategorie</label>
                      <select
                        id={`partner-tier-${partner.id}`}
                        name="tierId"
                        required
                        defaultValue={partner.partner_tier_id}
                      >
                        {tiers.map((tier) => (
                          <option key={tier.id} value={tier.id}>
                            {tier.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className={styles.field}>
                      <label htmlFor={`partner-url-${partner.id}`}>Webová adresa HTTPS</label>
                      <input
                        id={`partner-url-${partner.id}`}
                        maxLength={2048}
                        name="websiteUrl"
                        placeholder="https://…"
                        type="url"
                        defaultValue={partner.website_url ?? ""}
                      />
                    </div>
                    <div className={styles.field}>
                      <label htmlFor={`partner-order-${partner.id}`}>Pořadí</label>
                      <input
                        id={`partner-order-${partner.id}`}
                        max={9999}
                        min={0}
                        name="displayOrder"
                        required
                        type="number"
                        defaultValue={partner.display_order}
                      />
                    </div>
                    <div className={styles.field}>
                      <label htmlFor={`partner-active-${partner.id}`}>Stav</label>
                      <select
                        id={`partner-active-${partner.id}`}
                        name="isActive"
                        defaultValue={partner.is_active ? "yes" : "no"}
                      >
                        <option value="yes">Aktivní</option>
                        <option value="no">Archivovaný</option>
                      </select>
                    </div>
                    <div className={styles.field}>
                      <label htmlFor={`partner-description-${partner.id}`}>Popis</label>
                      <textarea
                        id={`partner-description-${partner.id}`}
                        maxLength={1000}
                        name="description"
                        defaultValue={partner.description ?? ""}
                      />
                    </div>
                    <EvidenceReferenceField id={`partner-source-${partner.id}`} />
                  </div>
                  <div className={styles.moduleActions}>
                    <button className={styles.primaryButton} type="submit">
                      Uložit partnera
                    </button>
                    <span className={styles.moduleMeta}>
                      ID {partner.id} · současné logo zůstává beze změny
                    </span>
                  </div>
                </form>
              ))}
            </div>
          ) : (
            <p>Zatím zde nejsou žádní partneři.</p>
          )}
        </section>

        <section aria-labelledby="partner-create-title" className={styles.modulePanel}>
          <h2 id="partner-create-title">Přidat partnera</h2>
          <p>
            Nový partner se nejprve uloží jako neaktivní. Zveřejněte ho až po potvrzení názvu,
            kategorie, odkazu a oprávnění k použití loga.
          </p>
          <form action={createPartner} className={styles.moduleForm}>
            <div className={styles.moduleGrid}>
              <div className={styles.field}>
                <label htmlFor="partner-create-name">Název</label>
                <input
                  autoComplete="organization"
                  id="partner-create-name"
                  maxLength={160}
                  name="name"
                  required
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="partner-create-slug">Interní slug</label>
                <input
                  id="partner-create-slug"
                  maxLength={100}
                  name="slug"
                  pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                  required
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="partner-create-tier">Kategorie</label>
                <select id="partner-create-tier" name="tierId" required>
                  {tiers.map((tier) => (
                    <option key={tier.id} value={tier.id}>
                      {tier.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.field}>
                <label htmlFor="partner-create-url">Webová adresa HTTPS</label>
                <input
                  id="partner-create-url"
                  maxLength={2048}
                  name="websiteUrl"
                  placeholder="https://…"
                  type="url"
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="partner-create-order">Pořadí</label>
                <input
                  defaultValue={0}
                  id="partner-create-order"
                  max={9999}
                  min={0}
                  name="displayOrder"
                  required
                  type="number"
                />
              </div>
              <div className={styles.field}>
                <label htmlFor="partner-create-description">Popis</label>
                <textarea id="partner-create-description" maxLength={1000} name="description" />
              </div>
              <EvidenceReferenceField id="partner-create-source" />
            </div>
            <div className={styles.moduleActions}>
              <button className={styles.primaryButton} disabled={!tiers.length} type="submit">
                Vytvořit partnera
              </button>
            </div>
          </form>
        </section>
      </div>
    </AdminModuleShell>
  );
}

function first(value?: string | string[]) {
  return Array.isArray(value) ? value[0] : value;
}
