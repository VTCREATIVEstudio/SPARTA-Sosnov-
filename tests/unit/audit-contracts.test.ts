import { describe, expect, it } from "vitest";

import { auditMetadataSchema } from "@/data-access/audit";

describe("metadata automatického databázového auditu", () => {
  it("přijme jen operaci, názvy změněných polí a UUID vazeb", () => {
    expect(
      auditMetadataSchema.safeParse({
        changed_columns: ["publication_status"],
        operation: "UPDATE",
        related_ids: { media_id: "11111111-1111-4111-8111-111111111111" },
      }).success,
    ).toBe(true);
  });

  it("odmítne citlivé klíče a vnořené payloady", () => {
    expect(auditMetadataSchema.safeParse({ accessToken: "secret" }).success).toBe(false);
    expect(auditMetadataSchema.safeParse({ apiKey: "secret" }).success).toBe(false);
    expect(auditMetadataSchema.safeParse({ payload: { title: "Celý formulář" } }).success).toBe(
      false,
    );
  });

  it("odmítne další pole, která trigger metadata kontrakt neobsahuje", () => {
    expect(auditMetadataSchema.safeParse({ monkey: "hodnota" }).success).toBe(false);
  });
});
