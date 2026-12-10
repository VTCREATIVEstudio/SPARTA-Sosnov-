import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createServerClient: vi.fn(),
  matches: [] as Record<string, unknown>[],
  requireAdminCapability: vi.fn(),
}));

vi.mock("@/features/admin/require-capability", () => ({
  requireAdminCapability: mocks.requireAdminCapability,
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: mocks.createServerClient,
}));
vi.mock("@/app/admin/module-actions", () => ({
  archiveMatch: async () => {},
  createMatch: async () => {},
  restoreMatch: async () => {},
  updateMatch: async () => {},
}));
vi.mock("@/components/admin/admin-module-shell", () => ({
  AdminModuleShell: ({
    children,
    pageAction,
  }: Readonly<{ children: React.ReactNode; pageAction?: React.ReactNode }>) => (
    <main>
      <header>{pageAction}</header>
      {children}
    </main>
  ),
}));
vi.mock("@/components/admin/evidence-reference-field", () => ({
  EvidenceReferenceField: () => null,
}));
vi.mock("next/link", () => ({
  default: ({ children, href }: Readonly<{ children: React.ReactNode; href: string }>) => (
    <a href={href}>{children}</a>
  ),
}));

import AdminMatchesPage from "@/app/admin/matches/page";

function query(result: unknown) {
  const builder: Record<string, unknown> = {};
  for (const method of ["select", "order", "eq", "ilike", "range"]) {
    builder[method] = () => builder;
  }
  builder.then = (resolve: (value: unknown) => unknown) => Promise.resolve(result).then(resolve);
  return builder;
}

beforeEach(() => {
  mocks.matches = [];
  mocks.requireAdminCapability.mockReset().mockResolvedValue(undefined);
  mocks.createServerClient.mockReset().mockResolvedValue({
    from: (table: string) => {
      if (table === "matches")
        return query({ data: mocks.matches, count: mocks.matches.length, error: null });
      if (table === "opponents")
        return query({ data: [{ id: "opponent-1", name: "TJ Hosté" }], error: null });
      if (table === "competition_team_entries") {
        return query({
          data: [
            {
              team_season_id: "11111111-1111-4111-8111-111111111111",
              competition_edition_id: "22222222-2222-4222-8222-222222222222",
              team_season: {
                name_override: null,
                team: { name: "SPARTA Sosnová A" },
                season: { name: "2026/27" },
              },
              edition: { display_name: "Okresní přebor" },
            },
          ],
          error: null,
        });
      }
      return query({ data: [], error: null });
    },
  });
});

afterEach(cleanup);

describe("admin matches create disclosure", () => {
  it("keeps the create form collapsed in the list view and available from its summary", async () => {
    render(await AdminMatchesPage({ searchParams: Promise.resolve({}) }));

    const summary = screen.getByText("Přidat zápas", { exact: true }).closest("summary");
    expect(summary).not.toBeNull();
    const disclosure = summary?.closest("details");
    expect(disclosure).not.toBeNull();
    expect(disclosure).not.toHaveAttribute("open");
    expect(within(disclosure!).getByRole("button", { name: "Vytvořit zápas" })).toBeInTheDocument();
  });

  it("reopens the create form after validation redirects back to the match list", async () => {
    render(
      await AdminMatchesPage({ searchParams: Promise.resolve({ error: "match-create-invalid" }) }),
    );

    const summary = screen.getByText("Přidat zápas", { exact: true });
    expect(summary.closest("details")).toHaveAttribute("open");
    expect(screen.getByRole("alert")).toHaveTextContent("Zkontrolujte zadané hodnoty");
  });

  it("keeps existing match records visible on desktop and collapses each edit form", async () => {
    mocks.matches = [
      {
        id: "33333333-3333-4333-8333-333333333333",
        slug: "zapas-2026-27-tj-hoste",
        kickoff_at: "2026-12-01T10:00:00.000Z",
        club_side: "home",
        status: "scheduled",
        home_score: null,
        away_score: null,
        public_note: null,
        is_public: false,
        is_archived: false,
        opponent_name_snapshot: "TJ Hosté",
        import_batch_id: null,
        competition_name_snapshot: "Okresní přebor",
        season_name_snapshot: "2026/27",
        team_name_snapshot: "SPARTA Sosnová A",
        venue_id: null,
        venue: { name: "Hlavní hřiště" },
      },
    ];

    render(await AdminMatchesPage({ searchParams: Promise.resolve({}) }));

    const summaryText = screen.queryByText("Upravit zápas SPARTA Sosnová A – TJ Hosté", {
      exact: true,
    });
    expect(summaryText).not.toBeNull();
    const summary = summaryText?.closest("summary");
    expect(summary).not.toBeNull();
    const disclosure = summary?.closest("details");
    expect(disclosure).not.toBeNull();
    expect(disclosure).not.toHaveAttribute("open");
    expect(summary).toHaveTextContent("1. 12. 2026");
    expect(summary).toHaveTextContent("11:00");
    expect(summary).toHaveTextContent("2026/27 · Okresní přebor");
    expect(summary).toHaveTextContent("Hřiště: Hlavní hřiště");
    expect(summary).toHaveTextContent("Skóre: — : —");
    expect(summary).toHaveTextContent("Stav: Naplánovaný");
    expect(summary).toHaveTextContent("Viditelnost: Skrytý");
    expect(within(disclosure!).queryByText(/zapas-2026-27-tj-hoste/u)).not.toBeInTheDocument();
    expect(within(disclosure!).queryByText(/import bez importní dávky/u)).not.toBeInTheDocument();
    expect(within(disclosure!).getByRole("button", { name: "Uložit zápas" })).toBeInTheDocument();
  });

  it("keeps archived match records visible with a restore action", async () => {
    mocks.matches = [
      {
        id: "33333333-3333-4333-8333-333333333333",
        slug: "zapas-2026-27-tj-hoste",
        kickoff_at: "2026-12-01T10:00:00.000Z",
        club_side: "home",
        status: "played",
        home_score: 2,
        away_score: 1,
        public_note: null,
        is_public: false,
        is_archived: true,
        opponent_name_snapshot: "TJ Hosté",
        import_batch_id: null,
        season_name_snapshot: "2026/27",
        team_name_snapshot: "SPARTA Sosnová A",
        venue_id: null,
      },
    ];

    render(await AdminMatchesPage({ searchParams: Promise.resolve({}) }));

    const article = screen
      .getByRole("heading", { name: "SPARTA Sosnová A – TJ Hosté" })
      .closest("article");
    expect(article).not.toBeNull();
    expect(article?.className).toContain("modulePanel");
    expect(article?.className).not.toContain("mobileDataCard");
    expect(within(article!).getByRole("button", { name: "Obnovit z archivu" })).toBeInTheDocument();
  });
});
