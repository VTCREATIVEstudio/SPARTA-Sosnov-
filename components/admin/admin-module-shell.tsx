import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { signOutAdmin } from "@/app/admin/actions";
import { hasPublicSupabaseEnvironment } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import styles from "@/app/admin/admin.module.css";

const navigationCapabilities = [
  "dashboard.read",
  "sports.read",
  "sports.manage",
  "partners.manage",
  "content.manage",
  "media.manage",
  "users.manage",
  "settings.manage",
  "audit.read",
] as const;

export type AdminNavigationCapability = (typeof navigationCapabilities)[number];

export type AdminNavigationState = Readonly<{
  available: boolean;
  capabilities: Readonly<Record<AdminNavigationCapability, boolean>>;
  displayName: string | null;
}>;

type AdminNavigationItem = Readonly<{
  href: string;
  label: string;
  mobileLabel?: string;
  capability: AdminNavigationCapability;
  icon: IconName;
}>;

type AdminNavigationGroup = Readonly<{
  heading: string;
  items: readonly AdminNavigationItem[];
}>;

const navigationGroups: readonly AdminNavigationGroup[] = [
  {
    heading: "Přehled",
    items: [{ href: "/admin", label: "Přehled", capability: "dashboard.read", icon: "overview" }],
  },
  {
    heading: "Sportovní agenda",
    items: [
      { href: "/admin/matches", label: "Zápasy", capability: "sports.manage", icon: "matches" },
      {
        href: "/admin/standings",
        label: "Soutěže a tabulky",
        capability: "sports.manage",
        icon: "standings",
      },
      {
        href: "/admin/players",
        label: "Hráči a soupiska",
        mobileLabel: "Hráči",
        capability: "sports.manage",
        icon: "players",
      },
    ],
  },
  {
    heading: "Klub",
    items: [
      {
        href: "/admin/staff",
        label: "Vedení klubu",
        capability: "sports.manage",
        icon: "staff",
      },
      {
        href: "/admin/partners",
        label: "Partneři",
        capability: "partners.manage",
        icon: "partners",
      },
      {
        href: "/admin/settings",
        label: "Kontakty",
        capability: "settings.manage",
        icon: "contacts",
      },
    ],
  },
  {
    heading: "Web a obsah",
    items: [
      {
        href: "/admin/homepage",
        label: "Úvodní stránka",
        capability: "content.manage",
        icon: "homepage",
      },
      { href: "/admin/media", label: "Média", capability: "media.manage", icon: "media" },
    ],
  },
  {
    heading: "Správa systému",
    items: [
      { href: "/admin/users", label: "Správci", capability: "users.manage", icon: "users" },
      { href: "/admin/history", label: "Historie změn", capability: "audit.read", icon: "history" },
    ],
  },
];

const mobilePrimaryHrefs = new Set(["/admin", "/admin/matches", "/admin/players", "/admin/media"]);

const routeByTitle: Readonly<Record<string, string>> = {
  "Klubový přehled": "/admin",
  "Zápasy a výsledky": "/admin/matches",
  "Historické tabulky": "/admin/standings",
  Soupiska: "/admin/players",
  Partneři: "/admin/partners",
  "Vedení a realizační tým": "/admin/staff",
  "Veřejné kontakty": "/admin/settings",
  "Úvodní stránka": "/admin/homepage",
  Homepage: "/admin/homepage",
  Média: "/admin/media",
  "Historie změn": "/admin/history",
  Správci: "/admin/users",
};

const deniedCapabilities = Object.fromEntries(
  navigationCapabilities.map((capability) => [capability, false]),
) as Record<AdminNavigationCapability, boolean>;

/**
 * This state only controls which links are displayed. Every destination and
 * server action keeps its own capability check as the authorization boundary.
 */
export async function getAdminNavigationState(): Promise<AdminNavigationState> {
  try {
    if (!hasPublicSupabaseEnvironment()) {
      return {
        available: false,
        capabilities: deniedCapabilities,
        displayName: null,
      };
    }

    const supabase = await createSupabaseServerClient();
    const { data: userData, error: userError } = await supabase.auth.getUser();

    if (userError || !userData.user) {
      return {
        available: false,
        capabilities: deniedCapabilities,
        displayName: null,
      };
    }

    const userId = userData.user.id;
    const [profileResult, assignmentsResult, capabilityResult] = await Promise.all([
      supabase.from("profiles").select("display_name, is_active").eq("id", userId).maybeSingle(),
      supabase.from("user_roles").select("role_id").eq("user_id", userId),
      supabase
        .from("capabilities")
        .select("id, key")
        .in("key", [...navigationCapabilities]),
    ]);

    const identity = {
      displayName: profileResult.data?.display_name ?? null,
    };

    if (profileResult.error || assignmentsResult.error || capabilityResult.error) {
      return { available: false, capabilities: deniedCapabilities, ...identity };
    }

    const roleIds = (assignmentsResult.data ?? []).map((assignment) => assignment.role_id);
    const capabilityRows = capabilityResult.data ?? [];
    if (roleIds.length === 0 || !profileResult.data?.is_active) {
      return { available: true, capabilities: deniedCapabilities, ...identity };
    }
    if (capabilityRows.length === 0) {
      return { available: false, capabilities: deniedCapabilities, ...identity };
    }

    const capabilityIdToKey = new Map(
      capabilityRows.map((capability) => [
        capability.id,
        capability.key as AdminNavigationCapability,
      ]),
    );
    const roleCapabilityResult = await supabase
      .from("role_capabilities")
      .select("capability_id")
      .in("role_id", roleIds)
      .in("capability_id", [...capabilityIdToKey.keys()]);

    if (roleCapabilityResult.error) {
      return { available: false, capabilities: deniedCapabilities, ...identity };
    }

    const grantedIds = new Set(
      (roleCapabilityResult.data ?? []).map((assignment) => assignment.capability_id),
    );
    const capabilities = Object.fromEntries(
      navigationCapabilities.map((capability) => [
        capability,
        [...capabilityIdToKey].some(([id, key]) => key === capability && grantedIds.has(id)),
      ]),
    ) as Record<AdminNavigationCapability, boolean>;

    return { available: true, capabilities, ...identity };
  } catch {
    return {
      available: false,
      capabilities: deniedCapabilities,
      displayName: null,
    };
  }
}

export async function AdminModuleShell({
  title,
  description,
  children,
  pageAction,
  activeHref,
  identity,
  navigationState,
}: Readonly<{
  title: string;
  description: string;
  children: ReactNode;
  pageAction?: ReactNode;
  activeHref?: string;
  identity?: string;
  navigationState?: AdminNavigationState;
}>) {
  const state = navigationState ?? (await getAdminNavigationState());
  const active = activeHref ?? routeByTitle[title] ?? inferActiveHref(title);
  const visibleGroups = navigationGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => state.capabilities[item.capability]),
    }))
    .filter((group) => group.items.length > 0);
  const mobilePrimaryItems = navigationGroups
    .flatMap((group) => group.items)
    .filter((item) => mobilePrimaryHrefs.has(item.href) && state.capabilities[item.capability]);
  const mobileMoreGroups = visibleGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !mobilePrimaryHrefs.has(item.href)),
    }))
    .filter((group) => group.items.length > 0);
  const moreIsActive = mobileMoreGroups.some((group) =>
    group.items.some((item) => item.href === active),
  );
  const currentIdentity = identity ?? state.displayName ?? "Správce klubu";

  return (
    <div className={styles.adminShell}>
      <a className={styles.skipLink} href="#admin-main">
        Přeskočit navigaci
      </a>
      <aside aria-label="Administrace SPARTA Sosnová" className={styles.sidebar}>
        <Link
          aria-label="SPARTA Sosnová – přehled administrace"
          className={styles.brandLink}
          href="/admin"
        >
          <Image
            alt=""
            className={styles.brandLogo}
            height={56}
            priority
            src="/brand/logo-sparta-sosnova-reversed.svg"
            width={56}
          />
          <span className={styles.brandText}>
            <span>SPARTA</span>
            <strong>SOSNOVÁ</strong>
            <small>Administrace webu</small>
          </span>
        </Link>
        <nav aria-label="Hlavní navigace administrace" className={styles.sidebarNavigation}>
          {state.available ? (
            visibleGroups.map((group) => (
              <section aria-label={group.heading} className={styles.navGroup} key={group.heading}>
                <h2 className={styles.navGroupHeading}>{group.heading}</h2>
                <ul className={styles.navList}>
                  {group.items.map((item) => (
                    <li key={item.href}>
                      <NavigationLink active={item.href === active} item={item} />
                    </li>
                  ))}
                </ul>
              </section>
            ))
          ) : (
            <p className={styles.navError} role="alert">
              Nabídku modulů se nepodařilo načíst. Oprávnění se kontrolují znovu při otevření každé
              části.
            </p>
          )}
        </nav>
        <Link className={styles.publicWebLink} href="/">
          <span aria-hidden="true">↗</span>
          Veřejný web
        </Link>
      </aside>

      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <Link aria-label="Přehled administrace" className={styles.mobileBrand} href="/admin">
            <Image
              alt=""
              className={styles.mobileBrandLogo}
              height={36}
              priority
              src="/brand/logo-sparta-sosnova-reversed.svg"
              width={36}
            />
            <span>SPARTA Sosnová</span>
          </Link>
          <p className={styles.breadcrumb}>
            <span>Administrace</span>
            <span aria-hidden="true">/</span>
            <strong aria-current="page">{title}</strong>
          </p>
          <div className={styles.topbarActions}>
            <span className={styles.accountName}>{currentIdentity}</span>
            <form action={signOutAdmin} className={styles.signOutForm}>
              <button className={styles.signOutButton} type="submit">
                Odhlásit se
              </button>
            </form>
          </div>
        </header>

        <main className={styles.adminMain} id="admin-main" tabIndex={-1}>
          <header className={styles.pageHeader}>
            <div>
              <h1>{title}</h1>
              <p>{description}</p>
            </div>
            <div className={styles.pageHeaderActions}>
              {pageAction}
              <Link className={styles.publicWebButton} href="/">
                Veřejný web
              </Link>
            </div>
          </header>
          <div className={styles.pageContent}>{children}</div>
        </main>
      </div>

      <nav aria-label="Rychlá navigace" className={styles.mobileNavigation}>
        <ul className={styles.mobileNavigationList}>
          {mobilePrimaryItems.map((item) => (
            <li key={item.href}>
              <NavigationLink active={item.href === active} item={item} mobile />
            </li>
          ))}
          <li>
            <details className={styles.mobileMore}>
              <summary
                aria-current={moreIsActive ? "page" : undefined}
                className={moreIsActive ? styles.mobileNavigationLinkActive : undefined}
              >
                <NavIcon name="more" />
                <span>Více</span>
              </summary>
              <div className={styles.mobileMorePanel}>
                {!state.available ? (
                  <p className={styles.navError} role="alert">
                    Nabídku modulů se nepodařilo načíst.
                  </p>
                ) : null}
                {mobileMoreGroups.map((group) => (
                  <section aria-label={group.heading} key={group.heading}>
                    <h2>{group.heading}</h2>
                    <ul>
                      {group.items.map((item) => (
                        <li key={item.href}>
                          <NavigationLink active={item.href === active} item={item} />
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
                <Link className={styles.mobileMorePublicLink} href="/">
                  Veřejný web
                </Link>
                <form action={signOutAdmin}>
                  <button className={styles.mobileMoreSignOut} type="submit">
                    Odhlásit se
                  </button>
                </form>
              </div>
            </details>
          </li>
        </ul>
      </nav>
    </div>
  );
}

function NavigationLink({
  item,
  active,
  mobile = false,
}: Readonly<{ item: AdminNavigationItem; active: boolean; mobile?: boolean }>) {
  const className = mobile
    ? active
      ? styles.mobileNavigationLinkActive
      : styles.mobileNavigationLink
    : active
      ? styles.navigationLinkActive
      : styles.navigationLink;

  return (
    <Link aria-current={active ? "page" : undefined} className={className} href={item.href}>
      <NavIcon name={item.icon} />
      <span>{mobile ? (item.mobileLabel ?? item.label) : item.label}</span>
    </Link>
  );
}

type IconName =
  | "overview"
  | "matches"
  | "standings"
  | "players"
  | "staff"
  | "partners"
  | "contacts"
  | "homepage"
  | "media"
  | "users"
  | "history"
  | "more";

function NavIcon({ name }: Readonly<{ name: IconName }>) {
  const shared = {
    "aria-hidden": true as const,
    fill: "none",
    height: 20,
    stroke: "currentColor",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    strokeWidth: 1.8,
    viewBox: "0 0 24 24",
    width: 20,
  };

  switch (name) {
    case "overview":
      return (
        <svg {...shared}>
          <rect height="7" rx="1" width="7" x="3" y="3" />
          <rect height="7" rx="1" width="7" x="14" y="3" />
          <rect height="7" rx="1" width="7" x="3" y="14" />
          <rect height="7" rx="1" width="7" x="14" y="14" />
        </svg>
      );
    case "matches":
      return (
        <svg {...shared}>
          <circle cx="12" cy="12" r="9" />
          <path d="m12 7 3 2-1 4h-4L9 9l3-2Z" />
          <path d="m9 9-3-1M15 9l3-1m-8 5-2 4m6-4 2 4" />
        </svg>
      );
    case "standings":
      return (
        <svg {...shared}>
          <path d="M8 4h8v4a4 4 0 0 1-8 0V4Z" />
          <path d="M8 6H5v2a4 4 0 0 0 4 4m7-6h3v2a4 4 0 0 1-4 4m-3 0v4m-4 3h8m-7-3h6v3H9v-3Z" />
        </svg>
      );
    case "players":
    case "staff":
    case "users":
      return (
        <svg {...shared}>
          <circle cx="9" cy="8" r="3" />
          <path d="M3.5 20a5.5 5.5 0 0 1 11 0M16 5.5a3 3 0 0 1 0 5.8m1 3.2a5 5 0 0 1 3.5 4.8" />
        </svg>
      );
    case "partners":
      return (
        <svg {...shared}>
          <rect height="13" rx="1.5" width="18" x="3" y="8" />
          <path d="M8 8V5h8v3m-13 5h18m-11 0v2h4v-2" />
        </svg>
      );
    case "contacts":
      return (
        <svg {...shared}>
          <rect height="14" rx="1.5" width="18" x="3" y="5" />
          <path d="m4 7 8 6 8-6" />
        </svg>
      );
    case "homepage":
      return (
        <svg {...shared}>
          <rect height="13" rx="1.5" width="18" x="3" y="4" />
          <path d="M8 20h8m-4-3v3" />
        </svg>
      );
    case "media":
      return (
        <svg {...shared}>
          <rect height="16" rx="1.5" width="18" x="3" y="4" />
          <circle cx="8.5" cy="9" r="1.5" />
          <path d="m4 18 5-5 3 3 3-4 5 6" />
        </svg>
      );
    case "history":
      return (
        <svg {...shared}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2M4 5v4h4" />
        </svg>
      );
    case "more":
      return (
        <svg {...shared}>
          <circle cx="5" cy="12" r="1" />
          <circle cx="12" cy="12" r="1" />
          <circle cx="19" cy="12" r="1" />
        </svg>
      );
  }

  return null;
}

function inferActiveHref(title: string) {
  const normalized = title.toLocaleLowerCase("cs-CZ");
  if (normalized.includes("zápas")) return "/admin/matches";
  if (normalized.includes("tabulk") || normalized.includes("soutěž")) return "/admin/standings";
  if (normalized.includes("hráč") || normalized.includes("soupisk")) return "/admin/players";
  if (normalized.includes("partner")) return "/admin/partners";
  if (normalized.includes("vedení") || normalized.includes("realizační")) return "/admin/staff";
  if (normalized.includes("kontakt")) return "/admin/settings";
  if (normalized.includes("homepage") || normalized.includes("úvodní")) return "/admin/homepage";
  if (normalized.includes("médi")) return "/admin/media";
  if (normalized.includes("histor")) return "/admin/history";
  if (normalized.includes("správc") || normalized.includes("uživatel")) return "/admin/users";
  return "/admin";
}
