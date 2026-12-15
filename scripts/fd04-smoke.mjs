// Isolated FD-04 application contract smoke. Never point at a hosted endpoint.
import Module, { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import crypto from "node:crypto";
const load = createRequire(import.meta.url);
const root = process.env.FD04_APP_ROOT || "/app";
const ts = load("typescript");
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, ...rest) {
  return originalResolve.call(
    this,
    request.startsWith("@/") ? path.join(root, request.slice(2)) : request,
    parent,
    ...rest,
  );
};
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === "server-only") return {};
  return originalLoad.call(this, request, parent, isMain);
};
for (const extension of [".ts", ".mts"]) {
  Module._extensions[extension] = (module, filename) => {
    const source = fs.readFileSync(filename, "utf8");
    const result = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
      fileName: filename,
    });
    module._compile(result.outputText, filename);
  };
}
const selfTest = process.argv.includes("--self-test");
const secret = selfTest ? crypto.randomBytes(48).toString("hex") : process.env.FD04_JWT_SECRET;
if (!secret || secret.length < 32) throw new Error("SYNTHETIC_JWT_SECRET_REQUIRED");
function token(role) {
  const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const body =
    part({ alg: "HS256", typ: "JWT" }) +
    "." +
    part({
      iss: "supabase",
      role,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
  return body + "." + crypto.createHmac("sha256", secret).update(body).digest("base64url");
}
process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:8000";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = token("anon");
delete process.env.VERCEL_ENV;
const server = http.createServer((req, res) => {
  const routes = [
    ["/rest/v1", 3000],
    ["/auth/v1", 9999],
    ["/storage/v1", 5000],
  ];
  const route = routes.find(
    ([prefix]) =>
      req.url === prefix || req.url.startsWith(prefix + "/") || req.url.startsWith(prefix + "?"),
  );
  if (!route) {
    res.writeHead(404).end();
    return;
  }
  if (
    selfTest &&
    route[0] === "/rest/v1" &&
    req.url.startsWith("/rest/v1/rpc/get_public_matches")
  ) {
    res.writeHead(200, { "content-type": "application/json" }).end('{"items":[],"total":0}');
    return;
  }
  const proxy = http.request(
    {
      host: "127.0.0.1",
      port: route[1],
      method: req.method,
      path: req.url.slice(route[0].length) || "/",
      headers: { ...req.headers, host: "127.0.0.1:" + route[1] },
    },
    (upstream) => {
      res.writeHead(upstream.statusCode, upstream.headers);
      upstream.pipe(res);
    },
  );
  proxy.on("error", () => {
    if (!res.headersSent) res.writeHead(502);
    res.end();
  });
  req.pipe(proxy);
});
async function run() {
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(8000, "127.0.0.1", resolve);
  });
  const result = {
    applicationPublicRead: false,
    anonymousRestricted: false,
    syntheticLogin: false,
    syntheticLogout: false,
    authenticatedRpcDenied: false,
    authenticatedOwnProfile: false,
    selfTest,
  };
  let stage = "SERVICE_NOT_READY";
  try {
    if (!selfTest) {
      let ready = false;
      for (let attempt = 0; attempt < 60; attempt++) {
        try {
          const [auth, rest] = await Promise.all([
            fetch("http://127.0.0.1:8000/auth/v1/health", { signal: AbortSignal.timeout(1000) }),
            fetch("http://127.0.0.1:8000/rest/v1/", { signal: AbortSignal.timeout(1000) }),
          ]);
          if (auth.ok && rest.status < 500) {
            ready = true;
            break;
          }
        } catch {
          /* Local services are still starting. */
        }
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
      if (!ready) throw new Error("SERVICE_NOT_READY");
    }
    stage = "APPLICATION_READ_FAILED";
    const { getPublicMatches } = load(path.join(root, "data-access/matches.ts"));
    const page = await getPublicMatches({ page: 1, pageSize: 2 });
    result.applicationPublicRead = Array.isArray(page.items) && Number.isInteger(page.total);
    if (!selfTest) {
      const { createClient } = load("@supabase/supabase-js");
      const opts = {
        auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
      };
      const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, token("anon"), opts);
      const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, token("service_role"), opts);
      const restricted = await anon.from("profiles").select("id").limit(1);
      result.anonymousRestricted =
        Boolean(restricted.error) ||
        (Array.isArray(restricted.data) && restricted.data.length === 0);
      const email = "fd04-" + crypto.randomUUID() + "@example.invalid";
      const password = crypto.randomBytes(32).toString("base64url");
      stage = "SYNTHETIC_CREATE_FAILED";
      const created = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { display_name: "FD04 synthetic" },
      });
      if (created.error || !created.data.user) throw new Error("SYNTHETIC_CREATE_FAILED");
      stage = "SYNTHETIC_LOGIN_FAILED";
      const signed = await anon.auth.signInWithPassword({ email, password });
      if (signed.error || !signed.data.session) throw new Error("SYNTHETIC_LOGIN_FAILED");
      const user = await anon.auth.getUser();
      result.syntheticLogin = !user.error && user.data.user?.id === created.data.user.id;
      const read = await anon.rpc("get_public_matches", {
        p_competition_edition_id: null,
        p_from: null,
        p_match_slug: null,
        p_offset: 0,
        p_page_size: 2,
        p_sort_direction: "desc",
        p_status: null,
        p_team_season_id: null,
        p_to: null,
      });
      result.authenticatedRpcDenied = Boolean(read.error) && !read.data;
      const profile = await anon
        .from("profiles")
        .select("id")
        .eq("id", created.data.user.id)
        .single();
      result.authenticatedOwnProfile = !profile.error && profile.data?.id === created.data.user.id;
      const signedOut = await anon.auth.signOut({ scope: "local" });
      result.syntheticLogout = !signedOut.error;
    }
  } catch {
    result.failure = stage;
  } finally {
    server.close();
  }
  console.log(JSON.stringify(result));
  if (
    selfTest
      ? !result.applicationPublicRead
      : Object.entries(result).some(([k, v]) => k !== "selfTest" && v !== true)
  )
    process.exitCode = 1;
}
run().catch(() => {
  console.log('{"failure":"HARNESS_START_FAILED"}');
  process.exitCode = 1;
});
