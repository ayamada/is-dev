# CHANGELOG

## 2.0.2-SNAPSHOT (unreleased)

- docs: `assert` guidance rewritten in English as numbered rules; the library treats all caller-provided values as not external, so validating browser input and fetched data is the application's responsibility
- docs: `assert` rule for values that production can produce but development tests may never cover (e.g. `NaN`/`Infinity`); type checks remain allowed
- docs: `Production Optimization` notes that side effects in `assert` arguments are kept (verified with esbuild 0.28.2 and rolldown 1.4.0)
- docs: add `Testing` section (test dev and prod builds of code that branches on `isDev`/`isProd`)
- chore: remove the Japanese `assert` usage comment from `index.mjs` (moved to README)

## 2.0.1 (2026-12-10)

- docs: `assertOnlyValidParams` note now says rolldown and esbuild (not "any bundler") and states the verified versions
- docs: `Production Optimization` lists `assertOnlyValidParams2` and notes that the legacy rest spread remains
- docs: add guidance on when not to use `assert` (external input, decoders, NaN/Infinity checks)
- docs: `assertOnlyValidParams2` skips the check when `params` is not an object
- docs: `assert` wording (no empty function is left behind; calls are removed by the bundler)
- docs: unify rolldown example arguments (`--transform.define IS_DEV:false --file out.js`)

## 2.0.0 (2026-12-05)

- **BREAKING**: `IS_PROD` is no longer read. Environment detection uses `IS_DEV` only (`IS_DEV` undefined => dev).
    - Migration: if you built production with `IS_PROD=true` and without `IS_DEV`, add `IS_DEV=false` to the build (e.g. `--define:IS_DEV=false` / `--transform.define IS_DEV:false`). `IS_PROD` can then be removed.
    - If you already define both `IS_DEV=false` and `IS_PROD=true`, just remove `IS_PROD`; behavior is unchanged.
    - Without migration, a build with only `IS_PROD=true` silently runs in dev mode (`assert` throws, invalid params are logged).
    - `IS_DEV=false` alone now fully eliminates dev-only code with esbuild as well (previously it was a known limitation).
    - `isProd` export is kept (`!isDev`).
- bump up version of devDependencies

## 1.1.0 (2026-11-29)

- add `assertOnlyValidParams2`
- add tests

## 1.0.0 (2026-04-10)

- initial release
