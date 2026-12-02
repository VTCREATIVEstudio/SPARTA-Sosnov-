"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { hasPublicSupabaseEnvironment } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type LoginFormState = Readonly<{ message: string | null }>;

const credentialsSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(1).max(1024),
});

export async function signInAdmin(
  _previousState: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  const credentials = credentialsSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!credentials.success) {
    return { message: "Zkontrolujte e-mail a heslo a zkuste to znovu." };
  }

  if (!hasPublicSupabaseEnvironment()) {
    return { message: "Přihlášení je dočasně nedostupné. Zkuste to prosím později." };
  }

  let failed = false;
  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword(credentials.data);
    failed = Boolean(error);
  } catch {
    // Use one response for invalid credentials and provider errors.
    failed = true;
  }

  if (failed) {
    return { message: "Přihlášení se nezdařilo. Zkontrolujte údaje a zkuste to znovu." };
  }

  redirect("/admin");
}

export async function signOutAdmin() {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/admin/login");
}
