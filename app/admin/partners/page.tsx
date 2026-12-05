import Link from "next/link";
import { z } from "zod";

import { AdminFeedback } from "@/components/admin/admin-feedback";
import { AdminModuleShell } from "@/components/admin/admin-module-shell";
import { EvidenceReferenceField } from "@/components/admin/evidence-reference-field";
import { requireAdminCapability } from "@/features/admin/require-capability";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import { createPartner, updatePartner } from "../module-actions";
import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Readonly<Record<string, string | string[] | undefined>>>;
const partnerStatusFilter = z.enum(["all", "active", "archived"]).catch("all");
const searchFilter = z.string().trim().max(100).catch("");
const tierFilter = z.string().uuid().catch("");
const pageFilter = z.coerce.number().int().min(1).max(500).catch(1);
const pageSize = 20;

export default async function AdminPartnersPage({
  searchParams,
}: Readonly<{ searchParams: SearchParams }>) {
  await requireAdminCapability("partners.manage");
  const params = await searchParams;
  const query = {
    q: searchFilter.parse(single(params.q)),
    status: partnerStatusFilter.parse(single(params.status)),
    tier: tierFilter.parse(single(params.tier)),
    requestedPage: pageFilter.parse(single(params.page)),
  };
  const supabase = await createSupabaseServerClient();
  const loadPartners = (page: number) => {
    let request = supabase
      .from("partners")
      .select(
        "id, name, slug, partner_tier_id, website_url, description, display_order, is_active, logo_media_id",
        { count: "exact" },
      )
      .order("display_order", { ascending: true })
      .order("name", { ascending: true })
      .order("id", { ascending: true });
    if (query.q) request = request.ilike("name", `%${escapeLike(query.q)}%`);
    if (query.status !== "all") request = request.eq("is_active", query.status === "active");
    if (query.tier) request = request.eq("partner_tier_id", query.tier);
    const from = (page - 1) * pageSize;
    return request.range(from, from + pageSize - 1);
  };
  const [initialPartnerResult, tierResult, mediaResult] = await Promise.all([
    loadPartners(query.requestedPage),
    supabase
      .from("partner_tiers")
      .select("id, name, slug, display_order")
      .eq("is_active", true)
      .order("display_order", { ascending: true }),
    supabase
      .from("media_assets")
      .select("id, original_filename, alt_text")
      .eq("usage_target", "partner_logo")
      .eq("status", "active")
      .eq("rights_status", "approved")
      .order("created_at", { ascending: false })
      .limit(500),
  ]);
  const totalPartners = initialPartnerResult.count ?? 0;
  const pageCount = Math.max(1, Math.ceil(totalPartners / pageSize));
  const page = Math.min(query.requestedPage, pageCount);
  const partnerResult =
    page === query.requestedPage ? initialPartnerResult : await loadPartners(page);
  const partners = partnerResult.data ?? [];
  const tiers = tierResult.data ?? [];
  const logoAssets = mediaResult.data ?? [];
  const loadFailed = Boolean(partnerResult.error || tierResult.error);
  const error = first(params.error);

  return (
    <AdminModuleShell
      title="Partneři"
      description="Upravujte zveřejněné kontaktní údaje, pořadí a aktivitu partnerů. Neaktivní záznamy zůstávají v databázi jako archiv."
    >
      <div className={styles.moduleStack}>
        <AdminFeedback error={error} notice={first(params.notice)} />
        {loadFailed ? (
          <p className={styles.moduleError} role="alert">
            Seznam partnerů se nepodařilo načíst.
          </p>
        ) : null}
        {mediaResult.error ? (
          <p className={styles.moduleError} role="status">
            Schválená loga se nepodařilo načíst; existující partnerství lze upravit bez změny loga.
          </p>
        ) : null}

        <section aria-labelledby="partner-list-title" className={styles.modulePanel}>
          <h2 id="partner-list-title">Evidence partnerů</h2>
          <form action="/admin/partners" className={styles.listingToolbar} method="get">
            <label className={styles.filterControl}>
              Hledat partnera
              <input autoComplete="off" maxLength={100} name="q" defaultValue={query.q} />
            </label>
            <label className={styles.filterControl}>
              Kategorie
              <select name="tier" defaultValue={query.tier}>
                <option value="">Všechny kategorie</option>
                {tiers.map((tier) => (
                  <option key={tier.id} value={tier.id}>
                    {tier.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.filterControl}>
              Stav
              <select name="status" defaultValue={query.status}>
                <option value="all">Všechny stavy</option>
                <option value="active">Aktivní</option>
                <option value="archived">Archivovaní</option>
              </select>
            </label>
            <button className={styles.secondaryLink} type="submit">
              Použít filtry
            </button>
            <Link className={styles.secondaryLink} href="/admin/partners">
              Zrušit filtry
            </Link>
          </form>
          {!loadFailed && partners.length ? (
            <div className={styles.moduleStack}>
              {partners.map((partner) => (
                <details className={styles.recordDisclosure} key={partner.id}>
                  <summary className={styles.recordSummary}>
                    Upravit partnera {partner.name}
                  </summary>
                  <form action={updatePartner} className={styles.moduleForm}>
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
                        <label htmlFor={`partner-logo-${partner.id}`}>Schválené logo</label>
                        <select
                          defaultValue={partner.logo_media_id ?? ""}
                          id={`partner-logo-${partner.id}`}
                          name="logoMediaId"
                        >
                          <option value="">Bez loga</option>
                          {partner.logo_media_id &&
                          !logoAssets.some((asset) => asset.id === partner.logo_media_id) ? (
                            <option value={partner.logo_media_id}>
                              Stávající médium beze změny
                            </option>
                          ) : null}
                          {logoAssets.map((asset) => (
                            <option key={asset.id} value={asset.id}>
                              {asset.alt_text || asset.original_filename}
                            </option>
                          ))}
                        </select>
                        <span className={styles.moduleMeta}>
                          Použít lze aktivní logo s potvrzenými právy.{" "}
                          <Link href="/admin/media">Otevřít knihovnu médií</Link>
                        </span>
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
                        ID {partner.id} · logo se zveřejní pouze u aktivního partnera
                      </span>
                    </div>
                  </form>
                </details>
              ))}
            </div>
          ) : null}
          {!loadFailed && partners.length === 0 ? (
            <p>
              {hasPartnerFilters(query)
                ? "Filtrům neodpovídají žádní partneři."
                : "Zatím zde nejsou žádní partneři."}
            </p>
          ) : null}
          {!loadFailed && totalPartners > 0 ? (
            <nav aria-label="Stránkování partnerů" className={styles.pagination}>
              {page > 1 ? (
                <Link href={partnerPageHref(query, page - 1)}>Předchozí</Link>
              ) : (
                <span aria-disabled="true">Předchozí</span>
              )}
              <span aria-live="polite">
                Strana {page} z {pageCount} · {totalPartners} partnerů
              </span>
              {page < pageCount ? (
                <Link href={partnerPageHref(query, page + 1)}>Další</Link>
              ) : (
                <span aria-disabled="true">Další</span>
              )}
            </nav>
          ) : null}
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
                <label htmlFor="partner-create-logo">Schválené logo</label>
                <select defaultValue="" id="partner-create-logo" name="logoMediaId">
                  <option value="">Bez loga</option>
                  {logoAssets.map((asset) => (
                    <option key={asset.id} value={asset.id}>
                      {asset.alt_text || asset.original_filename}
                    </option>
                  ))}
                </select>
                <span className={styles.moduleMeta}>
                  Nové logo nejprve ověřte v <Link href="/admin/media">knihovně médií</Link>.
                </span>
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

function single(value: string | string[] | undefined) {
  return typeof value === "string" ? value : undefined;
}

function escapeLike(value: string) {
  return value.replace(/[\\%_]/gu, "");
}

function hasPartnerFilters(query: {
  q: string;
  status: z.infer<typeof partnerStatusFilter>;
  tier: string;
}) {
  return Boolean(query.q) || query.status !== "all" || Boolean(query.tier);
}

function partnerPageHref(
  query: { q: string; status: z.infer<typeof partnerStatusFilter>; tier: string },
  page: number,
) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.status !== "all") params.set("status", query.status);
  if (query.tier) params.set("tier", query.tier);
  params.set("page", String(page));
  return `/admin/partners?${params.toString()}`;
}
