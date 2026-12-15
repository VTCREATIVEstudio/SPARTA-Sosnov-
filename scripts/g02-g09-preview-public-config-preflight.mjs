const expectedProjectRef = "hnfzqzcqydrdgcsobbxd";
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

const targetMatches = (() => {
  try {
    const url = new URL(supabaseUrl);
    return url.protocol === "https:" && url.hostname === `${expectedProjectRef}.supabase.co`;
  } catch {
    return false;
  }
})();
const publishableKeyFormatOk =
  publishableKey.startsWith("sb_publishable_") || publishableKey.startsWith("eyJ");

if (!targetMatches || !publishableKeyFormatOk) {
  console.log(
    JSON.stringify({
      targetProjectMatches: targetMatches,
      publishableKeyFormatOk,
      secretValuesEmitted: false,
    }),
  );
  process.exitCode = 1;
} else {
  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/partners?select=id&limit=0`, {
      headers: { apikey: publishableKey },
      signal: AbortSignal.timeout(10_000),
    });
    const publicKeyAccepted = response.ok;
    await response.body?.cancel();
    console.log(
      JSON.stringify({
        targetProjectMatches: targetMatches,
        publishableKeyFormatOk,
        publicApiHttpStatus: response.status,
        publicKeyAccepted,
        secretValuesEmitted: false,
      }),
    );
    if (!publicKeyAccepted) process.exitCode = 2;
  } catch {
    console.log(
      JSON.stringify({
        targetProjectMatches: targetMatches,
        publicKeyAccepted: false,
        requestFailed: true,
        detailsRedacted: true,
        secretValuesEmitted: false,
      }),
    );
    process.exitCode = 3;
  }
}
