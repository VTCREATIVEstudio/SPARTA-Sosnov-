import { z } from "zod";

const publicEnvironmentSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
});

const serverEnvironmentSchema = z.object({
  SUPABASE_SECRET_KEY: z.string().min(1),
});

const siteUrlSchema = z
  .url()
  .refine((value) => ["http:", "https:"].includes(new URL(value).protocol), {
    message: "SITE_URL musí používat HTTP nebo HTTPS.",
  })
  .refine((value) => !new URL(value).username && !new URL(value).password, {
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

export function getSiteUrl() {
  const result = siteUrlSchema.safeParse(process.env.SITE_URL);

  if (!result.success) {
    throw new Error("Chybí nebo je neplatná SITE_URL. Zkontrolujte .env.example.");
  }

  return new URL("/", result.data);
}
