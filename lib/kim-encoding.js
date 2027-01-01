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

        let afterLeadingSurrogate = false,
            byteIndex = 0,
            string = '';

        while (byteIndex < byteLength) {
            const characterByteIndex = byteIndex;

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

            if (afterLeadingSurrogate && codePoint >= 56320 && codePoint <= 57343) {
                // A surrogate pair is a single character
                throw _Error({
                    details: {
                        byteIndex: characterByteIndex
                    },
                    message: 'Invalid Kim character encoding',
                    name: 'SyntaxError'
                });
            }

            afterLeadingSurrogate = codePoint >= 55296 && codePoint <= 56319;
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

        if (_kimEncoding._isSafeBigInt(value)) {
            return _kimEncoding.encodeNumber(Number(value));
        }

        {
            const magnitude = _kimEncoding._bigIntMagnitude(value),

                byteLength = _kimEncoding._bigIntByteLength(value, magnitude),
                uint8Array = new Uint8Array(byteLength);

            _kimEncoding._writeBigInt(uint8Array, 0, value, magnitude, byteLength);

            return uint8Array;
        }
    },
    encodedByteLength (value) {
        switch (typeof value) {
            case 'bigint':
                return _kimEncoding._isSafeBigInt(value) ?
                    _kimEncoding._numberByteLength(Number(value)) :
                    _kimEncoding._bigIntByteLength(value, _kimEncoding._bigIntMagnitude(value));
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
                magnitude,
                number;

            switch (typeof item) {
                case 'bigint':
                    if (_kimEncoding._isSafeBigInt(item)) {
                        number = Number(item);
                        byteLength = _kimEncoding._numberByteLength(number);
                    } else {
                        magnitude = _kimEncoding._bigIntMagnitude(item);
                        byteLength = _kimEncoding._bigIntByteLength(item, magnitude);
                    }

                    break;
                case 'number':
                    _kimEncoding._validateInteger(item);
                    number = item;
                    byteLength = _kimEncoding._numberByteLength(number);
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

            byteIndex = magnitude ?
                _kimEncoding._writeBigInt(uint8Array, byteIndex, item, magnitude, byteLength) :
                _kimEncoding._writeNumber(uint8Array, byteIndex, number, byteLength);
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
    _bigIntByteLength (value, magnitude) {
        return Math.ceil((magnitude.length * 8 + 24 - Math.clz32(magnitude[0])) / 7) + (
            value < 0n ?
                1 :
                0
        );
    },
    _bigIntMagnitude (value) {
        // Converting by way of hexadecimal takes linear time; shifting a BigInt one group at a time takes quadratic time
        const hexadecimal = (
            value < 0n ?
                -value :
                value
        ).toString(16);

        return Uint8Array.fromHex(hexadecimal.padStart(hexadecimal.length + hexadecimal.length % 2, '0'));
    },
    _bytesToUint8Array (bytes) {
        if (bytes instanceof Uint8Array) {
            return bytes;
        }

        if (ArrayBuffer.isView(bytes)) {
            return new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        }

        // An array buffer may come from another realm, so instanceof isn't reliable
        switch (Reflect.apply(Object.prototype.toString, bytes, [])) {
            case '[object ArrayBuffer]':
            case '[object SharedArrayBuffer]':
                return new Uint8Array(bytes);
        }

        if (typeof bytes !== 'object' || typeof bytes?.[Symbol.iterator] !== 'function' && !Number.isInteger(bytes?.length)) {
            throw _Error({
                details: {
                    typeReceived: typeof bytes
                },
                message: 'Data must be an array buffer, an array buffer view, or an array of bytes',
                name: 'TypeError'
            });
        }

        return Uint8Array.from(Array.from(bytes, (byte, byteIndex) => {
            if (!Number.isInteger(byte) || byte < 0 || byte > 255) {
                throw _Error({
                    details: {
                        byte,
                        byteIndex
                    },
                    message: 'Byte must be an integer from 0 through 255',
                    name: 'TypeError'
                });
            }

            return byte;
        }));
    },
    _decodeBigIntAt (uint8Array, byteIndex) {
        const negative = uint8Array[byteIndex] === 128;

        if (negative) {
            _kimEncoding._validateNegative(uint8Array, byteIndex);
            byteIndex += 1;
        }

        let endByteIndex = byteIndex;

        while (uint8Array[endByteIndex] & 128) {
            endByteIndex += 1;
        }

        if (endByteIndex >= uint8Array.length) {
            throw _Error({
                details: {
                    byteIndex: endByteIndex
                },
                message: 'Incomplete Kim sequence',
                name: 'SyntaxError'
            });
        }

        endByteIndex += 1;

        {
            const magnitude = _kimEncoding._readMagnitude(uint8Array, byteIndex, endByteIndex);

            return {
                byteIndex: endByteIndex,
                value: negative ?
                    -magnitude :
                    magnitude
            };
        }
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
    _isSafeBigInt (value) {
        return value >= _kimEncoding._minimumSafeInteger && value <= _kimEncoding._maximumSafeInteger;
    },
    _maximumSafeInteger: BigInt(Number.MAX_SAFE_INTEGER),
    _maximumSafeNumberPrefix: (Number.MAX_SAFE_INTEGER - 127) / 128,
    _minimumSafeInteger: BigInt(Number.MIN_SAFE_INTEGER),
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
    _readMagnitude (uint8Array, byteIndex, endByteIndex) {
        const groupLength = endByteIndex - byteIndex;

        if (groupLength <= 7) {
            // Seven groups are 49 bits, which always land inside the safe integer range
            let magnitude = 0;

            for (let index = byteIndex; index < endByteIndex; index += 1) {
                magnitude = magnitude * 128 + (uint8Array[index] & 127);
            }

            return BigInt(magnitude);
        }

        {
            const magnitude = new Uint8Array(Math.ceil(groupLength * 7 / 8));

            let bitLength = 0,
                bits = 0,
                magnitudeIndex = magnitude.length - 1;

            // Pack groups of seven bits into bytes, least significant first
            for (let index = endByteIndex - 1; index >= byteIndex; index -= 1) {
                bits |= (uint8Array[index] & 127) << bitLength;
                bitLength += 7;

                if (bitLength >= 8) {
                    magnitude[magnitudeIndex] = bits & 255;
                    magnitudeIndex -= 1;
                    bits >>= 8;
                    bitLength -= 8;
                }
            }

            if (bitLength > 0) {
                magnitude[0] = bits;
            }

            return BigInt(`0x${magnitude.toHex()}`);
        }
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
    _writeBigInt (uint8Array, byteIndex, value, magnitude, byteLength) {
        const endByteIndex = byteIndex + byteLength;

        if (value < 0n) {
            uint8Array[byteIndex] = 128;
            byteIndex += 1;
        }

        let bitLength = 0,
            bits = 0,
            magnitudeIndex = magnitude.length - 1;

        // Unpack bytes into groups of seven bits, least significant first
        for (let index = endByteIndex - 1; index >= byteIndex; index -= 1) {
            if (bitLength < 7 && magnitudeIndex >= 0) {
                bits |= magnitude[magnitudeIndex] << bitLength;
                magnitudeIndex -= 1;
                bitLength += 8;
            }

            uint8Array[index] = bits & 127 | 128;
            bits >>= 7;
            bitLength -= 7;
        }

        uint8Array[endByteIndex - 1] &= 127;

        return endByteIndex;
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
