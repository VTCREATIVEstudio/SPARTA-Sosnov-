import { z } from "zod";

function hasHttpProtocol(value: string) {
  return URL.canParse(value) && ["http:", "https:"].includes(new URL(value).protocol);
}

function hasNoCredentials(value: string) {
  return URL.canParse(value) && !new URL(value).username && !new URL(value).password;
}

const publicEnvironmentSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .url()
    .refine(hasHttpProtocol, {
      message: "NEXT_PUBLIC_SUPABASE_URL musí používat HTTP nebo HTTPS.",
    })
    .refine(hasNoCredentials, {
      message: "NEXT_PUBLIC_SUPABASE_URL nesmí obsahovat přihlašovací údaje.",
    }),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
});

const serverEnvironmentSchema = z.object({
  SUPABASE_SECRET_KEY: z.string().min(1),
});

const siteUrlSchema = z
  .url()
  .refine(hasHttpProtocol, {
    message: "SITE_URL musí používat HTTP nebo HTTPS.",
  })
  .refine(hasNoCredentials, {
    message: "SITE_URL nesmí obsahovat přihlašovací údaje.",
  });

export function hasPublicSupabaseEnvironment() {
  return publicEnvironmentSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  }).success;
}

export function getPublicSupabaseEnvironment() {
  const result = publicEnvironmentSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });

  if (!result.success) {
    throw new Error(
      "Chybí nebo je neplatná veřejná konfigurace prostředí. Zkontrolujte .env.example.",
    );
  }

  return result.data;
}

export function getServerSupabaseEnvironment() {
  const result = serverEnvironmentSchema.safeParse({
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
  });

  if (!result.success) {
    throw new Error(
      "Chybí nebo je neplatná serverová konfigurace prostředí. Zkontrolujte .env.example.",
    );
  }

  return result.data;
}

export function isPreviewDeployment() {
  return process.env.VERCEL_ENV === "preview";
}

export function getSiteUrl() {
  if (isPreviewDeployment()) {
    const hostname = process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL;
    const preview = siteUrlSchema.safeParse(hostname ? `https://${hostname}` : undefined);

    if (preview.success) {
      const url = new URL(preview.data);
      if (
        url.host === hostname?.toLowerCase() &&
        url.pathname === "/" &&
        !url.search &&
        !url.hash
      ) {
        return url;
      }
    }

    throw new Error("Chybí nebo je neplatná VERCEL_BRANCH_URL nebo VERCEL_URL pro Preview.");
  }

  const result = siteUrlSchema.safeParse(process.env.SITE_URL);

  if (!result.success) {
    throw new Error("Chybí nebo je neplatná SITE_URL. Zkontrolujte .env.example.");
  }

  return new URL("/", result.data);
}
