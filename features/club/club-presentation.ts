import { z } from "zod";

import type { PublicClubPageDto, PublicSiteSettingsDto } from "@/data-access/site";

function trimmedText(maxLength: number) {
  return z
    .string()
    .trim()
    .min(1)
    .refine((value) => [...value].length <= maxLength);
}

const textSchema = trimmedText(5000);
const labelSchema = trimmedText(160);
const internalLinks = new Set([
  "/",
  "/klub",
  "/kontakt",
  "/novinky",
  "/#aktualne",
  "/#novinky",
  "/#partneri",
]);

export function isPublicContentLink(value: string) {
  if (internalLinks.has(value)) return true;
  if (/^\/(?:novinky|tymy|zapasy)\/[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(value)) return true;
  if (!URL.canParse(value) || /[\s\\]/u.test(value)) return false;
  const authority = value.match(/^https:\/\/([^/?#]+)/iu)?.[1];
  if (!authority || !/^[A-Za-z0-9.-]+(?::[0-9]{1,5})?$/u.test(authority)) return false;
  const url = new URL(value);
  const rawHost = authority.replace(/:[0-9]+$/u, "");
  const rawPort = authority.match(/:([0-9]+)$/u)?.[1];
  if (rawPort && Number(rawPort) > 65535) return false;
  const numericHost = /^[0-9.]+$/u.test(rawHost);
  const validIpv4 =
    rawHost.split(".").length === 4 &&
    rawHost.split(".").every((part) => {
      const octet = Number(part);
      return /^[0-9]{1,3}$/u.test(part) && octet <= 255;
    });
  return (
    url.protocol === "https:" &&
    !url.username &&
    !url.password &&
    (numericHost
      ? validIpv4
      : /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*$/u.test(
          url.hostname,
        ))
  );
}

const linkSchema = z
  .string()
  .trim()
  .refine((value) => [...value].length <= 2048)
  .refine(isPublicContentLink);
const blockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("paragraph"), text: textSchema }).strict(),
  z.object({ type: z.literal("heading"), text: labelSchema }).strict(),
  z.object({ type: z.literal("list"), items: z.array(textSchema).min(1).max(50) }).strict(),
  z.object({ type: z.literal("link"), label: labelSchema, href: linkSchema }).strict(),
]);

// A small public rendering contract, independent of the future CMS editor.
const bodySchema = z
  .object({ version: z.literal(1), blocks: z.array(blockSchema).max(100) })
  .strict();
export type ClubContentBlock = z.infer<typeof blockSchema>;
export type ClubBody =
  | Readonly<{ status: "ready"; blocks: readonly ClubContentBlock[] }>
  | Readonly<{ status: "empty" }>
  | Readonly<{ status: "invalid" }>;

export function parseClubBody(value: unknown): ClubBody {
  if (value !== null && typeof value === "object" && Object.keys(value).length === 0)
    return { status: "empty" };
  const result = bodySchema.safeParse(value);
  if (!result.success) return { status: "invalid" };
  return result.data.blocks.length
    ? { status: "ready", blocks: result.data.blocks }
    : { status: "empty" };
}

export function hasReadableClubText(about: PublicClubPageDto | null) {
  return about !== null && parseClubBody(about.body).status === "ready";
}

function readContactText(value: unknown) {
  const result = labelSchema.safeParse(value);
  return result.success ? result.data : null;
}

export function createContactPresentation(settings: PublicSiteSettingsDto) {
  const email = z.email().max(254).safeParse(settings.contact.email);
  const phone = z
    .string()
    .trim()
    .regex(/^\+?[\d ()-]{6,25}$/u)
    .safeParse(settings.contact.phone);
  const socialSchema = z.object({ label: labelSchema, url: linkSchema }).strict();
  const socialLinks = settings.socialLinks.slice(0, 20).flatMap((value) => {
    const result = socialSchema.safeParse(value);
    return result.success && result.data.url.startsWith("https://") ? [result.data] : [];
  });
  const addressLine = readContactText(settings.contact.addressLine);
  const locality = [
    readContactText(settings.contact.postalCode),
    readContactText(settings.contact.city),
  ]
    .filter(Boolean)
    .join(" ");

  return {
    addressLines: [addressLine, locality].filter((value): value is string => Boolean(value)),
    email: email.success
      ? {
          label: email.data,
          href: `mailto:${encodeURIComponent(email.data).replaceAll("%40", "@")}`,
        }
      : null,
    phone:
      phone.success && phone.data.replace(/\D/gu, "").length >= 6
        ? { label: phone.data, href: `tel:${phone.data.replace(/[ ()-]/gu, "")}` }
        : null,
    socialLinks,
  };
}
