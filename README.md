# @tir.jp/is-dev

[![npm version](https://img.shields.io/npm/v/@tir.jp/is-dev.svg)](https://www.npmjs.com/package/@tir.jp/is-dev)
[![License](https://img.shields.io/npm/l/@tir.jp/is-dev.svg)](https://www.npmjs.com/package/@tir.jp/is-dev)

Lightweight environment detection and assertions optimized for tree-shaking and dead code elimination in bundlers like rolldown and esbuild.

This module provides constants and functions that can be completely removed from your production build when used with a bundler that supports dead code elimination (e.g., rolldown, esbuild).

## Installation

```bash
npm install @tir.jp/is-dev
```

## Features

### `isDev` and `isProd`

Detects the current environment. It looks for the `IS_DEV` global variable (defined via bundler define plugins). If it is not defined, `isDev` defaults to `true`. `isProd` is always `!isDev`.

```javascript
import { isDev, isProd } from '@tir.jp/is-dev';

if (isDev) {
  console.log('Running in development mode');
}

if (isProd) {
  // This block and the check itself can be eliminated in production
  // if IS_DEV is defined as a constant (IS_DEV=false).
}
```

### `assert(condition, message)`

A simple assertion function. In production mode, its check is compiled out, and calls to it can be removed by your bundler.

```javascript
import { assert } from '@tir.jp/is-dev';

assert(value > 0, 'value must be positive');
```

**When to use `assert`:** The checks are removed from production builds, so:

- Do not use `assert` (or the other `assert*` functions) to validate external input such as browser input or fetched data. Validate such input explicitly in all builds.
- Do not use `assert` in decoders or deserializers, where the caller cannot be relied on to validate the input.
- Do not use `assert` to check computed values that only go wrong with real production data (e.g. `NaN` or `Infinity` results), because development tests may never hit them.
- Values passed from your own application code are not external, so `assert` is fine for them.
- Type checks (e.g. "the argument is a number") are fine: if they pass in development, they also pass in production.

### `assertOnlyValidParams(invalids)` (legacy spec)

The original 1.0.0 calling convention: the caller rest-spreads the invalid keys out of `params` and passes that object in. In production mode its check is compiled out, and calls to it can be removed by your bundler.

```javascript
import { assertOnlyValidParams } from '@tir.jp/is-dev';

function myFunction(params) {
  const { foo, bar, ...invalids } = params || {};
  assertOnlyValidParams(invalids);

  // Logic using foo and bar...
}
```

Note: the caller's `{ ...invalids }` rest spread is **not** eliminated by bundlers such as rolldown and esbuild (verified with rolldown 1.4.0 and esbuild 0.28.2). This also holds for rolldown with `treeshake: { propertyReadSideEffects: false, unknownGlobalSideEffects: false }`. For new code, use `assertOnlyValidParams2` instead.

### `assertOnlyValidParams2(params, validKeys)` (recommended)

Checks if an object contains only the expected keys (i.e. no invalid/typo'd keys). The caller passes `params` and the array of allowed keys directly, so there is no rest spread to survive in production builds — everything can be eliminated by your bundler. If `params` is not an object (e.g. `undefined`, `null`, or a string), the check is skipped. Use this one for new code.

```javascript
import { assertOnlyValidParams2 } from '@tir.jp/is-dev';

function myFunction(params) {
  const { foo, bar } = params || {};
  assertOnlyValidParams2(params, ["foo", "bar"]);

  // Logic using foo and bar...
}
```

## Production Optimization

To achieve full code elimination, define `IS_DEV` as `false` in your bundler configuration.

### rolldown example

```bash
rolldown app.js --minify --transform.define IS_DEV:false --file out.js
```

### esbuild example

```bash
esbuild app.js --bundle --minify --define:IS_DEV=false --outfile=out.js
```

In both cases, `isDev` becomes `false` at compile time, and all `isDev` blocks, `assert` calls, and `assertOnlyValidParams2` calls will be removed from the final bundle. The caller's rest spread used with `assertOnlyValidParams` is not removed (see above).

## License

Zlib
