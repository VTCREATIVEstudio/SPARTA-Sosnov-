import type { z } from "zod";

import { logger } from "@/lib/logger";

export type ApplicationErrorCode =
  "DATA_ACCESS_FAILED" | "INVALID_DATA" | "INVALID_INPUT" | "NOT_FOUND" | "UNAUTHORIZED";

export type SafeErrorDto = Readonly<{
  code: ApplicationErrorCode;
  message: string;
}>;

export class ApplicationError extends Error {
  readonly code: ApplicationErrorCode;

  constructor(code: ApplicationErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "ApplicationError";
    this.code = code;
  }
}

function readDatabaseErrorCode(error: unknown) {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    return error.code;
  }

  return undefined;
}

export function parseApplicationInput<TSchema extends z.ZodType>(
  schema: TSchema,
  input: unknown,
): z.output<TSchema> {
  const result = schema.safeParse(input);

  if (!result.success) {
    throw new ApplicationError("INVALID_INPUT", "Zadané filtry nejsou platné.", {
      cause: result.error,
    });
  }

  return result.data;
}

export function parseDatabaseResponse<TSchema extends z.ZodType>(
  schema: TSchema,
  input: unknown,
  operation: string,
): z.output<TSchema> {
  const result = schema.safeParse(input);

  if (!result.success) {
    logger.error("data_access.invalid_response", { operation });
    throw new ApplicationError("INVALID_DATA", "Načtená data mají neočekávaný formát.", {
      cause: result.error,
    });
  }

  return result.data;
}

export function createDataAccessError(operation: string, cause: unknown) {
  logger.error("data_access.query_failed", {
    databaseErrorCode: readDatabaseErrorCode(cause),
    operation,
  });

  return new ApplicationError("DATA_ACCESS_FAILED", "Data se nepodařilo načíst.", { cause });
}

export function createDataMutationError(operation: string, cause: unknown) {
  logger.error("data_access.command_failed", {
    databaseErrorCode: readDatabaseErrorCode(cause),
    operation,
  });

  return new ApplicationError("DATA_ACCESS_FAILED", "Změnu se nepodařilo bezpečně uložit.", {
    cause,
  });
}

export function createNotFoundError(message: string) {
  return new ApplicationError("NOT_FOUND", message);
}

export function createUnauthorizedError() {
  return new ApplicationError("UNAUTHORIZED", "Pro tuto operaci není ověřená identita.");
}

export function toSafeErrorDto(error: unknown): SafeErrorDto {
  if (error instanceof ApplicationError) {
    return {
      code: error.code,
      message: error.message,
    };
  }

  return {
    code: "DATA_ACCESS_FAILED",
    message: "Požadavek se nepodařilo dokončit.",
  };
}
