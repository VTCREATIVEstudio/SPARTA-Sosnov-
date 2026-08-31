import "server-only";

import { createClient } from "@supabase/supabase-js";

import { getPublicSupabaseEnvironment, getServerSupabaseEnvironment } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

export function createSupabaseAdminClient() {
  const publicEnvironment = getPublicSupabaseEnvironment();
  const serverEnvironment = getServerSupabaseEnvironment();

  return createClient<Database>(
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
