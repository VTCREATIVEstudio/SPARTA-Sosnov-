import { randomBytes, randomUUID } from "node:crypto";
import { appendFile } from "node:fs/promises";

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const githubEnv = process.env.GITHUB_ENV;

if (!supabaseUrl || !secretKey || !githubEnv) {
  throw new Error("ADMIN FINAL E2E vyžaduje izolované Supabase a GitHub Actions prostředí.");
}
const supabaseHost = new URL(supabaseUrl).hostname;
if (!["127.0.0.1", "localhost"].includes(supabaseHost)) {
  throw new Error("ADMIN FINAL E2E odmítá pracovat se vzdáleným Supabase projektem.");
}

const email = `admin-final-${process.env.GITHUB_RUN_ID ?? randomUUID()}@example.invalid`;
const password = randomBytes(32).toString("base64url");
const supabase = createClient(supabaseUrl, secretKey, {
  auth: {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false,
  },
});

const { data: role, error: roleError } = await supabase
  .from("roles")
  .select("id")
  .eq("key", "super_admin")
  .single();

if (roleError || !role?.id) throw roleError ?? new Error("Chybí role super_admin.");

const { data: userResult, error: userError } = await supabase.auth.admin.createUser({
  email,
  email_confirm: true,
  password,
  user_metadata: { display_name: "Synthetic ADMIN FINAL E2E" },
});

if (userError || !userResult.user?.id) throw userError ?? new Error("Účet E2E nevznikl.");

const { error: assignmentError } = await supabase.from("user_roles").insert({
  assigned_by: userResult.user.id,
  role_id: role.id,
  user_id: userResult.user.id,
});

if (assignmentError) {
  await supabase.auth.admin.deleteUser(userResult.user.id);
  throw assignmentError;
}

process.stdout.write("::add-mask::" + email + "\n");
process.stdout.write("::add-mask::" + password + "\n");
try {
  await appendFile(
    githubEnv,
    `ADMIN_FINAL_E2E_ADMIN_EMAIL=${email}\nADMIN_FINAL_E2E_ADMIN_PASSWORD=${password}\n`,
    "utf8",
  );
} catch (error) {
  await supabase.auth.admin.deleteUser(userResult.user.id);
  throw error;
}
process.stdout.write("Připraven syntetický Super Admin pro izolované Playwright E2E.\n");
