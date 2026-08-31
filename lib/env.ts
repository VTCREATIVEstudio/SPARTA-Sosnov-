import { z } from "zod";

const publicEnvironmentSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
});

const serverEnvironmentSchema = z.object({
  SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
});

export function getPublicSupabaseEnvironment() {
  const result = publicEnvironmentSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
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
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });

  if (!result.success) {
    throw new Error(
      "Chybí nebo je neplatná serverová konfigurace prostředí. Zkontrolujte .env.example.",
    );
  }

  return result.data;
}
