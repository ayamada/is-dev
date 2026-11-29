// Consumer fixture: exercises assert, assertOnlyValidParams2, isDev and isProd.
// Uses the recommended API (params, validKeys) — no rest spread of invalids.
import { assert, assertOnlyValidParams2, isDev, isProd } from "../index.mjs";

export function myFunction(params) {
  const { foo, bar } = params || {};
  assertOnlyValidParams2(params, ["foo", "bar"]);
  assert(foo !== undefined, "foo required");

  if (isDev) {
    console.log("dev mode");
  }

  if (isProd) {
    console.log("prod mode");
  }

  return foo + bar;
}
