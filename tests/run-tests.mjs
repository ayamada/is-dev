// Test harness for the is-dev elimination issues.
//
// Fixtures:
//   tests/fixture-app.mjs       — consumer app (new spec: assertOnlyValidParams2)
//   tests/fixture-app-old.mjs   — consumer app (legacy spec: assertOnlyValidParams)
//   tests/fixture-runner.mjs    — runtime harness entry point (new spec)
//   tests/fixture-runner-old.mjs — runtime harness entry point (legacy spec)
//
// Exits 1 when a hard check fails.
// Usage: npm test  (i.e. node tests/run-tests.mjs)
import { execFileSync } from "node:child_process";
import { readFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
process.chdir(ROOT);

const OUT_DIR = join(tmpdir(), "is-dev-tests");

function esbuild(entry, outfile, defines) {
  const args = [
    entry, "--bundle", "--minify", "--format=esm",
    "--outfile=" + outfile,
    ...defines.map((d) => "--define:" + d),
  ];
  execFileSync("./node_modules/.bin/esbuild", args, { stdio: "pipe" });
  return readFileSync(outfile, "utf8");
}

function rolldown(entry, outfile, defines) {
  const args = [entry, "--minify", "--file", outfile];
  if (defines.length) args.push("--transform.define=" + defines.join(","));
  execFileSync("./node_modules/.bin/rolldown", args, { stdio: "pipe" });
  return readFileSync(outfile, "utf8");
}

// --- elimination checks -----------------------------------------------------------
console.log("=== elimination checks (tests/fixture-app.mjs, tests/fixture-app-old.mjs) ===");

const APP_SCENARIOS = [
  // new spec (assertOnlyValidParams2)
  { label: "esbuild  | new spec | IS_DEV=false + IS_PROD=true (IS_PROD ignored)", entry: "tests/fixture-app.mjs", runner: esbuild, defines: ["IS_DEV=false", "IS_PROD=true"], devMustBeGone: true, legacy: false, note: null },
  { label: "esbuild  | new spec | IS_DEV=false (single)", entry: "tests/fixture-app.mjs", runner: esbuild, defines: ["IS_DEV=false"], devMustBeGone: true, legacy: false, note: null },
  { label: "rolldown | new spec | IS_DEV=false + IS_PROD=true (IS_PROD ignored)", entry: "tests/fixture-app.mjs", runner: rolldown, defines: ["IS_DEV:false", "IS_PROD:true"], devMustBeGone: true, legacy: false, note: null },
  { label: "rolldown | new spec | IS_DEV=false (single)", entry: "tests/fixture-app.mjs", runner: rolldown, defines: ["IS_DEV:false"], devMustBeGone: true, legacy: false, note: null },
  // legacy spec (assertOnlyValidParams)
  { label: "esbuild  | legacy spec | IS_DEV=false + IS_PROD=true (IS_PROD ignored)", entry: "tests/fixture-app-old.mjs", runner: esbuild, defines: ["IS_DEV=false", "IS_PROD=true"], devMustBeGone: true, legacy: true, note: "known limitation: { ...invalids } rest spread is not eliminated by rolldown or esbuild" },
  { label: "rolldown | legacy spec | IS_DEV=false + IS_PROD=true (IS_PROD ignored)", entry: "tests/fixture-app-old.mjs", runner: rolldown, defines: ["IS_DEV:false", "IS_PROD:true"], devMustBeGone: true, legacy: true, note: "known limitation: { ...invalids } rest spread is not eliminated by rolldown or esbuild, including rolldown with treeshake.propertyReadSideEffects:false + treeshake.unknownGlobalSideEffects:false" },
];

let failures = 0;

for (const sc of APP_SCENARIOS) {
  const outfile = join(OUT_DIR, "app.js");
  const output = sc.runner(sc.entry, outfile, sc.defines);
  console.log(`--- ${sc.label}`);

  const check = (name, cond, hard) => {
    if (cond) {
      console.log(`    ok   ${name}`);
    } else {
      console.log(`    BAD  ${name}`);
      if (hard) failures++;
    }
  };

  check("issue (1): assert call body eliminated", !/found invalid parameters/.test(output), true);

  const restSpreadPresent = /\.\.\./.test(output);
  if (sc.legacy) {
    // The legacy spec legitimately leaves the rest spread behind; bundlers do not
    // eliminate it (verified with rolldown 1.4.0, including with the treeshake
    // propertyReadSideEffects/unknownGlobalSideEffects options).
    console.log(`    ${restSpreadPresent ? "warn" : "ok  "} issue (2): rest spread ${restSpreadPresent ? "remains (known limitation, not eliminated)" : "eliminated"}`);
  } else {
    check("issue (2): no rest spread (...) remains", !restSpreadPresent, true);
  }

  const devBlockPresent = /dev mode/.test(output);
  if (sc.devMustBeGone) {
    check("dev-mode block eliminated", !devBlockPresent, true);
  } else {
    console.log(`    ${devBlockPresent ? "warn" : "ok  "} dev-mode block ${devBlockPresent ? "remains (known limitation)" : "eliminated"}`);
  }

  check("prod-mode block kept", /prod mode/.test(output), true);
  if (sc.note) console.log(`    note: ${sc.note}`);
  console.log(`    output: ${JSON.stringify(output)}`);
}

// --- runtime checks ---------------------------------------------------------------
console.log();
console.log("=== runtime checks (tests/fixture-runner.mjs, tests/fixture-runner-old.mjs) ===");

const RUN_SCENARIOS = [
  { label: "esbuild  | new spec | no defines (dev default)", entry: "tests/fixture-runner.mjs", runner: esbuild, defines: [], expectDev: true, expectThrows: true },
  { label: "esbuild  | new spec | IS_DEV=false + IS_PROD=true (prod, IS_PROD ignored)", entry: "tests/fixture-runner.mjs", runner: esbuild, defines: ["IS_DEV=false", "IS_PROD=true"], expectDev: false, expectThrows: false },
  { label: "esbuild  | new spec | IS_PROD=true only (dev, BREAKING)", entry: "tests/fixture-runner.mjs", runner: esbuild, defines: ["IS_PROD=true"], expectDev: true, expectThrows: true },
  { label: "esbuild  | new spec | only IS_DEV=false (prod)", entry: "tests/fixture-runner.mjs", runner: esbuild, defines: ["IS_DEV=false"], expectDev: false, expectThrows: false },
  { label: "rolldown | new spec | no defines (dev default)", entry: "tests/fixture-runner.mjs", runner: rolldown, defines: [], expectDev: true, expectThrows: true },
  { label: "rolldown | new spec | IS_DEV=false + IS_PROD=true (prod, IS_PROD ignored)", entry: "tests/fixture-runner.mjs", runner: rolldown, defines: ["IS_DEV:false", "IS_PROD:true"], expectDev: false, expectThrows: false },
  { label: "rolldown | new spec | IS_PROD=true only (dev, BREAKING)", entry: "tests/fixture-runner.mjs", runner: rolldown, defines: ["IS_PROD:true"], expectDev: true, expectThrows: true },
  { label: "rolldown | new spec | only IS_DEV=false (prod)", entry: "tests/fixture-runner.mjs", runner: rolldown, defines: ["IS_DEV:false"], expectDev: false, expectThrows: false },
  { label: "esbuild  | legacy spec | no defines (dev default)", entry: "tests/fixture-runner-old.mjs", runner: esbuild, defines: [], expectDev: true, expectThrows: true },
  { label: "esbuild  | legacy spec | IS_DEV=false + IS_PROD=true (prod, IS_PROD ignored)", entry: "tests/fixture-runner-old.mjs", runner: esbuild, defines: ["IS_DEV=false", "IS_PROD=true"], expectDev: false, expectThrows: false },
  { label: "esbuild  | legacy spec | IS_PROD=true only (dev, BREAKING)", entry: "tests/fixture-runner-old.mjs", runner: esbuild, defines: ["IS_PROD=true"], expectDev: true, expectThrows: true },
  { label: "esbuild  | legacy spec | only IS_DEV=false (prod)", entry: "tests/fixture-runner-old.mjs", runner: esbuild, defines: ["IS_DEV=false"], expectDev: false, expectThrows: false },
  { label: "rolldown | legacy spec | no defines (dev default)", entry: "tests/fixture-runner-old.mjs", runner: rolldown, defines: [], expectDev: true, expectThrows: true },
  { label: "rolldown | legacy spec | IS_DEV=false + IS_PROD=true (prod, IS_PROD ignored)", entry: "tests/fixture-runner-old.mjs", runner: rolldown, defines: ["IS_DEV:false", "IS_PROD:true"], expectDev: false, expectThrows: false },
  { label: "rolldown | legacy spec | IS_PROD=true only (dev, BREAKING)", entry: "tests/fixture-runner-old.mjs", runner: rolldown, defines: ["IS_PROD:true"], expectDev: true, expectThrows: true },
  { label: "rolldown | legacy spec | only IS_DEV=false (prod)", entry: "tests/fixture-runner-old.mjs", runner: rolldown, defines: ["IS_DEV:false"], expectDev: false, expectThrows: false },
];

for (const sc of RUN_SCENARIOS) {
  const outfile = join(OUT_DIR, "runner.js");
  sc.runner(sc.entry, outfile, sc.defines);
  // run the built runner and capture stdout
  const stdout = execFileSync("node", [outfile], { encoding: "utf8", stdio: "pipe" });
  const devRan = /dev mode/.test(stdout);
  const threw = /CAUGHT: found invalid parameters/.test(stdout);
  const problems = [];
  if (devRan !== sc.expectDev) problems.push(`dev-mode block ${sc.expectDev ? "missing" : "present"}`);
  if (threw !== sc.expectThrows) problems.push(`invalid-params ${sc.expectThrows ? "did not throw" : "threw"}`);

  const passed = problems.length === 0;
  console.log(`--- ${sc.label}`);
  console.log(`    ${passed ? "ok  " : "BAD "} dev-mode block ${sc.expectDev ? "present" : "absent"}, invalid params ${sc.expectThrows ? "throw" : "silently ignored"}`);
  if (problems.length) { failures++; console.log(`    PROBLEMS: ${problems.join("; ")}`); }
  if (!passed) console.log("    stdout:", JSON.stringify(stdout));
}

try { unlinkSync(join(OUT_DIR, "app.js")); } catch {}
try { unlinkSync(join(OUT_DIR, "runner.js")); } catch {}

console.log();
console.log(failures ? `RESULT: FAIL (${failures} hard check(s) failed)` : "RESULT: PASS");
process.exit(failures ? 1 : 0);
