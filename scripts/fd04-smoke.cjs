// Keep the existing CommonJS entry point for the isolated PowerShell runner.
import("./fd04-smoke.mjs").catch(() => {
  console.log('{"failure":"HARNESS_START_FAILED"}');
  process.exitCode = 1;
});
