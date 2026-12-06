import Link from "next/link";

import {
  inviteAdminUser,
  updateUserApplicationAccess,
  updateUserRole,
} from "@/app/admin/users/user-actions";
import styles from "@/app/admin/admin.module.css";

export type ManagedRole = Readonly<{ key: string; name: string }>;

export type ManagedAccount = Readonly<{
  id: string;
  email: string | null;
  displayName: string | null;
  profileActive: boolean | null;
  roles: readonly ManagedRole[];
  createdAt: string;
  emailConfirmedAt: string | null;
  authBanUntil: string | null;
}>;

type StatusFilter = "all" | "active" | "inactive" | "pending" | "banned";

const statusLabels: Readonly<Record<StatusFilter, string>> = {
  all: "Všechny účty",
  active: "Aktivní přístup",
  inactive: "Deaktivované profily",
  pending: "Čekající na potvrzení e-mailu",
  banned: "Záznam o Auth banu",
};

export function UsersManagement({
  accounts,
  error,
  loadError,
  notice,
  roles,
  search,
  status,
  roleFilter,
  requestedPage,
  isAccountListBounded,
}: Readonly<{
  accounts: readonly ManagedAccount[] | null;
  error?: string;
  loadError: string | null;
  notice?: string;
  roles: readonly ManagedRole[];
  search: string;
  status: string;
  roleFilter: string;
  requestedPage: string;
  isAccountListBounded: boolean;
}>) {
  const safeSearch = search.trim().slice(0, 100);
  const safeStatus = isStatusFilter(status) ? status : "all";
  const safeRoleFilter =
    roleFilter === "no-role" || roles.some((role) => role.key === roleFilter) ? roleFilter : "all";
  const pageSize = 25;
  const parsedPage = Number.parseInt(requestedPage, 10);
  const requestedPageNumber = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const filteredAccounts = (accounts ?? [])
    .filter((account) => matchesSearch(account, safeSearch))
    .filter((account) => matchesStatus(account, safeStatus))
    .filter((account) => matchesRole(account, safeRoleFilter))
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  const pageCount = Math.max(1, Math.ceil(filteredAccounts.length / pageSize));
  const page = Math.min(requestedPageNumber, pageCount);
  const pageAccounts = filteredAccounts.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className={styles.moduleStack}>
      <UsersFeedback error={error} notice={notice} />

      <section aria-labelledby="invite-heading" className={styles.modulePanel}>
        <h2 id="invite-heading">Pozvat správce</h2>
        <p>
          Pozvánka se nejprve zapíše do auditovaného workflow, potom se odešle přes Supabase Auth a
          přidělí se vybraná existující role. Při chybě se nově vytvořený účet odstraní nebo se
          bezpečně uzavře jeho aplikační profil.
        </p>
        <form action={inviteAdminUser} className={styles.moduleForm}>
          <div className={styles.moduleGrid}>
            <div className={styles.field}>
              <label htmlFor="admin-invite-email">E-mailová adresa</label>
              <input
                autoComplete="email"
                id="admin-invite-email"
                maxLength={254}
                name="email"
                required
                type="email"
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="admin-invite-role">Počáteční role</label>
              <select defaultValue="" id="admin-invite-role" name="roleKey" required>
                <option disabled value="">
                  Vyberte existující roli
                </option>
                {roles.map((role) => (
                  <option key={role.key} value={role.key}>
                    {role.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className={styles.moduleActions}>
            <button className={styles.secondaryLink} type="submit">
              Odeslat pozvánku
            </button>
            <span className={styles.moduleMeta}>
              Audit ukládá typ operace a ID účtu, nikoli e-mail ani tajné údaje.
            </span>
          </div>
        </form>
      </section>

      <section aria-labelledby="accounts-heading" className={styles.modulePanel}>
        <h2 id="accounts-heading">Účty a přidělené role</h2>
        <p>
          Deaktivace nejprve uzavře aplikační profil, který kontrolují server i RLS, a potom nastaví
          Auth ban. Reaktivace Auth ban zruší před opětovným povolením profilu. Při chybě zůstává
          databázový přístup uzavřený, pokud jej databázová operace potvrdila.
        </p>

        <form action="/admin/users" className={styles.moduleForm} method="get">
          <div className={styles.moduleGrid}>
            <div className={styles.field}>
              <label htmlFor="admin-users-search">Hledat podle jména nebo e-mailu</label>
              <input
                autoComplete="off"
                defaultValue={safeSearch}
                id="admin-users-search"
                maxLength={100}
                name="q"
                type="search"
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="admin-users-status">Stav účtu</label>
              <select defaultValue={safeStatus} id="admin-users-status" name="status">
                {Object.entries(statusLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="admin-users-role">Role</label>
              <select defaultValue={safeRoleFilter} id="admin-users-role" name="role">
                <option value="all">Všechny role</option>
                <option value="no-role">Bez přiřazené role</option>
                {roles.map((role) => (
                  <option key={role.key} value={role.key}>
                    {role.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className={styles.moduleActions}>
            <button className={styles.primaryButton} type="submit">
              Použít filtry
            </button>
            <Link className={styles.secondaryLink} href="/admin/users">
              Zrušit filtry
            </Link>
            <span className={styles.moduleMeta}>
              {accounts === null
                ? "Počet účtů není dostupný."
                : `${filteredAccounts.length} z ${accounts.length} načtených účtů`}
            </span>
          </div>
        </form>

        {isAccountListBounded ? (
          <p className={styles.moduleMeta} role="status">
            Seznam je omezen na prvních 1 000 účtů vrácených Auth API. Pokud účet chybí, je potřeba
            doplnit serverové vyhledávání podle e-mailu.
          </p>
        ) : null}

        {loadError ? (
          <p className={styles.moduleError} role="alert">
            {loadError}
          </p>
        ) : accounts === null ? null : filteredAccounts.length === 0 ? (
          <p className={styles.moduleMeta} role="status">
            Filtrům neodpovídá žádný účet.
          </p>
        ) : (
          <>
            <ul className={styles.moduleList}>
              {pageAccounts.map((account) => (
                <li className={styles.moduleListItem} key={account.id}>
                  <ManagedAccountCard account={account} roles={roles} />
                </li>
              ))}
            </ul>
            <nav aria-label="Stránkování účtů" className={styles.moduleActions}>
              <span className={styles.moduleMeta}>
                Stránka {page} z {pageCount}
              </span>
              {page > 1 ? (
                <Link
                  className={styles.secondaryLink}
                  href={pageHref(page - 1, safeSearch, safeStatus, safeRoleFilter)}
                >
                  Předchozí
                </Link>
              ) : null}
              {page < pageCount ? (
                <Link
                  className={styles.secondaryLink}
                  href={pageHref(page + 1, safeSearch, safeStatus, safeRoleFilter)}
                >
                  Další
                </Link>
              ) : null}
            </nav>
          </>
        )}
      </section>
    </div>
  );
}

function ManagedAccountCard({
  account,
  roles,
}: Readonly<{ account: ManagedAccount; roles: readonly ManagedRole[] }>) {
  const assignedRoleKeys = new Set(account.roles.map((role) => role.key));
  const availableRoles = roles.filter((role) => !assignedRoleKeys.has(role.key));
  const emailStatus = account.authBanUntil
    ? `Auth ban do ${formatDateTime(account.authBanUntil)}`
    : account.emailConfirmedAt
      ? "E-mail potvrzen"
      : "Čeká na potvrzení e-mailu";

  return (
    <article>
      <h3>{account.displayName || account.email || "Účet bez jména a e-mailu"}</h3>
      <p className={styles.moduleMeta}>{account.email ?? "E-mail není dostupný"}</p>
      <p className={styles.moduleMeta}>
        Profil aplikace:{" "}
        {account.profileActive === null
          ? "nenalezen"
          : account.profileActive
            ? "aktivní"
            : "deaktivovaný"}
        {" · "}
        {emailStatus}
        {" · Vytvořeno "}
        {formatDate(account.createdAt)}
      </p>

      <h4>Přiřazené role</h4>
      {account.roles.length > 0 ? (
        <ul aria-label={`Role účtu ${account.displayName ?? account.email ?? account.id}`}>
          {account.roles.map((role) => (
            <li key={role.key}>
              <span>{role.name}</span>
              <form action={updateUserRole} className={styles.inlineForm}>
                <input name="userId" type="hidden" value={account.id} />
                <input name="roleKey" type="hidden" value={role.key} />
                <input name="operation" type="hidden" value="revoke" />
                <button className={styles.dangerButton} type="submit">
                  Odebrat roli {role.name}
                </button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.moduleMeta}>Účet nemá přiřazenou klubovou roli.</p>
      )}

      {account.profileActive !== null && availableRoles.length > 0 ? (
        <form action={updateUserRole} className={styles.moduleForm}>
          <input name="userId" type="hidden" value={account.id} />
          <input name="operation" type="hidden" value="assign" />
          <div className={styles.field}>
            <label htmlFor={`role-${account.id}`}>Přiřadit existující roli</label>
            <select defaultValue="" id={`role-${account.id}`} name="roleKey" required>
              <option disabled value="">
                Vyberte roli
              </option>
              {availableRoles.map((role) => (
                <option key={role.key} value={role.key}>
                  {role.name}
                </option>
              ))}
            </select>
          </div>
          <button className={styles.secondaryLink} type="submit">
            Přiřadit roli
          </button>
        </form>
      ) : null}

      {account.profileActive === true ? (
        <details>
          <summary>Deaktivovat účet</summary>
          <form action={updateUserApplicationAccess} className={styles.moduleForm}>
            <input name="userId" type="hidden" value={account.id} />
            <input name="operation" type="hidden" value="deactivate" />
            <p className={styles.moduleMeta}>
              Profil se deaktivuje před Auth banem, takže serverové kontroly a RLS ihned zablokují
              přístup i pro dosavadní přístupové tokeny.
            </p>
            <div className={styles.field}>
              <label htmlFor={`deactivate-${account.id}`}>Pro potvrzení napište DEAKTIVOVAT</label>
              <input
                autoComplete="off"
                id={`deactivate-${account.id}`}
                name="confirmation"
                pattern="DEAKTIVOVAT"
                required
                type="text"
              />
            </div>
            <button className={styles.dangerButton} type="submit">
              Deaktivovat účet
            </button>
          </form>
        </details>
      ) : account.profileActive === false ? (
        <form action={updateUserApplicationAccess} className={styles.moduleActions}>
          <input name="userId" type="hidden" value={account.id} />
          <input name="operation" type="hidden" value="activate" />
          <button className={styles.secondaryLink} type="submit">
            Znovu aktivovat účet
          </button>
        </form>
      ) : (
        <p className={styles.moduleError} role="status">
          Chybí aplikační profil. Změny tohoto účtu jsou zablokované.
        </p>
      )}
    </article>
  );
}

function UsersFeedback({ error, notice }: Readonly<{ error?: string; notice?: string }>) {
  const errorMessage: Readonly<Record<string, string>> = {
    invalid: "Zkontrolujte zadané údaje. Žádná změna nebyla provedena.",
    "role-rejected":
      "Databáze změnu role odmítla. Ověřte účet a ochranu posledního aktivního Super Admina.",
    "access-rejected":
      "Databáze změnu přístupu odmítla. Ověřte účet a ochranu posledního aktivního Super Admina.",
    "confirmation-required": "Deaktivaci potvrďte opsáním požadovaného slova.",
    "self-deactivation-forbidden":
      "Vlastní přístup nemůžete deaktivovat. Změnu musí provést jiný Super Admin.",
    "workflow-start-failed":
      "Auditovaný workflow záznam se nepodařilo založit. Auth operace nebyla spuštěna.",
    "access-profile-failed":
      "Databázi se nepodařilo potvrdit uzavření aplikačního přístupu. Auth operace nebyla spuštěna; workflow vyžaduje kontrolu.",
    "auth-admin-unavailable":
      "Aplikační profil zůstal deaktivovaný, ale Auth ban nebyl potvrzen. Workflow může vyžadovat ruční dokončení.",
    "deactivate-partial":
      "Aplikační profil zůstává deaktivovaný, takže server i RLS odmítají přístup. Auth ban nebyl potvrzen; workflow může být stále started nebo failed. Před opakováním zkontrolujte účet.",
    "deactivate-workflow-failed":
      "Profil je deaktivovaný a Auth ban byl nastaven, ale dokončení workflow nebo jeho auditu selhalo. Přístup zůstává blokovaný; workflow může vyžadovat ruční kontrolu.",
    "invite-failed":
      "Pozvánku se nepodařilo potvrdit. Workflow je failed; ověřte Auth stav před opakováním. E-mail nebyl uložen do auditu.",
    "invite-outcome-unknown":
      "Výsledek Auth pozvánky není potvrzen a workflow zůstal started. Neopakujte ji, dokud ručně neověříte Auth a workflow.",
    "invite-compensated":
      "Pozvánka nebyla dokončena. Nový Auth účet byl odstraněn a workflow označen jako compensated.",
    "invite-compensated-untracked":
      "Nový Auth účet byl odstraněn, ale stav workflow nebo jeho audit se nepodařilo potvrdit. Workflow může zůstat started; je nutná ruční kontrola.",
    "invite-partial-closed":
      "Auth účet se nepodařilo odstranit. Aplikační profil je deaktivovaný a RLS přístup zavírá; workflow je failed. Před opakováním proveďte ruční kontrolu.",
    "invite-partial-unverified":
      "Kompenzace nepotvrdila odstranění Auth účtu ani uzavření aplikačního profilu. Účet může zůstat; workflow vyžaduje okamžitou ruční kontrolu.",
    "reactivate-compensated":
      "Reaktivace byla vrácena zpět. Aplikační profil zůstává deaktivovaný, Auth ban je znovu nastaven a workflow je compensated.",
    "reactivate-partial-both":
      "Kompenzace nepotvrdila uzavření aplikačního profilu ani Auth ban. Přístup nelze považovat za zablokovaný; workflow vyžaduje okamžitou ruční opravu.",
    "reactivate-partial-profile":
      "Auth ban byl obnoven, ale databáze nepotvrdila deaktivaci profilu. Přístup přes dosavadní tokeny nemusí být uzavřen; je nutná okamžitá ruční oprava.",
    "reactivate-partial-auth":
      "Aplikační profil zůstává deaktivovaný, ale Auth ban nebyl potvrzen. Přístup do aplikace je blokován přes RLS; stav Auth vyžaduje ruční kontrolu.",
    "reactivate-partial-workflow":
      "Profil je deaktivovaný a Auth ban obnoven, ale auditovaný stav workflow se nepodařilo uložit. Workflow může zůstat started; proveďte ruční kontrolu.",
  };
  const noticeMessage: Readonly<Record<string, string>> = {
    "role-saved": "Role byla změněna a databázová operace dokončena.",
    "access-saved": "Aplikační profil a Auth stav byly změněny; auditovaný workflow je dokončen.",
    "invite-sent":
      "Pozvánka byla odeslána a zvolená existující role přidělena. Auditovaný workflow je dokončen.",
  };

  if (error) {
    return (
      <p className={styles.moduleError} role="alert">
        {errorMessage[error] ?? "Operaci se nepodařilo dokončit. Žádná změna nebyla potvrzena."}
      </p>
    );
  }
  if (notice) {
    return (
      <p className={styles.moduleNotice} role="status">
        {noticeMessage[notice] ?? "Operace byla dokončena."}
      </p>
    );
  }
  return null;
}

function matchesSearch(account: ManagedAccount, search: string) {
  if (!search) return true;
  const normalized = search.toLocaleLowerCase("cs-CZ");
  return [account.email, account.displayName].some((value) =>
    value?.toLocaleLowerCase("cs-CZ").includes(normalized),
  );
}

function matchesStatus(account: ManagedAccount, status: StatusFilter) {
  if (status === "active") return account.profileActive === true;
  if (status === "inactive") return account.profileActive === false;
  if (status === "pending") return !account.emailConfirmedAt;
  if (status === "banned") return Boolean(account.authBanUntil);
  return true;
}

function matchesRole(account: ManagedAccount, roleFilter: string) {
  if (roleFilter === "all") return true;
  if (roleFilter === "no-role") return account.roles.length === 0;
  return account.roles.some((role) => role.key === roleFilter);
}

function isStatusFilter(value: string): value is StatusFilter {
  return (
    value === "all" ||
    value === "active" ||
    value === "inactive" ||
    value === "pending" ||
    value === "banned"
  );
}

function pageHref(page: number, search: string, status: StatusFilter, roleFilter: string) {
  const params = new URLSearchParams({ page: String(page), status, role: roleFilter });
  if (search) params.set("q", search);
  return `/admin/users?${params.toString()}`;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf())
    ? "datum není dostupné"
    : new Intl.DateTimeFormat("cs-CZ", { dateStyle: "medium", timeZone: "Europe/Prague" }).format(
        date,
      );
}

function formatDateTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf())
    ? "datum není dostupné"
    : new Intl.DateTimeFormat("cs-CZ", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Europe/Prague",
      }).format(date);
}
