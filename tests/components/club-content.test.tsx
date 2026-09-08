import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ClubContent, ContactContent } from "@/components/club/club-content";
import { about, settings } from "@/tests/fixtures/club";

afterEach(cleanup);

describe("club and contact UI", () => {
  it("renders published content as text, including markup-looking strings", () => {
    const { container } = render(
      <ClubContent
        settings={{ status: "ready", data: settings }}
        about={{
          status: "ready",
          data: {
            ...about,
            body: {
              version: 1,
              blocks: [
                { type: "paragraph", text: "<img src=x onerror=alert(1)>" },
                { type: "heading", text: "Nadpis" },
                { type: "list", items: ["Položka"] },
                { type: "link", label: "Kontakt", href: "/kontakt" },
              ],
            },
          },
        }}
      />,
    );
    expect(screen.getByText("<img src=x onerror=alert(1)>")).toBeInTheDocument();
    expect(container.querySelector("img[onerror]")).toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("O klubu");
    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent("Nadpis");
    expect(screen.getByRole("link", { name: "Kontakt" })).toHaveAttribute("href", "/kontakt");
  });
  it("keeps verified identity when club text is missing or invalid", () => {
    const { rerender } = render(
      <ClubContent
        settings={{ status: "ready", data: settings }}
        about={{ status: "ready", data: null }}
      />,
    );
    expect(screen.getByText("Založeno 1965")).toBeInTheDocument();
    expect(screen.getByText("Další informace zatím nejsou zveřejněny")).toBeInTheDocument();
    rerender(
      <ClubContent
        settings={{ status: "ready", data: settings }}
        about={{ status: "ready", data: { ...about, body: { html: "unknown" } } }}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Klubový text je dočasně nedostupný");
    expect(screen.getByText("Založeno 1965")).toBeInTheDocument();
  });
  it("renders confirmed contact channels and no form or invented phone", () => {
    const { container } = render(<ContactContent settings={{ status: "ready", data: settings }} />);
    expect(screen.getByRole("link", { name: "klub@example.com" })).toHaveAttribute(
      "href",
      "mailto:klub@example.com",
    );
    expect(screen.getByText("Testovací 1")).toBeInTheDocument();
    expect(container.querySelector("form, a[href^='tel:']")).toBeNull();
  });
  it("distinguishes missing contacts and service failure", () => {
    const { rerender } = render(
      <ContactContent
        settings={{ status: "ready", data: { ...settings, contact: {}, socialLinks: [] } }}
      />,
    );
    expect(screen.getByText("Kontaktní údaje zatím nejsou zveřejněny")).toBeInTheDocument();
    rerender(<ContactContent settings={{ status: "error" }} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Data webu jsou dočasně nedostupná");
    expect(screen.queryByText("Kontaktní údaje zatím nejsou zveřejněny")).not.toBeInTheDocument();
  });
});
