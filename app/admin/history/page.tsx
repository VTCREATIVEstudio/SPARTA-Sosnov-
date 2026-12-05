import Link from "next/link";
import { z } from "zod";

import { getAdminAuditEntries } from "@/data-access/audit";
import { AdminModuleShell } from "@/components/admin/admin-module-shell";
import { paginationInputSchema } from "@/lib/application/contracts";

import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Readonly<Record<string, string | string[] | undefined>>>;

const actionLabels = {
  create: "Vytvoření",
  update: "Úprava",
  archive: "Archivace",
  publish: "Publikace",
  unpublish: "Stažení z webu",
  "assign-role": "Přiřazení role",
  "revoke-role": "Odebrání role",
  delete: "Hard delete",
} as const;

const actionSchema = z.enum([
  "create",
  "update",
  "archive",
  "publish",
  "unpublish",
  "assign-role",
  "revoke-role",
  "delete",
]);

const actorIdSchema = z.uuid();
const resourceTypeSchema = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(/^[a-z][a-z0-9_]*$/u);

export default async function AdminHistoryPage({
  searchParams,
}: Readonly<{ searchParams: SearchParams }>) {
  const params = await searchParams;
  const action = first(params.action);
  const resourceType = first(params.resourceType)?.trim();
  const actorProfileId = first(params.actorProfileId)?.trim();
  const pageValue = first(params.page);
  const pageResult = paginationInputSchema.safeParse({ page: pageValue, pageSize: 25 });
  const filtersInvalid = Boolean(
    (action && !actionSchema.safeParse(action).success) ||
    (resourceType && !resourceTypeSchema.safeParse(resourceType).success) ||
    (actorProfileId && !actorIdSchema.safeParse(actorProfileId).success) ||
    !pageResult.success,
  );
  const parsedPage = pageResult.success ? pageResult.data.page : 1;

  let result: Awaited<ReturnType<typeof getAdminAuditEntries>> | null = null;
  let loadFailed = false;
  try {
    result = await getAdminAuditEntries({
      action: actionSchema.safeParse(action).success ? action : undefined,
      actorProfileId: actorIdSchema.safeParse(actorProfileId).success ? actorProfileId : undefined,
      page: filtersInvalid ? 1 : parsedPage,
      pageSize: 25,
      resourceType: resourceTypeSchema.safeParse(resourceType).success ? resourceType : undefined,
    });
  } catch {
    loadFailed = true;
  }

  return (
    <AdminModuleShell
      activeHref="/admin/history"
      description="Přehled administrativních změn. Záznamy jsou pouze pro čtení a citlivé hodnoty se nezobrazují."
      title="Historie změn"
    >
      <div className={styles.moduleStack}>
        {filtersInvalid ? (
          <p className={styles.moduleNotice} role="status">
            Některé filtry nebyly platné; zobrazil se bezpečný výchozí přehled.
          </p>
        ) : null}
        {loadFailed || !result ? (
          <p className={styles.moduleError} role="alert">
            Historii změn se nepodařilo načíst. Ověřte oprávnění a zkuste to později.
          </p>
        ) : (
          <>
            <form action="/admin/history" className={styles.listingToolbar} method="get">
              <label className={styles.filterControl}>
                Typ události
                <select defaultValue={filtersInvalid ? "" : (action ?? "")} name="action">
                  <option value="">Všechny události</option>
                  {Object.entries(actionLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className={styles.filterControl}>
                Modul
                <input
                  autoComplete="off"
                  defaultValue={filtersInvalid ? "" : (resourceType ?? "")}
                  maxLength={80}
                  name="resourceType"
                  placeholder="Např. matches"
                />
              </label>
              <label className={styles.filterControl}>
                ID správce
                <input
                  autoComplete="off"
                  defaultValue={filtersInvalid ? "" : (actorProfileId ?? "")}
                  maxLength={36}
                  name="actorProfileId"
                  placeholder="UUID profilu"
                />
              </label>
              <button className={styles.secondaryLink} type="submit">
                Filtrovat
              </button>
            </form>

            {result.total === 0 ? (
              <p className={styles.emptyState}>Pro zadané filtry nejsou dostupné žádné záznamy.</p>
            ) : (
              <>
                <p aria-live="polite" className={styles.moduleNotice}>
                  Zobrazeno {result.items.length} z {result.total} záznamů.
                </p>
                <div
                  aria-label="Posuvná tabulka historie administrace"
                  className={styles.tableScroller}
                  tabIndex={0}
                >
                  <table className={styles.dataTable}>
                    <caption>Změny v administraci</caption>
                    <thead>
                      <tr>
                        <th scope="col">Čas</th>
                        <th scope="col">Událost</th>
                        <th scope="col">Modul</th>
                        <th scope="col">Záznam</th>
                        <th scope="col">Správce</th>
                        <th scope="col">Rozsah</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.items.map((entry) => (
                        <tr key={entry.id}>
                          <td>
                            <time dateTime={entry.createdAt}>
                              {formatClubDateTime(entry.createdAt)}
                            </time>
                          </td>
                          <td>{actionLabels[entry.action]}</td>
                          <td>{entry.resourceType}</td>
                          <td>{entry.resourceId ? <code>{entry.resourceId}</code> : "—"}</td>
                          <td>{entry.actorProfileId ? shortId(entry.actorProfileId) : "Systém"}</td>
                          <td>
                            {entry.changedColumns.length > 0
                              ? entry.changedColumns.join(", ")
                              : "Změna zaznamenána"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {result.totalPages > 1 ? (
                  <nav aria-label="Stránkování historie" className={styles.pagination}>
                    {result.page > 1 ? (
                      <Link href={historyHref(params, result.page - 1)}>Předchozí</Link>
                    ) : null}
                    <span aria-current="page" className={styles.activePage}>
                      Strana {result.page} z {result.totalPages}
                    </span>
                    {result.page < result.totalPages ? (
                      <Link href={historyHref(params, result.page + 1)}>Další</Link>
                    ) : null}
                  </nav>
                ) : null}
              </>
            )}
          </>
        )}
      </div>
    </AdminModuleShell>
  );
}

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function historyHref(
  params: Readonly<Record<string, string | string[] | undefined>>,
  page: number,
) {
  const query = new URLSearchParams();
  for (const key of ["action", "resourceType", "actorProfileId"] as const) {
    const value = first(params[key]);
    if (value) query.set(key, value);
  }
  query.set("page", String(page));
  return `/admin/history?${query.toString()}`;
}

function formatClubDateTime(value: string) {
  return new Intl.DateTimeFormat("cs-CZ", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Prague",
  }).format(new Date(value));
}

function shortId(value: string) {
  return `${value.slice(0, 8)}…`;
}
