import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ImageProps } from "next/image";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HomepageHero } from "@/components/homepage/homepage-hero";
import { HomepageContent } from "@/components/homepage/homepage-content";
import type { PublicMatchDto } from "@/data-access/matches";
import type { HomepageData } from "@/features/homepage/homepage-data";
import { createMatchPresentation } from "@/features/matches/match-presentation";

vi.mock("next/image", async () => {
  const { createElement } = await import("react");

  return {
    default: (props: ImageProps) => {
      const src =
        typeof props.src === "string"
          ? props.src
          : "src" in props.src
            ? props.src.src
            : props.src.default.src;

      return createElement("img", {
        alt: props.alt,
        className: props.className,
        height: props.height,
        loading: props.loading,
        sizes: props.sizes,
        src,
        width: props.width,
      });
    },
  };
});

const originalEnvironment = { ...process.env };
const originalMatchMediaDescriptor = Object.getOwnPropertyDescriptor(window, "matchMedia");

afterEach(() => {
  cleanup();
  process.env = { ...originalEnvironment };
  vi.useRealTimers();
  vi.restoreAllMocks();
  if (originalMatchMediaDescriptor) {
    Object.defineProperty(window, "matchMedia", originalMatchMediaDescriptor);
  } else {
    Reflect.deleteProperty(window, "matchMedia");
  }
});

beforeEach(() => {
  window.sessionStorage.clear();
  window.sessionStorage.setItem("sparta-homepage-intro-seen", "yes");
});

const partnerTier = {
  displayOrder: 10,
  id: "11111111-1111-4111-8111-111111111111",
  name: "Hlavní partner",
  slug: "hlavni-partner",
} as const;

const baseData: HomepageData = {
  articles: { data: [], status: "ready" },
  events: { data: [], status: "ready" },
  latestResult: { data: null, status: "ready" },
  nextMatch: { data: null, status: "ready" },
  partners: { data: [], status: "ready" },
  siteSettings: {
    contact: {},
    defaultMetaDescription: "Oficiální klubový web.",
    defaultMetaTitle: "SPARTA Sosnová",
    favicon: null,
    featuredArticleId: null,
    featuredGalleryId: null,
    foundedYear: 1965,
    officialName: "SPARTA Sosnová",
    socialLinks: [],
  },
};

function publicMatch(slug: string, status: "played" | "scheduled"): PublicMatchDto {
  const presentation = createMatchPresentation({
    awayScore: status === "played" ? 1 : null,
    clubSide: "home",
    clubTeamName: "SPARTA Sosnová A",
    homeScore: status === "played" ? 2 : null,
    opponentName: "Soupeř FC",
    status,
  });

  return {
    ...presentation,
    competitionEditionId: "55555555-5555-4555-8555-555555555555",
    competitionName: "Okresní přebor",
    halftimeAwayScore: null,
    halftimeHomeScore: null,
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    kickoffAt: "2026-09-28T15:00:00Z",
    opponentId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    publicNote: null,
    season: null,
    slug,
    status,
    teamId: "22222222-2222-4222-8222-222222222222",
    teamIsPubliclyLinkable: true,
    teamSeasonId: "33333333-3333-4333-8333-333333333333",
    teamSlug: "a-tym",
    venue: null,
  };
}

describe("veřejná homepage", () => {
  it("zobrazí schválený hero a věcné české empty stavy", () => {
    render(<HomepageContent data={baseData} />);

    expect(screen.getByRole("heading", { level: 1, name: "SPARTA Sosnová" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Aktuálně v klubu" })).toHaveAttribute(
      "href",
      "#aktualne",
    );
    expect(screen.getByText("Další zápas zatím není potvrzen")).toBeInTheDocument();
    expect(screen.getByText("Poslední výsledek není k dispozici")).toBeInTheDocument();
    expect(screen.getByText("Zatím bez novinek")).toBeInTheDocument();
    expect(screen.getByText("Žádné nadcházející události")).toBeInTheDocument();
  });

  it("zachová partnerské pořadí a pouze dva schválené externí odkazy", () => {
    const data: HomepageData = {
      ...baseData,
      partners: {
        data: [
          {
            description: null,
            displayOrder: 1,
            id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
            logo: null,
            name: "Avej VENDING s.r.o.",
            slug: "avej-vending",
            tier: partnerTier,
            websiteUrl: null,
          },
          {
            description: null,
            displayOrder: 2,
            id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
            logo: null,
            name: "Obec Sosnová",
            slug: "obec-sosnova",
            tier: partnerTier,
            websiteUrl: null,
          },
          {
            description: null,
            displayOrder: 3,
            id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
            logo: null,
            name: "VT CREATIVE studio",
            slug: "vt-creative-studio",
            tier: partnerTier,
            websiteUrl: null,
          },
        ],
        status: "ready",
      },
    };

    render(<HomepageContent data={data} />);
    const partnerNames = ["Avej VENDING s.r.o.", "Obec Sosnová", "VT CREATIVE studio"];
    const partnerSection = screen
      .getByRole("heading", { level: 2, name: "Partneři" })
      .closest("section");

    expect(partnerSection).not.toBeNull();
    expect(
      within(partnerSection as HTMLElement)
        .getAllByRole("listitem")
        .map((element) => partnerNames.find((name) => element.textContent?.includes(name))),
    ).toEqual(partnerNames);
    expect(screen.getByRole("link", { name: /Avej VENDING/ })).toHaveAttribute(
      "href",
      "https://www.avejvending.cz/",
    );
    expect(screen.getByRole("link", { name: /Obec Sosnová/ })).toHaveAttribute(
      "rel",
      "noopener noreferrer",
    );
    expect(screen.queryByRole("link", { name: /VT CREATIVE/ })).not.toBeInTheDocument();
  });

  it("links the next match and latest result cards to their public details", () => {
    render(
      <HomepageContent
        data={{
          ...baseData,
          nextMatch: { data: publicMatch("nasledujici-zapas", "scheduled"), status: "ready" },
          latestResult: { data: publicMatch("posledni-vysledek", "played"), status: "ready" },
        }}
      />,
    );

    expect(
      screen.getAllByRole("link", { name: "Detail zápasu SPARTA Sosnová A – Soupeř FC" }),
    ).toHaveLength(2);
    expect(
      screen
        .getAllByRole("link", { name: "Detail zápasu SPARTA Sosnová A – Soupeř FC" })
        .map((link) => link.getAttribute("href")),
    ).toEqual(["/zapasy/nasledujici-zapas", "/zapasy/posledni-vysledek"]);
  });

  it("izoluje chybu novinek a zachová ostatní dostupné sekce", () => {
    const data: HomepageData = {
      ...baseData,
      articles: {
        error: { code: "DATA_ACCESS_FAILED", message: "Data se nepodařilo načíst." },
        status: "error",
      },
    };

    render(<HomepageContent data={data} />);

    expect(screen.getByRole("alert", { name: "Novinky se nepodařilo načíst" })).toBeInTheDocument();
    expect(screen.getByText("Žádné nadcházející události")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "TJ Sparta Sosnová" }),
    ).toBeInTheDocument();
  });

  it("vykreslí validní public cover a zachová kartu bez coveru bez náhradního obrázku", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_fixture";

    const data: HomepageData = {
      ...baseData,
      articles: {
        data: [
          {
            category: {
              name: "A-tým",
              slug: "a-tym",
            },
            cover: {
              altText: "Hráči při večerním tréninku",
              height: 900,
              mimeType: "image/webp",
              objectPath: "articles/vecerni trenink.webp",
              width: 1600,
            },
            excerpt: "Krátké shrnutí klubové novinky.",
            publishedAt: "2026-09-06T18:00:00.000Z",
            slug: "vecerni-trenink",
            title: "Večerní trénink A-týmu",
          },
          {
            category: {
              name: "Klub",
              slug: "klub",
            },
            cover: null,
            excerpt: "Druhá ověřená klubová zpráva.",
            publishedAt: "2026-09-05T18:00:00.000Z",
            slug: "zprava-bez-coveru",
            title: "Zpráva bez coveru",
          },
        ],
        status: "ready",
      },
    };

    render(<HomepageContent data={data} />);

    const coverCard = screen
      .getByRole("heading", { level: 3, name: "Večerní trénink A-týmu" })
      .closest("article");
    const noCoverCard = screen
      .getByRole("heading", { level: 3, name: "Zpráva bez coveru" })
      .closest("article");

    expect(coverCard).not.toBeNull();
    expect(noCoverCard).not.toBeNull();
    expect(
      within(coverCard as HTMLElement).getByRole("img", {
        name: "Hráči při večerním tréninku",
      }),
    ).toHaveAttribute(
      "src",
      "https://example.supabase.co/storage/v1/object/public/club-public/articles/vecerni%20trenink.webp",
    );
    expect(within(coverCard as HTMLElement).getByRole("img")).toHaveAttribute("loading", "lazy");
    expect(within(coverCard as HTMLElement).getByRole("img")).toHaveAttribute(
      "sizes",
      "(min-width: 48rem) 33vw, 100vw",
    );
    expect(within(noCoverCard as HTMLElement).queryByRole("img")).not.toBeInTheDocument();
  });
});

describe("homepage hero carousel", () => {
  it("automaticky ukončí úvod do 480 ms", async () => {
    vi.useFakeTimers();
    window.sessionStorage.removeItem("sparta-homepage-intro-seen");
    render(<HomepageHero />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByRole("region", { name: "Krátká grafická animace klubu" })).toBeVisible();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(480);
    });
    expect(screen.queryByRole("region", { name: "Krátká grafická animace klubu" })).toBeNull();
  });

  it("zobrazí tři skutečné fotografie s věcnými alternativními popisy", () => {
    const { container } = render(<HomepageHero />);

    expect(screen.getByRole("heading", { level: 1, name: "SPARTA Sosnová" })).toBeInTheDocument();
    expect(
      container.querySelector('img[src="/images/hero/t034/tymova-fotografie.jpeg"]'),
    ).toHaveAttribute("alt", "Týmová fotografie hráčů SPARTA Sosnová na domácím hřišti.");
    expect(
      container.querySelector('img[src="/images/hero/t034/zapasova-fotografie.jpeg"]'),
    ).toHaveAttribute("alt", "Hráč SPARTA Sosnová vede míč během fotbalové hry.");
    expect(
      container.querySelector('img[src="/images/hero/t034/hriste-sosnova.jpg"]'),
    ).toHaveAttribute("alt", "Domácí fotbalové hřiště v Sosnové.");
  });

  it("mění fotografii ručně a automaticky po deseti sekundách a respektuje pauzu", async () => {
    vi.useFakeTimers();
    render(<HomepageHero />);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    const dots = screen.getByRole("group", { name: "Vybrat fotografii" });
    const getSelectedDot = () =>
      within(dots)
        .getAllByRole("button")
        .find((dot) => dot.getAttribute("aria-current") === "true");

    expect(getSelectedDot()).toHaveAccessibleName(
      "Fotografie 1: Týmová fotografie hráčů SPARTA Sosnová na domácím hřišti.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Další fotografie" }));
    expect(getSelectedDot()).toHaveAccessibleName(
      "Fotografie 2: Hráč SPARTA Sosnová vede míč během fotbalové hry.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Pozastavit střídání fotografií" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });
    expect(getSelectedDot()).toHaveAccessibleName(
      "Fotografie 2: Hráč SPARTA Sosnová vede míč během fotbalové hry.",
    );

    fireEvent.click(screen.getByRole("button", { name: "Spustit střídání fotografií" }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });
    expect(getSelectedDot()).toHaveAccessibleName(
      "Fotografie 3: Domácí fotbalové hřiště v Sosnové.",
    );
  });

  it("vypne úvod i automatické střídání při nastavení omezení pohybu", async () => {
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn().mockReturnValue({
        addEventListener: vi.fn(),
        matches: true,
        removeEventListener: vi.fn(),
      }),
    });
    window.sessionStorage.removeItem("sparta-homepage-intro-seen");

    render(<HomepageHero />);
    await act(async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 0));
    });

    expect(screen.queryByRole("region", { name: "Krátká grafická animace klubu" })).toBeNull();
    expect(
      screen.getByRole("button", {
        name: "Automatické střídání je vypnuto podle nastavení omezení pohybu",
      }),
    ).toBeDisabled();
    expect(screen.getByText("Automatické střídání je vypnuté")).toBeInTheDocument();
  });
});
