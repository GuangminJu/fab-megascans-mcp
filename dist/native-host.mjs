#!/usr/bin/env node
import { createRequire as __createRequire } from "node:module";
const require = __createRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/ws/lib/constants.js
var require_constants = __commonJS({
  "node_modules/ws/lib/constants.js"(exports, module) {
    "use strict";
    var BINARY_TYPES = ["nodebuffer", "arraybuffer", "fragments"];
    var hasBlob = typeof Blob !== "undefined";
    if (hasBlob) BINARY_TYPES.push("blob");
    module.exports = {
      BINARY_TYPES,
      CLOSE_TIMEOUT: 3e4,
      EMPTY_BUFFER: Buffer.alloc(0),
      GUID: "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
      hasBlob,
      kForOnEventAttribute: Symbol("kIsForOnEventAttribute"),
      kListener: Symbol("kListener"),
      kStatusCode: Symbol("status-code"),
      kWebSocket: Symbol("websocket"),
      NOOP: () => {
      }
    };
  }
});

// node_modules/ws/lib/buffer-util.js
var require_buffer_util = __commonJS({
  "node_modules/ws/lib/buffer-util.js"(exports, module) {
    "use strict";
    var { websocketMask, websocketUnmask } = __require("http");
    var {
      types: { isAnyArrayBuffer }
    } = __require("util");
    var { EMPTY_BUFFER } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    function concat(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) return list[0];
      const target = Buffer.allocUnsafe(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function _mask(source, mask, output, offset, length) {
      for (let i = 0; i < length; i++) {
        output[offset + i] = source[i] ^ mask[i & 3];
      }
    }
    function _unmask(buffer, mask) {
      for (let i = 0; i < buffer.length; i++) {
        buffer[i] ^= mask[i & 3];
      }
    }
    function toArrayBuffer(buf) {
      if (buf.length === buf.buffer.byteLength) {
        return buf.buffer;
      }
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
    }
    function toBuffer(data) {
      toBuffer.readOnly = true;
      if (Buffer.isBuffer(data)) return data;
      let buf;
      if (isAnyArrayBuffer(data)) {
        buf = new FastBuffer(data);
      } else if (ArrayBuffer.isView(data)) {
        buf = new FastBuffer(data.buffer, data.byteOffset, data.byteLength);
      } else {
        buf = Buffer.from(data);
        toBuffer.readOnly = false;
      }
      return buf;
    }
    module.exports = {
      concat,
      mask: _mask,
      toArrayBuffer,
      toBuffer,
      unmask: _unmask
    };
    if (websocketMask) {
      module.exports.mask = function(source, mask, output, offset, length) {
        if (length < 24) _mask(source, mask, output, offset, length);
        else websocketMask(source, mask, output, offset, length);
      };
      module.exports.unmask = function(buffer, mask) {
        if (buffer.length < 24) _unmask(buffer, mask);
        else websocketUnmask(buffer, mask);
      };
    } else if (!process.env.WS_NO_BUFFER_UTIL) {
      try {
        const bufferUtil = __require("bufferutil");
        module.exports.mask = function(source, mask, output, offset, length) {
          if (length < 48) _mask(source, mask, output, offset, length);
          else bufferUtil.mask(source, mask, output, offset, length);
        };
        module.exports.unmask = function(buffer, mask) {
          if (buffer.length < 32) _unmask(buffer, mask);
          else bufferUtil.unmask(buffer, mask);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/limiter.js
var require_limiter = __commonJS({
  "node_modules/ws/lib/limiter.js"(exports, module) {
    "use strict";
    var kDone = Symbol("kDone");
    var kRun = Symbol("kRun");
    var Limiter = class {
      /**
       * Creates a new `Limiter`.
       *
       * @param {Number} [concurrency=Infinity] The maximum number of jobs allowed
       *     to run concurrently
       */
      constructor(concurrency) {
        this[kDone] = () => {
          this.pending--;
          this[kRun]();
        };
        this.concurrency = concurrency || Infinity;
        this.jobs = [];
        this.pending = 0;
      }
      /**
       * Adds a job to the queue.
       *
       * @param {Function} job The job to run
       * @public
       */
      add(job) {
        this.jobs.push(job);
        this[kRun]();
      }
      /**
       * Removes a job from the queue and runs it if possible.
       *
       * @private
       */
      [kRun]() {
        if (this.pending === this.concurrency) return;
        if (this.jobs.length) {
          const job = this.jobs.shift();
          this.pending++;
          job(this[kDone]);
        }
      }
    };
    module.exports = Limiter;
  }
});

// node_modules/ws/lib/permessage-deflate.js
var require_permessage_deflate = __commonJS({
  "node_modules/ws/lib/permessage-deflate.js"(exports, module) {
    "use strict";
    var zlib = __require("zlib");
    var bufferUtil = require_buffer_util();
    var Limiter = require_limiter();
    var { kStatusCode } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    var TRAILER = Buffer.from([0, 0, 255, 255]);
    var kPerMessageDeflate = Symbol("permessage-deflate");
    var kTotalLength = Symbol("total-length");
    var kCallback = Symbol("callback");
    var kBuffers = Symbol("buffers");
    var kError = Symbol("error");
    var windowBitsRegex = /^(?:[89]|1[0-5])$/;
    var zlibLimiter;
    var PerMessageDeflate2 = class {
      /**
       * Creates a PerMessageDeflate instance.
       *
       * @param {Object} [options] Configuration options
       * @param {(Boolean|Number)} [options.clientMaxWindowBits] Advertise support
       *     for, or request, a custom client window size
       * @param {Boolean} [options.clientNoContextTakeover=false] Advertise/
       *     acknowledge disabling of client context takeover
       * @param {Number} [options.concurrencyLimit=10] The number of concurrent
       *     calls to zlib
       * @param {Boolean} [options.isServer=false] Create the instance in either
       *     server or client mode
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {(Boolean|Number)} [options.serverMaxWindowBits] Request/confirm the
       *     use of a custom server window size
       * @param {Boolean} [options.serverNoContextTakeover=false] Request/accept
       *     disabling of server context takeover
       * @param {Number} [options.threshold=1024] Size (in bytes) below which
       *     messages should not be compressed if context takeover is disabled
       * @param {Object} [options.zlibDeflateOptions] Options to pass to zlib on
       *     deflate
       * @param {Object} [options.zlibInflateOptions] Options to pass to zlib on
       *     inflate
       */
      constructor(options) {
        this._options = options || {};
        this._threshold = this._options.threshold !== void 0 ? this._options.threshold : 1024;
        this._maxPayload = this._options.maxPayload | 0;
        this._isServer = !!this._options.isServer;
        this._deflate = null;
        this._inflate = null;
        this.params = null;
        if (!zlibLimiter) {
          const concurrency = this._options.concurrencyLimit !== void 0 ? this._options.concurrencyLimit : 10;
          zlibLimiter = new Limiter(concurrency);
        }
      }
      /**
       * @type {String}
       */
      static get extensionName() {
        return "permessage-deflate";
      }
      /**
       * Create an extension negotiation offer.
       *
       * @return {Object} Extension parameters
       * @public
       */
      offer() {
        const params = {};
        if (this._options.serverNoContextTakeover) {
          params.server_no_context_takeover = true;
        }
        if (this._options.clientNoContextTakeover) {
          params.client_no_context_takeover = true;
        }
        if (this._options.serverMaxWindowBits) {
          params.server_max_window_bits = this._options.serverMaxWindowBits;
        }
        if (this._options.clientMaxWindowBits) {
          params.client_max_window_bits = this._options.clientMaxWindowBits;
        } else if (this._options.clientMaxWindowBits == null) {
          params.client_max_window_bits = true;
        }
        return params;
      }
      /**
       * Accept an extension negotiation offer/response.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Object} Accepted configuration
       * @public
       */
      accept(configurations) {
        configurations = this.normalizeParams(configurations);
        this.params = this._isServer ? this.acceptAsServer(configurations) : this.acceptAsClient(configurations);
        return this.params;
      }
      /**
       * Releases all resources used by the extension.
       *
       * @public
       */
      cleanup() {
        if (this._inflate) {
          this._inflate.close();
          this._inflate = null;
        }
        if (this._deflate) {
          const callback = this._deflate[kCallback];
          this._deflate.close();
          this._deflate = null;
          if (callback) {
            callback(
              new Error(
                "The deflate stream was closed while data was being processed"
              )
            );
          }
        }
      }
      /**
       *  Accept an extension negotiation offer.
       *
       * @param {Array} offers The extension negotiation offers
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsServer(offers) {
        const opts = this._options;
        const accepted = offers.find((params) => {
          if (opts.serverNoContextTakeover === false && params.server_no_context_takeover || params.server_max_window_bits && (opts.serverMaxWindowBits === false || typeof opts.serverMaxWindowBits === "number" && opts.serverMaxWindowBits > params.server_max_window_bits) || typeof opts.clientMaxWindowBits === "number" && (typeof params.client_max_window_bits === "number" ? opts.clientMaxWindowBits > params.client_max_window_bits : !params.client_max_window_bits)) {
            return false;
          }
          return true;
        });
        if (!accepted) {
          throw new Error("None of the extension offers can be accepted");
        }
        if (opts.serverNoContextTakeover) {
          accepted.server_no_context_takeover = true;
        }
        if (opts.clientNoContextTakeover) {
          accepted.client_no_context_takeover = true;
        }
        if (typeof opts.serverMaxWindowBits === "number") {
          accepted.server_max_window_bits = opts.serverMaxWindowBits;
        }
        if (typeof opts.clientMaxWindowBits === "number") {
          accepted.client_max_window_bits = opts.clientMaxWindowBits;
        } else if (accepted.client_max_window_bits === true || opts.clientMaxWindowBits === false) {
          delete accepted.client_max_window_bits;
        }
        return accepted;
      }
      /**
       * Accept the extension negotiation response.
       *
       * @param {Array} response The extension negotiation response
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsClient(response) {
        const params = response[0];
        if (this._options.clientNoContextTakeover === false && params.client_no_context_takeover) {
          throw new Error('Unexpected parameter "client_no_context_takeover"');
        }
        if (!params.client_max_window_bits) {
          if (typeof this._options.clientMaxWindowBits === "number") {
            params.client_max_window_bits = this._options.clientMaxWindowBits;
          }
        } else if (this._options.clientMaxWindowBits === false || typeof this._options.clientMaxWindowBits === "number" && params.client_max_window_bits > this._options.clientMaxWindowBits) {
          throw new Error(
            'Unexpected or invalid parameter "client_max_window_bits"'
          );
        }
        return params;
      }
      /**
       * Normalize parameters.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Array} The offers/response with normalized parameters
       * @private
       */
      normalizeParams(configurations) {
        configurations.forEach((params) => {
          Object.keys(params).forEach((key) => {
            let value = params[key];
            if (value.length > 1) {
              throw new Error(`Parameter "${key}" must have only a single value`);
            }
            value = value[0];
            if (key === "client_max_window_bits") {
              if (value !== true) {
                if (!windowBitsRegex.test(value)) {
                  throw new TypeError(
                    `Invalid value for parameter "${key}": ${value}`
                  );
                }
                value = +value;
              } else if (!this._isServer) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else if (key === "server_max_window_bits") {
              if (!windowBitsRegex.test(value)) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
              value = +value;
            } else if (key === "client_no_context_takeover" || key === "server_no_context_takeover") {
              if (value !== true) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else {
              throw new Error(`Unknown parameter "${key}"`);
            }
            params[key] = value;
          });
        });
        return configurations;
      }
      /**
       * Decompress data. Concurrency limited.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      decompress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._decompress(data, fin, (err2, result) => {
            done();
            callback(err2, result);
          });
        });
      }
      /**
       * Compress data. Concurrency limited.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      compress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._compress(data, fin, (err2, result) => {
            done();
            callback(err2, result);
          });
        });
      }
      /**
       * Decompress data.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _decompress(data, fin, callback) {
        const endpoint = this._isServer ? "client" : "server";
        if (!this._inflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._inflate = zlib.createInflateRaw({
            ...this._options.zlibInflateOptions,
            windowBits
          });
          this._inflate[kPerMessageDeflate] = this;
          this._inflate[kTotalLength] = 0;
          this._inflate[kBuffers] = [];
          this._inflate.on("error", inflateOnError);
          this._inflate.on("data", inflateOnData);
        }
        this._inflate[kCallback] = callback;
        this._inflate.write(data);
        if (fin) this._inflate.write(TRAILER);
        this._inflate.flush(() => {
          const err2 = this._inflate[kError];
          if (err2) {
            this._inflate.close();
            this._inflate = null;
            callback(err2);
            return;
          }
          const data2 = bufferUtil.concat(
            this._inflate[kBuffers],
            this._inflate[kTotalLength]
          );
          if (this._inflate._readableState.endEmitted) {
            this._inflate.close();
            this._inflate = null;
          } else {
            this._inflate[kTotalLength] = 0;
            this._inflate[kBuffers] = [];
            if (fin && this.params[`${endpoint}_no_context_takeover`]) {
              this._inflate.reset();
            }
          }
          callback(null, data2);
        });
      }
      /**
       * Compress data.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _compress(data, fin, callback) {
        const endpoint = this._isServer ? "server" : "client";
        if (!this._deflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._deflate = zlib.createDeflateRaw({
            ...this._options.zlibDeflateOptions,
            windowBits
          });
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          this._deflate.on("data", deflateOnData);
        }
        this._deflate[kCallback] = callback;
        this._deflate.write(data);
        this._deflate.flush(zlib.Z_SYNC_FLUSH, () => {
          if (!this._deflate) {
            return;
          }
          let data2 = bufferUtil.concat(
            this._deflate[kBuffers],
            this._deflate[kTotalLength]
          );
          if (fin) {
            data2 = new FastBuffer(data2.buffer, data2.byteOffset, data2.length - 4);
          }
          this._deflate[kCallback] = null;
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          if (fin && this.params[`${endpoint}_no_context_takeover`]) {
            this._deflate.reset();
          }
          callback(null, data2);
        });
      }
    };
    module.exports = PerMessageDeflate2;
    function deflateOnData(chunk) {
      this[kBuffers].push(chunk);
      this[kTotalLength] += chunk.length;
    }
    function inflateOnData(chunk) {
      this[kTotalLength] += chunk.length;
      if (this[kPerMessageDeflate]._maxPayload < 1 || this[kTotalLength] <= this[kPerMessageDeflate]._maxPayload) {
        this[kBuffers].push(chunk);
        return;
      }
      this[kError] = new RangeError("Max payload size exceeded");
      this[kError].code = "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH";
      this[kError][kStatusCode] = 1009;
      this.removeListener("data", inflateOnData);
      this.reset();
    }
    function inflateOnError(err2) {
      this[kPerMessageDeflate]._inflate = null;
      if (this[kError]) {
        this[kCallback](this[kError]);
        return;
      }
      err2[kStatusCode] = 1007;
      this[kCallback](err2);
    }
  }
});

// node_modules/ws/lib/validation.js
var require_validation = __commonJS({
  "node_modules/ws/lib/validation.js"(exports, module) {
    "use strict";
    var { isUtf8 } = __require("buffer");
    var { hasBlob } = require_constants();
    var tokenChars = [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 0 - 15
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 16 - 31
      0,
      1,
      0,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      1,
      1,
      0,
      1,
      1,
      0,
      // 32 - 47
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      // 48 - 63
      0,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 64 - 79
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      1,
      1,
      // 80 - 95
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 96 - 111
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      1,
      0,
      1,
      0
      // 112 - 127
    ];
    function isValidStatusCode(code) {
      return code >= 1e3 && code <= 1014 && code !== 1004 && code !== 1005 && code !== 1006 || code >= 3e3 && code <= 4999;
    }
    function _isValidUTF8(buf) {
      const len = buf.length;
      let i = 0;
      while (i < len) {
        if ((buf[i] & 128) === 0) {
          i++;
        } else if ((buf[i] & 224) === 192) {
          if (i + 1 === len || (buf[i + 1] & 192) !== 128 || (buf[i] & 254) === 192) {
            return false;
          }
          i += 2;
        } else if ((buf[i] & 240) === 224) {
          if (i + 2 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || buf[i] === 224 && (buf[i + 1] & 224) === 128 || // Overlong
          buf[i] === 237 && (buf[i + 1] & 224) === 160) {
            return false;
          }
          i += 3;
        } else if ((buf[i] & 248) === 240) {
          if (i + 3 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || (buf[i + 3] & 192) !== 128 || buf[i] === 240 && (buf[i + 1] & 240) === 128 || // Overlong
          buf[i] === 244 && buf[i + 1] > 143 || buf[i] > 244) {
            return false;
          }
          i += 4;
        } else {
          return false;
        }
      }
      return true;
    }
    function isBlob(value) {
      return hasBlob && typeof value === "object" && typeof value.arrayBuffer === "function" && typeof value.type === "string" && typeof value.stream === "function" && (value[Symbol.toStringTag] === "Blob" || value[Symbol.toStringTag] === "File");
    }
    module.exports = {
      isBlob,
      isValidStatusCode,
      isValidUTF8: _isValidUTF8,
      tokenChars
    };
    if (isUtf8) {
      module.exports.isValidUTF8 = function(buf) {
        return buf.length < 24 ? _isValidUTF8(buf) : isUtf8(buf);
      };
    } else if (!process.env.WS_NO_UTF_8_VALIDATE) {
      try {
        const isValidUTF8 = __require("utf-8-validate");
        module.exports.isValidUTF8 = function(buf) {
          return buf.length < 32 ? _isValidUTF8(buf) : isValidUTF8(buf);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/receiver.js
var require_receiver = __commonJS({
  "node_modules/ws/lib/receiver.js"(exports, module) {
    "use strict";
    var { Writable } = __require("stream");
    var PerMessageDeflate2 = require_permessage_deflate();
    var {
      BINARY_TYPES,
      EMPTY_BUFFER,
      kStatusCode,
      kWebSocket
    } = require_constants();
    var { concat, toArrayBuffer, unmask } = require_buffer_util();
    var { isValidStatusCode, isValidUTF8 } = require_validation();
    var FastBuffer = Buffer[Symbol.species];
    var GET_INFO = 0;
    var GET_PAYLOAD_LENGTH_16 = 1;
    var GET_PAYLOAD_LENGTH_64 = 2;
    var GET_MASK = 3;
    var GET_DATA = 4;
    var INFLATING = 5;
    var DEFER_EVENT = 6;
    var Receiver2 = class extends Writable {
      /**
       * Creates a Receiver instance.
       *
       * @param {Object} [options] Options object
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {String} [options.binaryType=nodebuffer] The type for binary data
       * @param {Object} [options.extensions] An object containing the negotiated
       *     extensions
       * @param {Boolean} [options.isServer=false] Specifies whether to operate in
       *     client or server mode
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       */
      constructor(options = {}) {
        super();
        this._allowSynchronousEvents = options.allowSynchronousEvents !== void 0 ? options.allowSynchronousEvents : true;
        this._binaryType = options.binaryType || BINARY_TYPES[0];
        this._extensions = options.extensions || {};
        this._isServer = !!options.isServer;
        this._maxBufferedChunks = options.maxBufferedChunks | 0;
        this._maxFragments = options.maxFragments | 0;
        this._maxPayload = options.maxPayload | 0;
        this._skipUTF8Validation = !!options.skipUTF8Validation;
        this[kWebSocket] = void 0;
        this._bufferedBytes = 0;
        this._buffers = [];
        this._compressed = false;
        this._payloadLength = 0;
        this._mask = void 0;
        this._fragmented = 0;
        this._masked = false;
        this._fin = false;
        this._opcode = 0;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._numFragments = 0;
        this._fragments = [];
        this._errored = false;
        this._loop = false;
        this._state = GET_INFO;
      }
      /**
       * Implements `Writable.prototype._write()`.
       *
       * @param {Buffer} chunk The chunk of data to write
       * @param {String} encoding The character encoding of `chunk`
       * @param {Function} cb Callback
       * @private
       */
      _write(chunk, encoding, cb) {
        if (this._opcode === 8 && this._state == GET_INFO) return cb();
        if (this._maxBufferedChunks > 0 && this._buffers.length >= this._maxBufferedChunks) {
          cb(
            this.createError(
              RangeError,
              "Too many buffered chunks",
              false,
              1008,
              "WS_ERR_TOO_MANY_BUFFERED_PARTS"
            )
          );
          return;
        }
        this._bufferedBytes += chunk.length;
        this._buffers.push(chunk);
        this.startLoop(cb);
      }
      /**
       * Consumes `n` bytes from the buffered data.
       *
       * @param {Number} n The number of bytes to consume
       * @return {Buffer} The consumed bytes
       * @private
       */
      consume(n) {
        this._bufferedBytes -= n;
        if (n === this._buffers[0].length) return this._buffers.shift();
        if (n < this._buffers[0].length) {
          const buf = this._buffers[0];
          this._buffers[0] = new FastBuffer(
            buf.buffer,
            buf.byteOffset + n,
            buf.length - n
          );
          return new FastBuffer(buf.buffer, buf.byteOffset, n);
        }
        const dst = Buffer.allocUnsafe(n);
        do {
          const buf = this._buffers[0];
          const offset = dst.length - n;
          if (n >= buf.length) {
            dst.set(this._buffers.shift(), offset);
          } else {
            dst.set(new Uint8Array(buf.buffer, buf.byteOffset, n), offset);
            this._buffers[0] = new FastBuffer(
              buf.buffer,
              buf.byteOffset + n,
              buf.length - n
            );
          }
          n -= buf.length;
        } while (n > 0);
        return dst;
      }
      /**
       * Starts the parsing loop.
       *
       * @param {Function} cb Callback
       * @private
       */
      startLoop(cb) {
        this._loop = true;
        do {
          switch (this._state) {
            case GET_INFO:
              this.getInfo(cb);
              break;
            case GET_PAYLOAD_LENGTH_16:
              this.getPayloadLength16(cb);
              break;
            case GET_PAYLOAD_LENGTH_64:
              this.getPayloadLength64(cb);
              break;
            case GET_MASK:
              this.getMask();
              break;
            case GET_DATA:
              this.getData(cb);
              break;
            case INFLATING:
            case DEFER_EVENT:
              this._loop = false;
              return;
          }
        } while (this._loop);
        if (!this._errored) cb();
      }
      /**
       * Reads the first two bytes of a frame.
       *
       * @param {Function} cb Callback
       * @private
       */
      getInfo(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        let buf = this._buffers[0];
        if (buf.length > 2) {
          this._bufferedBytes -= 2;
          this._buffers[0] = new FastBuffer(
            buf.buffer,
            buf.byteOffset + 2,
            buf.length - 2
          );
        } else {
          buf = this.consume(2);
        }
        if ((buf[0] & 48) !== 0) {
          const error = this.createError(
            RangeError,
            "RSV2 and RSV3 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_2_3"
          );
          cb(error);
          return;
        }
        const compressed = (buf[0] & 64) === 64;
        if (compressed && !this._extensions[PerMessageDeflate2.extensionName]) {
          const error = this.createError(
            RangeError,
            "RSV1 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_1"
          );
          cb(error);
          return;
        }
        this._fin = (buf[0] & 128) === 128;
        this._opcode = buf[0] & 15;
        this._payloadLength = buf[1] & 127;
        if (this._opcode === 0) {
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (!this._fragmented) {
            const error = this.createError(
              RangeError,
              "invalid opcode 0",
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._opcode = this._fragmented;
        } else if (this._opcode === 1 || this._opcode === 2) {
          if (this._fragmented) {
            const error = this.createError(
              RangeError,
              `invalid opcode ${this._opcode}`,
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._compressed = compressed;
        } else if (this._opcode > 7 && this._opcode < 11) {
          if (!this._fin) {
            const error = this.createError(
              RangeError,
              "FIN must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_FIN"
            );
            cb(error);
            return;
          }
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (this._payloadLength > 125 || this._opcode === 8 && this._payloadLength === 1) {
            const error = this.createError(
              RangeError,
              `invalid payload length ${this._payloadLength}`,
              true,
              1002,
              "WS_ERR_INVALID_CONTROL_PAYLOAD_LENGTH"
            );
            cb(error);
            return;
          }
        } else {
          const error = this.createError(
            RangeError,
            `invalid opcode ${this._opcode}`,
            true,
            1002,
            "WS_ERR_INVALID_OPCODE"
          );
          cb(error);
          return;
        }
        if (!this._fin && !this._fragmented) this._fragmented = this._opcode;
        this._masked = (buf[1] & 128) === 128;
        if (this._isServer) {
          if (!this._masked) {
            const error = this.createError(
              RangeError,
              "MASK must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_MASK"
            );
            cb(error);
            return;
          }
        } else if (this._masked) {
          const error = this.createError(
            RangeError,
            "MASK must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_MASK"
          );
          cb(error);
          return;
        }
        if (this._payloadLength === 126) this._state = GET_PAYLOAD_LENGTH_16;
        else if (this._payloadLength === 127) this._state = GET_PAYLOAD_LENGTH_64;
        else this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+16).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength16(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        this._payloadLength = this.consume(2).readUInt16BE(0);
        this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+64).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength64(cb) {
        if (this._bufferedBytes < 8) {
          this._loop = false;
          return;
        }
        const buf = this.consume(8);
        const num = buf.readUInt32BE(0);
        if (num > Math.pow(2, 53 - 32) - 1) {
          const error = this.createError(
            RangeError,
            "Unsupported WebSocket frame: payload length > 2^53 - 1",
            false,
            1009,
            "WS_ERR_UNSUPPORTED_DATA_PAYLOAD_LENGTH"
          );
          cb(error);
          return;
        }
        this._payloadLength = num * Math.pow(2, 32) + buf.readUInt32BE(4);
        this.haveLength(cb);
      }
      /**
       * Payload length has been read.
       *
       * @param {Function} cb Callback
       * @private
       */
      haveLength(cb) {
        if (this._payloadLength && this._opcode < 8) {
          this._totalPayloadLength += this._payloadLength;
          if (this._totalPayloadLength > this._maxPayload && this._maxPayload > 0) {
            const error = this.createError(
              RangeError,
              "Max payload size exceeded",
              false,
              1009,
              "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
            );
            cb(error);
            return;
          }
        }
        if (this._masked) this._state = GET_MASK;
        else this._state = GET_DATA;
      }
      /**
       * Reads mask bytes.
       *
       * @private
       */
      getMask() {
        if (this._bufferedBytes < 4) {
          this._loop = false;
          return;
        }
        this._mask = this.consume(4);
        this._state = GET_DATA;
      }
      /**
       * Reads data bytes.
       *
       * @param {Function} cb Callback
       * @private
       */
      getData(cb) {
        let data = EMPTY_BUFFER;
        if (this._payloadLength) {
          if (this._bufferedBytes < this._payloadLength) {
            this._loop = false;
            return;
          }
          data = this.consume(this._payloadLength);
          if (this._masked && (this._mask[0] | this._mask[1] | this._mask[2] | this._mask[3]) !== 0) {
            unmask(data, this._mask);
          }
        }
        this._mask = void 0;
        if (this._opcode > 7) {
          this.controlMessage(data, cb);
          return;
        }
        if (this._maxFragments > 0 && ++this._numFragments > this._maxFragments) {
          const error = this.createError(
            RangeError,
            "Too many message fragments",
            false,
            1008,
            "WS_ERR_TOO_MANY_BUFFERED_PARTS"
          );
          cb(error);
          return;
        }
        if (this._compressed) {
          this._state = INFLATING;
          this.decompress(data, cb);
          return;
        }
        if (data.length) {
          this._messageLength = this._totalPayloadLength;
          this._fragments.push(data);
        }
        this.dataMessage(cb);
      }
      /**
       * Decompresses data.
       *
       * @param {Buffer} data Compressed data
       * @param {Function} cb Callback
       * @private
       */
      decompress(data, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        perMessageDeflate.decompress(data, this._fin, (err2, buf) => {
          if (err2) return cb(err2);
          if (buf.length) {
            this._messageLength += buf.length;
            if (this._messageLength > this._maxPayload && this._maxPayload > 0) {
              const error = this.createError(
                RangeError,
                "Max payload size exceeded",
                false,
                1009,
                "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
              );
              cb(error);
              return;
            }
            this._fragments.push(buf);
          }
          this.dataMessage(cb);
          if (this._state === GET_INFO) this.startLoop(cb);
        });
      }
      /**
       * Handles a data message.
       *
       * @param {Function} cb Callback
       * @private
       */
      dataMessage(cb) {
        if (!this._fin) {
          this._state = GET_INFO;
          return;
        }
        const messageLength = this._messageLength;
        const fragments = this._fragments;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._fragmented = 0;
        this._numFragments = 0;
        this._fragments = [];
        if (this._opcode === 2) {
          let data;
          if (this._binaryType === "nodebuffer") {
            data = concat(fragments, messageLength);
          } else if (this._binaryType === "arraybuffer") {
            data = toArrayBuffer(concat(fragments, messageLength));
          } else if (this._binaryType === "blob") {
            data = new Blob(fragments);
          } else {
            data = fragments;
          }
          if (this._allowSynchronousEvents) {
            this.emit("message", data, true);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", data, true);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        } else {
          const buf = concat(fragments, messageLength);
          if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
            const error = this.createError(
              Error,
              "invalid UTF-8 sequence",
              true,
              1007,
              "WS_ERR_INVALID_UTF8"
            );
            cb(error);
            return;
          }
          if (this._state === INFLATING || this._allowSynchronousEvents) {
            this.emit("message", buf, false);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", buf, false);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        }
      }
      /**
       * Handles a control message.
       *
       * @param {Buffer} data Data to handle
       * @return {(Error|RangeError|undefined)} A possible error
       * @private
       */
      controlMessage(data, cb) {
        if (this._opcode === 8) {
          if (data.length === 0) {
            this._loop = false;
            this.emit("conclude", 1005, EMPTY_BUFFER);
            this.end();
          } else {
            const code = data.readUInt16BE(0);
            if (!isValidStatusCode(code)) {
              const error = this.createError(
                RangeError,
                `invalid status code ${code}`,
                true,
                1002,
                "WS_ERR_INVALID_CLOSE_CODE"
              );
              cb(error);
              return;
            }
            const buf = new FastBuffer(
              data.buffer,
              data.byteOffset + 2,
              data.length - 2
            );
            if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
              const error = this.createError(
                Error,
                "invalid UTF-8 sequence",
                true,
                1007,
                "WS_ERR_INVALID_UTF8"
              );
              cb(error);
              return;
            }
            this._loop = false;
            this.emit("conclude", code, buf);
            this.end();
          }
          this._state = GET_INFO;
          return;
        }
        if (this._allowSynchronousEvents) {
          this.emit(this._opcode === 9 ? "ping" : "pong", data);
          this._state = GET_INFO;
        } else {
          this._state = DEFER_EVENT;
          setImmediate(() => {
            this.emit(this._opcode === 9 ? "ping" : "pong", data);
            this._state = GET_INFO;
            this.startLoop(cb);
          });
        }
      }
      /**
       * Builds an error object.
       *
       * @param {function(new:Error|RangeError)} ErrorCtor The error constructor
       * @param {String} message The error message
       * @param {Boolean} prefix Specifies whether or not to add a default prefix to
       *     `message`
       * @param {Number} statusCode The status code
       * @param {String} errorCode The exposed error code
       * @return {(Error|RangeError)} The error
       * @private
       */
      createError(ErrorCtor, message, prefix, statusCode, errorCode) {
        this._loop = false;
        this._errored = true;
        const err2 = new ErrorCtor(
          prefix ? `Invalid WebSocket frame: ${message}` : message
        );
        Error.captureStackTrace(err2, this.createError);
        err2.code = errorCode;
        err2[kStatusCode] = statusCode;
        return err2;
      }
    };
    module.exports = Receiver2;
  }
});

// node_modules/ws/lib/sender.js
var require_sender = __commonJS({
  "node_modules/ws/lib/sender.js"(exports, module) {
    "use strict";
    var { Duplex } = __require("stream");
    var { randomFillSync } = __require("crypto");
    var {
      types: { isUint8Array }
    } = __require("util");
    var PerMessageDeflate2 = require_permessage_deflate();
    var { EMPTY_BUFFER, kWebSocket, NOOP } = require_constants();
    var { isBlob, isValidStatusCode } = require_validation();
    var { mask: applyMask, toBuffer } = require_buffer_util();
    var kByteLength = Symbol("kByteLength");
    var maskBuffer = Buffer.alloc(4);
    var RANDOM_POOL_SIZE = 8 * 1024;
    var randomPool;
    var randomPoolPointer = RANDOM_POOL_SIZE;
    var DEFAULT = 0;
    var DEFLATING = 1;
    var GET_BLOB_DATA = 2;
    var Sender2 = class _Sender {
      /**
       * Creates a Sender instance.
       *
       * @param {Duplex} socket The connection socket
       * @param {Object} [extensions] An object containing the negotiated extensions
       * @param {Function} [generateMask] The function used to generate the masking
       *     key
       */
      constructor(socket, extensions, generateMask) {
        this._extensions = extensions || {};
        if (generateMask) {
          this._generateMask = generateMask;
          this._maskBuffer = Buffer.alloc(4);
        }
        this._socket = socket;
        this._firstFragment = true;
        this._compress = false;
        this._bufferedBytes = 0;
        this._queue = [];
        this._state = DEFAULT;
        this.onerror = NOOP;
        this[kWebSocket] = void 0;
      }
      /**
       * Frames a piece of data according to the HyBi WebSocket protocol.
       *
       * @param {(Buffer|String)} data The data to frame
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @return {(Buffer|String)[]} The framed data
       * @public
       */
      static frame(data, options) {
        let mask;
        let merge = false;
        let offset = 2;
        let skipMasking = false;
        if (options.mask) {
          mask = options.maskBuffer || maskBuffer;
          if (options.generateMask) {
            options.generateMask(mask);
          } else {
            if (randomPoolPointer === RANDOM_POOL_SIZE) {
              if (randomPool === void 0) {
                randomPool = Buffer.alloc(RANDOM_POOL_SIZE);
              }
              randomFillSync(randomPool, 0, RANDOM_POOL_SIZE);
              randomPoolPointer = 0;
            }
            mask[0] = randomPool[randomPoolPointer++];
            mask[1] = randomPool[randomPoolPointer++];
            mask[2] = randomPool[randomPoolPointer++];
            mask[3] = randomPool[randomPoolPointer++];
          }
          skipMasking = (mask[0] | mask[1] | mask[2] | mask[3]) === 0;
          offset = 6;
        }
        let dataLength;
        if (typeof data === "string") {
          if ((!options.mask || skipMasking) && options[kByteLength] !== void 0) {
            dataLength = options[kByteLength];
          } else {
            data = Buffer.from(data);
            dataLength = data.length;
          }
        } else {
          dataLength = data.length;
          merge = options.mask && options.readOnly && !skipMasking;
        }
        let payloadLength = dataLength;
        if (dataLength >= 65536) {
          offset += 8;
          payloadLength = 127;
        } else if (dataLength > 125) {
          offset += 2;
          payloadLength = 126;
        }
        const target = Buffer.allocUnsafe(merge ? dataLength + offset : offset);
        target[0] = options.fin ? options.opcode | 128 : options.opcode;
        if (options.rsv1) target[0] |= 64;
        target[1] = payloadLength;
        if (payloadLength === 126) {
          target.writeUInt16BE(dataLength, 2);
        } else if (payloadLength === 127) {
          target[2] = target[3] = 0;
          target.writeUIntBE(dataLength, 4, 6);
        }
        if (!options.mask) {
          return dataLength ? [target, data] : [target];
        }
        target[1] |= 128;
        target[offset - 4] = mask[0];
        target[offset - 3] = mask[1];
        target[offset - 2] = mask[2];
        target[offset - 1] = mask[3];
        if (!dataLength) return [target];
        if (skipMasking) return [target, data];
        if (merge) {
          applyMask(data, mask, target, offset, dataLength);
          return [target];
        }
        applyMask(data, mask, data, 0, dataLength);
        return [target, data];
      }
      /**
       * Sends a close message to the other peer.
       *
       * @param {Number} [code] The status code component of the body
       * @param {(String|Buffer)} [data] The message component of the body
       * @param {Boolean} [mask=false] Specifies whether or not to mask the message
       * @param {Function} [cb] Callback
       * @public
       */
      close(code, data, mask, cb) {
        let buf;
        if (code === void 0) {
          buf = EMPTY_BUFFER;
        } else if (typeof code !== "number" || !isValidStatusCode(code)) {
          throw new TypeError("First argument must be a valid error code number");
        } else if (data === void 0 || !data.length) {
          buf = Buffer.allocUnsafe(2);
          buf.writeUInt16BE(code, 0);
        } else {
          const length = Buffer.byteLength(data);
          if (length > 123) {
            throw new RangeError("The message must not be greater than 123 bytes");
          }
          buf = Buffer.allocUnsafe(2 + length);
          buf.writeUInt16BE(code, 0);
          if (typeof data === "string") {
            buf.write(data, 2);
          } else if (isUint8Array(data)) {
            buf.set(data, 2);
          } else {
            throw new TypeError("Second argument must be a string or a Uint8Array");
          }
        }
        const options = {
          [kByteLength]: buf.length,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 8,
          readOnly: false,
          rsv1: false
        };
        if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, buf, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(buf, options), cb);
        }
      }
      /**
       * Sends a ping message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      ping(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 9,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a pong message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      pong(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 10,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a data message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Object} options Options object
       * @param {Boolean} [options.binary=false] Specifies whether `data` is binary
       *     or text
       * @param {Boolean} [options.compress=false] Specifies whether or not to
       *     compress `data`
       * @param {Boolean} [options.fin=false] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Function} [cb] Callback
       * @public
       */
      send(data, options, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        let opcode = options.binary ? 2 : 1;
        let rsv1 = options.compress;
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (this._firstFragment) {
          this._firstFragment = false;
          if (rsv1 && perMessageDeflate && perMessageDeflate.params[perMessageDeflate._isServer ? "server_no_context_takeover" : "client_no_context_takeover"]) {
            rsv1 = byteLength >= perMessageDeflate._threshold;
          }
          this._compress = rsv1;
        } else {
          rsv1 = false;
          opcode = 0;
        }
        if (options.fin) this._firstFragment = true;
        const opts = {
          [kByteLength]: byteLength,
          fin: options.fin,
          generateMask: this._generateMask,
          mask: options.mask,
          maskBuffer: this._maskBuffer,
          opcode,
          readOnly,
          rsv1
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, this._compress, opts, cb]);
          } else {
            this.getBlobData(data, this._compress, opts, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, this._compress, opts, cb]);
        } else {
          this.dispatch(data, this._compress, opts, cb);
        }
      }
      /**
       * Gets the contents of a blob as binary data.
       *
       * @param {Blob} blob The blob
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     the data
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      getBlobData(blob, compress, options, cb) {
        this._bufferedBytes += options[kByteLength];
        this._state = GET_BLOB_DATA;
        blob.arrayBuffer().then((arrayBuffer) => {
          if (this._socket.destroyed) {
            const err2 = new Error(
              "The socket was closed while the blob was being read"
            );
            process.nextTick(callCallbacks, this, err2, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          const data = toBuffer(arrayBuffer);
          if (!compress) {
            this._state = DEFAULT;
            this.sendFrame(_Sender.frame(data, options), cb);
            this.dequeue();
          } else {
            this.dispatch(data, compress, options, cb);
          }
        }).catch((err2) => {
          process.nextTick(onError, this, err2, cb);
        });
      }
      /**
       * Dispatches a message.
       *
       * @param {(Buffer|String)} data The message to send
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     `data`
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      dispatch(data, compress, options, cb) {
        if (!compress) {
          this.sendFrame(_Sender.frame(data, options), cb);
          return;
        }
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        this._bufferedBytes += options[kByteLength];
        this._state = DEFLATING;
        perMessageDeflate.compress(data, options.fin, (_, buf) => {
          if (this._socket.destroyed) {
            const err2 = new Error(
              "The socket was closed while data was being compressed"
            );
            callCallbacks(this, err2, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          this._state = DEFAULT;
          options.readOnly = false;
          this.sendFrame(_Sender.frame(buf, options), cb);
          this.dequeue();
        });
      }
      /**
       * Executes queued send operations.
       *
       * @private
       */
      dequeue() {
        while (this._state === DEFAULT && this._queue.length) {
          const params = this._queue.shift();
          this._bufferedBytes -= params[3][kByteLength];
          Reflect.apply(params[0], this, params.slice(1));
        }
      }
      /**
       * Enqueues a send operation.
       *
       * @param {Array} params Send operation parameters.
       * @private
       */
      enqueue(params) {
        this._bufferedBytes += params[3][kByteLength];
        this._queue.push(params);
      }
      /**
       * Sends a frame.
       *
       * @param {(Buffer | String)[]} list The frame to send
       * @param {Function} [cb] Callback
       * @private
       */
      sendFrame(list, cb) {
        if (list.length === 2) {
          this._socket.cork();
          this._socket.write(list[0]);
          this._socket.write(list[1], cb);
          this._socket.uncork();
        } else {
          this._socket.write(list[0], cb);
        }
      }
    };
    module.exports = Sender2;
    function callCallbacks(sender, err2, cb) {
      if (typeof cb === "function") cb(err2);
      for (let i = 0; i < sender._queue.length; i++) {
        const params = sender._queue[i];
        const callback = params[params.length - 1];
        if (typeof callback === "function") callback(err2);
      }
    }
    function onError(sender, err2, cb) {
      callCallbacks(sender, err2, cb);
      sender.onerror(err2);
    }
  }
});

// node_modules/ws/lib/event-target.js
var require_event_target = __commonJS({
  "node_modules/ws/lib/event-target.js"(exports, module) {
    "use strict";
    var { kForOnEventAttribute, kListener } = require_constants();
    var kCode = Symbol("kCode");
    var kData = Symbol("kData");
    var kError = Symbol("kError");
    var kMessage = Symbol("kMessage");
    var kReason = Symbol("kReason");
    var kTarget = Symbol("kTarget");
    var kType = Symbol("kType");
    var kWasClean = Symbol("kWasClean");
    var Event = class {
      /**
       * Create a new `Event`.
       *
       * @param {String} type The name of the event
       * @throws {TypeError} If the `type` argument is not specified
       */
      constructor(type) {
        this[kTarget] = null;
        this[kType] = type;
      }
      /**
       * @type {*}
       */
      get target() {
        return this[kTarget];
      }
      /**
       * @type {String}
       */
      get type() {
        return this[kType];
      }
    };
    Object.defineProperty(Event.prototype, "target", { enumerable: true });
    Object.defineProperty(Event.prototype, "type", { enumerable: true });
    var CloseEvent = class extends Event {
      /**
       * Create a new `CloseEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {Number} [options.code=0] The status code explaining why the
       *     connection was closed
       * @param {String} [options.reason=''] A human-readable string explaining why
       *     the connection was closed
       * @param {Boolean} [options.wasClean=false] Indicates whether or not the
       *     connection was cleanly closed
       */
      constructor(type, options = {}) {
        super(type);
        this[kCode] = options.code === void 0 ? 0 : options.code;
        this[kReason] = options.reason === void 0 ? "" : options.reason;
        this[kWasClean] = options.wasClean === void 0 ? false : options.wasClean;
      }
      /**
       * @type {Number}
       */
      get code() {
        return this[kCode];
      }
      /**
       * @type {String}
       */
      get reason() {
        return this[kReason];
      }
      /**
       * @type {Boolean}
       */
      get wasClean() {
        return this[kWasClean];
      }
    };
    Object.defineProperty(CloseEvent.prototype, "code", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "reason", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "wasClean", { enumerable: true });
    var ErrorEvent = class extends Event {
      /**
       * Create a new `ErrorEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.error=null] The error that generated this event
       * @param {String} [options.message=''] The error message
       */
      constructor(type, options = {}) {
        super(type);
        this[kError] = options.error === void 0 ? null : options.error;
        this[kMessage] = options.message === void 0 ? "" : options.message;
      }
      /**
       * @type {*}
       */
      get error() {
        return this[kError];
      }
      /**
       * @type {String}
       */
      get message() {
        return this[kMessage];
      }
    };
    Object.defineProperty(ErrorEvent.prototype, "error", { enumerable: true });
    Object.defineProperty(ErrorEvent.prototype, "message", { enumerable: true });
    var MessageEvent = class extends Event {
      /**
       * Create a new `MessageEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.data=null] The message content
       */
      constructor(type, options = {}) {
        super(type);
        this[kData] = options.data === void 0 ? null : options.data;
      }
      /**
       * @type {*}
       */
      get data() {
        return this[kData];
      }
    };
    Object.defineProperty(MessageEvent.prototype, "data", { enumerable: true });
    var EventTarget = {
      /**
       * Register an event listener.
       *
       * @param {String} type A string representing the event type to listen for
       * @param {(Function|Object)} handler The listener to add
       * @param {Object} [options] An options object specifies characteristics about
       *     the event listener
       * @param {Boolean} [options.once=false] A `Boolean` indicating that the
       *     listener should be invoked at most once after being added. If `true`,
       *     the listener would be automatically removed when invoked.
       * @public
       */
      addEventListener(type, handler, options = {}) {
        for (const listener of this.listeners(type)) {
          if (!options[kForOnEventAttribute] && listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            return;
          }
        }
        let wrapper;
        if (type === "message") {
          wrapper = function onMessage(data, isBinary) {
            const event = new MessageEvent("message", {
              data: isBinary ? data : data.toString()
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "close") {
          wrapper = function onClose(code, message) {
            const event = new CloseEvent("close", {
              code,
              reason: message.toString(),
              wasClean: this._closeFrameReceived && this._closeFrameSent
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "error") {
          wrapper = function onError(error) {
            const event = new ErrorEvent("error", {
              error,
              message: error.message
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "open") {
          wrapper = function onOpen() {
            const event = new Event("open");
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else {
          return;
        }
        wrapper[kForOnEventAttribute] = !!options[kForOnEventAttribute];
        wrapper[kListener] = handler;
        if (options.once) {
          this.once(type, wrapper);
        } else {
          this.on(type, wrapper);
        }
      },
      /**
       * Remove an event listener.
       *
       * @param {String} type A string representing the event type to remove
       * @param {(Function|Object)} handler The listener to remove
       * @public
       */
      removeEventListener(type, handler) {
        for (const listener of this.listeners(type)) {
          if (listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            this.removeListener(type, listener);
            break;
          }
        }
      }
    };
    module.exports = {
      CloseEvent,
      ErrorEvent,
      Event,
      EventTarget,
      MessageEvent
    };
    function callListener(listener, thisArg, event) {
      if (typeof listener === "object" && listener.handleEvent) {
        listener.handleEvent.call(listener, event);
      } else {
        listener.call(thisArg, event);
      }
    }
  }
});

// node_modules/ws/lib/extension.js
var require_extension = __commonJS({
  "node_modules/ws/lib/extension.js"(exports, module) {
    "use strict";
    var { tokenChars } = require_validation();
    function push(dest, name, elem) {
      if (dest[name] === void 0) dest[name] = [elem];
      else dest[name].push(elem);
    }
    function parse(header) {
      const offers = /* @__PURE__ */ Object.create(null);
      let params = /* @__PURE__ */ Object.create(null);
      let mustUnescape = false;
      let isEscaping = false;
      let inQuotes = false;
      let extensionName;
      let paramName;
      let start = -1;
      let code = -1;
      let end = -1;
      let i = 0;
      for (; i < header.length; i++) {
        code = header.charCodeAt(i);
        if (extensionName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (i !== 0 && (code === 32 || code === 9)) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            const name = header.slice(start, end);
            if (code === 44) {
              push(offers, name, params);
              params = /* @__PURE__ */ Object.create(null);
            } else {
              extensionName = name;
            }
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else if (paramName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (code === 32 || code === 9) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            push(params, header.slice(start, end), true);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            start = end = -1;
          } else if (code === 61 && start !== -1 && end === -1) {
            paramName = header.slice(start, i);
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else {
          if (isEscaping) {
            if (tokenChars[code] !== 1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (start === -1) start = i;
            else if (!mustUnescape) mustUnescape = true;
            isEscaping = false;
          } else if (inQuotes) {
            if (tokenChars[code] === 1) {
              if (start === -1) start = i;
            } else if (code === 34 && start !== -1) {
              inQuotes = false;
              end = i;
            } else if (code === 92) {
              isEscaping = true;
            } else {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
          } else if (code === 34 && header.charCodeAt(i - 1) === 61) {
            inQuotes = true;
          } else if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (start !== -1 && (code === 32 || code === 9)) {
            if (end === -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            let value = header.slice(start, end);
            if (mustUnescape) {
              value = value.replace(/\\/g, "");
              mustUnescape = false;
            }
            push(params, paramName, value);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            paramName = void 0;
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        }
      }
      if (start === -1 || inQuotes || code === 32 || code === 9) {
        throw new SyntaxError("Unexpected end of input");
      }
      if (end === -1) end = i;
      const token = header.slice(start, end);
      if (extensionName === void 0) {
        push(offers, token, params);
      } else {
        if (paramName === void 0) {
          push(params, token, true);
        } else if (mustUnescape) {
          push(params, paramName, token.replace(/\\/g, ""));
        } else {
          push(params, paramName, token);
        }
        push(offers, extensionName, params);
      }
      return offers;
    }
    function format(extensions) {
      return Object.keys(extensions).map((extension2) => {
        let configurations = extensions[extension2];
        if (!Array.isArray(configurations)) configurations = [configurations];
        return configurations.map((params) => {
          return [extension2].concat(
            Object.keys(params).map((k) => {
              let values = params[k];
              if (!Array.isArray(values)) values = [values];
              return values.map((v) => v === true ? k : `${k}=${v}`).join("; ");
            })
          ).join("; ");
        }).join(", ");
      }).join(", ");
    }
    module.exports = { format, parse };
  }
});

// node_modules/ws/lib/websocket.js
var require_websocket = __commonJS({
  "node_modules/ws/lib/websocket.js"(exports, module) {
    "use strict";
    var EventEmitter = __require("events");
    var https = __require("https");
    var http = __require("http");
    var net = __require("net");
    var querystring = __require("querystring");
    var tls = __require("tls");
    var { randomBytes, createHash } = __require("crypto");
    var { Duplex, Readable } = __require("stream");
    var { URL: URL2 } = __require("url");
    var PerMessageDeflate2 = require_permessage_deflate();
    var Receiver2 = require_receiver();
    var Sender2 = require_sender();
    var { isBlob } = require_validation();
    var {
      BINARY_TYPES,
      CLOSE_TIMEOUT,
      EMPTY_BUFFER,
      GUID,
      kForOnEventAttribute,
      kListener,
      kStatusCode,
      kWebSocket,
      NOOP
    } = require_constants();
    var {
      EventTarget: { addEventListener, removeEventListener }
    } = require_event_target();
    var { format, parse } = require_extension();
    var { toBuffer } = require_buffer_util();
    var kAborted = Symbol("kAborted");
    var protocolVersions = [8, 13];
    var readyStates = ["CONNECTING", "OPEN", "CLOSING", "CLOSED"];
    var subprotocolRegex = /^[!#$%&'*+\-.0-9A-Z^_`|a-z~]+$/;
    var WebSocket2 = class _WebSocket extends EventEmitter {
      /**
       * Create a new `WebSocket`.
       *
       * @param {(String|URL)} address The URL to which to connect
       * @param {(String|String[])} [protocols] The subprotocols
       * @param {Object} [options] Connection options
       */
      constructor(address, protocols, options) {
        super();
        this._binaryType = BINARY_TYPES[0];
        this._closeCode = 1006;
        this._closeFrameReceived = false;
        this._closeFrameSent = false;
        this._closeMessage = EMPTY_BUFFER;
        this._closeTimer = null;
        this._errorEmitted = false;
        this._extensions = {};
        this._paused = false;
        this._protocol = "";
        this._readyState = _WebSocket.CONNECTING;
        this._receiver = null;
        this._sender = null;
        this._socket = null;
        if (address !== null) {
          this._bufferedAmount = 0;
          this._isServer = false;
          this._redirects = 0;
          if (protocols === void 0) {
            if (!options || options.protocols === void 0) {
              protocols = [];
            } else if (Array.isArray(options.protocols)) {
              protocols = options.protocols;
            } else {
              protocols = [options.protocols];
            }
          } else if (!Array.isArray(protocols)) {
            if (typeof protocols === "object" && protocols !== null) {
              options = protocols;
              if (options.protocols === void 0) {
                protocols = [];
              } else if (Array.isArray(options.protocols)) {
                protocols = options.protocols;
              } else {
                protocols = [options.protocols];
              }
            } else {
              protocols = [protocols];
            }
          }
          options = initAsClient(this, address, protocols, options);
        } else {
          this._isServer = true;
        }
        if (options.autoPong) {
          this._autoPong = true;
          this._autoPongComplete = () => autoPongComplete(this);
          this._pendingAutoPongs = 0;
          this._maxPendingAutoPongs = options.maxPendingAutoPongs | 0;
        }
        this._closeTimeout = options.closeTimeout;
      }
      /**
       * For historical reasons, the custom "nodebuffer" type is used by the default
       * instead of "blob".
       *
       * @type {String}
       */
      get binaryType() {
        return this._binaryType;
      }
      set binaryType(type) {
        if (!BINARY_TYPES.includes(type)) return;
        this._binaryType = type;
        if (this._receiver) this._receiver._binaryType = type;
      }
      /**
       * @type {Number}
       */
      get bufferedAmount() {
        if (!this._socket) return this._bufferedAmount;
        return this._socket._writableState.length + this._sender._bufferedBytes;
      }
      /**
       * @type {String}
       */
      get extensions() {
        return Object.keys(this._extensions).join();
      }
      /**
       * @type {Boolean}
       */
      get isPaused() {
        return this._paused;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onclose() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onerror() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onopen() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onmessage() {
        return null;
      }
      /**
       * @type {String}
       */
      get protocol() {
        return this._protocol;
      }
      /**
       * @type {Number}
       */
      get readyState() {
        return this._readyState;
      }
      /**
       * @type {String}
       */
      get url() {
        return this._url;
      }
      /**
       * Set up the socket and the internal resources.
       *
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Object} options Options object
       * @param {Boolean} [options.allowSynchronousEvents=false] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message size
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @private
       */
      setSocket(socket, head, options) {
        const receiver = new Receiver2({
          allowSynchronousEvents: options.allowSynchronousEvents,
          binaryType: this.binaryType,
          extensions: this._extensions,
          isServer: this._isServer,
          maxBufferedChunks: options.maxBufferedChunks,
          maxFragments: options.maxFragments,
          maxPayload: options.maxPayload,
          skipUTF8Validation: options.skipUTF8Validation
        });
        const sender = new Sender2(socket, this._extensions, options.generateMask);
        this._receiver = receiver;
        this._sender = sender;
        this._socket = socket;
        receiver[kWebSocket] = this;
        sender[kWebSocket] = this;
        socket[kWebSocket] = this;
        receiver.on("conclude", receiverOnConclude);
        receiver.on("drain", receiverOnDrain);
        receiver.on("error", receiverOnError);
        receiver.on("message", receiverOnMessage);
        receiver.on("ping", receiverOnPing);
        receiver.on("pong", receiverOnPong);
        sender.onerror = senderOnError;
        if (socket.setTimeout) socket.setTimeout(0);
        if (socket.setNoDelay) socket.setNoDelay();
        if (head.length > 0) socket.unshift(head);
        socket.on("close", socketOnClose);
        socket.on("data", socketOnData);
        socket.on("end", socketOnEnd);
        socket.on("error", socketOnError);
        this._readyState = _WebSocket.OPEN;
        this.emit("open");
      }
      /**
       * Emit the `'close'` event.
       *
       * @private
       */
      emitClose() {
        if (!this._socket) {
          this._readyState = _WebSocket.CLOSED;
          this.emit("close", this._closeCode, this._closeMessage);
          return;
        }
        if (this._extensions[PerMessageDeflate2.extensionName]) {
          this._extensions[PerMessageDeflate2.extensionName].cleanup();
        }
        this._receiver.removeAllListeners();
        this._readyState = _WebSocket.CLOSED;
        this.emit("close", this._closeCode, this._closeMessage);
      }
      /**
       * Start a closing handshake.
       *
       *          +----------+   +-----------+   +----------+
       *     - - -|ws.close()|-->|close frame|-->|ws.close()|- - -
       *    |     +----------+   +-----------+   +----------+     |
       *          +----------+   +-----------+         |
       * CLOSING  |ws.close()|<--|close frame|<--+-----+       CLOSING
       *          +----------+   +-----------+   |
       *    |           |                        |   +---+        |
       *                +------------------------+-->|fin| - - - -
       *    |         +---+                      |   +---+
       *     - - - - -|fin|<---------------------+
       *              +---+
       *
       * @param {Number} [code] Status code explaining why the connection is closing
       * @param {(String|Buffer)} [data] The reason why the connection is
       *     closing
       * @public
       */
      close(code, data) {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this.readyState === _WebSocket.CLOSING) {
          if (this._closeFrameSent && (this._closeFrameReceived || this._receiver._writableState.errorEmitted)) {
            this._socket.end();
          }
          return;
        }
        this._sender.close(code, data, !this._isServer, (err2) => {
          if (err2) return;
          this._closeFrameSent = true;
          if (this._closeFrameReceived || this._receiver._writableState.errorEmitted) {
            this._socket.end();
          }
        });
        this._readyState = _WebSocket.CLOSING;
        setCloseTimer(this);
      }
      /**
       * Pause the socket.
       *
       * @public
       */
      pause() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = true;
        this._socket.pause();
      }
      /**
       * Send a ping.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the ping is sent
       * @public
       */
      ping(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.ping(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Send a pong.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the pong is sent
       * @public
       */
      pong(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.pong(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Resume the socket.
       *
       * @public
       */
      resume() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = false;
        if (!this._receiver._writableState.needDrain) this._socket.resume();
      }
      /**
       * Send a data message.
       *
       * @param {*} data The message to send
       * @param {Object} [options] Options object
       * @param {Boolean} [options.binary] Specifies whether `data` is binary or
       *     text
       * @param {Boolean} [options.compress] Specifies whether or not to compress
       *     `data`
       * @param {Boolean} [options.fin=true] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when data is written out
       * @public
       */
      send(data, options, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof options === "function") {
          cb = options;
          options = {};
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        const opts = {
          binary: typeof data !== "string",
          mask: !this._isServer,
          compress: true,
          fin: true,
          ...options
        };
        if (!this._extensions[PerMessageDeflate2.extensionName]) {
          opts.compress = false;
        }
        this._sender.send(data || EMPTY_BUFFER, opts, cb);
      }
      /**
       * Forcibly close the connection.
       *
       * @public
       */
      terminate() {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this._socket) {
          this._readyState = _WebSocket.CLOSING;
          this._socket.destroy();
        }
      }
    };
    Object.defineProperty(WebSocket2, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2.prototype, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2.prototype, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    [
      "binaryType",
      "bufferedAmount",
      "extensions",
      "isPaused",
      "protocol",
      "readyState",
      "url"
    ].forEach((property) => {
      Object.defineProperty(WebSocket2.prototype, property, { enumerable: true });
    });
    ["open", "error", "close", "message"].forEach((method) => {
      Object.defineProperty(WebSocket2.prototype, `on${method}`, {
        enumerable: true,
        get() {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) return listener[kListener];
          }
          return null;
        },
        set(handler) {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) {
              this.removeListener(method, listener);
              break;
            }
          }
          if (typeof handler !== "function") return;
          this.addEventListener(method, handler, {
            [kForOnEventAttribute]: true
          });
        }
      });
    });
    WebSocket2.prototype.addEventListener = addEventListener;
    WebSocket2.prototype.removeEventListener = removeEventListener;
    module.exports = WebSocket2;
    function initAsClient(websocket, address, protocols, options) {
      const opts = {
        allowSynchronousEvents: true,
        autoPong: true,
        closeTimeout: CLOSE_TIMEOUT,
        protocolVersion: protocolVersions[1],
        maxBufferedChunks: 256 * 1024,
        maxFragments: 16 * 1024,
        maxPayload: 100 * 1024 * 1024,
        maxPendingAutoPongs: 60,
        skipUTF8Validation: false,
        perMessageDeflate: true,
        followRedirects: false,
        maxRedirects: 10,
        ...options,
        socketPath: void 0,
        hostname: void 0,
        protocol: void 0,
        protocols: void 0,
        timeout: void 0,
        method: "GET",
        host: void 0,
        path: void 0,
        port: void 0
      };
      if (!protocolVersions.includes(opts.protocolVersion)) {
        throw new RangeError(
          `Unsupported protocol version: ${opts.protocolVersion} (supported versions: ${protocolVersions.join(", ")})`
        );
      }
      let parsedUrl;
      if (address instanceof URL2) {
        parsedUrl = address;
      } else {
        try {
          parsedUrl = new URL2(address);
        } catch {
          throw new SyntaxError(`Invalid URL: ${address}`);
        }
      }
      if (parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:") {
        parsedUrl = new URL2(parsedUrl);
        parsedUrl.protocol = parsedUrl.protocol === "http:" ? "ws:" : "wss:";
      }
      websocket._url = parsedUrl.href;
      const isSecure = parsedUrl.protocol === "wss:";
      const isIpcUrl = parsedUrl.protocol === "ws+unix:";
      let invalidUrlMessage;
      if (parsedUrl.protocol !== "ws:" && !isSecure && !isIpcUrl) {
        invalidUrlMessage = `The URL's protocol must be one of "ws:", "wss:", "http:", "https:", or "ws+unix:"`;
      } else if (isIpcUrl && !parsedUrl.pathname) {
        invalidUrlMessage = "The URL's pathname is empty";
      } else if (parsedUrl.hash) {
        invalidUrlMessage = "The URL contains a fragment identifier";
      }
      if (invalidUrlMessage) {
        const err2 = new SyntaxError(invalidUrlMessage);
        if (websocket._redirects === 0) {
          throw err2;
        } else {
          emitErrorAndClose(websocket, err2);
          return;
        }
      }
      const defaultPort = isSecure ? 443 : 80;
      const key = randomBytes(16).toString("base64");
      const request = isSecure ? https.request : http.request;
      const protocolSet = /* @__PURE__ */ new Set();
      let perMessageDeflate;
      opts.createConnection = opts.createConnection || (isSecure ? tlsConnect : netConnect);
      opts.defaultPort = opts.defaultPort || defaultPort;
      opts.port = parsedUrl.port || defaultPort;
      opts.host = parsedUrl.hostname.startsWith("[") ? parsedUrl.hostname.slice(1, -1) : parsedUrl.hostname;
      opts.headers = {
        ...opts.headers,
        "Sec-WebSocket-Version": opts.protocolVersion,
        "Sec-WebSocket-Key": key,
        Connection: "Upgrade",
        Upgrade: "websocket"
      };
      opts.path = parsedUrl.pathname + parsedUrl.search;
      opts.timeout = opts.handshakeTimeout;
      if (opts.perMessageDeflate) {
        perMessageDeflate = new PerMessageDeflate2({
          ...opts.perMessageDeflate,
          isServer: false,
          maxPayload: opts.maxPayload
        });
        opts.headers["Sec-WebSocket-Extensions"] = format({
          [PerMessageDeflate2.extensionName]: perMessageDeflate.offer()
        });
      }
      if (protocols.length) {
        for (const protocol of protocols) {
          if (typeof protocol !== "string" || !subprotocolRegex.test(protocol) || protocolSet.has(protocol)) {
            throw new SyntaxError(
              "An invalid or duplicated subprotocol was specified"
            );
          }
          protocolSet.add(protocol);
        }
        opts.headers["Sec-WebSocket-Protocol"] = protocols.join(",");
      }
      if (opts.origin) {
        if (opts.protocolVersion < 13) {
          opts.headers["Sec-WebSocket-Origin"] = opts.origin;
        } else {
          opts.headers.Origin = opts.origin;
        }
      }
      if (parsedUrl.username || parsedUrl.password) {
        const username = querystring.unescape(parsedUrl.username);
        const password = querystring.unescape(parsedUrl.password);
        opts.auth = `${username}:${password}`;
      }
      if (isIpcUrl) {
        const i = opts.path.indexOf(":");
        if (i === -1) {
          opts.socketPath = opts.path;
          opts.path = "";
        } else {
          opts.socketPath = opts.path.slice(0, i);
          opts.path = opts.path.slice(i + 1);
        }
      }
      let req;
      if (opts.followRedirects) {
        if (websocket._redirects === 0) {
          websocket._originalIpc = isIpcUrl;
          websocket._originalSecure = isSecure;
          websocket._originalHostOrSocketPath = isIpcUrl ? opts.socketPath : parsedUrl.host;
          const headers = options && options.headers;
          options = { ...options, headers: {} };
          if (headers) {
            for (const [key2, value] of Object.entries(headers)) {
              options.headers[key2.toLowerCase()] = value;
            }
          }
        } else if (websocket.listenerCount("redirect") === 0) {
          const isSameHost = isIpcUrl ? websocket._originalIpc ? opts.socketPath === websocket._originalHostOrSocketPath : false : websocket._originalIpc ? false : parsedUrl.host === websocket._originalHostOrSocketPath;
          if (!isSameHost || websocket._originalSecure && !isSecure) {
            delete opts.headers.authorization;
            delete opts.headers.cookie;
            if (!isSameHost) delete opts.headers.host;
            opts.auth = void 0;
          }
        }
        if (opts.auth && !options.headers.authorization) {
          options.headers.authorization = "Basic " + Buffer.from(opts.auth).toString("base64");
        }
        try {
          req = websocket._req = request(opts);
        } catch (err2) {
          if (websocket._redirects === 0) throw err2;
          emitErrorAndClose(websocket, err2);
          return;
        }
        if (websocket._redirects) {
          websocket.emit("redirect", websocket.url, req);
        }
      } else {
        req = websocket._req = request(opts);
      }
      if (opts.timeout) {
        req.on("timeout", () => {
          abortHandshake(websocket, req, "Opening handshake has timed out");
        });
      }
      req.on("error", (err2) => {
        if (req === null || req[kAborted]) return;
        req = websocket._req = null;
        emitErrorAndClose(websocket, err2);
      });
      req.on("response", (res) => {
        const location = res.headers.location;
        const statusCode = res.statusCode;
        if (location && opts.followRedirects && statusCode >= 300 && statusCode < 400) {
          if (++websocket._redirects > opts.maxRedirects) {
            abortHandshake(websocket, req, "Maximum redirects exceeded");
            return;
          }
          req.abort();
          let addr;
          try {
            addr = new URL2(location, address);
          } catch (e) {
            const err2 = new SyntaxError(`Invalid URL: ${location}`);
            emitErrorAndClose(websocket, err2);
            return;
          }
          initAsClient(websocket, addr, protocols, options);
        } else if (!websocket.emit("unexpected-response", req, res)) {
          abortHandshake(
            websocket,
            req,
            `Unexpected server response: ${res.statusCode}`
          );
        }
      });
      req.on("upgrade", (res, socket, head) => {
        websocket.emit("upgrade", res);
        if (websocket.readyState !== WebSocket2.CONNECTING) return;
        req = websocket._req = null;
        const upgrade = res.headers.upgrade;
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          abortHandshake(websocket, socket, "Invalid Upgrade header");
          return;
        }
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        if (res.headers["sec-websocket-accept"] !== digest) {
          abortHandshake(websocket, socket, "Invalid Sec-WebSocket-Accept header");
          return;
        }
        const serverProt = res.headers["sec-websocket-protocol"];
        let protError;
        if (serverProt !== void 0) {
          if (!protocolSet.size) {
            protError = "Server sent a subprotocol but none was requested";
          } else if (!protocolSet.has(serverProt)) {
            protError = "Server sent an invalid subprotocol";
          }
        } else if (protocolSet.size) {
          protError = "Server sent no subprotocol";
        }
        if (protError) {
          abortHandshake(websocket, socket, protError);
          return;
        }
        if (serverProt) websocket._protocol = serverProt;
        const secWebSocketExtensions = res.headers["sec-websocket-extensions"];
        if (secWebSocketExtensions !== void 0) {
          if (!perMessageDeflate) {
            const message = "Server sent a Sec-WebSocket-Extensions header but no extension was requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          let extensions;
          try {
            extensions = parse(secWebSocketExtensions);
          } catch (err2) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          const extensionNames = Object.keys(extensions);
          if (extensionNames.length !== 1 || extensionNames[0] !== PerMessageDeflate2.extensionName) {
            const message = "Server indicated an extension that was not requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          try {
            perMessageDeflate.accept(extensions[PerMessageDeflate2.extensionName]);
          } catch (err2) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          websocket._extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
        }
        websocket.setSocket(socket, head, {
          allowSynchronousEvents: opts.allowSynchronousEvents,
          generateMask: opts.generateMask,
          maxBufferedChunks: opts.maxBufferedChunks,
          maxFragments: opts.maxFragments,
          maxPayload: opts.maxPayload,
          skipUTF8Validation: opts.skipUTF8Validation
        });
      });
      if (opts.finishRequest) {
        opts.finishRequest(req, websocket);
      } else {
        req.end();
      }
      return opts;
    }
    function emitErrorAndClose(websocket, err2) {
      websocket._readyState = WebSocket2.CLOSING;
      websocket._errorEmitted = true;
      websocket.emit("error", err2);
      websocket.emitClose();
    }
    function netConnect(options) {
      options.path = options.socketPath;
      return net.connect(options);
    }
    function tlsConnect(options) {
      options.path = void 0;
      if (!options.servername && options.servername !== "") {
        options.servername = net.isIP(options.host) ? "" : options.host;
      }
      return tls.connect(options);
    }
    function abortHandshake(websocket, stream, message) {
      websocket._readyState = WebSocket2.CLOSING;
      const err2 = new Error(message);
      Error.captureStackTrace(err2, abortHandshake);
      if (stream.setHeader) {
        stream[kAborted] = true;
        stream.abort();
        if (stream.socket && !stream.socket.destroyed) {
          stream.socket.destroy();
        }
        process.nextTick(emitErrorAndClose, websocket, err2);
      } else {
        stream.destroy(err2);
        stream.once("error", websocket.emit.bind(websocket, "error"));
        stream.once("close", websocket.emitClose.bind(websocket));
      }
    }
    function sendAfterClose(websocket, data, cb) {
      if (data) {
        const length = isBlob(data) ? data.size : toBuffer(data).length;
        if (websocket._socket) websocket._sender._bufferedBytes += length;
        else websocket._bufferedAmount += length;
      }
      if (cb) {
        const err2 = new Error(
          `WebSocket is not open: readyState ${websocket.readyState} (${readyStates[websocket.readyState]})`
        );
        process.nextTick(cb, err2);
      }
    }
    function receiverOnConclude(code, reason) {
      const websocket = this[kWebSocket];
      websocket._closeFrameReceived = true;
      websocket._closeCode = code;
      if (reason.length === 0) {
        websocket._closeMessage = EMPTY_BUFFER;
      } else {
        websocket._closeMessage = Buffer.allocUnsafeSlow(reason.length);
        websocket._closeMessage.set(reason);
      }
      if (websocket._socket[kWebSocket] === void 0) return;
      websocket._socket.removeListener("data", socketOnData);
      process.nextTick(resume, websocket._socket);
      if (code === 1005) websocket.close();
      else websocket.close(code, reason);
    }
    function receiverOnDrain() {
      const websocket = this[kWebSocket];
      if (!websocket.isPaused) websocket._socket.resume();
    }
    function receiverOnError(err2) {
      const websocket = this[kWebSocket];
      if (websocket._socket[kWebSocket] !== void 0) {
        websocket._socket.removeListener("data", socketOnData);
        process.nextTick(resume, websocket._socket);
        websocket.close(err2[kStatusCode]);
      }
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err2);
      }
    }
    function receiverOnFinish() {
      this[kWebSocket].emitClose();
    }
    function receiverOnMessage(data, isBinary) {
      this[kWebSocket].emit("message", data, isBinary);
    }
    function receiverOnPing(data) {
      const websocket = this[kWebSocket];
      if (websocket._autoPong && websocket.readyState === WebSocket2.OPEN) {
        if (websocket._maxPendingAutoPongs > 0 && websocket._pendingAutoPongs >= websocket._maxPendingAutoPongs) {
          websocket.terminate();
        } else {
          websocket._pendingAutoPongs++;
          websocket.pong(data, !this._isServer, websocket._autoPongComplete);
        }
      }
      websocket.emit("ping", data);
    }
    function autoPongComplete(websocket) {
      websocket._pendingAutoPongs--;
    }
    function receiverOnPong(data) {
      this[kWebSocket].emit("pong", data);
    }
    function resume(stream) {
      stream.resume();
    }
    function senderOnError(err2) {
      const websocket = this[kWebSocket];
      if (websocket.readyState === WebSocket2.CLOSED) return;
      if (websocket.readyState === WebSocket2.OPEN) {
        websocket._readyState = WebSocket2.CLOSING;
        setCloseTimer(websocket);
      }
      this._socket.end();
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err2);
      }
    }
    function setCloseTimer(websocket) {
      websocket._closeTimer = setTimeout(
        websocket._socket.destroy.bind(websocket._socket),
        websocket._closeTimeout
      );
    }
    function socketOnClose() {
      const websocket = this[kWebSocket];
      this.removeListener("close", socketOnClose);
      this.removeListener("data", socketOnData);
      this.removeListener("end", socketOnEnd);
      websocket._readyState = WebSocket2.CLOSING;
      if (!this._readableState.endEmitted && !websocket._closeFrameReceived && !websocket._receiver._writableState.errorEmitted && this._readableState.length !== 0) {
        const chunk = this.read(this._readableState.length);
        websocket._receiver.write(chunk);
      }
      websocket._receiver.end();
      this[kWebSocket] = void 0;
      clearTimeout(websocket._closeTimer);
      if (websocket._receiver._writableState.finished || websocket._receiver._writableState.errorEmitted) {
        websocket.emitClose();
      } else {
        websocket._receiver.on("error", receiverOnFinish);
        websocket._receiver.on("finish", receiverOnFinish);
      }
    }
    function socketOnData(chunk) {
      if (!this[kWebSocket]._receiver.write(chunk)) {
        this.pause();
      }
    }
    function socketOnEnd() {
      const websocket = this[kWebSocket];
      websocket._readyState = WebSocket2.CLOSING;
      websocket._receiver.end();
      this.end();
    }
    function socketOnError() {
      const websocket = this[kWebSocket];
      this.removeListener("error", socketOnError);
      this.on("error", NOOP);
      if (websocket) {
        websocket._readyState = WebSocket2.CLOSING;
        this.destroy();
      }
    }
  }
});

// node_modules/ws/lib/stream.js
var require_stream = __commonJS({
  "node_modules/ws/lib/stream.js"(exports, module) {
    "use strict";
    var WebSocket2 = require_websocket();
    var { Duplex } = __require("stream");
    function emitClose(stream) {
      stream.emit("close");
    }
    function duplexOnEnd() {
      if (!this.destroyed && this._writableState.finished) {
        this.destroy();
      }
    }
    function duplexOnError(err2) {
      this.removeListener("error", duplexOnError);
      this.destroy();
      if (this.listenerCount("error") === 0) {
        this.emit("error", err2);
      }
    }
    function createWebSocketStream2(ws, options) {
      let terminateOnDestroy = true;
      const duplex = new Duplex({
        ...options,
        autoDestroy: false,
        emitClose: false,
        objectMode: false,
        writableObjectMode: false
      });
      ws.on("message", function message(msg, isBinary) {
        const data = !isBinary && duplex._readableState.objectMode ? msg.toString() : msg;
        if (!duplex.push(data)) ws.pause();
      });
      ws.once("error", function error(err2) {
        if (duplex.destroyed) return;
        terminateOnDestroy = false;
        duplex.destroy(err2);
      });
      ws.once("close", function close() {
        if (duplex.destroyed) return;
        duplex.push(null);
      });
      duplex._destroy = function(err2, callback) {
        if (ws.readyState === ws.CLOSED) {
          callback(err2);
          process.nextTick(emitClose, duplex);
          return;
        }
        let called = false;
        ws.once("error", function error(err3) {
          called = true;
          callback(err3);
        });
        ws.once("close", function close() {
          if (!called) callback(err2);
          process.nextTick(emitClose, duplex);
        });
        if (terminateOnDestroy) ws.terminate();
      };
      duplex._final = function(callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._final(callback);
          });
          return;
        }
        if (ws._socket === null) return;
        if (ws._socket._writableState.finished) {
          callback();
          if (duplex._readableState.endEmitted) duplex.destroy();
        } else {
          ws._socket.once("finish", function finish() {
            callback();
          });
          ws.close();
        }
      };
      duplex._read = function() {
        if (ws.isPaused) ws.resume();
      };
      duplex._write = function(chunk, encoding, callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._write(chunk, encoding, callback);
          });
          return;
        }
        ws.send(chunk, callback);
      };
      duplex.on("end", duplexOnEnd);
      duplex.on("error", duplexOnError);
      return duplex;
    }
    module.exports = createWebSocketStream2;
  }
});

// node_modules/ws/lib/subprotocol.js
var require_subprotocol = __commonJS({
  "node_modules/ws/lib/subprotocol.js"(exports, module) {
    "use strict";
    var { tokenChars } = require_validation();
    function parse(header) {
      const protocols = /* @__PURE__ */ new Set();
      let start = -1;
      let end = -1;
      let i = 0;
      for (i; i < header.length; i++) {
        const code = header.charCodeAt(i);
        if (end === -1 && tokenChars[code] === 1) {
          if (start === -1) start = i;
        } else if (i !== 0 && (code === 32 || code === 9)) {
          if (end === -1 && start !== -1) end = i;
        } else if (code === 44) {
          if (start === -1) {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
          if (end === -1) end = i;
          const protocol2 = header.slice(start, end);
          if (protocols.has(protocol2)) {
            throw new SyntaxError(`The "${protocol2}" subprotocol is duplicated`);
          }
          protocols.add(protocol2);
          start = end = -1;
        } else {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }
      }
      if (start === -1 || end !== -1) {
        throw new SyntaxError("Unexpected end of input");
      }
      const protocol = header.slice(start, i);
      if (protocols.has(protocol)) {
        throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
      }
      protocols.add(protocol);
      return protocols;
    }
    module.exports = { parse };
  }
});

// node_modules/ws/lib/websocket-server.js
var require_websocket_server = __commonJS({
  "node_modules/ws/lib/websocket-server.js"(exports, module) {
    "use strict";
    var EventEmitter = __require("events");
    var http = __require("http");
    var { Duplex } = __require("stream");
    var { createHash } = __require("crypto");
    var extension2 = require_extension();
    var PerMessageDeflate2 = require_permessage_deflate();
    var subprotocol2 = require_subprotocol();
    var WebSocket2 = require_websocket();
    var { CLOSE_TIMEOUT, GUID, kWebSocket } = require_constants();
    var keyRegex = /^[+/0-9A-Za-z]{22}==$/;
    var RUNNING = 0;
    var CLOSING = 1;
    var CLOSED = 2;
    var WebSocketServer2 = class extends EventEmitter {
      /**
       * Create a `WebSocketServer` instance.
       *
       * @param {Object} options Configuration options
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Boolean} [options.autoPong=true] Specifies whether or not to
       *     automatically send a pong in response to a ping
       * @param {Number} [options.backlog=511] The maximum length of the queue of
       *     pending connections
       * @param {Boolean} [options.clientTracking=true] Specifies whether or not to
       *     track clients
       * @param {Number} [options.closeTimeout=30000] Duration in milliseconds to
       *     wait for the closing handshake to finish after `websocket.close()` is
       *     called
       * @param {Function} [options.handleProtocols] A hook to handle protocols
       * @param {String} [options.host] The hostname where to bind the server
       * @param {Number} [options.maxBufferedChunks=262144] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=16384] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=104857600] The maximum allowed message
       *     size
       * @param {Number} [options.maxPendingAutoPongs=60] The maximum number of
       *     pending automatic pongs
       * @param {Boolean} [options.noServer=false] Enable no server mode
       * @param {String} [options.path] Accept only connections matching this path
       * @param {(Boolean|Object)} [options.perMessageDeflate=false] Enable/disable
       *     permessage-deflate
       * @param {Number} [options.port] The port where to bind the server
       * @param {(http.Server|https.Server)} [options.server] A pre-created HTTP/S
       *     server to use
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @param {Function} [options.verifyClient] A hook to reject connections
       * @param {Function} [options.WebSocket=WebSocket] Specifies the `WebSocket`
       *     class to use. It must be the `WebSocket` class or class that extends it
       * @param {Function} [callback] A listener for the `listening` event
       */
      constructor(options, callback) {
        super();
        options = {
          allowSynchronousEvents: true,
          autoPong: true,
          maxBufferedChunks: 256 * 1024,
          maxFragments: 16 * 1024,
          maxPayload: 100 * 1024 * 1024,
          maxPendingAutoPongs: 60,
          skipUTF8Validation: false,
          perMessageDeflate: false,
          handleProtocols: null,
          clientTracking: true,
          closeTimeout: CLOSE_TIMEOUT,
          verifyClient: null,
          noServer: false,
          backlog: null,
          // use default (511 as implemented in net.js)
          server: null,
          host: null,
          path: null,
          port: null,
          WebSocket: WebSocket2,
          ...options
        };
        if (options.port == null && !options.server && !options.noServer || options.port != null && (options.server || options.noServer) || options.server && options.noServer) {
          throw new TypeError(
            'One and only one of the "port", "server", or "noServer" options must be specified'
          );
        }
        if (options.port != null) {
          this._server = http.createServer((req, res) => {
            const body = http.STATUS_CODES[426];
            res.writeHead(426, {
              "Content-Length": body.length,
              "Content-Type": "text/plain"
            });
            res.end(body);
          });
          this._server.listen(
            options.port,
            options.host,
            options.backlog,
            callback
          );
        } else if (options.server) {
          this._server = options.server;
        }
        if (this._server) {
          const emitConnection = this.emit.bind(this, "connection");
          this._removeListeners = addListeners(this._server, {
            listening: this.emit.bind(this, "listening"),
            error: this.emit.bind(this, "error"),
            upgrade: (req, socket, head) => {
              this.handleUpgrade(req, socket, head, emitConnection);
            }
          });
        }
        if (options.perMessageDeflate === true) options.perMessageDeflate = {};
        if (options.clientTracking) {
          this.clients = /* @__PURE__ */ new Set();
          this._shouldEmitClose = false;
        }
        this.options = options;
        this._state = RUNNING;
      }
      /**
       * Returns the bound address, the address family name, and port of the server
       * as reported by the operating system if listening on an IP socket.
       * If the server is listening on a pipe or UNIX domain socket, the name is
       * returned as a string.
       *
       * @return {(Object|String|null)} The address of the server
       * @public
       */
      address() {
        if (this.options.noServer) {
          throw new Error('The server is operating in "noServer" mode');
        }
        if (!this._server) return null;
        return this._server.address();
      }
      /**
       * Stop the server from accepting new connections and emit the `'close'` event
       * when all existing connections are closed.
       *
       * @param {Function} [cb] A one-time listener for the `'close'` event
       * @public
       */
      close(cb) {
        if (this._state === CLOSED) {
          if (cb) {
            this.once("close", () => {
              cb(new Error("The server is not running"));
            });
          }
          process.nextTick(emitClose, this);
          return;
        }
        if (cb) this.once("close", cb);
        if (this._state === CLOSING) return;
        this._state = CLOSING;
        if (this.options.noServer || this.options.server) {
          if (this._server) {
            this._removeListeners();
            this._removeListeners = this._server = null;
          }
          if (this.clients) {
            if (!this.clients.size) {
              process.nextTick(emitClose, this);
            } else {
              this._shouldEmitClose = true;
            }
          } else {
            process.nextTick(emitClose, this);
          }
        } else {
          const server = this._server;
          this._removeListeners();
          this._removeListeners = this._server = null;
          server.close(() => {
            emitClose(this);
          });
        }
      }
      /**
       * See if a given request should be handled by this server instance.
       *
       * @param {http.IncomingMessage} req Request object to inspect
       * @return {Boolean} `true` if the request is valid, else `false`
       * @public
       */
      shouldHandle(req) {
        if (this.options.path) {
          const index = req.url.indexOf("?");
          const pathname = index !== -1 ? req.url.slice(0, index) : req.url;
          if (pathname !== this.options.path) return false;
        }
        return true;
      }
      /**
       * Handle a HTTP Upgrade request.
       *
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @public
       */
      handleUpgrade(req, socket, head, cb) {
        socket.on("error", socketOnError);
        const key = req.headers["sec-websocket-key"];
        const upgrade = req.headers.upgrade;
        const version = req.headers["sec-websocket-version"];
        if (req.method !== "GET") {
          const message = "Invalid HTTP method";
          abortHandshakeOrEmitwsClientError(this, req, socket, 405, message);
          return;
        }
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          const message = "Invalid Upgrade header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (key === void 0 || !keyRegex.test(key)) {
          const message = "Missing or invalid Sec-WebSocket-Key header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (version !== "13" && version !== "8") {
          const message = "Missing or invalid Sec-WebSocket-Version header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message, {
            "Sec-WebSocket-Version": "13, 8"
          });
          return;
        }
        if (!this.shouldHandle(req)) {
          abortHandshake(socket, 400);
          return;
        }
        const secWebSocketProtocol = req.headers["sec-websocket-protocol"];
        let protocols = /* @__PURE__ */ new Set();
        if (secWebSocketProtocol !== void 0) {
          try {
            protocols = subprotocol2.parse(secWebSocketProtocol);
          } catch (err2) {
            const message = "Invalid Sec-WebSocket-Protocol header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        const secWebSocketExtensions = req.headers["sec-websocket-extensions"];
        const extensions = {};
        if (this.options.perMessageDeflate && secWebSocketExtensions !== void 0) {
          const perMessageDeflate = new PerMessageDeflate2({
            ...this.options.perMessageDeflate,
            isServer: true,
            maxPayload: this.options.maxPayload
          });
          try {
            const offers = extension2.parse(secWebSocketExtensions);
            if (offers[PerMessageDeflate2.extensionName]) {
              perMessageDeflate.accept(offers[PerMessageDeflate2.extensionName]);
              extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
            }
          } catch (err2) {
            const message = "Invalid or unacceptable Sec-WebSocket-Extensions header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        if (this.options.verifyClient) {
          const info = {
            origin: req.headers[`${version === "8" ? "sec-websocket-origin" : "origin"}`],
            secure: !!(req.socket.authorized || req.socket.encrypted),
            req
          };
          if (this.options.verifyClient.length === 2) {
            this.options.verifyClient(info, (verified, code, message, headers) => {
              if (!verified) {
                return abortHandshake(socket, code || 401, message, headers);
              }
              this.completeUpgrade(
                extensions,
                key,
                protocols,
                req,
                socket,
                head,
                cb
              );
            });
            return;
          }
          if (!this.options.verifyClient(info)) return abortHandshake(socket, 401);
        }
        this.completeUpgrade(extensions, key, protocols, req, socket, head, cb);
      }
      /**
       * Upgrade the connection to WebSocket.
       *
       * @param {Object} extensions The accepted extensions
       * @param {String} key The value of the `Sec-WebSocket-Key` header
       * @param {Set} protocols The subprotocols
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @throws {Error} If called more than once with the same socket
       * @private
       */
      completeUpgrade(extensions, key, protocols, req, socket, head, cb) {
        if (!socket.readable || !socket.writable) return socket.destroy();
        if (socket[kWebSocket]) {
          throw new Error(
            "server.handleUpgrade() was called more than once with the same socket, possibly due to a misconfiguration"
          );
        }
        if (this._state > RUNNING) return abortHandshake(socket, 503);
        const digest = createHash("sha1").update(key + GUID).digest("base64");
        const headers = [
          "HTTP/1.1 101 Switching Protocols",
          "Upgrade: websocket",
          "Connection: Upgrade",
          `Sec-WebSocket-Accept: ${digest}`
        ];
        const ws = new this.options.WebSocket(null, void 0, this.options);
        if (protocols.size) {
          const protocol = this.options.handleProtocols ? this.options.handleProtocols(protocols, req) : protocols.values().next().value;
          if (protocol) {
            headers.push(`Sec-WebSocket-Protocol: ${protocol}`);
            ws._protocol = protocol;
          }
        }
        if (extensions[PerMessageDeflate2.extensionName]) {
          const params = extensions[PerMessageDeflate2.extensionName].params;
          const value = extension2.format({
            [PerMessageDeflate2.extensionName]: [params]
          });
          headers.push(`Sec-WebSocket-Extensions: ${value}`);
          ws._extensions = extensions;
        }
        this.emit("headers", headers, req);
        socket.write(headers.concat("\r\n").join("\r\n"));
        socket.removeListener("error", socketOnError);
        ws.setSocket(socket, head, {
          allowSynchronousEvents: this.options.allowSynchronousEvents,
          maxBufferedChunks: this.options.maxBufferedChunks,
          maxFragments: this.options.maxFragments,
          maxPayload: this.options.maxPayload,
          skipUTF8Validation: this.options.skipUTF8Validation
        });
        if (this.clients) {
          this.clients.add(ws);
          ws.on("close", () => {
            this.clients.delete(ws);
            if (this._shouldEmitClose && !this.clients.size) {
              process.nextTick(emitClose, this);
            }
          });
        }
        cb(ws, req);
      }
    };
    module.exports = WebSocketServer2;
    function addListeners(server, map) {
      for (const event of Object.keys(map)) server.on(event, map[event]);
      return function removeListeners() {
        for (const event of Object.keys(map)) {
          server.removeListener(event, map[event]);
        }
      };
    }
    function emitClose(server) {
      server._state = CLOSED;
      server.emit("close");
    }
    function socketOnError() {
      this.destroy();
    }
    function abortHandshake(socket, code, message, headers) {
      message = message || http.STATUS_CODES[code];
      headers = {
        Connection: "close",
        "Content-Type": "text/html",
        "Content-Length": Buffer.byteLength(message),
        ...headers
      };
      socket.once("finish", socket.destroy);
      socket.end(
        `HTTP/1.1 ${code} ${http.STATUS_CODES[code]}\r
` + Object.keys(headers).map((h) => `${h}: ${headers[h]}`).join("\r\n") + "\r\n\r\n" + message
      );
    }
    function abortHandshakeOrEmitwsClientError(server, req, socket, code, message, headers) {
      if (server.listenerCount("wsClientError")) {
        const err2 = new Error(message);
        Error.captureStackTrace(err2, abortHandshakeOrEmitwsClientError);
        server.emit("wsClientError", err2, socket, req);
      } else {
        abortHandshake(socket, code, message, headers);
      }
    }
  }
});

// src/app/native-host-main.ts
import { homedir as homedir2 } from "node:os";

// src/core/config-parser.ts
import { join } from "node:path";

// src/domain/result.ts
function ok(value) {
  return { ok: true, value };
}
function err(error) {
  return { ok: false, error };
}
function assertNever(value) {
  throw new Error(`Unhandled case: ${String(value)}`);
}

// src/domain/values.ts
import { resolve } from "node:path";
var INSPECT_CUSTOM = Symbol.for("nodejs.util.inspect.custom");
var LISTING_UID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{1,127}$/;
var ListingUid = class _ListingUid {
  #value;
  constructor(value) {
    this.#value = value;
  }
  static parse(raw) {
    const trimmed = raw.trim();
    const urlMatch = /^https?:\/\/(?:www\.)?fab\.com\/listings\/([A-Za-z0-9_-]+)/i.exec(trimmed);
    const candidate = urlMatch?.[1] ?? trimmed;
    if (!LISTING_UID_PATTERN.test(candidate)) {
      return err({ kind: "invalid_listing_uid", input: raw });
    }
    return ok(new _ListingUid(candidate));
  }
  toString() {
    return this.#value;
  }
  toJSON() {
    return this.#value;
  }
};
var SafeDirPath = class _SafeDirPath {
  #resolved;
  constructor(resolved) {
    this.#resolved = resolved;
  }
  static parse(raw) {
    const trimmed = raw.trim();
    if (trimmed.length === 0 || trimmed.includes("\0")) {
      return err({ kind: "invalid_dir_path", input: raw });
    }
    return ok(new _SafeDirPath(resolve(trimmed)));
  }
  toString() {
    return this.#resolved;
  }
};
var SecretCsrfToken = class _SecretCsrfToken {
  #value;
  constructor(value) {
    this.#value = value;
  }
  static parse(raw) {
    const trimmed = raw.trim();
    if (trimmed.length === 0 || /[\r\n\0]/.test(trimmed)) {
      return err({ kind: "invalid_csrf_token" });
    }
    return ok(new _SecretCsrfToken(trimmed));
  }
  toHeaderValue() {
    return this.#value;
  }
  toString() {
    return "[REDACTED]";
  }
  toJSON() {
    return "[REDACTED]";
  }
  [INSPECT_CUSTOM]() {
    return "SecretCsrfToken([REDACTED])";
  }
};
var SignedDownloadUrl = class _SignedDownloadUrl {
  #url;
  constructor(url) {
    this.#url = url;
  }
  static parse(raw) {
    try {
      const parsed = new URL(raw.trim());
      if (parsed.protocol !== "https:") {
        return err({ kind: "invalid_download_url" });
      }
      return ok(new _SignedDownloadUrl(parsed));
    } catch {
      return err({ kind: "invalid_download_url" });
    }
  }
  host() {
    return this.#url.host;
  }
  pathname() {
    return this.#url.pathname;
  }
  toRequestUrl() {
    return this.#url.toString();
  }
  toString() {
    return `[REDACTED_URL host=${this.#url.host}]`;
  }
  toJSON() {
    return `[REDACTED_URL host=${this.#url.host}]`;
  }
  [INSPECT_CUSTOM]() {
    return `SignedDownloadUrl([REDACTED_URL host=${this.#url.host}])`;
  }
};

// src/core/config-parser.ts
var DEFAULT_REQUEST_INTERVAL_MS = 600;
var DEFAULT_LOGIN_TIMEOUT_MS = 3e5;
var DEFAULT_REQUEST_TIMEOUT_MS = 3e4;
function defaultDataDir(platform, homeDir, env) {
  if (platform === "win32") {
    const base2 = env.LOCALAPPDATA && env.LOCALAPPDATA.trim().length > 0 ? env.LOCALAPPDATA : join(homeDir, "AppData", "Local");
    return join(base2, "fab-megascans-mcp");
  }
  if (platform === "darwin") {
    return join(homeDir, "Library", "Application Support", "fab-megascans-mcp");
  }
  const base = env.XDG_DATA_HOME && env.XDG_DATA_HOME.trim().length > 0 ? env.XDG_DATA_HOME : join(homeDir, ".local", "share");
  return join(base, "fab-megascans-mcp");
}
function parseNumberEnv(key, raw, fallback, min, max) {
  if (raw === void 0 || raw.trim() === "") return ok(fallback);
  if (!/^\d+$/.test(raw.trim())) {
    return err({ kind: "invalid_number", key, value: raw, min, max });
  }
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    return err({ kind: "invalid_number", key, value: raw, min, max });
  }
  return ok(parsed);
}
function parseBooleanEnv(key, raw, fallback) {
  if (raw === void 0 || raw.trim() === "") return ok(fallback);
  const normalized = raw.trim().toLowerCase();
  if (normalized === "1" || normalized === "true" || normalized === "yes") return ok(true);
  if (normalized === "0" || normalized === "false" || normalized === "no") return ok(false);
  return err({ kind: "invalid_boolean", key, value: raw });
}
function parseConfig(env, platform, homeDir) {
  const rawDataDir = env.FAB_DATA_DIR && env.FAB_DATA_DIR.trim().length > 0 ? env.FAB_DATA_DIR : defaultDataDir(platform, homeDir, env);
  const dataDir = SafeDirPath.parse(rawDataDir);
  if (!dataDir.ok) {
    return err({ kind: "invalid_data_dir", key: "FAB_DATA_DIR", value: rawDataDir });
  }
  const rawCacheDir = env.FAB_CACHE_DIR && env.FAB_CACHE_DIR.trim().length > 0 ? env.FAB_CACHE_DIR : join(dataDir.value.toString(), "cache");
  const cacheDir = SafeDirPath.parse(rawCacheDir);
  if (!cacheDir.ok) {
    return err({ kind: "invalid_data_dir", key: "FAB_CACHE_DIR", value: rawCacheDir });
  }
  const profileDir = SafeDirPath.parse(join(dataDir.value.toString(), "browser-profile"));
  const thumbnailDir = SafeDirPath.parse(join(dataDir.value.toString(), "thumbnails"));
  if (!profileDir.ok || !thumbnailDir.ok) {
    return err({ kind: "invalid_data_dir", key: "FAB_DATA_DIR", value: rawDataDir });
  }
  let browserExecutable;
  if (env.FAB_BROWSER_PATH !== void 0 && env.FAB_BROWSER_PATH.trim().length > 0) {
    if (env.FAB_BROWSER_PATH.includes("\0")) {
      return err({ kind: "invalid_browser_path", key: "FAB_BROWSER_PATH", value: env.FAB_BROWSER_PATH });
    }
    browserExecutable = env.FAB_BROWSER_PATH.trim();
  }
  const headlessSession = parseBooleanEnv("FAB_HEADLESS", env.FAB_HEADLESS, true);
  if (!headlessSession.ok) return headlessSession;
  const requestIntervalMs = parseNumberEnv(
    "FAB_REQUEST_INTERVAL_MS",
    env.FAB_REQUEST_INTERVAL_MS,
    DEFAULT_REQUEST_INTERVAL_MS,
    0,
    6e4
  );
  if (!requestIntervalMs.ok) return requestIntervalMs;
  const loginTimeoutMs = parseNumberEnv(
    "FAB_LOGIN_TIMEOUT_MS",
    env.FAB_LOGIN_TIMEOUT_MS,
    DEFAULT_LOGIN_TIMEOUT_MS,
    1e4,
    18e5
  );
  if (!loginTimeoutMs.ok) return loginTimeoutMs;
  const requestTimeoutMs = parseNumberEnv(
    "FAB_REQUEST_TIMEOUT_MS",
    env.FAB_REQUEST_TIMEOUT_MS,
    DEFAULT_REQUEST_TIMEOUT_MS,
    3e3,
    18e4
  );
  if (!requestTimeoutMs.ok) return requestTimeoutMs;
  return ok({
    dataDir: dataDir.value,
    profileDir: profileDir.value,
    cacheDir: cacheDir.value,
    thumbnailDir: thumbnailDir.value,
    browserExecutable,
    headlessSession: headlessSession.value,
    requestIntervalMs: requestIntervalMs.value,
    loginTimeoutMs: loginTimeoutMs.value,
    requestTimeoutMs: requestTimeoutMs.value
  });
}

// src/core/cookie-parser.ts
var INSPECT_CUSTOM2 = Symbol.for("nodejs.util.inspect.custom");
var SecretFabCookieJar = class _SecretFabCookieJar {
  #cookies;
  constructor(cookies) {
    this.#cookies = cookies;
  }
  static fromRawCookies(raw, nowEpochSec = Math.floor(Date.now() / 1e3)) {
    const fabOnly = raw.filter((c) => isFabDomain(c.domain) && c.name.trim().length > 0 && c.value.trim().length > 0).map((c) => ({
      ...c,
      domain: normalizeFabDomain(c.domain),
      path: c.path && c.path.startsWith("/") ? c.path : "/",
      expires: c.expires && c.expires > nowEpochSec ? c.expires : nowEpochSec + 14 * 24 * 3600
    }));
    if (fabOnly.length === 0) {
      return err({
        kind: "auth_required",
        message: "No fab.com cookies were found. Make sure you are signed into https://www.fab.com/ in your browser."
      });
    }
    return ok(new _SecretFabCookieJar(fabOnly));
  }
  count() {
    return this.#cookies.length;
  }
  cookieNames() {
    return this.#cookies.map((c) => c.name);
  }
  hasSessionCookie() {
    return this.#cookies.some((c) => c.name === "fab_sessionid" || c.name === "sessionid");
  }
  toCdpParams() {
    return this.#cookies;
  }
  toString() {
    return `[REDACTED_FAB_COOKIES count=${this.#cookies.length}]`;
  }
  toJSON() {
    return `[REDACTED_FAB_COOKIES count=${this.#cookies.length}]`;
  }
  [INSPECT_CUSTOM2]() {
    return `SecretFabCookieJar(count=${this.#cookies.length}, names=[${this.cookieNames().join(", ")}])`;
  }
};
function isFabDomain(domain) {
  const clean = domain.trim().toLowerCase().replace(/^\./, "");
  return clean === "fab.com" || clean.endsWith(".fab.com");
}
function normalizeFabDomain(domain) {
  const clean = domain.trim().toLowerCase();
  if (clean === "fab.com" || clean === ".fab.com") return ".fab.com";
  return clean;
}
function parseDevToolsActivePort(content) {
  const lines = content.split(/\r?\n/).map((line) => line.trim()).filter((line) => line.length > 0);
  const portStr = lines[0];
  const wsPath = lines[1];
  if (!portStr || !/^\d+$/.test(portStr) || !wsPath || !wsPath.startsWith("/devtools/")) {
    return err({
      kind: "browser_unavailable",
      message: "Invalid DevToolsActivePort file format."
    });
  }
  const port = Number.parseInt(portStr, 10);
  if (port < 1 || port > 65535) {
    return err({
      kind: "browser_unavailable",
      message: `Invalid DevTools port in DevToolsActivePort: ${portStr}`
    });
  }
  return ok(`ws://127.0.0.1:${port}${wsPath}`);
}
function parseExtensionSyncPayload(payload) {
  if (typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    return err({
      kind: "parse_error",
      endpoint: "/sync-fab-session",
      message: "Extension sync payload must be a JSON object."
    });
  }
  const rawList = payload.cookies;
  if (!Array.isArray(rawList)) {
    return err({
      kind: "parse_error",
      endpoint: "/sync-fab-session",
      message: "Extension sync payload is missing a cookies array."
    });
  }
  const cookies = [];
  for (const item of rawList) {
    if (typeof item !== "object" || item === null) continue;
    const rec = item;
    if (typeof rec.name !== "string" || typeof rec.value !== "string" || typeof rec.domain !== "string") {
      continue;
    }
    const sameSite = rec.sameSite === "strict" || rec.sameSite === "Strict" ? "Strict" : rec.sameSite === "lax" || rec.sameSite === "Lax" ? "Lax" : rec.sameSite === "no_restriction" || rec.sameSite === "None" ? "None" : void 0;
    cookies.push({
      name: rec.name,
      value: rec.value,
      domain: rec.domain,
      path: typeof rec.path === "string" ? rec.path : "/",
      secure: Boolean(rec.secure),
      httpOnly: Boolean(rec.httpOnly),
      sameSite,
      expires: typeof rec.expirationDate === "number" ? rec.expirationDate : typeof rec.expires === "number" ? rec.expires : void 0
    });
  }
  return SecretFabCookieJar.fromRawCookies(cookies);
}
var RELEVANT_IMPORT_COOKIE_NAMES = /* @__PURE__ */ new Set([
  "fab_sessionid",
  "fab_csrftoken",
  "csrftoken",
  "sessionid",
  "cf_clearance",
  "__cf_bm",
  "EPIC_BEARER_TOKEN",
  "EPIC_SESSION_AP"
]);
function parseImportedCookieText(rawText) {
  const trimmed = rawText.trim();
  if (trimmed.length === 0) {
    return err({
      kind: "auth_required",
      message: 'Empty cookie input. Paste either a Cookie header or a "Copy as cURL" command from fab.com.'
    });
  }
  let cookieHeader = trimmed;
  const curlCookieHeader = /(?:-H|--header)\s+["']\s*cookie\s*:\s*([^"'\r\n]+)["']/i.exec(trimmed) ?? /(?:-b|--cookie)\s+["']([^"'\r\n]+)["']/i.exec(trimmed) ?? /^cookie\s*:\s*(.+)$/im.exec(trimmed);
  if (curlCookieHeader?.[1]) {
    cookieHeader = curlCookieHeader[1];
  }
  const cookies = [];
  for (const part of cookieHeader.split(";")) {
    const eq = part.indexOf("=");
    if (eq <= 0) continue;
    const name = part.slice(0, eq).trim();
    const value = part.slice(eq + 1).trim();
    if (!name || !value) continue;
    if (!RELEVANT_IMPORT_COOKIE_NAMES.has(name) && !name.toLowerCase().startsWith("fab_")) {
      continue;
    }
    cookies.push({
      name,
      value,
      domain: name === "fab_sessionid" || name === "fab_csrftoken" ? ".fab.com" : "www.fab.com",
      path: "/",
      secure: true,
      httpOnly: name === "fab_sessionid" || name === "cf_clearance",
      sameSite: "Lax"
    });
  }
  return SecretFabCookieJar.fromRawCookies(cookies);
}

// src/core/native-messaging.ts
var EXTENSION_ID = "pekjobjnmoenbmjgoiocdobkfnlejoca";
var EXTENSION_ORIGIN = `chrome-extension://${EXTENSION_ID}/`;
var MAX_NATIVE_MESSAGE_BYTES = 1024 * 1024;
function encodeNativeMessage(payload) {
  const body = Buffer.from(JSON.stringify(payload), "utf8");
  const header = Buffer.alloc(4);
  header.writeUInt32LE(body.length, 0);
  return Buffer.concat([header, body]);
}
function decodeNativeMessage(buffer) {
  if (buffer.length < 4) return err("incomplete");
  const length = buffer.readUInt32LE(0);
  if (length === 0 || length > MAX_NATIVE_MESSAGE_BYTES) {
    return err({
      kind: "parse_error",
      endpoint: "native-messaging",
      message: `Invalid native message length: ${length} bytes.`
    });
  }
  if (buffer.length < 4 + length) return err("incomplete");
  const rawText = buffer.subarray(4, 4 + length).toString("utf8");
  try {
    return ok({
      message: JSON.parse(rawText),
      bytesConsumed: 4 + length
    });
  } catch (error) {
    return err({
      kind: "parse_error",
      endpoint: "native-messaging",
      message: `Malformed JSON in native message: ${error instanceof Error ? error.message : String(error)}`
    });
  }
}
function parseNativeRequest(raw) {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return err({
      kind: "parse_error",
      endpoint: "native-messaging",
      message: "Native message must be a JSON object."
    });
  }
  const type = raw.type;
  if (type === "ping") {
    return ok({ type: "ping" });
  }
  if (type === "sync") {
    const jar = parseExtensionSyncPayload(raw);
    if (!jar.ok) return jar;
    return ok({ type: "sync", cookies: jar.value });
  }
  return err({
    kind: "parse_error",
    endpoint: "native-messaging",
    message: `Unsupported native message type: ${String(type)}`
  });
}

// src/infra/fab-gateway.ts
import { mkdirSync as mkdirSync2, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

// src/core/fab-query.ts
var FAB_ORIGIN = "https://www.fab.com";
function buildSearchPath(query) {
  const params = new URLSearchParams();
  params.set("currency", "USD");
  if (query.query && query.query.trim().length > 0) {
    params.set("q", query.query.trim());
  }
  if (query.seller.kind === "seller") {
    params.set("seller", query.seller.name);
  }
  if (query.listingType !== "all") {
    params.set("listing_types", query.listingType);
  }
  if (query.categories.length > 0) {
    params.set("categories", query.categories.join(","));
  }
  if (query.tags.length > 0) {
    params.set("tags", query.tags.join(","));
  }
  if (query.freeOnly) {
    params.set("is_free", "1");
  }
  if (query.sortBy && query.sortBy.trim().length > 0) {
    params.set("sort_by", query.sortBy.trim());
  }
  if (query.cursor && query.cursor.trim().length > 0) {
    params.set("cursor", query.cursor.trim());
  }
  if (query.limit > 0) {
    params.set("count", String(query.limit));
  }
  return `/i/listings/search?${params.toString()}`;
}
function buildListingDetailPath(uid) {
  return `/i/listings/${encodeURIComponent(uid.toString())}`;
}
function buildAssetFormatsPath(uid) {
  return `/i/listings/${encodeURIComponent(uid.toString())}/asset-formats`;
}
function buildListingsStatesPath(uid) {
  const params = new URLSearchParams();
  params.set("listing_ids", uid.toString());
  return `/i/users/me/listings-states?${params.toString()}`;
}
function buildLibrarySearchPath(query) {
  const params = new URLSearchParams();
  params.set("sort_by", query.sortBy && query.sortBy.trim().length > 0 ? query.sortBy.trim() : "-createdAt");
  if (query.query && query.query.trim().length > 0) {
    params.set("q", query.query.trim());
  }
  if (query.cursor && query.cursor.trim().length > 0) {
    params.set("cursor", query.cursor.trim());
  }
  if (query.limit > 0) {
    params.set("count", String(query.limit));
  }
  return `/i/library/search?${params.toString()}`;
}
function buildAddToLibraryPath(uid) {
  return `/i/listings/${encodeURIComponent(uid.toString())}/add-to-library`;
}
function buildDownloadInfoPath(uid, formatCode, fileUid) {
  return `/i/listings/${encodeURIComponent(uid.toString())}/asset-formats/${encodeURIComponent(formatCode)}/files/${encodeURIComponent(fileUid)}/download-info`;
}
function buildPublicListingUrl(uid) {
  return `${FAB_ORIGIN}/listings/${encodeURIComponent(uid)}`;
}

// src/core/fab-parser.ts
function asRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value : void 0;
}
function asArray(value) {
  return Array.isArray(value) ? value : [];
}
function asString(value) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : void 0;
}
function asNumber(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return void 0;
}
function detectHttpFailure(endpoint, response, uidHint) {
  const ct = response.contentType.toLowerCase();
  const snippet = response.bodyText.slice(0, 1024).toLowerCase();
  const looksLikeCloudflare = snippet.includes("cf-turnstile") || snippet.includes("just a moment") || snippet.includes("checking your browser") || snippet.includes("challenge-platform") || snippet.includes("attention required! | cloudflare");
  if (looksLikeCloudflare) {
    return {
      kind: "verification_required",
      message: `Fab.com returned a human verification challenge on ${endpoint}. Run fab_login so the user can complete verification in the browser window.`
    };
  }
  if (response.status === 401) {
    return {
      kind: "auth_required",
      message: `Fab.com session is not authenticated (HTTP 401 on ${endpoint}). Run fab_login to sign in.`
    };
  }
  if (response.status === 403) {
    if (ct.includes("text/html") || snippet.includes("cloudflare") || snippet.includes("captcha")) {
      return {
        kind: "verification_required",
        message: `Fab.com blocked the request pending browser verification (HTTP 403 on ${endpoint}). Run fab_login to refresh the browser session.`
      };
    }
    return {
      kind: "auth_required",
      message: `Fab.com denied access (HTTP 403 on ${endpoint}). Make sure you are signed in and entitled to this asset.`
    };
  }
  if (response.status === 429) {
    const retrySeconds = asNumber(response.retryAfterHeader);
    return {
      kind: "rate_limited",
      retryAfterMs: retrySeconds !== void 0 ? Math.max(1e3, retrySeconds * 1e3) : void 0,
      message: `Fab.com rate-limited the request (HTTP 429 on ${endpoint}). Wait briefly before retrying.`
    };
  }
  if (response.status === 404) {
    return {
      kind: "not_found",
      uid: uidHint ?? endpoint,
      message: `Resource not found on Fab.com (HTTP 404 on ${endpoint}).`
    };
  }
  if (response.status < 200 || response.status >= 300) {
    return {
      kind: "network_error",
      message: `Fab.com returned HTTP ${response.status} on ${endpoint}.`
    };
  }
  if (ct.includes("text/html")) {
    return {
      kind: "verification_required",
      message: `Expected JSON from ${endpoint} but received HTML. The session may have expired or require browser verification.`
    };
  }
  return void 0;
}
function normalizeFormatCode(code, label, fileName) {
  const combined = `${code} ${label} ${fileName}`.toLowerCase();
  if (combined.includes("gltf") || combined.includes(".glb")) return "gltf";
  if (combined.includes("fbx")) return "fbx";
  if (combined.includes("usd") || combined.includes(".usdz")) return "usd";
  if (combined.includes("obj")) return "obj";
  if (combined.includes("blender") || combined.includes(".blend")) return "blender";
  if (combined.includes("texture-set") || combined.includes("texture set") || combined.includes("textures")) return "texture";
  if (combined.includes("unreal") || combined.includes("uasset")) return "ue";
  return "any";
}
function inferQualityTier(text) {
  const lower = text.toLowerCase();
  if (/(?:^|[^a-z])(raw|source|8k|original)(?:$|[^a-z])/.test(lower)) return "raw";
  if (/(?:^|[^a-z])(high|4k|lod0)(?:$|[^a-z])/.test(lower)) return "high";
  if (/(?:^|[^a-z])(medium|mid|2k|lod1|lod2)(?:$|[^a-z])/.test(lower)) return "medium";
  if (/(?:^|[^a-z])(low|1k|lod3|lod4)(?:$|[^a-z])/.test(lower)) return "low";
  return "any";
}
function pickThumbnailUrl(raw) {
  const thumbnails = asArray(raw.thumbnails);
  for (const thumb of thumbnails) {
    const thumbObj = asRecord(thumb);
    if (!thumbObj) continue;
    const direct = asString(thumbObj.mediaUrl) ?? asString(thumbObj.url);
    if (direct && direct.startsWith("https://")) return direct;
    const images = asArray(thumbObj.images).map(asRecord).filter((img) => img !== void 0).map((img) => ({
      url: asString(img.url),
      width: asNumber(img.width) ?? 0
    })).filter((img) => Boolean(img.url && img.url.startsWith("https://")));
    if (images.length > 0) {
      images.sort((a, b) => Math.abs(a.width - 720) - Math.abs(b.width - 720));
      return images[0]?.url;
    }
  }
  const fallback = asString(raw.thumbnailUrl) ?? asString(raw.coverImageUrl);
  return fallback && fallback.startsWith("https://") ? fallback : void 0;
}
function extractSellerName(raw) {
  const user = asRecord(raw.user);
  const publisher = asRecord(raw.publisher);
  return asString(user?.sellerName) ?? asString(user?.displayName) ?? asString(user?.username) ?? asString(publisher?.sellerName) ?? asString(publisher?.displayName) ?? asString(publisher?.name) ?? asString(asRecord(raw.seller)?.name) ?? asString(raw.sellerName) ?? "Unknown Seller";
}
function extractCategories(raw) {
  const result = [];
  const category = asRecord(raw.category);
  const categorySlug = asString(category?.slug) ?? asString(category?.name);
  if (categorySlug) result.push(categorySlug);
  for (const item of asArray(raw.categories)) {
    const rec = asRecord(item);
    const val = asString(rec?.slug) ?? asString(rec?.name) ?? asString(item);
    if (val && !result.includes(val)) result.push(val);
  }
  return result;
}
function extractTags(raw) {
  const result = [];
  for (const item of asArray(raw.tags)) {
    const rec = asRecord(item);
    const val = asString(rec?.slug) ?? asString(rec?.name) ?? asString(item);
    if (val && !result.includes(val)) result.push(val);
  }
  return result;
}
function extractLicenses(raw) {
  const startingPrice = asRecord(raw.startingPrice);
  const startingTierId = asString(startingPrice?.priceTierId);
  const startingAmount = asNumber(startingPrice?.price);
  const licenses = [];
  for (const entry of asArray(raw.licenses)) {
    const rec = asRecord(entry);
    if (!rec) continue;
    const offerId = asString(rec.offerId) ?? asString(rec.offer_id) ?? "";
    const slug = asString(rec.slug) ?? asString(rec.type) ?? "standard";
    const label = asString(rec.name) ?? asString(rec.label) ?? slug;
    const priceTierObj = asRecord(rec.priceTier);
    const priceTierStr = asString(rec.priceTier);
    let rawPrice = asNumber(priceTierObj?.price) ?? asNumber(rec.price) ?? asNumber(asRecord(rec.price)?.amount);
    if (rawPrice === void 0 && priceTierStr && startingTierId && priceTierStr === startingTierId) {
      rawPrice = startingAmount;
    }
    const priceUsd = rawPrice ?? (raw.isFree === true ? 0 : Number.NaN);
    const isFree = Number.isFinite(priceUsd) && priceUsd === 0 || rec.isFree === true;
    if (offerId.length > 0) {
      licenses.push({
        offerId,
        slug,
        label,
        priceUsd: Number.isFinite(priceUsd) ? priceUsd : -1,
        isFree
      });
    }
  }
  return licenses;
}
function extractPriceSummary(raw, licenses) {
  const startingPrice = asRecord(raw.startingPrice);
  const startingAmount = asNumber(startingPrice?.price) ?? asNumber(raw.price) ?? asNumber(asRecord(raw.priceTier)?.price);
  if (licenses.length > 0) {
    const free = licenses.some((lic) => lic.isFree) || startingAmount === 0;
    const validPrices = licenses.map((lic) => lic.priceUsd).filter((p) => Number.isFinite(p) && p >= 0);
    const minPrice = validPrices.length > 0 ? Math.min(...validPrices) : startingAmount ?? Number.NaN;
    return { isFree: free, priceUsd: free ? 0 : minPrice };
  }
  if (raw.isFree === true || startingAmount === 0) {
    return { isFree: true, priceUsd: 0 };
  }
  return { isFree: false, priceUsd: startingAmount ?? Number.NaN };
}
function parseAssetFormatsPayload(payload) {
  const items = Array.isArray(payload) ? payload : asArray(asRecord(payload)?.results ?? asRecord(payload)?.assetFormats);
  const files = [];
  for (const entry of items) {
    const fmt = asRecord(entry);
    if (!fmt) continue;
    const fmtType = asRecord(fmt.assetFormatType);
    const formatCode = asString(fmtType?.code) ?? asString(fmt.code) ?? asString(fmt.assetFormatType) ?? "unknown";
    const formatLabel = asString(fmtType?.name) ?? asString(fmt.name) ?? formatCode;
    const rawFiles = asArray(fmt.files);
    for (const rawFile of rawFiles) {
      const fileRec = asRecord(rawFile);
      if (!fileRec) continue;
      const fileUid = asString(fileRec.uid) ?? asString(fileRec.id);
      if (!fileUid) continue;
      const fileName = asString(fileRec.name) ?? asString(fileRec.filename) ?? `${formatCode}_${fileUid}`;
      const sizeBytes = asNumber(fileRec.size) ?? asNumber(fileRec.fileSize);
      const sizeMB = sizeBytes !== void 0 ? Math.round(sizeBytes / (1024 * 1024) * 100) / 100 : void 0;
      const tierSource = `${asString(fileRec.quality) ?? ""} ${asString(fileRec.tier) ?? ""} ${fileName} ${formatLabel}`;
      const downloadKind = formatCode.toLowerCase() === "unreal-engine" ? "ue_manifest" : "direct_file";
      files.push({
        fileUid,
        fileName,
        sizeBytes,
        sizeMB,
        formatCode,
        formatLabel,
        normalizedFormat: normalizeFormatCode(formatCode, formatLabel, fileName),
        tier: inferQualityTier(tierSource),
        downloadKind
      });
    }
  }
  return ok(files);
}
function parseSearchResponse(payload) {
  const root = asRecord(payload);
  if (!root) {
    return err({ kind: "parse_error", endpoint: "/i/listings/search", message: "Search response is not a JSON object." });
  }
  const rawResults = asArray(root.results ?? root.listings ?? root.items);
  const items = [];
  for (const entry of rawResults) {
    const rec = asRecord(entry);
    if (!rec) continue;
    const rawUid = asString(rec.uid) ?? asString(rec.id);
    if (!rawUid) continue;
    const uid = ListingUid.parse(rawUid);
    if (!uid.ok) continue;
    const licenses = extractLicenses(rec);
    const pricing = extractPriceSummary(rec, licenses);
    items.push({
      uid: uid.value,
      title: asString(rec.title) ?? asString(rec.name) ?? rawUid,
      seller: extractSellerName(rec),
      listingType: asString(rec.listingType) ?? asString(rec.listing_type) ?? "unknown",
      categories: extractCategories(rec),
      isFree: pricing.isFree,
      priceUsd: Number.isFinite(pricing.priceUsd) ? pricing.priceUsd : -1,
      thumbnailUrl: pickThumbnailUrl(rec),
      listingUrl: buildPublicListingUrl(rawUid)
    });
  }
  const cursors = asRecord(root.cursors);
  const nextCursor = asString(cursors?.next) ?? asString(root.nextCursor) ?? extractCursorFromUrl(asString(root.next));
  const countHint = asNumber(root.count) ?? asNumber(root.total);
  return ok({ items, nextCursor, countHint });
}
function extractCursorFromUrl(rawUrl) {
  if (!rawUrl) return void 0;
  if (!rawUrl.startsWith("http://") && !rawUrl.startsWith("https://") && !rawUrl.startsWith("/")) {
    return rawUrl;
  }
  try {
    const parsed = new URL(rawUrl, "https://www.fab.com");
    return parsed.searchParams.get("cursor") ?? void 0;
  } catch {
    return void 0;
  }
}
function extractOwnershipFromState(uid, statePayload) {
  if (Array.isArray(statePayload)) {
    for (const entry of statePayload) {
      const rec = asRecord(entry);
      if (!rec) continue;
      if (asString(rec.uid) === uid && rec.acquired === true) return true;
    }
    return false;
  }
  const stateRec = asRecord(statePayload);
  return stateRec?.acquired === true || stateRec?.inLibrary === true;
}
function parseListingDetail(payload, formatsPayload, statePayload) {
  const rec = asRecord(payload);
  if (!rec) {
    return err({ kind: "parse_error", endpoint: "/i/listings/{uid}", message: "Listing detail response is not a JSON object." });
  }
  const rawUid = asString(rec.uid) ?? asString(rec.id);
  if (!rawUid) {
    return err({ kind: "parse_error", endpoint: "/i/listings/{uid}", message: "Listing detail is missing uid." });
  }
  const uid = ListingUid.parse(rawUid);
  if (!uid.ok) {
    return err({ kind: "parse_error", endpoint: "/i/listings/{uid}", message: `Invalid listing uid "${rawUid}".` });
  }
  const licenses = extractLicenses(rec);
  const pricing = extractPriceSummary(rec, licenses);
  const isOwned = rec.acquired === true || rec.isAcquired === true || rec.inLibrary === true || extractOwnershipFromState(rawUid, statePayload) || Boolean(asRecord(rec.userAccess)?.acquired);
  const rawFormats = formatsPayload !== void 0 ? formatsPayload : rec.assetFormats;
  const parsedFormats = rawFormats !== void 0 ? parseAssetFormatsPayload(rawFormats) : ok([]);
  const files = parsedFormats.ok ? parsedFormats.value : [];
  const technicalSpecs = asRecord(rec.assetFormats);
  const rawDescription = asString(rec.description) ?? "";
  const plainDescription = rawDescription.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return ok({
    uid: uid.value,
    title: asString(rec.title) ?? asString(rec.name) ?? rawUid,
    description: plainDescription.slice(0, 800),
    seller: extractSellerName(rec),
    listingType: asString(rec.listingType) ?? asString(rec.listing_type) ?? "unknown",
    categories: extractCategories(rec),
    tags: extractTags(rec),
    isOwned,
    isFree: pricing.isFree,
    lowestPriceUsd: Number.isFinite(pricing.priceUsd) ? pricing.priceUsd : -1,
    licenses,
    files,
    thumbnailUrl: pickThumbnailUrl(rec),
    listingUrl: buildPublicListingUrl(rawUid),
    polyCount: asNumber(rec.triangleCount) ?? asNumber(rec.faceCount) ?? asNumber(technicalSpecs?.triangleCount),
    vertexCount: asNumber(rec.vertexCount) ?? asNumber(technicalSpecs?.vertexCount)
  });
}
function parseLibraryResponse(payload) {
  const root = asRecord(payload);
  if (!root) {
    return err({ kind: "parse_error", endpoint: "/i/library/search", message: "Library response is not a JSON object." });
  }
  const items = [];
  for (const entry of asArray(root.results)) {
    const rec = asRecord(entry);
    if (!rec) continue;
    const listing = asRecord(rec.listing) ?? rec;
    const rawUid = asString(listing.uid) ?? asString(rec.uid);
    if (!rawUid) continue;
    const uid = ListingUid.parse(rawUid);
    if (!uid.ok) continue;
    const availableFormats = [];
    for (const fmt of asArray(listing.assetFormats)) {
      const fmtRec = asRecord(fmt);
      const code = asString(asRecord(fmtRec?.assetFormatType)?.code) ?? asString(fmtRec?.code);
      if (code && !availableFormats.includes(code)) {
        availableFormats.push(code);
      }
    }
    items.push({
      uid: uid.value,
      title: asString(listing.title) ?? asString(listing.name) ?? rawUid,
      seller: extractSellerName(listing),
      listingType: asString(listing.listingType) ?? asString(listing.listing_type) ?? "unknown",
      acquiredAt: asString(rec.createdAt),
      availableFormats,
      thumbnailUrl: pickThumbnailUrl(listing),
      listingUrl: buildPublicListingUrl(rawUid)
    });
  }
  const cursors = asRecord(root.cursors);
  const nextCursor = asString(cursors?.next) ?? extractCursorFromUrl(asString(root.next));
  return ok({ items, nextCursor });
}
function parseDownloadInfo(payload, endpoint, uidHint = "", fileNameHint = "") {
  const rec = asRecord(payload);
  if (!rec) {
    return err({ kind: "parse_error", endpoint, message: "download-info response is not a JSON object." });
  }
  for (const item of asArray(rec.downloadInfo)) {
    const itemRec = asRecord(item);
    if (!itemRec) continue;
    const assetFormat = asString(itemRec.assetFormat) ?? "";
    const hasChunkDist = asArray(itemRec.distributionPointBaseUrls).length > 0;
    if (hasChunkDist || assetFormat.includes("unreal-engine")) {
      return err({
        kind: "ue_manifest_unsupported",
        uid: uidHint,
        fileName: fileNameHint,
        message: `File "${fileNameHint || endpoint}" uses Epic's chunked Unreal Engine manifest format (distributionPointBaseUrls), which requires Epic Games Launcher or the Unreal Engine Fab plugin rather than direct archive download. Run fab_inspect to pick a direct archive format such as gltf, fbx, obj, usd, blender, or texture.`
      });
    }
  }
  const candidates = [];
  const direct = asString(rec.downloadUrl) ?? asString(rec.url);
  if (direct) candidates.push(direct);
  for (const item of asArray(rec.downloadInfo ?? rec.downloads ?? rec.urls)) {
    const itemRec = asRecord(item);
    const url = asString(itemRec?.downloadUrl) ?? asString(itemRec?.url) ?? asString(item);
    if (url) candidates.push(url);
  }
  for (const candidate of candidates) {
    const parsed = SignedDownloadUrl.parse(candidate);
    if (parsed.ok) return parsed;
  }
  return err({
    kind: "parse_error",
    endpoint,
    message: "No valid HTTPS signed download URL found in download-info response."
  });
}
function parseAuthUserPayload(payload) {
  const rec = asRecord(payload);
  if (!rec) {
    return { status: "unauthenticated", reason: "Empty or invalid user profile response." };
  }
  const accountId = asString(rec.uid) ?? asString(rec.id) ?? asString(rec.accountId) ?? asString(rec.epicAccountId);
  const accountName = asString(rec.displayName) ?? asString(rec.username) ?? asString(rec.sellerName) ?? asString(rec.email);
  if (accountId || accountName) {
    return { status: "authenticated", accountId, accountName };
  }
  return { status: "unauthenticated", reason: "User session is anonymous." };
}

// src/infra/browser-finder.ts
import { existsSync } from "node:fs";
import { join as join2 } from "node:path";
function candidateBrowserPaths(platform, env) {
  if (platform === "win32") {
    const pf = env.PROGRAMFILES ?? "C:\\Program Files";
    const pf86 = env["PROGRAMFILES(X86)"] ?? "C:\\Program Files (x86)";
    const local = env.LOCALAPPDATA ?? "";
    const list = [
      join2(pf, "Google", "Chrome", "Application", "chrome.exe"),
      join2(pf86, "Google", "Chrome", "Application", "chrome.exe"),
      join2(pf, "Microsoft", "Edge", "Application", "msedge.exe"),
      join2(pf86, "Microsoft", "Edge", "Application", "msedge.exe"),
      join2(pf, "BraveSoftware", "Brave-Browser", "Application", "brave.exe")
    ];
    if (local.length > 0) {
      list.push(
        join2(local, "Google", "Chrome", "Application", "chrome.exe"),
        join2(local, "Microsoft", "Edge", "Application", "msedge.exe")
      );
    }
    return list;
  }
  if (platform === "darwin") {
    return [
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
      "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
      "/Applications/Chromium.app/Contents/MacOS/Chromium"
    ];
  }
  return [
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/microsoft-edge",
    "/usr/bin/microsoft-edge-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/brave-browser",
    "/snap/bin/chromium"
  ];
}
function findBrowserExecutable(explicitPath, platform = process.platform, env = process.env, fileExists = existsSync) {
  if (explicitPath) {
    if (fileExists(explicitPath)) {
      return ok(explicitPath);
    }
    return err({
      kind: "browser_unavailable",
      message: `Configured FAB_BROWSER_PATH does not exist: ${explicitPath}`
    });
  }
  for (const candidate of candidateBrowserPaths(platform, env)) {
    if (fileExists(candidate)) {
      return ok(candidate);
    }
  }
  return err({
    kind: "browser_unavailable",
    message: "Could not find Chrome, Edge, Brave, or Chromium on this machine. Install Chrome/Edge or set FAB_BROWSER_PATH."
  });
}

// src/infra/cdp-client.ts
import { spawn } from "node:child_process";
import { existsSync as existsSync2, mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { homedir } from "node:os";
import { join as join3 } from "node:path";

// node_modules/ws/wrapper.mjs
var import_stream = __toESM(require_stream(), 1);
var import_extension = __toESM(require_extension(), 1);
var import_permessage_deflate = __toESM(require_permessage_deflate(), 1);
var import_receiver = __toESM(require_receiver(), 1);
var import_sender = __toESM(require_sender(), 1);
var import_subprotocol = __toESM(require_subprotocol(), 1);
var import_websocket = __toESM(require_websocket(), 1);
var import_websocket_server = __toESM(require_websocket_server(), 1);
var wrapper_default = import_websocket.default;

// src/infra/cdp-client.ts
async function launchCleanBrowserUntilClosed(options) {
  try {
    mkdirSync(options.profileDir, { recursive: true });
  } catch (error) {
    return err({
      kind: "io_error",
      message: `Failed to create browser profile directory: ${error instanceof Error ? error.message : String(error)}`
    });
  }
  const child = spawn(
    options.executablePath,
    [
      `--user-data-dir=${options.profileDir}`,
      "--no-first-run",
      "--no-default-browser-check",
      options.initialUrl
    ],
    {
      stdio: "ignore",
      windowsHide: false
    }
  );
  return new Promise((resolve2) => {
    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
      }
      resolve2(
        err({
          kind: "browser_timeout",
          message: `Timed out waiting for login browser window to close after ${Math.round(options.timeoutMs / 1e3)}s.`
        })
      );
    }, options.timeoutMs);
    child.once("error", (error) => {
      clearTimeout(timer);
      resolve2(
        err({
          kind: "browser_unavailable",
          message: `Failed to launch browser for login: ${error.message}`
        })
      );
    });
    child.once("exit", () => {
      clearTimeout(timer);
      resolve2(ok(void 0));
    });
  });
}
var RawCdpConnection = class _RawCdpConnection {
  #ws;
  #pending = /* @__PURE__ */ new Map();
  #eventListeners = /* @__PURE__ */ new Map();
  #nextId = 1;
  #closed = false;
  constructor(ws) {
    this.#ws = ws;
    ws.on("message", (data) => {
      const text = typeof data === "string" ? data : data.toString("utf8");
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch {
        return;
      }
      if (typeof parsed.id === "number") {
        const entry = this.#pending.get(parsed.id);
        if (!entry) return;
        this.#pending.delete(parsed.id);
        clearTimeout(entry.timer);
        if (parsed.error && typeof parsed.error === "object") {
          const msg = parsed.error.message;
          entry.reject(new Error(typeof msg === "string" ? msg : "CDP command failed"));
        } else {
          entry.resolve(parsed.result ?? {});
        }
        return;
      }
      if (typeof parsed.method === "string") {
        const listeners = this.#eventListeners.get(parsed.method);
        if (listeners) {
          const params = parsed.params ?? {};
          for (const listener of listeners) {
            listener(params);
          }
        }
      }
    });
    ws.on("close", () => {
      this.#closed = true;
      for (const [, pending] of this.#pending) {
        clearTimeout(pending.timer);
        pending.reject(new Error("CDP WebSocket closed"));
      }
      this.#pending.clear();
    });
  }
  static connect(wsUrl, timeoutMs) {
    return new Promise((resolve2, reject) => {
      const ws = new wrapper_default(wsUrl);
      const timer = setTimeout(() => {
        ws.terminate();
        reject(new Error(`Timed out connecting to browser DevTools endpoint after ${timeoutMs}ms`));
      }, timeoutMs);
      ws.once("open", () => {
        clearTimeout(timer);
        resolve2(new _RawCdpConnection(ws));
      });
      ws.once("error", (error) => {
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      });
    });
  }
  isOpen() {
    return !this.#closed && this.#ws.readyState === wrapper_default.OPEN;
  }
  send(method, params = {}, timeoutMs = 3e4, sessionId) {
    if (!this.isOpen()) {
      return Promise.reject(new Error("Browser DevTools socket is closed"));
    }
    const id = this.#nextId++;
    return new Promise((resolve2, reject) => {
      const timer = setTimeout(() => {
        this.#pending.delete(id);
        reject(new Error(`CDP call "${method}" timed out after ${timeoutMs}ms`));
      }, timeoutMs);
      this.#pending.set(id, {
        resolve: (value) => resolve2(value),
        reject,
        timer
      });
      const payload = { id, method, params };
      if (sessionId) payload.sessionId = sessionId;
      this.#ws.send(JSON.stringify(payload));
    });
  }
  waitForEvent(eventName, predicate, timeoutMs) {
    return new Promise((resolve2, reject) => {
      const listener = (params) => {
        if (!predicate(params)) return;
        cleanup();
        resolve2(params);
      };
      const timer = setTimeout(() => {
        cleanup();
        reject(new Error(`Timed out waiting for CDP event "${eventName}"`));
      }, timeoutMs);
      const cleanup = () => {
        clearTimeout(timer);
        this.#eventListeners.get(eventName)?.delete(listener);
      };
      let set = this.#eventListeners.get(eventName);
      if (!set) {
        set = /* @__PURE__ */ new Set();
        this.#eventListeners.set(eventName, set);
      }
      set.add(listener);
    });
  }
  close() {
    this.#closed = true;
    if (this.#ws.readyState === wrapper_default.OPEN || this.#ws.readyState === wrapper_default.CONNECTING) {
      this.#ws.close();
    }
  }
};
function readProfileDevToolsWsUrl(profileDir, minMtimeMs = 0) {
  try {
    const portFile = join3(profileDir, "DevToolsActivePort");
    if (!existsSync2(portFile)) return null;
    if (minMtimeMs > 0 && statSync(portFile).mtimeMs < minMtimeMs) return null;
    const parsed = parseDevToolsActivePort(readFileSync(portFile, "utf8"));
    return parsed.ok ? parsed.value : null;
  } catch {
    return null;
  }
}
async function waitForProfileLockClear(profileDir, maxWaitMs = 2e3) {
  const lockPath = join3(profileDir, "lockfile");
  const deadline = Date.now() + maxWaitMs;
  while (Date.now() < deadline) {
    if (!existsSync2(lockPath)) return true;
    try {
      rmSync(lockPath, { force: true });
      return true;
    } catch {
    }
    await new Promise((resolve2) => setTimeout(resolve2, 100));
  }
  return !existsSync2(lockPath);
}
async function closeStaleProfileBrowserIfPresent(profileDir) {
  const wsUrl = readProfileDevToolsWsUrl(profileDir, 0);
  if (wsUrl) {
    let conn = null;
    try {
      conn = await RawCdpConnection.connect(wsUrl, 1200);
      await conn.send("Browser.close", {}, 1500);
      conn.close();
      await waitForProfileLockClear(profileDir, 1200);
    } catch {
      try {
        conn?.close();
      } catch {
      }
    }
  }
  try {
    rmSync(join3(profileDir, "DevToolsActivePort"), { force: true });
  } catch {
  }
}
function waitForDevToolsEndpoint(child, profileDir, timeoutMs, launchStartedMs) {
  return new Promise((resolve2, reject) => {
    let stderrBuffer = "";
    let settled = false;
    let exitGraceTimer = null;
    const finishResolve = (wsUrl) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve2(wsUrl);
    };
    const finishReject = (error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    };
    const timer = setTimeout(() => {
      finishReject(new Error(`Timed out waiting for Chrome/Edge DevTools startup (${timeoutMs}ms).`));
    }, timeoutMs);
    const pollTimer = setInterval(() => {
      const wsUrl = readProfileDevToolsWsUrl(profileDir, launchStartedMs);
      if (wsUrl) finishResolve(wsUrl);
    }, 100);
    const onStderr = (chunk) => {
      stderrBuffer += chunk.toString("utf8");
      const match = /DevTools listening on (ws:\/\/[^\s]+)/.exec(stderrBuffer);
      if (match?.[1]) {
        finishResolve(match[1]);
      }
    };
    const onExit = (code, signal) => {
      const wsUrl = readProfileDevToolsWsUrl(profileDir, launchStartedMs);
      if (wsUrl) {
        finishResolve(wsUrl);
        return;
      }
      if (code === 0 && signal === null) {
        if (!exitGraceTimer) {
          exitGraceTimer = setTimeout(() => {
            const tail2 = stderrBuffer.trim().slice(-400);
            finishReject(
              new Error(
                `Browser exited before DevTools became ready (code=0, signal=null). ${tail2}`
              )
            );
          }, Math.min(timeoutMs, 1e4));
        }
        return;
      }
      const tail = stderrBuffer.trim().slice(-400);
      finishReject(
        new Error(
          `Browser exited before DevTools became ready (code=${String(code)}, signal=${String(signal)}). ${tail}`
        )
      );
    };
    const onError = (error) => {
      finishReject(error);
    };
    const cleanup = () => {
      clearTimeout(timer);
      clearInterval(pollTimer);
      if (exitGraceTimer) clearTimeout(exitGraceTimer);
      child.stderr?.off("data", onStderr);
      child.off("exit", onExit);
      child.off("error", onError);
    };
    child.stderr?.on("data", onStderr);
    child.once("exit", onExit);
    child.once("error", onError);
  });
}
var CdpBrowserSession = class _CdpBrowserSession {
  #child;
  #conn;
  #pageSessionId;
  #profileDir;
  #exited = false;
  #launcherDetached = false;
  constructor(child, conn, pageSessionId, profileDir) {
    this.#child = child;
    this.#conn = conn;
    this.#pageSessionId = pageSessionId;
    this.#profileDir = profileDir;
    this.#exited = child.exitCode !== null || child.signalCode !== null;
    this.#launcherDetached = child.exitCode === 0 && child.signalCode === null;
    child.once("exit", (code, signal) => {
      this.#exited = true;
      if (code === 0 && signal === null) {
        this.#launcherDetached = true;
      }
    });
  }
  static async launch(options) {
    try {
      mkdirSync(options.profileDir, { recursive: true });
    } catch (error) {
      return err({
        kind: "io_error",
        message: `Failed to create browser profile directory: ${error instanceof Error ? error.message : String(error)}`
      });
    }
    await closeStaleProfileBrowserIfPresent(options.profileDir);
    const launchStartedMs = Date.now() - 1500;
    const args = [
      "--remote-debugging-port=0",
      `--user-data-dir=${options.profileDir}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-default-apps",
      "--disable-sync",
      "--disable-background-networking",
      "--window-size=1280,900"
    ];
    if (process.platform === "win32" && /msedge(\.exe)?$/i.test(options.executablePath)) {
      args.push("--edge-skip-compat-layer-relaunch");
    }
    if (!options.visible) {
      args.push("--headless=new");
    }
    args.push(options.initialUrl ?? "about:blank");
    const child = spawn(options.executablePath, args, {
      stdio: ["ignore", "ignore", "pipe"],
      windowsHide: !options.visible
    });
    const startupTimeoutMs = options.startupTimeoutMs ?? 2e4;
    let conn = null;
    try {
      const browserWsUrl = await waitForDevToolsEndpoint(
        child,
        options.profileDir,
        startupTimeoutMs,
        launchStartedMs
      );
      conn = await RawCdpConnection.connect(browserWsUrl, startupTimeoutMs);
      const targetsResp = await conn.send("Target.getTargets", {}, 1e4);
      let pageTargetId = targetsResp.targetInfos?.find((t) => t.type === "page")?.targetId;
      if (!pageTargetId) {
        const created = await conn.send(
          "Target.createTarget",
          { url: options.initialUrl ?? "about:blank" },
          1e4
        );
        pageTargetId = created.targetId;
      }
      const attached = await conn.send(
        "Target.attachToTarget",
        { targetId: pageTargetId, flatten: true },
        1e4
      );
      await conn.send("Page.enable", {}, 1e4, attached.sessionId);
      await conn.send("Runtime.enable", {}, 1e4, attached.sessionId);
      await conn.send("Network.enable", {}, 1e4, attached.sessionId);
      return ok(new _CdpBrowserSession(child, conn, attached.sessionId, options.profileDir));
    } catch (error) {
      if (conn?.isOpen()) {
        try {
          await conn.send("Browser.close", {}, 1500);
        } catch {
        }
        try {
          conn.close();
        } catch {
        }
      }
      try {
        child.kill();
      } catch {
      }
      return err({
        kind: "browser_unavailable",
        message: `Failed to start browser session: ${error instanceof Error ? error.message : String(error)}`
      });
    }
  }
  isAlive() {
    return (!this.#exited || this.#launcherDetached) && this.#conn.isOpen();
  }
  async navigate(url, timeoutMs) {
    if (!this.isAlive()) {
      return err({ kind: "browser_unavailable", message: "Browser session is no longer running." });
    }
    try {
      const loadPromise = this.#conn.waitForEvent("Page.loadEventFired", () => true, timeoutMs).catch(() => void 0);
      await this.#conn.send("Page.navigate", { url }, timeoutMs, this.#pageSessionId);
      await loadPromise;
      return ok(void 0);
    } catch (error) {
      return err({
        kind: "browser_timeout",
        message: `Navigation to ${url} failed: ${error instanceof Error ? error.message : String(error)}`
      });
    }
  }
  async getPageInfo() {
    if (!this.isAlive()) {
      return err({ kind: "browser_unavailable", message: "Browser session is no longer running." });
    }
    try {
      const evaluated = await this.#conn.send(
        "Runtime.evaluate",
        {
          expression: "({ url: location.href, title: document.title })",
          returnByValue: true
        },
        1e4,
        this.#pageSessionId
      );
      return ok({
        url: evaluated.result?.value?.url ?? "",
        title: evaluated.result?.value?.title ?? ""
      });
    } catch (error) {
      return err({
        kind: "browser_timeout",
        message: `Failed to inspect page state: ${error instanceof Error ? error.message : String(error)}`
      });
    }
  }
  async getCookies(urls) {
    if (!this.isAlive()) {
      return err({ kind: "browser_unavailable", message: "Browser session is no longer running." });
    }
    try {
      const resp = await this.#conn.send("Network.getCookies", { urls: [...urls] }, 1e4, this.#pageSessionId);
      return ok(
        (resp.cookies ?? []).map((c) => ({
          name: c.name,
          value: c.value,
          domain: c.domain
        }))
      );
    } catch (error) {
      return err({
        kind: "network_error",
        message: `Failed to read session cookies: ${error instanceof Error ? error.message : String(error)}`
      });
    }
  }
  async setCookies(jar) {
    if (!this.isAlive()) {
      return err({ kind: "browser_unavailable", message: "Browser session is no longer running." });
    }
    try {
      await this.#conn.send(
        "Network.setCookies",
        {
          cookies: jar.toCdpParams().map((c) => ({
            name: c.name,
            value: c.value,
            domain: c.domain,
            path: c.path,
            secure: c.secure,
            httpOnly: c.httpOnly,
            sameSite: c.sameSite,
            expires: c.expires
          }))
        },
        1e4,
        this.#pageSessionId
      );
      return ok(void 0);
    } catch (error) {
      return err({
        kind: "network_error",
        message: `Failed to write synced Fab cookies into isolated profile: ${error instanceof Error ? error.message : String(error)}`
      });
    }
  }
  async fetchInPage(path, options = {}) {
    if (!this.isAlive()) {
      return err({ kind: "browser_unavailable", message: "Browser session is no longer running." });
    }
    const timeoutMs = options.timeoutMs ?? 3e4;
    const spec = JSON.stringify({
      path,
      method: options.method ?? "GET",
      headers: options.headers ?? {},
      body: options.body,
      formFields: options.formFields
    });
    const expression = `(async () => {
      const spec = ${spec};
      const init = {
        method: spec.method,
        credentials: 'include',
        headers: Object.assign({ 'Accept': 'application/json' }, spec.headers),
      };
      if (spec.formFields) {
        const fd = new FormData();
        for (const [k, v] of Object.entries(spec.formFields)) {
          fd.append(k, v);
        }
        init.body = fd;
      } else if (spec.body !== undefined) {
        init.body = spec.body;
      }
      const resp = await fetch(spec.path, init);
      const bodyText = await resp.text();
      return {
        status: resp.status,
        contentType: resp.headers.get('content-type') || '',
        retryAfterHeader: resp.headers.get('retry-after') || undefined,
        bodyText,
      };
    })()`;
    try {
      const evaluated = await this.#conn.send(
        "Runtime.evaluate",
        {
          expression,
          awaitPromise: true,
          returnByValue: true
        },
        timeoutMs,
        this.#pageSessionId
      );
      if (evaluated.exceptionDetails) {
        const reason = evaluated.exceptionDetails.exception?.description ?? evaluated.exceptionDetails.text ?? "In-page fetch rejected";
        return err({ kind: "network_error", message: `In-page request to ${path} failed: ${reason}` });
      }
      const value = evaluated.result?.value;
      if (!value || typeof value.status !== "number") {
        return err({ kind: "network_error", message: `In-page request to ${path} returned an empty response.` });
      }
      return ok(value);
    } catch (error) {
      return err({
        kind: "browser_timeout",
        message: `In-page request to ${path} timed out or failed: ${error instanceof Error ? error.message : String(error)}`
      });
    }
  }
  async close() {
    if (this.#conn.isOpen()) {
      try {
        await this.#conn.send("Browser.close", {}, 3e3);
      } catch {
      }
      this.#conn.close();
    }
    if (!this.#exited) {
      await new Promise((resolve2) => {
        const timer = setTimeout(() => {
          try {
            this.#child.kill();
          } catch {
          }
          resolve2();
        }, 2e3);
        this.#child.once("exit", () => {
          clearTimeout(timer);
          resolve2();
        });
      });
    }
    if (this.#launcherDetached && this.#profileDir) {
      await waitForProfileLockClear(this.#profileDir, 2e3);
      try {
        rmSync(join3(this.#profileDir, "DevToolsActivePort"), { force: true });
      } catch {
      }
    }
  }
};
function candidateDevToolsActivePortFiles(platform = process.platform, env = process.env, home = homedir()) {
  if (platform === "win32") {
    const local = env.LOCALAPPDATA ?? join3(home, "AppData", "Local");
    return [
      { browser: "Chrome", path: join3(local, "Google", "Chrome", "User Data", "DevToolsActivePort") },
      { browser: "Edge", path: join3(local, "Microsoft", "Edge", "User Data", "DevToolsActivePort") },
      { browser: "Brave", path: join3(local, "BraveSoftware", "Brave-Browser", "User Data", "DevToolsActivePort") },
      { browser: "Chromium", path: join3(local, "Chromium", "User Data", "DevToolsActivePort") }
    ];
  }
  if (platform === "darwin") {
    const base = join3(home, "Library", "Application Support");
    return [
      { browser: "Chrome", path: join3(base, "Google", "Chrome", "DevToolsActivePort") },
      { browser: "Edge", path: join3(base, "Microsoft Edge", "DevToolsActivePort") },
      { browser: "Brave", path: join3(base, "BraveSoftware", "Brave-Browser", "DevToolsActivePort") },
      { browser: "Chromium", path: join3(base, "Chromium", "DevToolsActivePort") }
    ];
  }
  const cfg = env.XDG_CONFIG_HOME ?? join3(home, ".config");
  return [
    { browser: "Chrome", path: join3(cfg, "google-chrome", "DevToolsActivePort") },
    { browser: "Edge", path: join3(cfg, "microsoft-edge", "DevToolsActivePort") },
    { browser: "Brave", path: join3(cfg, "BraveSoftware", "Brave-Browser", "DevToolsActivePort") },
    { browser: "Chromium", path: join3(cfg, "chromium", "DevToolsActivePort") }
  ];
}
async function resolveCdpWsEndpoint(explicitCdpUrl) {
  if (explicitCdpUrl && explicitCdpUrl.trim().length > 0) {
    const trimmed = explicitCdpUrl.trim();
    if (trimmed.startsWith("ws://") || trimmed.startsWith("wss://")) {
      return ok({ browser: "Custom CDP", wsUrl: trimmed });
    }
    try {
      const versionUrl = new URL("/json/version", trimmed).toString();
      const resp = await fetch(versionUrl, { signal: AbortSignal.timeout(5e3) });
      if (!resp.ok) {
        return err({ kind: "browser_unavailable", message: `CDP discovery at ${versionUrl} returned HTTP ${resp.status}.` });
      }
      const data = await resp.json();
      if (!data.webSocketDebuggerUrl) {
        return err({ kind: "browser_unavailable", message: `CDP discovery at ${versionUrl} did not return webSocketDebuggerUrl.` });
      }
      return ok({ browser: "Custom CDP", wsUrl: data.webSocketDebuggerUrl });
    } catch (error) {
      return err({
        kind: "browser_unavailable",
        message: `Could not reach CDP endpoint ${trimmed}: ${error instanceof Error ? error.message : String(error)}`
      });
    }
  }
  for (const candidate of candidateDevToolsActivePortFiles()) {
    if (!existsSync2(candidate.path)) continue;
    try {
      const content = readFileSync(candidate.path, "utf8");
      const parsed = parseDevToolsActivePort(content);
      if (parsed.ok) {
        return ok({ browser: candidate.browser, wsUrl: parsed.value });
      }
    } catch {
    }
  }
  return err({
    kind: "browser_unavailable",
    message: 'No running Chrome/Edge remote-debugging session was found. Open chrome://inspect/#remote-debugging (or edge://inspect/#remote-debugging) in your already logged-in browser, toggle "Allow remote debugging", and retry.'
  });
}
function toCookieInputs(raw) {
  return raw.map((c) => ({
    name: c.name,
    value: c.value,
    domain: c.domain,
    path: c.path ?? "/",
    secure: Boolean(c.secure),
    httpOnly: Boolean(c.httpOnly),
    sameSite: c.sameSite === "Strict" || c.sameSite === "Lax" || c.sameSite === "None" ? c.sameSite : void 0,
    expires: typeof c.expires === "number" ? c.expires : void 0
  }));
}
async function readFabCookiesFromRunningBrowser(options = {}) {
  const endpoint = await resolveCdpWsEndpoint(options.cdpUrl);
  if (!endpoint.ok) return endpoint;
  const connectTimeoutMs = Math.max(options.timeoutMs ?? 6e4, 15e3);
  let conn;
  try {
    conn = await RawCdpConnection.connect(endpoint.value.wsUrl, connectTimeoutMs);
  } catch (error) {
    return err({
      kind: "browser_unavailable",
      message: `Could not connect to ${endpoint.value.browser} remote debugging (${error instanceof Error ? error.message : String(error)}). Make sure you clicked "Allow" on the browser's remote debugging confirmation prompt, or toggle chrome://inspect/#remote-debugging off and on again.`
    });
  }
  try {
    let rawCookies = [];
    try {
      const storageResp = await conn.send(
        "Storage.getCookies",
        {},
        15e3
      );
      if (Array.isArray(storageResp.cookies)) {
        rawCookies = storageResp.cookies;
      }
    } catch {
    }
    if (rawCookies.length === 0) {
      const targets = await conn.send("Target.getTargets", {}, 1e4);
      const pageTarget = targets.targetInfos?.find((t) => t.type === "page" && t.url.includes("fab.com")) ?? targets.targetInfos?.find((t) => t.type === "page");
      if (pageTarget) {
        const attached = await conn.send(
          "Target.attachToTarget",
          { targetId: pageTarget.targetId, flatten: true },
          1e4
        );
        try {
          const netResp = await conn.send(
            "Network.getCookies",
            { urls: ["https://www.fab.com", "https://fab.com"] },
            1e4,
            attached.sessionId
          );
          if (Array.isArray(netResp.cookies)) {
            rawCookies = netResp.cookies;
          }
        } finally {
          await conn.send("Target.detachFromTarget", { sessionId: attached.sessionId }, 5e3).catch(() => void 0);
        }
      }
    }
    const jar = SecretFabCookieJar.fromRawCookies(toCookieInputs(rawCookies));
    if (!jar.ok) return jar;
    return ok({ browser: endpoint.value.browser, cookies: jar.value });
  } catch (error) {
    return err({
      kind: "network_error",
      message: `Failed reading fab.com cookies from ${endpoint.value.browser}: ${error instanceof Error ? error.message : String(error)}`
    });
  } finally {
    conn.close();
  }
}

// src/infra/pairing-server.ts
import { createServer } from "node:http";
var PAIRING_PORTS = [47821, 47822, 47823, 47824, 47825];
var MAX_BODY_BYTES = 64 * 1024;
function isAllowedExtensionOrigin(origin) {
  if (!origin) return false;
  return origin.startsWith("chrome-extension://") || origin.startsWith("extension://") || origin.startsWith("moz-extension://");
}
function writeJson(res, status, origin, body) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store"
  };
  if (origin && isAllowedExtensionOrigin(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
    headers["Vary"] = "Origin";
  }
  res.writeHead(status, headers);
  res.end(JSON.stringify(body));
}
async function readBodyLimited(req) {
  return new Promise((resolve2) => {
    const chunks = [];
    let total = 0;
    let settled = false;
    req.on("data", (chunk) => {
      if (settled) return;
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        settled = true;
        resolve2(err({ kind: "parse_error", endpoint: "/sync-fab-session", message: "Sync payload too large." }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (settled) return;
      settled = true;
      resolve2(ok(Buffer.concat(chunks).toString("utf8")));
    });
    req.on("error", (error) => {
      if (settled) return;
      settled = true;
      resolve2(err({ kind: "network_error", message: `Failed reading sync request: ${error.message}` }));
    });
  });
}
async function bindFirstFreePort(server, ports) {
  for (const port of ports) {
    const bound = await new Promise((resolve2) => {
      const onError = () => {
        server.off("listening", onListening);
        resolve2(void 0);
      };
      const onListening = () => {
        server.off("error", onError);
        const addr = server.address();
        resolve2(typeof addr === "object" && addr ? addr.port : port);
      };
      server.once("error", onError);
      server.once("listening", onListening);
      server.listen(port, "127.0.0.1");
    });
    if (bound !== void 0) return ok(bound);
  }
  return err({
    kind: "io_error",
    message: `All local pairing ports (${ports.join(", ")}) are currently in use.`
  });
}
async function waitForExtensionPairing(options) {
  const ports = options.ports ?? PAIRING_PORTS;
  let resolved = false;
  let finishPromise;
  const done = new Promise(
    (resolve2) => {
      finishPromise = resolve2;
    }
  );
  let boundPort = 0;
  const server = createServer((req, res) => {
    const origin = req.headers.origin;
    const urlPath = (req.url ?? "/").split("?")[0];
    if (req.method === "OPTIONS") {
      if (!isAllowedExtensionOrigin(origin)) {
        writeJson(res, 403, void 0, { ok: false, error: "Forbidden origin" });
        return;
      }
      writeJson(res, 204, origin, {});
      return;
    }
    if (req.method === "GET" && urlPath === "/health") {
      writeJson(res, 200, origin, { ok: true, service: "fab-megascans-mcp", waitingForSync: !resolved });
      return;
    }
    if (req.method === "POST" && urlPath === "/sync-fab-session") {
      if (!isAllowedExtensionOrigin(origin)) {
        writeJson(res, 403, void 0, { ok: false, error: "Only the Fab & Megascans browser extension may sync cookies." });
        return;
      }
      void (async () => {
        const bodyRes = await readBodyLimited(req);
        if (!bodyRes.ok) {
          writeJson(res, 400, origin, { ok: false, error: bodyRes.error.message });
          return;
        }
        let json;
        try {
          json = JSON.parse(bodyRes.value);
        } catch {
          writeJson(res, 400, origin, { ok: false, error: "Invalid JSON body." });
          return;
        }
        const jar = parseExtensionSyncPayload(json);
        if (!jar.ok) {
          writeJson(res, 400, origin, { ok: false, error: jar.error.message });
          return;
        }
        const verified = await options.onCookiesReceived(jar.value);
        if (!verified.ok) {
          writeJson(res, 401, origin, { ok: false, error: verified.error.message });
          return;
        }
        const accountName = verified.value.status === "authenticated" ? verified.value.accountName : void 0;
        writeJson(res, 200, origin, {
          ok: true,
          syncedCookieCount: jar.value.count(),
          accountName
        });
        if (!resolved) {
          resolved = true;
          finishPromise(
            ok({
              port: boundPort,
              auth: verified.value,
              syncedCookieCount: jar.value.count()
            })
          );
        }
      })();
      return;
    }
    writeJson(res, 404, origin, { ok: false, error: "Not found" });
  });
  const bindRes = await bindFirstFreePort(server, ports);
  if (!bindRes.ok) {
    server.close();
    return bindRes;
  }
  boundPort = bindRes.value;
  options.onListening?.(boundPort);
  const timer = setTimeout(() => {
    if (resolved) return;
    resolved = true;
    finishPromise(
      err({
        kind: "browser_timeout",
        message: `Timed out waiting for a click in the "Fab & Megascans MCP Connect" browser extension after ${Math.round(options.timeoutMs / 1e3)}s.`
      })
    );
  }, options.timeoutMs);
  try {
    return await done;
  } finally {
    clearTimeout(timer);
    await new Promise((resolve2) => {
      server.close(() => resolve2());
    });
  }
}

// src/infra/fab-gateway.ts
var DEFAULT_IDLE_CLOSE_MS = 9e4;
function defaultSleep(ms) {
  return new Promise((resolve2) => setTimeout(resolve2, ms));
}
function parseJsonBody(endpoint, bodyText) {
  try {
    return ok(JSON.parse(bodyText));
  } catch (error) {
    return err({
      kind: "parse_error",
      endpoint,
      message: `Invalid JSON returned from ${endpoint}: ${error instanceof Error ? error.message : String(error)}`
    });
  }
}
var FabGateway = class {
  #config;
  #launchBrowser;
  #launchCleanLogin;
  #readRunningBrowserCookies;
  #now;
  #sleep;
  #idleCloseMs;
  #session;
  #idleTimer;
  #lastRequestAt = 0;
  #queue = Promise.resolve();
  constructor(deps) {
    this.#config = deps.config;
    this.#launchBrowser = deps.launchBrowser ?? ((opts) => CdpBrowserSession.launch(opts));
    this.#launchCleanLogin = deps.launchCleanLogin ?? launchCleanBrowserUntilClosed;
    this.#readRunningBrowserCookies = deps.readRunningBrowserCookies ?? readFabCookiesFromRunningBrowser;
    this.#now = deps.now ?? Date.now;
    this.#sleep = deps.sleep ?? defaultSleep;
    this.#idleCloseMs = deps.idleCloseMs ?? DEFAULT_IDLE_CLOSE_MS;
  }
  #serialize(work) {
    const next = this.#queue.then(work, work);
    this.#queue = next.then(
      () => void 0,
      () => void 0
    );
    return next;
  }
  async #paceRequests() {
    const interval = this.#config.requestIntervalMs;
    if (interval <= 0) return;
    const elapsed = this.#now() - this.#lastRequestAt;
    if (elapsed < interval) {
      await this.#sleep(interval - elapsed);
    }
    this.#lastRequestAt = this.#now();
  }
  #scheduleIdleClose() {
    if (this.#idleTimer) clearTimeout(this.#idleTimer);
    if (this.#idleCloseMs <= 0) return;
    this.#idleTimer = setTimeout(() => {
      void this.close();
    }, this.#idleCloseMs);
    this.#idleTimer.unref();
  }
  async #ensureBackgroundSession() {
    if (this.#session && this.#session.isAlive()) {
      this.#scheduleIdleClose();
      return ok(this.#session);
    }
    const browserPath = findBrowserExecutable(this.#config.browserExecutable);
    if (!browserPath.ok) return browserPath;
    const launched = await this.#launchBrowser({
      executablePath: browserPath.value,
      profileDir: this.#config.profileDir.toString(),
      visible: !this.#config.headlessSession,
      initialUrl: `${FAB_ORIGIN}/`
    });
    if (!launched.ok) return launched;
    const session = launched.value;
    const nav = await session.navigate(`${FAB_ORIGIN}/`, this.#config.requestTimeoutMs);
    if (!nav.ok) {
      await session.close();
      return nav;
    }
    this.#session = session;
    this.#scheduleIdleClose();
    return ok(session);
  }
  async #readCsrfToken(session) {
    const cookies = await session.getCookies([FAB_ORIGIN]);
    if (!cookies.ok) return cookies;
    const csrfCookie = cookies.value.find(
      (c) => c.name === "fab_csrftoken" || c.name === "csrftoken"
    );
    if (!csrfCookie) {
      return err({
        kind: "auth_required",
        message: "Missing Fab CSRF cookie. Run fab_login to refresh your browser session."
      });
    }
    const parsed = SecretCsrfToken.parse(csrfCookie.value);
    if (!parsed.ok) {
      return err({
        kind: "auth_required",
        message: "Invalid Fab CSRF cookie. Run fab_login to refresh your browser session."
      });
    }
    return ok(parsed.value);
  }
  async #probeAuthOnSession(session) {
    const pageInfo = await session.getPageInfo();
    if (pageInfo.ok) {
      const titleLower = pageInfo.value.title.toLowerCase();
      if (titleLower.includes("just a moment") || titleLower.includes("attention required")) {
        return {
          status: "verification_required",
          reason: "Fab.com is showing a human verification page in the browser."
        };
      }
    }
    const mePaths = ["/i/users/me", "/i/user/me"];
    for (const path of mePaths) {
      const resp = await session.fetchInPage(path, { timeoutMs: this.#config.requestTimeoutMs });
      if (!resp.ok) continue;
      const failure = detectHttpFailure(path, resp.value);
      if (failure?.kind === "verification_required") {
        return { status: "verification_required", reason: failure.message };
      }
      if (resp.value.status === 404) {
        continue;
      }
      if (resp.value.status === 401 || resp.value.status === 403) {
        return { status: "unauthenticated", reason: "Not signed in on Fab.com." };
      }
      if (resp.value.status >= 200 && resp.value.status < 300) {
        const parsedJson = parseJsonBody(path, resp.value.bodyText);
        if (parsedJson.ok) {
          const auth = parseAuthUserPayload(parsedJson.value);
          if (auth.status === "authenticated") return auth;
        }
      }
    }
    const cookies = await session.getCookies([FAB_ORIGIN]);
    if (cookies.ok) {
      const hasSession = cookies.value.some(
        (c) => c.name === "fab_sessionid" && c.value.trim().length > 0
      );
      if (hasSession) {
        return { status: "authenticated" };
      }
    }
    return { status: "unauthenticated", reason: "No active Fab.com login session found." };
  }
  async checkAuthStatus() {
    return this.#serialize(async () => {
      const session = await this.#ensureBackgroundSession();
      if (!session.ok) return session;
      return ok(await this.#probeAuthOnSession(session.value));
    });
  }
  async #installCookiesAndVerifyUnlocked(jar) {
    const session = await this.#ensureBackgroundSession();
    if (!session.ok) return session;
    const written = await session.value.setCookies(jar);
    if (!written.ok) return written;
    const reloaded = await session.value.navigate(`${FAB_ORIGIN}/`, this.#config.requestTimeoutMs);
    if (!reloaded.ok) return reloaded;
    const auth = await this.#probeAuthOnSession(session.value);
    if (auth.status === "authenticated") {
      await this.#closeUnlocked();
      return ok(auth);
    }
    if (auth.status === "verification_required") {
      return err({ kind: "verification_required", message: auth.reason });
    }
    return err({
      kind: "auth_required",
      message: "Synced fab.com cookies, but Fab.com still reports the session as unauthenticated. Make sure you are signed in on https://www.fab.com/ in your browser."
    });
  }
  async installSyncedCookies(jar) {
    return this.#serialize(() => this.#installCookiesAndVerifyUnlocked(jar));
  }
  async waitForExtensionSync(options = {}) {
    return this.#serialize(async () => {
      return waitForExtensionPairing({
        timeoutMs: options.timeoutMs ?? this.#config.loginTimeoutMs,
        onListening: options.onListening,
        onCookiesReceived: (jar) => this.#installCookiesAndVerifyUnlocked(jar)
      });
    });
  }
  async syncFromRunningBrowser(options = {}) {
    return this.#serialize(async () => {
      const read = await this.#readRunningBrowserCookies(options);
      if (!read.ok) return read;
      const verified = await this.#installCookiesAndVerifyUnlocked(read.value.cookies);
      if (!verified.ok) return verified;
      return ok({
        browser: read.value.browser,
        auth: verified.value,
        syncedCookieCount: read.value.cookies.count()
      });
    });
  }
  async importSessionFromText(rawText) {
    return this.#serialize(async () => {
      const parsed = parseImportedCookieText(rawText);
      if (!parsed.ok) return parsed;
      const verified = await this.#installCookiesAndVerifyUnlocked(parsed.value);
      if (!verified.ok) return verified;
      return ok({
        auth: verified.value,
        syncedCookieCount: parsed.value.count()
      });
    });
  }
  async interactiveLogin(timeoutMs) {
    return this.#serialize(async () => {
      await this.#closeUnlocked();
      const browserPath = findBrowserExecutable(this.#config.browserExecutable);
      if (!browserPath.ok) return browserPath;
      const loginRun = await this.#launchCleanLogin({
        executablePath: browserPath.value,
        profileDir: this.#config.profileDir.toString(),
        initialUrl: `${FAB_ORIGIN}/`,
        timeoutMs: timeoutMs ?? this.#config.loginTimeoutMs
      });
      if (!loginRun.ok) return loginRun;
      await this.#sleep(800);
      const verifySession = await this.#ensureBackgroundSession();
      if (!verifySession.ok) return verifySession;
      const auth = await this.#probeAuthOnSession(verifySession.value);
      if (auth.status === "authenticated") {
        return ok(auth);
      }
      if (auth.status === "verification_required") {
        return err({ kind: "verification_required", message: auth.reason });
      }
      return err({
        kind: "auth_required",
        message: "Browser closed, but no authenticated Fab.com session was detected. Please sign in completely on fab.com before closing the window."
      });
    });
  }
  async search(query) {
    return this.#serialize(async () => {
      const session = await this.#ensureBackgroundSession();
      if (!session.ok) return session;
      await this.#paceRequests();
      const path = buildSearchPath(query);
      const resp = await session.value.fetchInPage(path, {
        timeoutMs: this.#config.requestTimeoutMs
      });
      if (!resp.ok) return resp;
      const failure = detectHttpFailure(path, resp.value);
      if (failure) return err(failure);
      const json = parseJsonBody(path, resp.value.bodyText);
      if (!json.ok) return json;
      return parseSearchResponse(json.value);
    });
  }
  async searchLibrary(query) {
    return this.#serialize(async () => {
      const session = await this.#ensureBackgroundSession();
      if (!session.ok) return session;
      await this.#paceRequests();
      const path = buildLibrarySearchPath(query);
      const resp = await session.value.fetchInPage(path, {
        timeoutMs: this.#config.requestTimeoutMs
      });
      if (!resp.ok) return resp;
      const failure = detectHttpFailure(path, resp.value);
      if (failure) return err(failure);
      const json = parseJsonBody(path, resp.value.bodyText);
      if (!json.ok) return json;
      return parseLibraryResponse(json.value);
    });
  }
  async getAssetDetail(uid) {
    return this.#serialize(async () => {
      const session = await this.#ensureBackgroundSession();
      if (!session.ok) return session;
      await this.#paceRequests();
      const detailPath = buildListingDetailPath(uid);
      const detailResp = await session.value.fetchInPage(detailPath, {
        timeoutMs: this.#config.requestTimeoutMs
      });
      if (!detailResp.ok) return detailResp;
      const detailFailure = detectHttpFailure(detailPath, detailResp.value, uid.toString());
      if (detailFailure) return err(detailFailure);
      const detailJson = parseJsonBody(detailPath, detailResp.value.bodyText);
      if (!detailJson.ok) return detailJson;
      let formatsJson;
      await this.#paceRequests();
      const formatsPath = buildAssetFormatsPath(uid);
      const formatsResp = await session.value.fetchInPage(formatsPath, {
        timeoutMs: this.#config.requestTimeoutMs
      });
      if (formatsResp.ok && formatsResp.value.status >= 200 && formatsResp.value.status < 300) {
        const parsedFormats = parseJsonBody(formatsPath, formatsResp.value.bodyText);
        if (parsedFormats.ok) formatsJson = parsedFormats.value;
      }
      let stateJson;
      await this.#paceRequests();
      const statePath = buildListingsStatesPath(uid);
      const stateResp = await session.value.fetchInPage(statePath, {
        timeoutMs: this.#config.requestTimeoutMs
      });
      if (stateResp.ok && stateResp.value.status >= 200 && stateResp.value.status < 300) {
        const parsedState = parseJsonBody(statePath, stateResp.value.bodyText);
        if (parsedState.ok) stateJson = parsedState.value;
      }
      return parseListingDetail(detailJson.value, formatsJson, stateJson);
    });
  }
  async fetchAssetFormats(uid) {
    return this.#serialize(async () => {
      const session = await this.#ensureBackgroundSession();
      if (!session.ok) return session;
      await this.#paceRequests();
      const path = buildAssetFormatsPath(uid);
      const resp = await session.value.fetchInPage(path, {
        timeoutMs: this.#config.requestTimeoutMs
      });
      if (!resp.ok) return resp;
      const failure = detectHttpFailure(path, resp.value, uid.toString());
      if (failure) return err(failure);
      const json = parseJsonBody(path, resp.value.bodyText);
      if (!json.ok) return json;
      return parseAssetFormatsPayload(json.value);
    });
  }
  async claimFreeAsset(uid, offerId) {
    return this.#serialize(async () => {
      const session = await this.#ensureBackgroundSession();
      if (!session.ok) return session;
      const csrf = await this.#readCsrfToken(session.value);
      if (!csrf.ok) return csrf;
      await this.#paceRequests();
      const path = buildAddToLibraryPath(uid);
      const resp = await session.value.fetchInPage(path, {
        method: "POST",
        headers: {
          "X-CsrfToken": csrf.value.toHeaderValue(),
          "X-Requested-With": "XMLHttpRequest"
        },
        formFields: { offer_id: offerId },
        timeoutMs: this.#config.requestTimeoutMs
      });
      if (!resp.ok) return resp;
      if (resp.value.status === 409) return ok(void 0);
      const failure = detectHttpFailure(path, resp.value, uid.toString());
      if (failure) return err(failure);
      return ok(void 0);
    });
  }
  async resolveDownloadUrl(uid, formatCode, fileUid, fileName = "") {
    return this.#serialize(async () => {
      const session = await this.#ensureBackgroundSession();
      if (!session.ok) return session;
      await this.#paceRequests();
      const path = buildDownloadInfoPath(uid, formatCode, fileUid);
      const resp = await session.value.fetchInPage(path, {
        timeoutMs: this.#config.requestTimeoutMs
      });
      if (!resp.ok) return resp;
      const failure = detectHttpFailure(path, resp.value, uid.toString());
      if (failure) return err(failure);
      const json = parseJsonBody(path, resp.value.bodyText);
      if (!json.ok) return json;
      return parseDownloadInfo(json.value, path, uid.toString(), fileName);
    });
  }
  async downloadThumbnail(thumbnailUrl, targetPath) {
    try {
      const response = await fetch(thumbnailUrl, {
        signal: AbortSignal.timeout(this.#config.requestTimeoutMs)
      });
      if (!response.ok) {
        return err({
          kind: "network_error",
          message: `Thumbnail download returned HTTP ${response.status}.`
        });
      }
      const bytes = Buffer.from(await response.arrayBuffer());
      mkdirSync2(dirname(targetPath), { recursive: true });
      const tempPath = `${targetPath}.tmp-${process.pid}`;
      writeFileSync(tempPath, bytes);
      renameSync(tempPath, targetPath);
      return ok(targetPath);
    } catch (error) {
      return err({
        kind: "network_error",
        message: `Thumbnail download failed: ${error instanceof Error ? error.message : String(error)}`
      });
    }
  }
  async #closeUnlocked() {
    if (this.#idleTimer) {
      clearTimeout(this.#idleTimer);
      this.#idleTimer = void 0;
    }
    const active = this.#session;
    this.#session = void 0;
    if (active) {
      await active.close();
    }
  }
  async close() {
    await this.#serialize(() => this.#closeUnlocked());
  }
};

// src/app/native-host-main.ts
function writeNativeResponse(payload) {
  process.stdout.write(encodeNativeMessage(payload));
}
function readOneNativeMessage() {
  return new Promise((resolve2, reject) => {
    let buffer = Buffer.alloc(0);
    const onData = (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      const decoded = decodeNativeMessage(buffer);
      if (decoded.ok || decoded.error !== "incomplete") {
        cleanup();
        resolve2(buffer);
      }
    };
    const onEnd = () => {
      cleanup();
      resolve2(buffer);
    };
    const onError = (error) => {
      cleanup();
      reject(error);
    };
    const cleanup = () => {
      process.stdin.off("data", onData);
      process.stdin.off("end", onEnd);
      process.stdin.off("error", onError);
    };
    process.stdin.on("data", onData);
    process.stdin.once("end", onEnd);
    process.stdin.once("error", onError);
  });
}
async function main() {
  const parsedConfig = parseConfig(process.env, process.platform, homedir2());
  if (!parsedConfig.ok) {
    writeNativeResponse({ ok: false, error: "Invalid local configuration for fab-megascans-mcp." });
    return;
  }
  let rawBuffer;
  try {
    rawBuffer = await readOneNativeMessage();
  } catch (error) {
    writeNativeResponse({
      ok: false,
      error: `Failed reading native message: ${error instanceof Error ? error.message : String(error)}`
    });
    return;
  }
  const decoded = decodeNativeMessage(rawBuffer);
  if (!decoded.ok) {
    writeNativeResponse({
      ok: false,
      error: decoded.error === "incomplete" ? "Incomplete native message." : decoded.error.message
    });
    return;
  }
  const request = parseNativeRequest(decoded.value.message);
  if (!request.ok) {
    writeNativeResponse({ ok: false, error: request.error.message });
    return;
  }
  switch (request.value.type) {
    case "ping": {
      writeNativeResponse({
        ok: true,
        service: "fab-megascans-mcp",
        version: "0.1.0",
        mode: "native"
      });
      return;
    }
    case "sync": {
      const gateway = new FabGateway({ config: parsedConfig.value, idleCloseMs: 0 });
      try {
        const verified = await gateway.installSyncedCookies(request.value.cookies);
        if (!verified.ok) {
          writeNativeResponse({ ok: false, error: verified.error.message });
          return;
        }
        const accountName = verified.value.status === "authenticated" ? verified.value.accountName : void 0;
        writeNativeResponse({
          ok: true,
          mode: "native",
          syncedCookieCount: request.value.cookies.count(),
          accountName
        });
      } finally {
        await gateway.close();
      }
      return;
    }
    default:
      assertNever(request.value);
  }
}
await main();
