import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const navigationState = vi.hoisted(() => ({ pathname: "/foundation" }));
vi.mock("next/navigation", () => ({ usePathname: () => navigationState.pathname }));

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PublicNavigation } from "@/components/layout/public-navigation";
import { PUBLIC_NAVIGATION } from "@/components/layout/public-shell-config";
import { ActionLink, Button } from "@/components/ui/action";
import { Alert, EmptyState, ErrorState, LoadingState } from "@/components/ui/feedback";
import { Pagination } from "@/components/ui/pagination";
import { ResponsiveTable } from "@/components/ui/responsive-table";

afterEach(() => {
  cleanup();
  navigationState.pathname = "/foundation";
});

describe("public UI actions", () => {
  it("exposes a busy disabled state without losing an accessible label", () => {
    render(
      <Button loading loadingLabel="Ukládání změny">
        Uložit
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Ukládání změny" });

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
  });

  it("renders an internal CTA as a real link", () => {
    render(<ActionLink href="/foundation#komponenty">Komponenty</ActionLink>);

    expect(screen.getByRole("link", { name: "Komponenty" })).toHaveAttribute(
      "href",
      "/foundation#komponenty",
    );
  });
});

describe("public UI feedback", () => {
  it("uses an alert role only for the error tone", () => {
    const { rerender } = render(<Alert title="Informace">Bezpečné veřejné sdělení.</Alert>);

    expect(screen.getByRole("status", { name: "Informace" })).toBeInTheDocument();

    rerender(
      <Alert title="Chyba" tone="error">
        Operace se nezdařila.
      </Alert>,
    );

    expect(screen.getByRole("alert", { name: "Chyba" })).toBeInTheDocument();
  });

  it("provides labelled empty, error and loading states", () => {
    render(
      <>
        <EmptyState message="Žádná data." title="Prázdný stav" />
        <ErrorState message="Zkuste to znovu." title="Chybový stav" />
        <LoadingState message="Načítáme." title="Načítání" />
      </>,
    );

    expect(screen.getByRole("region", { name: "Prázdný stav" })).toBeInTheDocument();
    expect(screen.getByRole("alert", { name: "Chybový stav" })).toHaveTextContent("Chybový stav");
    expect(screen.getByRole("status", { name: "Načítání" })).toHaveAttribute("aria-busy", "true");
  });
});

describe("public navigation", () => {
  it.each([
    ["/novinky/overeny-clanek", "Novinky"],
    ["/galerie/overene-utkani", "Galerie"],
    ["/zapasy/overene-utkani", "Zápasy"],
    ["/tymy/a-tym", "Týmy"],
  ])("marks exactly one section on a detail route: %s", (pathname, label) => {
    navigationState.pathname = pathname;
    render(<PublicNavigation items={PUBLIC_NAVIGATION} />);

    expect(screen.getByRole("link", { name: label })).toHaveAttribute("aria-current", "page");
    expect(screen.getAllByRole("link", { current: "page" })).toHaveLength(1);
  });

  it.each(["/novinky-jine/detail", "/galerie-jine/detail"])(
    "does not confuse a similar prefix with the section: %s",
    (pathname) => {
      navigationState.pathname = pathname;
      render(<PublicNavigation items={PUBLIC_NAVIGATION} />);

      expect(screen.queryAllByRole("link", { current: "page" })).toHaveLength(0);
    },
  );

  it("marks the current item and returns focus after Escape", () => {
    render(
      <PublicNavigation
        items={[
          { current: true, href: "/foundation", label: "Přehled" },
          { href: "/foundation#komponenty", label: "Komponenty" },
        ]}
      />,
    );

    const toggle = screen.getByRole("button", { name: "Otevřít hlavní navigaci" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("link", { name: "Přehled" })).toHaveAttribute("aria-current", "page");

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Přehled" })).toHaveFocus();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();
  });
});

describe("public data display", () => {
  it("wraps a table in a labelled keyboard-scrollable region", () => {
    render(
      <ResponsiveTable label="Soutěžní tabulka">
        <tbody>
          <tr>
            <td>SPARTA Sosnová</td>
          </tr>
        </tbody>
      </ResponsiveTable>,
    );

    const region = screen.getByRole("region", { name: "Soutěžní tabulka" });

    expect(region).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("table")).toBeInTheDocument();
  });

  it("renders bounded previous and next pagination links", () => {
    render(<Pagination currentPage={2} getHref={(page) => `/strana/${page}`} totalPages={4} />);

    expect(screen.getByRole("link", { name: "Předchozí" })).toHaveAttribute("href", "/strana/1");
    expect(screen.getByText("Strana 2 z 4")).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Další" })).toHaveAttribute("href", "/strana/3");
  });
});

describe("breadcrumbs", () => {
  it("links ancestors and marks the last item as current", () => {
    render(
      <Breadcrumbs
        items={[{ href: "/foundation", label: "Foundation" }, { label: "Veřejný UI základ" }]}
      />,
    );

    expect(screen.getByRole("link", { name: "Foundation" })).toHaveAttribute("href", "/foundation");
    expect(screen.getByText("Veřejný UI základ")).toHaveAttribute("aria-current", "page");
  });
});
