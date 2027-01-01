# kim-encoding Changelog

## 3.0.0 - 2027-01-01

The README explains how to migrate from 2.x.

### Breaking changes

- `decodeString` rejects a surrogate pair that was encoded as two characters. A string has exactly one valid encoding now.
- The decoding functions throw a `TypeError` for data that isn't bytes. This used to decode as `0`, an empty string, or a wrapped value.

### Fixed

- Encoding and decoding a large BigInt took time proportional to the square of its length. A 256 KB value took several seconds in each direction and takes about a millisecond now. This includes the error that `decodeNumber` throws for a value outside the safe integer range.

### Changed

- `isotropic-error` bumped to `~0.15.0`.
- Recommends `node ^26.15.1` / `npm ^11.21.3`.
- `repository` now uses npm's preferred object form with explicit `type` and `url` properties. This is package metadata only.
- The README has badges.

### Internal

- Code formatting changed to follow the new `ternary-bracket-newline` rule of `eslint-plugin-isotropic`.
- Added this changelog.
- `isotropic-dev-dependencies` bumped to `~0.6.0`.
- The `lint` script includes `package.json`.

## 2.0.0 - 2026-07-27

The README explains how to migrate from 1.x.

### Added

- `decodeBigIntIterable` and `decodeNumberIterable` decode lazily.
- `decodeBigIntAt` and `decodeNumberAt` decode one value from anywhere in a buffer.
- `encodedByteLength` measures a value without encoding it.

### Breaking changes

- `decodeBigInt` and `decodeNumber` throw an error if there is more than one value, or none.
- `decodeString` rejects overlong characters and values that aren't code points.
- `encodeBigInt`, `encodeNumber`, and `encodeString` validate the type of their argument.

### Fixed

- `decodeString` exceeded the maximum call stack size with a large input.
- A `DataView` was decoded as `0`. The bytes of any `ArrayBuffer` view are decoded now.
- Some errors didn't have a `name`.

### Changed

- Improved performance.
- Recommends `node ^26.5.0` / `npm ^11.17.0`.

## 1.0.0 - 2025-06-24

Initial release.
