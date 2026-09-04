import { z } from "zod";

const integerFromSearchParam = (value: unknown) => {
  if (typeof value === "string" && /^\d+$/.test(value)) {
    return Number(value);
  }

  return value;
};

export const uuidSchema = z.uuid();
export const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(160)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const isoDateTimeSchema = z.iso.datetime({ offset: true });
export const sortDirectionSchema = z.enum(["asc", "desc"]);

export const paginationInputSchema = z
  .object({
    page: z.preprocess(integerFromSearchParam, z.number().int().min(1).max(10_000)).default(1),
    pageSize: z.preprocess(integerFromSearchParam, z.number().int().min(1).max(100)).default(20),
  })
  .strict();

export type PaginationInput = z.infer<typeof paginationInputSchema>;

export type PaginatedResult<T> = Readonly<{
  items: readonly T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}>;

export function getPaginationRange({ page, pageSize }: PaginationInput) {
  const from = (page - 1) * pageSize;

  return {
    from,
    to: from + pageSize - 1,
  } as const;
}

export function isChronologicalRange(from?: string, to?: string) {
  return !from || !to || Date.parse(from) <= Date.parse(to);
}

export function createPaginatedResult<T>(
  items: readonly T[],
  total: number,
  pagination: PaginationInput,
): PaginatedResult<T> {
  return {
    items,
    page: pagination.page,
    pageSize: pagination.pageSize,
    total,
    totalPages: Math.ceil(total / pagination.pageSize),
  };
}
