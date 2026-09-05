import "server-only";

import { createClient } from "@supabase/supabase-js";

import { getPublicSupabaseEnvironment } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

export function createSupabasePublicClient() {
  const environment = getPublicSupabaseEnvironment();

  return createClient<Database>(
    environment.NEXT_PUBLIC_SUPABASE_URL,
    environment.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
    },
  );
}
