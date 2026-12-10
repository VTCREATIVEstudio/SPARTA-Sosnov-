import { redirect } from "next/navigation";
import Link from "next/link";

import { signOutAdmin } from "@/app/admin/actions";
import {
  AdminModuleShell,
  getAdminNavigationState,
  type AdminNavigationState,
} from "@/components/admin/admin-module-shell";
import { getAdminAccess } from "@/features/admin/admin-access";
import { createSupabaseServerClient } from "@/lib/supabase/server";

import styles from "./admin.module.css";

export const dynamic = "force-dynamic";

type MetricState = "ready" | "empty" | "error";

type DashboardMetric = Readonly<{
  label: string;
  value: string;
  detail: string;
  state: MetricState;
}>;

export default async function AdminDashboardPage() {
  const access = await getAdminAccess();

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
            <button className={styles.secondaryLink} type="submit">
              Odhlásit se
            </button>
          </form>
        </section>
      </main>
    );
  }

  const navigationState = await getAdminNavigationState();
  const metrics = await loadDashboardMetrics(navigationState);

  return (
    <AdminModuleShell
      activeHref="/admin"
      description="Přehled ověřených klubových dat a rychlý vstup do dostupných modulů."
      identity={access.displayName}
      navigationState={navigationState}
      title="Klubový přehled"
    >
      <div className={styles.dashboardContent}>
        {!navigationState.available ? (
          <p className={styles.moduleError} role="alert">
            Souhrn oprávnění a klubových dat se nepodařilo načíst. Obnovte stránku později.
          </p>
        ) : metrics.length > 0 ? (
          <section aria-label="Souhrn klubových dat" className={styles.metricGrid}>
            {metrics.map((metric) => (
              <MetricCard key={metric.label} metric={metric} />
            ))}
          </section>
        ) : (
          <p className={styles.emptyState}>
            Pro tento účet nejsou dostupné souhrnné metriky. Otevřete modul, ke kterému máte
            oprávnění.
          </p>
        )}

        <div className={styles.dashboardColumns}>
          {navigationState.available &&
          (navigationState.capabilities["sports.read"] ||
            navigationState.capabilities["sports.manage"]) ? (
            <NearestMatchPanel />
          ) : null}
          <QuickActionsPanel
            available={navigationState.available}
            capabilities={navigationState.capabilities}
          />
        </div>
      </div>
    </AdminModuleShell>
  );
}

async function loadDashboardMetrics(navigationState: AdminNavigationState) {
  try {
    return await loadDashboardMetricsData(navigationState);
  } catch {
    const metrics: DashboardMetric[] = [];
    const canReadSports =
      navigationState.capabilities["sports.read"] || navigationState.capabilities["sports.manage"];
    if (canReadSports) {
      metrics.push({
        label: "Zápasy A-týmu",
        value: "Nedostupné",
        detail: "Sezonní data se nepodařilo načíst.",
        state: "error",
      });
      metrics.push({
        label: "Aktivní soupiska",
        value: "Nedostupná",
        detail: "Sezonní data se nepodařilo načíst.",
        state: "error",
      });
    }
    if (navigationState.capabilities["partners.manage"]) {
      metrics.push({
        label: "Aktivní partneři",
        value: "Nedostupné",
        detail: "Údaj se nepodařilo načíst.",
        state: "error",
      });
    }
    return metrics;
  }
}

async function loadDashboardMetricsData(navigationState: AdminNavigationState) {
  const canReadSports =
    navigationState.capabilities["sports.read"] || navigationState.capabilities["sports.manage"];
  const canReadPartners = navigationState.capabilities["partners.manage"];
  if (!canReadSports && !canReadPartners) return [];

  const supabase = await createSupabaseServerClient();
  const [teamSeasonResult, partnerResult] = await Promise.all([
    canReadSports
      ? supabase
          .from("team_seasons")
          .select("id, team:teams!inner(slug), season:seasons!inner(is_current)")
          .eq("team.slug", "a-tym")
          .eq("season.is_current", true)
          .eq("is_active", true)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    canReadPartners
      ? supabase.from("partners").select("id", { count: "exact", head: true }).eq("is_active", true)
      : Promise.resolve({ count: null, error: null }),
  ]);

  const metrics: DashboardMetric[] = [];
  const teamSeasonId = teamSeasonResult.data?.id;

  if (canReadSports) {
    if (teamSeasonResult.error) {
      metrics.push({
        label: "Zápasy A-týmu",
        value: "Nedostupné",
        detail: "Sezonní data se nepodařilo načíst.",
        state: "error",
      });
      metrics.push({
        label: "Aktivní soupiska",
        value: "Nedostupná",
        detail: "Sezonní data se nepodařilo načíst.",
        state: "error",
      });
    } else if (!teamSeasonId) {
      metrics.push({
        label: "Zápasy A-týmu",
        value: "—",
        detail: "Aktivní sezona A-týmu 2026/27 není nastavena.",
        state: "empty",
      });
      metrics.push({
        label: "Aktivní soupiska",
        value: "—",
        detail: "Aktivní sezona A-týmu 2026/27 není nastavena.",
        state: "empty",
      });
    } else {
      const [matchCountResult, playerCountResult] = await Promise.all([
        supabase
          .from("matches")
          .select("id", { count: "exact", head: true })
          .eq("team_season_id", teamSeasonId),
        supabase
          .from("player_team_memberships")
          .select("id", { count: "exact", head: true })
          .eq("team_season_id", teamSeasonId)
          .eq("status", "active"),
      ]);

      metrics.push(
        countMetric(
          "Zápasy A-týmu",
          matchCountResult.count,
          matchCountResult.error,
          "v sezoně 2026/27",
        ),
      );
      metrics.push(
        countMetric(
          "Aktivní soupiska",
          playerCountResult.count,
          playerCountResult.error,
          "hráčských členství · sezona 2026/27",
        ),
      );
    }
  }

  if (canReadPartners) {
    metrics.push(
      countMetric(
        "Aktivní partneři",
        partnerResult.count,
        partnerResult.error,
        "v klubové evidenci",
      ),
    );
  }

  return metrics;
}

function countMetric(
  label: string,
  count: number | null,
  error: unknown,
  context: string,
): DashboardMetric {
  if (error || count === null) {
    return {
      label,
      value: "Nedostupné",
      detail: "Údaj se nepodařilo načíst.",
      state: "error",
    };
  }

  return {
    label,
    value: new Intl.NumberFormat("cs-CZ").format(count),
    detail: count === 0 ? `Zatím žádné záznamy · ${context}.` : context,
    state: count === 0 ? "empty" : "ready",
  };
}

function MetricCard({ metric }: Readonly<{ metric: DashboardMetric }>) {
  return (
    <article aria-label={`${metric.label}: ${metric.value}`} className={styles.metricCard}>
      <span className={styles.metricLabel}>{metric.label}</span>
      <strong className={styles.metricValue}>{metric.value}</strong>
      <span className={styles.metricDetail} role={metric.state === "error" ? "alert" : "status"}>
        {metric.detail}
      </span>
    </article>
  );
}

async function loadNearestMatch() {
  try {
    const supabase = await createSupabaseServerClient();
    const teamSeasonResult = await supabase
      .from("team_seasons")
      .select("id, team:teams!inner(slug), season:seasons!inner(is_current)")
      .eq("team.slug", "a-tym")
      .eq("season.is_current", true)
      .eq("is_active", true)
      .maybeSingle();

    if (teamSeasonResult.error) return { state: "error" as const };
    if (!teamSeasonResult.data?.id) return { state: "unconfigured" as const };

    const matchResult = await supabase
      .from("matches")
      .select("kickoff_at, club_side, status, is_public, opponent_name_snapshot")
      .eq("team_season_id", teamSeasonResult.data.id)
      .in("status", ["scheduled", "postponed"])
      .gte("kickoff_at", new Date().toISOString())
      .order("kickoff_at", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (matchResult.error) return { state: "error" as const };
    if (!matchResult.data) return { state: "empty" as const };
    return { state: "match" as const, match: matchResult.data };
  } catch {
    return { state: "error" as const };
  }
}

async function NearestMatchPanel() {
  const result = await loadNearestMatch();
  const match = result.state === "match" ? result.match : null;
  const opponent = match?.opponent_name_snapshot?.trim() || null;
  const opponentName = opponent ?? "Název soupeře není dostupný";
  const home = match?.club_side === "home" ? "Sparta Sosnová" : opponentName;
  const away = match?.club_side === "home" ? opponentName : "Sparta Sosnová";

  return (
    <section aria-labelledby="nearest-match-title" className={styles.dashboardPanel}>
      <h2 id="nearest-match-title">Nejbližší zápas</h2>
      {result.state === "error" ? (
        <p className={styles.moduleError} role="alert">
          Nejbližší zápas se nepodařilo načíst. Zkuste to prosím později.
        </p>
      ) : result.state === "unconfigured" ? (
        <p className={styles.emptyState}>Aktivní sezona A-týmu 2026/27 není nastavena.</p>
      ) : result.state === "empty" || !match ? (
        <p className={styles.emptyState}>
          V aktivní sezoně 2026/27 není evidováno žádné budoucí naplánované utkání.
        </p>
      ) : (
        <div className={styles.matchCard}>
          <div className={styles.matchTeams}>
            <span>{home}</span>
            <span aria-hidden="true" className={styles.matchSeparator}>
              —
            </span>
            <span>{away}</span>
          </div>
          <p className={styles.matchDate}>
            {formatKickoff(match.kickoff_at)}
            {match.status === "postponed" ? " · odloženo" : ""}
          </p>
          <div className={styles.matchMeta}>
            <span className={styles.matchVisibility}>
              {match.is_public ? "Zveřejněno na webu" : "Skryto z veřejného webu"}
            </span>
          </div>
          <Link className={styles.quickAction} href="/admin/matches">
            Otevřít zápasy
          </Link>
        </div>
      )}
    </section>
  );
}

function QuickActionsPanel({
  capabilities,
  available,
}: Readonly<{ capabilities: AdminNavigationState["capabilities"]; available: boolean }>) {
  const actions = [
    capabilities["sports.manage"]
      ? { href: "/admin/matches", label: "Zadat výsledek", primary: true }
      : null,
    capabilities["sports.manage"]
      ? { href: "/admin/players", label: "Upravit soupisku", primary: false }
      : null,
    capabilities["content.manage"]
      ? { href: "/admin/homepage", label: "Upravit úvodní stránku", primary: false }
      : null,
    capabilities["media.manage"]
      ? { href: "/admin/media", label: "Spravovat média", primary: false }
      : null,
    capabilities["partners.manage"]
      ? { href: "/admin/partners", label: "Upravit partnery", primary: false }
      : null,
    capabilities["settings.manage"]
      ? { href: "/admin/settings", label: "Upravit kontakty", primary: false }
      : null,
  ].filter((action) => action !== null);

  return (
    <section aria-labelledby="quick-actions-title" className={styles.dashboardPanel}>
      <h2 id="quick-actions-title">Rychlé akce</h2>
      {!available ? (
        <p className={styles.moduleError} role="alert">
          Správcovské akce se nepodařilo načíst. Obnovte stránku později.
        </p>
      ) : actions.length ? (
        <div className={styles.quickActionGrid}>
          {actions.map((action) => (
            <Link
              className={action.primary ? styles.quickActionPrimary : styles.quickAction}
              href={action.href}
              key={action.href}
            >
              {action.label}
            </Link>
          ))}
        </div>
      ) : (
        <p className={styles.emptyState}>K tomuto účtu nejsou přiřazeny správcovské akce.</p>
      )}
    </section>
  );
}

function formatKickoff(value: string) {
  return new Intl.DateTimeFormat("cs-CZ", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Europe/Prague",
  }).format(new Date(value));
}
