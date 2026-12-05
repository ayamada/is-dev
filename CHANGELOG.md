# CHANGELOG

## 2.0.0 (2026-12-05)

- **BREAKING**: `IS_PROD` is no longer read. Environment detection uses `IS_DEV` only (`IS_DEV` undefined => dev).
    - Migration: if you built production with `IS_PROD=true` and without `IS_DEV`, add `IS_DEV=false` to the build (e.g. `--define:IS_DEV=false` / `--transform.define=IS_DEV:false`). `IS_PROD` can then be removed.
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
