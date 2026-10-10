import { expect, test as base } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

type DiagnosticWindow = Window & {
  __t024CanonicalRecord: (event: Record<string, unknown>) => Promise<void>;
  __t024CanonicalCapture: (event: string) => Promise<void> | undefined;
};

export { expect };

// Read-only observation: no DOM writes, navigation waits, or assertion changes.
export const test = base.extend({
  page: async ({ page }, runTest, testInfo) => {
    const events: Array<Record<string, unknown>> = [];
    let droppedEvents = 0;
    const record = (event: Record<string, unknown>) => {
      if (events.length < 10000) events.push({ timestamp: Date.now(), ...event });
      else droppedEvents++;
    };
    await page.exposeBinding("__t024CanonicalRecord", (_source, event) => record(event));
    await page.addInitScript(() => {
      let previous = "";
      const position = (element: Element) => {
        const parts: string[] = [];
        for (let node: Element | null = element; node; node = node.parentElement) {
          const index = node.parentElement ? [...node.parentElement.children].indexOf(node) + 1 : 1;
          parts.unshift(`${node.tagName.toLowerCase()}:nth-child(${index})`);
        }
        return parts.join(" > ");
      };
      const capture = (event: string) => {
        const nodes = [...document.querySelectorAll("link[rel='canonical']")].map((node) => ({
          href: node.getAttribute("href"),
          html: node.outerHTML,
          position: position(node),
          inHead: document.head?.contains(node) ?? false,
          inBody: document.body?.contains(node) ?? false,
        }));
        const signature = JSON.stringify({ url: location.href, nodes });
        if (event === "mutation" && signature === previous) return;
        previous = signature;
        // Navigation can destroy the context before the binding resolves.
        return (window as unknown as DiagnosticWindow)
          .__t024CanonicalRecord({
            event,
            url: location.href,
            timeMs: performance.now(),
            readyState: document.readyState,
            count: nodes.length,
            nodes,
          })
          .catch(() => {});
      };
      (window as unknown as DiagnosticWindow).__t024CanonicalCapture = capture;
      new MutationObserver(() => capture("mutation")).observe(document, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["href", "rel"],
      });
      document.addEventListener("DOMContentLoaded", () => capture("DOMContentLoaded"));
      window.addEventListener("load", () => capture("load"));
      window.addEventListener("beforeunload", () => capture("beforeunload"));
      window.addEventListener("popstate", () => capture("popstate"));
      capture("init");
    });
    page.on("framenavigated", (frame) => {
      if (frame === page.mainFrame()) record({ event: "navigation", url: frame.url() });
    });
    page.on("pageerror", (error) => record({ event: "pageerror", message: error.message }));
    page.on("console", (message) => {
      if (message.type() === "error" || message.type() === "warning")
        record({ event: "console", type: message.type(), message: message.text() });
    });
    try {
      await runTest(page);
    } finally {
      if (testInfo.status !== testInfo.expectedStatus) {
        try {
          await page.evaluate(() =>
            (window as unknown as DiagnosticWindow).__t024CanonicalCapture("failure"),
          );
        } catch (error) {
          record({ event: "capture-error", message: String(error) });
        }
        const path = testInfo.outputPath("canonical-diagnostics.json");
        await mkdir(testInfo.outputDir, { recursive: true });
        await writeFile(
          path,
          JSON.stringify(
            {
              title: testInfo.title,
              status: testInfo.status,
              expectedStatus: testInfo.expectedStatus,
              finalUrl: page.url(),
              errors: testInfo.errors.map((error) => error.message),
              droppedEvents,
              events,
            },
            null,
            2,
          ),
        );
        await testInfo.attach("canonical-diagnostics", { path, contentType: "application/json" });
      }
    }
  },
});
