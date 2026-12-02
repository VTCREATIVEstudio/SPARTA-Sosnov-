export const SOURCE_HASHES: Readonly<{
  schedule: string;
  standings: string;
  roster: string;
  partners: string;
  partnerLogos: Readonly<Record<string, string>>;
}>;

export function parseCsv(value: string): Array<Record<string, string>>;
export function normalizeName(value: string): string;
export type Master02ValidationResult = Readonly<{
  counts: Readonly<{ matches: number; results: number; teams: number }>;
  roster: ReadonlyArray<Record<string, string>>;
  partners: ReadonlyArray<Record<string, string>>;
  standings: Readonly<{
    independentlyVerified: boolean;
    liveSynchronized: boolean;
    sourceTimezone: string | null;
    sourceWorkbookSha256: string;
    [key: string]: unknown;
  }>;
}>;
export function validateMaster02Data(input: {
  scheduleText: string;
  scheduleBytes: Uint8Array;
  standingsManifest: unknown;
  standingsBytes: Uint8Array;
  rosterRows: Array<Record<string, string>>;
  rosterBytes: Uint8Array;
  partnerRows: Array<Record<string, string>>;
  partnerBytes: Uint8Array;
  partnerAssets: Array<{ slug: string; bytes: Uint8Array }>;
}): Master02ValidationResult;
