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

Detects the current environment. It looks for `IS_DEV` or `IS_PROD` global variables (defined via bundler define plugins). If neither is defined, `isDev` defaults to `true`.

```javascript
import { isDev, isProd } from '@tir.jp/is-dev';

if (isDev) {
  console.log('Running in development mode');
}

if (isProd) {
  // This block and the check itself can be eliminated in production
  // if IS_DEV/IS_PROD are defined as constants.
}
```

### `assert(condition, message)`

A simple assertion function. In production mode, it becomes an empty function and can be completely removed by your bundler.

```javascript
import { assert } from '@tir.jp/is-dev';

assert(value > 0, 'value must be positive');
```

### `assertOnlyValidParams(invalids)` (legacy spec)

The original 1.0.0 calling convention: the caller rest-spreads the invalid keys out of `params` and passes that object in. In production mode it is replaced with an empty function and can be completely removed by your bundler.

```javascript
import { assertOnlyValidParams } from '@tir.jp/is-dev';

function myFunction(params) {
  const { foo, bar, ...invalids } = params || {};
  assertOnlyValidParams(invalids);

  // Logic using foo and bar...
}
```

Note: the caller's `{ ...invalids }` rest spread is **not** eliminated by any bundler (including rolldown, even with `treeshake: { propertyReadSideEffects: false, unknownGlobalSideEffects: false }`). For new code, use `assertOnlyValidParams2` instead.

### `assertOnlyValidParams2(params, validKeys)` (recommended)

Checks if an object contains only the expected keys (i.e. no invalid/typo'd keys). The caller passes `params` and the array of allowed keys directly, so there is no rest spread to survive in production builds — everything can be eliminated by your bundler. Use this one for new code.

```javascript
import { assertOnlyValidParams2 } from '@tir.jp/is-dev';

function myFunction(params) {
  const { foo, bar } = params || {};
  assertOnlyValidParams2(params, ["foo", "bar"]);

  // Logic using foo and bar...
}
```

## Production Optimization

To achieve full code elimination, define `IS_DEV` and `IS_PROD` as constants in your bundler configuration.

### rolldown example

```bash
rolldown app.js --minify --transform.define=IS_DEV:false,IS_PROD:true --file=out.js
```

With rolldown, `IS_DEV=false` alone is also enough to eliminate everything; both constants are recommended for clarity.

### esbuild example

```bash
esbuild app.js --bundle --minify --define:IS_DEV=false --define:IS_PROD=true --outfile=out.js
```

In both cases, `isDev` becomes `false` at compile time, and all `isDev` blocks and `assert` calls will be removed from the final bundle.

Note that if only `IS_DEV` (or only `IS_PROD`) is defined, the bundler can still statically determine the environment at the top level, but any environment checks inside the module that depend on the undefined constant (e.g. the other define) remain as runtime checks. Defining both constants is the most reliable approach.

## License

Zlib
