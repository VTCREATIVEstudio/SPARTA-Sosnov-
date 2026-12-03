import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import GlobalError from "@/app/global-error";

describe("global error page", () => {
  it("renders an accessible Czech fallback without exposing error details", () => {
    const markup = renderToStaticMarkup(
      <GlobalError error={new Error("private server detail")} retry={vi.fn()} />,
    );

    expect(markup).toMatch(/<html[^>]*lang="cs"/u);
    expect(markup).toContain("Obsah se nepodařilo načíst.");
    expect(markup).toContain("Zkusit znovu");
    expect(markup).toContain("Přejít na hlavní stránku");
    expect(markup).toContain('name="robots" content="noindex"');
    expect(markup).not.toContain("private server detail");
  });
});
