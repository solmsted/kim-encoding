import _Error from 'isotropic-error';

const _kimEncoding = {
    decodeBigInt (bytes) {
        const uint8Array = _kimEncoding._bytesToUint8Array(bytes),

            result = _kimEncoding._decodeBigIntAt(uint8Array, 0);

        _kimEncoding._validateComplete(uint8Array, result.byteIndex);

        return result.value;
    },
    decodeBigIntArray (bytes) {
        const uint8Array = _kimEncoding._bytesToUint8Array(bytes),
            values = [];

        let byteIndex = 0;

        while (byteIndex < uint8Array.length) {
            const result = _kimEncoding._decodeBigIntAt(uint8Array, byteIndex);

            byteIndex = result.byteIndex;
            values.push(result.value);
        }

        return values;
    },
    decodeBigIntAt (bytes, byteIndex = 0) {
        const uint8Array = _kimEncoding._bytesToUint8Array(bytes);

        _kimEncoding._validateByteIndex(uint8Array, byteIndex);

        return _kimEncoding._decodeBigIntAt(uint8Array, byteIndex);
    },
    * decodeBigIntIterable (bytes) {
        const uint8Array = _kimEncoding._bytesToUint8Array(bytes);

        let byteIndex = 0;

        while (byteIndex < uint8Array.length) {
            const result = _kimEncoding._decodeBigIntAt(uint8Array, byteIndex);

            byteIndex = result.byteIndex;

            yield result.value;
        }
    },
    decodeNumber (bytes) {
        const uint8Array = _kimEncoding._bytesToUint8Array(bytes),

            result = _kimEncoding._decodeNumberAt(uint8Array, 0);

        _kimEncoding._validateComplete(uint8Array, result.byteIndex);

        return result.value;
    },
    decodeNumberArray (bytes) {
        const uint8Array = _kimEncoding._bytesToUint8Array(bytes),
            values = [];

        let byteIndex = 0;

        while (byteIndex < uint8Array.length) {
            const result = _kimEncoding._decodeNumberAt(uint8Array, byteIndex);

            byteIndex = result.byteIndex;
            values.push(result.value);
        }

        return values;
    },
    decodeNumberAt (bytes, byteIndex = 0) {
        const uint8Array = _kimEncoding._bytesToUint8Array(bytes);

        _kimEncoding._validateByteIndex(uint8Array, byteIndex);

        return _kimEncoding._decodeNumberAt(uint8Array, byteIndex);
    },
    * decodeNumberIterable (bytes) {
        const uint8Array = _kimEncoding._bytesToUint8Array(bytes);

        let byteIndex = 0;

        while (byteIndex < uint8Array.length) {
            const result = _kimEncoding._decodeNumberAt(uint8Array, byteIndex);

            byteIndex = result.byteIndex;

            yield result.value;
        }
    },
    decodeString (bytes) {
        const codePoints = [],
            uint8Array = _kimEncoding._bytesToUint8Array(bytes),

            byteLength = uint8Array.length;

        let byteIndex = 0,
            string = '';

        while (byteIndex < byteLength) {
            let byte,
                codePoint = 0,
                sequenceByteLength = 0;

            if (uint8Array[byteIndex] === 128) {
                throw _Error({
                    details: {
                        byteIndex
                    },
                    message: 'Invalid Kim character encoding',
                    name: 'SyntaxError'
                });
            }

            do {
                if (byteIndex >= byteLength) {
                    throw _Error({
                        details: {
                            byteIndex
                        },
                        message: 'Incomplete Kim sequence',
                        name: 'SyntaxError'
                    });
                }

                if (sequenceByteLength === 3) {
                    throw _Error({
                        details: {
                            byteIndex
                        },
                        message: 'Invalid Kim character encoding',
                        name: 'SyntaxError'
                    });
                }

                byte = uint8Array[byteIndex];
                byteIndex += 1;
                sequenceByteLength += 1;
                codePoint = codePoint << 7 | byte & 127;
            } while (byte & 128);

            if (codePoint > 1114111) {
                throw _Error({
                    details: {
                        codePoint
                    },
                    message: 'Value is not a valid code point',
                    name: 'RangeError'
                });
            }

            codePoints.push(codePoint);

            if (codePoints.length === _kimEncoding._stringChunkLength) {
                string += String.fromCodePoint(...codePoints);
                codePoints.length = 0;
            }
        }

        return codePoints.length ?
            string + String.fromCodePoint(...codePoints) :
            string;
    },
    encode (value) {
        switch (typeof value) {
            case 'bigint':
                return _kimEncoding.encodeBigInt(value);
            case 'number':
                return _kimEncoding.encodeNumber(value);
            case 'string':
                return _kimEncoding.encodeString(value);
        }

        if (typeof value?.[Symbol.iterator] === 'function') {
            return _kimEncoding.encodeIterable(value);
        }

        throw _Error({
            details: {
                typeReceived: typeof value
            },
            message: 'Value must be a bigint, number, string, or iterable',
            name: 'TypeError'
        });
    },
    encodeBigInt (value) {
        if (typeof value !== 'bigint') {
            throw _Error({
                details: {
                    typeReceived: typeof value
                },
                message: 'Value must be a bigint',
                name: 'TypeError'
            });
        }

        const groups = _kimEncoding._bigIntToGroups(value),
            uint8Array = new Uint8Array(groups.length + (
                value < 0n ?
                    1 :
                    0
            ));

        _kimEncoding._writeBigInt(uint8Array, 0, value, groups);

        return uint8Array;
    },
    encodedByteLength (value) {
        switch (typeof value) {
            case 'bigint':
                return _kimEncoding._bigIntToGroups(value).length + (
                    value < 0n ?
                        1 :
                        0
                );
            case 'number':
                _kimEncoding._validateInteger(value);

                return _kimEncoding._numberByteLength(value);
            case 'string':
                return _kimEncoding._stringByteLength(value);
        }

        throw _Error({
            details: {
                typeReceived: typeof value
            },
            message: 'Value must be a bigint, number, or string',
            name: 'TypeError'
        });
    },
    encodeIterable (value) {
        let byteIndex = 0,
            uint8Array = new Uint8Array(64);

        for (const item of value) {
            let byteLength,
                groups;

            switch (typeof item) {
                case 'bigint':
                    groups = _kimEncoding._bigIntToGroups(item);
                    byteLength = groups.length + (
                        item < 0n ?
                            1 :
                            0
                    );
                    break;
                case 'number':
                    _kimEncoding._validateInteger(item);
                    byteLength = _kimEncoding._numberByteLength(item);
                    break;
                default:
                    throw _Error({
                        details: {
                            typeReceived: typeof item
                        },
                        message: 'Iterable value must be a bigint or number',
                        name: 'TypeError'
                    });
            }

            if (byteIndex + byteLength > uint8Array.length) {
                let byteCapacity = uint8Array.length * 2;

                while (byteCapacity < byteIndex + byteLength) {
                    byteCapacity *= 2;
                }

                const grownUint8Array = new Uint8Array(byteCapacity);

                grownUint8Array.set(uint8Array.subarray(0, byteIndex));
                uint8Array = grownUint8Array;
            }

            byteIndex = groups ?
                _kimEncoding._writeBigInt(uint8Array, byteIndex, item, groups) :
                _kimEncoding._writeNumber(uint8Array, byteIndex, item, byteLength);
        }

        return uint8Array.slice(0, byteIndex);
    },
    encodeNumber (value) {
        _kimEncoding._validateInteger(value);

        const byteLength = _kimEncoding._numberByteLength(value),
            uint8Array = new Uint8Array(byteLength);

        _kimEncoding._writeNumber(uint8Array, 0, value, byteLength);

        return uint8Array;
    },
    encodeString (value) {
        if (typeof value !== 'string') {
            throw _Error({
                details: {
                    typeReceived: typeof value
                },
                message: 'Value must be a string',
                name: 'TypeError'
            });
        }

        const byteLength = _kimEncoding._stringByteLength(value),
            codeUnitLength = value.length,
            uint8Array = new Uint8Array(byteLength);

        if (byteLength === codeUnitLength) {
            // Every character encodes as a single byte
            for (let index = 0; index < codeUnitLength; index += 1) {
                uint8Array[index] = value.charCodeAt(index);
            }

            return uint8Array;
        }

        let byteIndex = 0;

        for (let index = 0; index < codeUnitLength; index += 1) {
            const codePoint = value.codePointAt(index);

            if (codePoint <= 127) {
                // 1 byte: 0xxxxxxx
                uint8Array[byteIndex] = codePoint;
                byteIndex += 1;
            } else if (codePoint <= 16383) {
                // 2 bytes: 1xxxxxxx 0xxxxxxx
                uint8Array[byteIndex] = 128 | codePoint >> 7;
                uint8Array[byteIndex + 1] = codePoint & 127;
                byteIndex += 2;
            } else {
                // 3 bytes: 1xxxxxxx 1xxxxxxx 0xxxxxxx
                uint8Array[byteIndex] = 128 | codePoint >> 14;
                uint8Array[byteIndex + 1] = 128 | codePoint >> 7 & 127;
                uint8Array[byteIndex + 2] = codePoint & 127;
                byteIndex += 3;

                if (codePoint > 65535) {
                    // Skip the trailing surrogate of a surrogate pair
                    index += 1;
                }
            }
        }

        return uint8Array;
    },
    _bigIntToGroups (value) {
        const groups = [];

        let magnitude = value < 0n ?
            -value :
            value;

        do {
            groups.push(Number(magnitude & 127n));
            magnitude >>= 7n;
        } while (magnitude > 0n);

        return groups;
    },
    _bytesToUint8Array (bytes) {
        if (bytes instanceof Uint8Array) {
            return bytes;
        }

        if (ArrayBuffer.isView(bytes)) {
            return new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        }

        return new Uint8Array(bytes);
    },
    _decodeBigIntAt (uint8Array, byteIndex) {
        let byte,
            negative = false,
            value = 0n;

        if (uint8Array[byteIndex] === 128) {
            _kimEncoding._validateNegative(uint8Array, byteIndex);
            negative = true;
            byteIndex += 1;
        }

        do {
            if (byteIndex >= uint8Array.length) {
                throw _Error({
                    details: {
                        byteIndex
                    },
                    message: 'Incomplete Kim sequence',
                    name: 'SyntaxError'
                });
            }

            byte = uint8Array[byteIndex];
            byteIndex += 1;
            value = value << 7n | BigInt(byte & 127);
        } while (byte & 128);

        return {
            byteIndex,
            value: negative ?
                -value :
                value
        };
    },
    _decodeNumberAt (uint8Array, byteIndex) {
        const startByteIndex = byteIndex;

        let byte,
            negative = false,
            value = 0;

        if (uint8Array[byteIndex] === 128) {
            _kimEncoding._validateNegative(uint8Array, byteIndex);
            negative = true;
            byteIndex += 1;
        }

        do {
            if (byteIndex >= uint8Array.length) {
                throw _Error({
                    details: {
                        byteIndex
                    },
                    message: 'Incomplete Kim sequence',
                    name: 'SyntaxError'
                });
            }

            if (value > _kimEncoding._maximumSafeNumberPrefix) {
                // Any remaining byte pushes the value beyond the safe integer range.
                throw _Error({
                    details: {
                        maximumSafeInteger: Number.MAX_SAFE_INTEGER,
                        minimumSafeInteger: Number.MIN_SAFE_INTEGER,
                        value: _kimEncoding._decodeBigIntAt(uint8Array, startByteIndex).value
                    },
                    message: 'Value is outside safe integer range',
                    name: 'RangeError'
                });
            }

            byte = uint8Array[byteIndex];
            byteIndex += 1;
            value = value * 128 + (byte & 127);
        } while (byte & 128);

        return {
            byteIndex,
            value: negative ?
                -value :
                value
        };
    },
    _maximumSafeNumberPrefix: (Number.MAX_SAFE_INTEGER - 127) / 128,
    _numberByteLength (value) {
        let byteLength = value < 0 ?
                1 :
                0,
            magnitude = value < 0 ?
                -value :
                value;

        do {
            byteLength += 1;
            magnitude = Math.floor(magnitude / 128);
        } while (magnitude > 0);

        return byteLength;
    },
    _stringByteLength (value) {
        const codeUnitLength = value.length;

        let byteLength = 0;

        for (let index = 0; index < codeUnitLength; index += 1) {
            const codeUnit = value.charCodeAt(index);

            if (codeUnit <= 127) {
                byteLength += 1;
            } else if (codeUnit <= 16383) {
                byteLength += 2;
            } else {
                byteLength += 3;

                if (codeUnit >= 55296 && codeUnit <= 56319 && index + 1 < codeUnitLength) {
                    const trailingCodeUnit = value.charCodeAt(index + 1);

                    if (trailingCodeUnit >= 56320 && trailingCodeUnit <= 57343) {
                        // A surrogate pair encodes a single character
                        index += 1;
                    }
                }
            }
        }

        return byteLength;
    },
    _stringChunkLength: 4096,
    _validateByteIndex (uint8Array, byteIndex) {
        if (!Number.isInteger(byteIndex) || byteIndex < 0 || byteIndex >= uint8Array.length) {
            throw _Error({
                details: {
                    byteIndex,
                    byteLength: uint8Array.length
                },
                message: 'Byte index is outside the bounds of the data',
                name: 'RangeError'
            });
        }
    },
    _validateComplete (uint8Array, byteIndex) {
        if (byteIndex !== uint8Array.length) {
            throw _Error({
                details: {
                    byteIndex,
                    byteLength: uint8Array.length
                },
                message: 'Unexpected data after Kim value',
                name: 'SyntaxError'
            });
        }
    },
    _validateInteger (value) {
        if (!Number.isInteger(value)) {
            throw _Error({
                details: {
                    value
                },
                message: 'Number value must be an integer',
                name: 'TypeError'
            });
        }
    },
    _validateNegative (uint8Array, byteIndex) {
        switch (uint8Array[byteIndex + 1]) {
            case 0:
            case 128:
            case void null:
                throw _Error({
                    details: {
                        byteIndex
                    },
                    message: 'Invalid negative Kim encoding',
                    name: 'SyntaxError'
                });
        }
    },
    _writeBigInt (uint8Array, byteIndex, value, groups) {
        const groupLength = groups.length;

        if (value < 0n) {
            uint8Array[byteIndex] = 128;
            byteIndex += 1;
        }

        let index = byteIndex + groupLength - 1;

        uint8Array[index] = groups[0];

        for (let groupIndex = 1; groupIndex < groupLength; groupIndex += 1) {
            index -= 1;
            uint8Array[index] = groups[groupIndex] | 128;
        }

        return byteIndex + groupLength;
    },
    _writeNumber (uint8Array, byteIndex, value, byteLength) {
        let index = byteIndex + byteLength - 1,
            magnitude = value < 0 ?
                -value :
                value;

        uint8Array[index] = magnitude % 128;
        magnitude = Math.floor(magnitude / 128);
        index -= 1;

        while (magnitude > 0) {
            uint8Array[index] = magnitude % 128 | 128;
            magnitude = Math.floor(magnitude / 128);
            index -= 1;
        }

        if (value < 0) {
            uint8Array[byteIndex] = 128;
        }

        return byteIndex + byteLength;
    }
};

export default _kimEncoding;
