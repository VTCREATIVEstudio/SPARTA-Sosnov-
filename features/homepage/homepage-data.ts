import "server-only";

import { getPublicEvents, type PublicEventListItemDto } from "@/data-access/events";
import { getPublicMatches, type PublicMatchDto } from "@/data-access/matches";
import { getPublicPartners, type PublicPartnerListItemDto } from "@/data-access/partners";
import { getPublicSiteSettings, type PublicSiteSettingsDto } from "@/data-access/site";
import { isoDateTimeSchema, type PaginatedResult } from "@/lib/application/contracts";
import { parseApplicationInput, toSafeErrorDto, type SafeErrorDto } from "@/lib/application/errors";

export type HomepageSection<T> =
  Readonly<{ data: T; status: "ready" }> | Readonly<{ error: SafeErrorDto; status: "error" }>;

export type HomepageData = Readonly<{
  events: HomepageSection<readonly PublicEventListItemDto[]>;
  latestResult: HomepageSection<PublicMatchDto | null>;
  nextMatch: HomepageSection<PublicMatchDto | null>;
  partners: HomepageSection<readonly PublicPartnerListItemDto[]>;
  siteSettings: PublicSiteSettingsDto;
}>;

export type HomepageDataReaders = Readonly<{
  getEvents: (input: unknown) => Promise<PaginatedResult<PublicEventListItemDto>>;
  getMatches: (input: unknown) => Promise<PaginatedResult<PublicMatchDto>>;
  getPartners: (input: unknown) => Promise<PaginatedResult<PublicPartnerListItemDto>>;
  getSiteSettings: () => Promise<PublicSiteSettingsDto>;
}>;

const defaultReaders: HomepageDataReaders = {
  getEvents: getPublicEvents,
  getMatches: getPublicMatches,
  getPartners: getPublicPartners,
  getSiteSettings: getPublicSiteSettings,
};

async function isolateSection<T>(promise: Promise<T>): Promise<HomepageSection<T>> {
  try {
    return { data: await promise, status: "ready" };
  } catch (error) {
    return { error: toSafeErrorDto(error), status: "error" };
  }
}

export async function getHomepageDataAt(
  now: unknown,
  readers: HomepageDataReaders = defaultReaders,
): Promise<HomepageData> {
  const nowIso = parseApplicationInput(isoDateTimeSchema, now);

  const [siteSettings, nextMatch, latestResult, events, partners] = await Promise.all([
    readers.getSiteSettings(),
    isolateSection(
      readers
        .getMatches({
          from: nowIso,
          page: 1,
          pageSize: 1,
          sortDirection: "asc",
          status: "scheduled",
        })
        .then((result) => result.items[0] ?? null),
    ),
    isolateSection(
      readers
        .getMatches({ page: 1, pageSize: 1, sortDirection: "desc", status: "played", to: nowIso })
        .then((result) => result.items[0] ?? null),
    ),
    isolateSection(
      readers
        .getEvents({ from: nowIso, page: 1, pageSize: 3, sortDirection: "asc" })
        .then((result) => result.items),
    ),
    isolateSection(readers.getPartners({ page: 1, pageSize: 10 }).then((result) => result.items)),
  ]);

  return {
    events,
    latestResult,
    nextMatch,
    partners,
    siteSettings,
  };
}
