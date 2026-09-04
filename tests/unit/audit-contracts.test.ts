import { describe, expect, it } from "vitest";

import { auditEntryInputSchema, auditMetadataSchema } from "@/data-access/audit";
import { parseApplicationInput } from "@/lib/application/errors";

describe("audit contracts", () => {
  it("přijme pouze databází podporovanou akci a bezpečná metadata", () => {
    expect(
      parseApplicationInput(auditEntryInputSchema, {
        action: "publish",
        metadata: { previousStatus: "draft", public: true },
        resourceId: "11111111-1111-4111-8111-111111111111",
        resourceType: "article",
      }),
    ).toMatchObject({ action: "publish", resourceType: "article" });
  });

  it("odmítne citlivé klíče a vnořené payloady", () => {
    expect(auditMetadataSchema.safeParse({ accessToken: "secret" }).success).toBe(false);
    expect(auditMetadataSchema.safeParse({ apiKey: "secret" }).success).toBe(false);
    expect(auditMetadataSchema.safeParse({ payload: { title: "Celý formulář" } }).success).toBe(
      false,
    );
  });

  it("neodmítne bezpečný klíč pouze kvůli části jeho názvu", () => {
    expect(auditMetadataSchema.safeParse({ monkey: "bezpečná hodnota" }).success).toBe(true);
  });

  it("odmítne akci mimo databázový allowlist", () => {
    expect(
      auditEntryInputSchema.safeParse({ action: "login", resourceType: "profile" }).success,
    ).toBe(false);
  });
});
