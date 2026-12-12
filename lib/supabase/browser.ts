import { createBrowserClient } from "@supabase/ssr";

import { getPublicSupabaseEnvironment } from "@/lib/env";
import { getSupabaseCookieOptions } from "@/lib/supabase/cookie-options";
import type { Database } from "@/lib/supabase/database.types";

export function createSupabaseBrowserClient() {
  const environment = getPublicSupabaseEnvironment();

  return createBrowserClient<Database>(
    environment.NEXT_PUBLIC_SUPABASE_URL,
    environment.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    // Browser-readable only when a client component explicitly manages the session.
    { cookieOptions: getSupabaseCookieOptions(process.env.NODE_ENV === "production", false) },
  );
}
