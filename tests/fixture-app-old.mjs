// Consumer fixture: exercises assert, assertOnlyValidParams (legacy spec), isDev and isProd.
// Uses the original (1.0.0) API — rest spreads invalids and passes it to the assertion.
import { assert, assertOnlyValidParams, isDev, isProd } from "../index.mjs";

export function myFunction(params) {
  const { foo, bar, ...invalids } = params || {};
  assertOnlyValidParams(invalids);
  assert(foo !== undefined, "foo required");

  if (isDev) {
    console.log("dev mode");
  }

  if (isProd) {
    console.log("prod mode");
  }

  return foo + bar;
}
