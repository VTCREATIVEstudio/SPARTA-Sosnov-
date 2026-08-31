import "server-only";

import { createClient } from "@supabase/supabase-js";

import { getPublicSupabaseEnvironment, getServerSupabaseEnvironment } from "@/lib/env";

export function createSupabaseAdminClient() {
  const publicEnvironment = getPublicSupabaseEnvironment();
  const serverEnvironment = getServerSupabaseEnvironment();

  return createClient(
    publicEnvironment.NEXT_PUBLIC_SUPABASE_URL,
    serverEnvironment.SUPABASE_SECRET_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}
