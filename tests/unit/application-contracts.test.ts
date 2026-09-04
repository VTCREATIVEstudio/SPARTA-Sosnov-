import { describe, expect, it } from "vitest";

import {
  createPaginatedResult,
  getPaginationRange,
  isChronologicalRange,
  paginationInputSchema,
  slugSchema,
} from "@/lib/application/contracts";
import { ApplicationError, parseApplicationInput, toSafeErrorDto } from "@/lib/application/errors";

describe("application contracts", () => {
  it("normalizuje stránkování ze search params a vypočítá inkluzivní range", () => {
    const pagination = parseApplicationInput(paginationInputSchema, {
      page: "3",
      pageSize: "25",
    });

    expect(pagination).toEqual({ page: 3, pageSize: 25 });
    expect(getPaginationRange(pagination)).toEqual({ from: 50, to: 74 });
  });

  it("použije omezené výchozí stránkování", () => {
    expect(parseApplicationInput(paginationInputSchema, {})).toEqual({ page: 1, pageSize: 20 });
    expect(() => parseApplicationInput(paginationInputSchema, { pageSize: 101 })).toThrow(
      ApplicationError,
    );
  });

  it("odmítne neznámé parametry a neplatný slug", () => {
    expect(() => parseApplicationInput(paginationInputSchema, { limit: 20 })).toThrow(
      "Zadané filtry nejsou platné.",
    );
    expect(slugSchema.safeParse("Neplatný slug").success).toBe(false);
  });

  it("vytvoří úplná metadata stránky i pro prázdný seznam", () => {
    expect(createPaginatedResult([], 0, { page: 1, pageSize: 20 })).toEqual({
      items: [],
      page: 1,
      pageSize: 20,
      total: 0,
      totalPages: 0,
    });
  });

  it("porovnává časový interval podle okamžiku, ne lexikograficky", () => {
    expect(isChronologicalRange("2026-09-04T10:00:00+02:00", "2026-09-04T08:30:00+00:00")).toBe(
      true,
    );
    expect(isChronologicalRange("2026-09-04T10:00:00+02:00", "2026-09-04T07:30:00+00:00")).toBe(
      false,
    );
  });

  it("nepropustí neznámou chybu do veřejného DTO", () => {
    const safeError = toSafeErrorDto(new Error("database password leaked"));

    expect(safeError).toEqual({
      code: "DATA_ACCESS_FAILED",
      message: "Požadavek se nepodařilo dokončit.",
    });
  });
});
