import { describe, expect, it } from "vitest";
import {
  createContactPresentation,
  isPublicContentLink,
  parseClubBody,
} from "@/features/club/club-presentation";
import { settings } from "@/tests/fixtures/club";

describe("public club rendering contract", () => {
  it("accepts bounded text blocks without interpreting HTML", () => {
    expect(
      parseClubBody({
        version: 1,
        blocks: [
          { type: "paragraph", text: "<script>alert(1)</script>" },
          { type: "heading", text: "Titulek" },
          { type: "list", items: ["Položka"] },
          { type: "link", label: "Kontakt", href: "/kontakt" },
        ],
      }).status,
    ).toBe("ready");
  });
  it("distinguishes empty content from unsupported or oversized content", () => {
    for (const value of [{}, [], { version: 1, blocks: [] }])
      expect(parseClubBody(value).status).toBe("empty");
    for (const value of [
      null,
      { html: "<b>raw</b>" },
      { version: 2, blocks: [] },
      { version: 1, blocks: [{ type: "paragraph", text: "text", onclick: "alert(1)" }] },
      { version: 1, blocks: [{ type: "paragraph", text: "x".repeat(5001) }] },
    ])
      expect(parseClubBody(value).status).toBe("invalid");
  });
  it("rejects unsafe protocols, credentials and unknown internal routes", () => {
    for (const href of [
      "javascript:alert(1)",
      "data:text/html,x",
      "//evil.example",
      "https://user:pass@example.com",
      "/admin",
      "/klub/historie",
      "https:\\evil.example",
      "https://exam\nple.com",
    ]) {
      expect(isPublicContentLink(href)).toBe(false);
      expect(
        parseClubBody({ version: 1, blocks: [{ type: "link", label: "Link", href }] }).status,
      ).toBe("invalid");
    }
    expect(isPublicContentLink("https://example.com/path")).toBe(true);
    expect(isPublicContentLink("https://192.168.0.1:8443/path?q=1#část")).toBe(true);
    expect(isPublicContentLink("https://999.999/path")).toBe(false);
    expect(isPublicContentLink("https://[::1]/path")).toBe(false);
    expect(isPublicContentLink("https://žlutý.cz/cesta")).toBe(false);
    expect(isPublicContentLink("/novinky/overena-zprava")).toBe(true);
    expect(isPublicContentLink("/novinky/%2e%2e/admin")).toBe(false);
  });
  it("counts the renderer contract limits in Unicode code points", () => {
    expect(
      parseClubBody({ version: 1, blocks: [{ type: "paragraph", text: "😀".repeat(5000) }] })
        .status,
    ).toBe("ready");
    expect(
      parseClubBody({ version: 1, blocks: [{ type: "paragraph", text: "😀".repeat(5001) }] })
        .status,
    ).toBe("invalid");
  });
  it("uses only known valid contact fields without discarding valid siblings", () => {
    const result = createContactPresentation({
      ...settings,
      contact: {
        ...settings.contact,
        email: "x@example.com?subject=bad",
        phone: "+420 123 456 789",
        internalNote: "private",
      },
      socialLinks: [
        { label: "Síť", url: "https://example.com" },
        { label: "Bad", url: "javascript:alert(1)" },
      ],
    });
    expect(result.email).toBeNull();
    expect(result.addressLines).toEqual(["Testovací 1", "123 45 Testovací město"]);
    expect(result.phone?.href).toBe("tel:+420123456789");
    expect(result.socialLinks).toHaveLength(1);
    expect(JSON.stringify(result)).not.toContain("private");
    expect(createContactPresentation(settings).email?.href).toBe("mailto:klub@example.com");
  });
});
