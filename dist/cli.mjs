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
      constructor(options2) {
        this._options = options2 || {};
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
      constructor(options2 = {}) {
        super();
        this._allowSynchronousEvents = options2.allowSynchronousEvents !== void 0 ? options2.allowSynchronousEvents : true;
        this._binaryType = options2.binaryType || BINARY_TYPES[0];
        this._extensions = options2.extensions || {};
        this._isServer = !!options2.isServer;
        this._maxBufferedChunks = options2.maxBufferedChunks | 0;
        this._maxFragments = options2.maxFragments | 0;
        this._maxPayload = options2.maxPayload | 0;
        this._skipUTF8Validation = !!options2.skipUTF8Validation;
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
      static frame(data, options2) {
        let mask;
        let merge = false;
        let offset = 2;
        let skipMasking = false;
        if (options2.mask) {
          mask = options2.maskBuffer || maskBuffer;
          if (options2.generateMask) {
            options2.generateMask(mask);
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
          if ((!options2.mask || skipMasking) && options2[kByteLength] !== void 0) {
            dataLength = options2[kByteLength];
          } else {
            data = Buffer.from(data);
            dataLength = data.length;
          }
        } else {
          dataLength = data.length;
          merge = options2.mask && options2.readOnly && !skipMasking;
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
        target[0] = options2.fin ? options2.opcode | 128 : options2.opcode;
        if (options2.rsv1) target[0] |= 64;
        target[1] = payloadLength;
        if (payloadLength === 126) {
          target.writeUInt16BE(dataLength, 2);
        } else if (payloadLength === 127) {
          target[2] = target[3] = 0;
          target.writeUIntBE(dataLength, 4, 6);
        }
        if (!options2.mask) {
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
        const options2 = {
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
          this.enqueue([this.dispatch, buf, false, options2, cb]);
        } else {
          this.sendFrame(_Sender.frame(buf, options2), cb);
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
        const options2 = {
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
            this.enqueue([this.getBlobData, data, false, options2, cb]);
          } else {
            this.getBlobData(data, false, options2, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options2, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options2), cb);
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
        const options2 = {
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
            this.enqueue([this.getBlobData, data, false, options2, cb]);
          } else {
            this.getBlobData(data, false, options2, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options2, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options2), cb);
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
      send(data, options2, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        let opcode = options2.binary ? 2 : 1;
        let rsv1 = options2.compress;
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
        if (options2.fin) this._firstFragment = true;
        const opts = {
          [kByteLength]: byteLength,
          fin: options2.fin,
          generateMask: this._generateMask,
          mask: options2.mask,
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
      getBlobData(blob, compress, options2, cb) {
        this._bufferedBytes += options2[kByteLength];
        this._state = GET_BLOB_DATA;
        blob.arrayBuffer().then((arrayBuffer) => {
          if (this._socket.destroyed) {
            const err2 = new Error(
              "The socket was closed while the blob was being read"
            );
            process.nextTick(callCallbacks, this, err2, cb);
            return;
          }
          this._bufferedBytes -= options2[kByteLength];
          const data = toBuffer(arrayBuffer);
          if (!compress) {
            this._state = DEFAULT;
            this.sendFrame(_Sender.frame(data, options2), cb);
            this.dequeue();
          } else {
            this.dispatch(data, compress, options2, cb);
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
      dispatch(data, compress, options2, cb) {
        if (!compress) {
          this.sendFrame(_Sender.frame(data, options2), cb);
          return;
        }
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        this._bufferedBytes += options2[kByteLength];
        this._state = DEFLATING;
        perMessageDeflate.compress(data, options2.fin, (_, buf) => {
          if (this._socket.destroyed) {
            const err2 = new Error(
              "The socket was closed while data was being compressed"
            );
            callCallbacks(this, err2, cb);
            return;
          }
          this._bufferedBytes -= options2[kByteLength];
          this._state = DEFAULT;
          options2.readOnly = false;
          this.sendFrame(_Sender.frame(buf, options2), cb);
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
      constructor(type, options2 = {}) {
        super(type);
        this[kCode] = options2.code === void 0 ? 0 : options2.code;
        this[kReason] = options2.reason === void 0 ? "" : options2.reason;
        this[kWasClean] = options2.wasClean === void 0 ? false : options2.wasClean;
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
      constructor(type, options2 = {}) {
        super(type);
        this[kError] = options2.error === void 0 ? null : options2.error;
        this[kMessage] = options2.message === void 0 ? "" : options2.message;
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
      constructor(type, options2 = {}) {
        super(type);
        this[kData] = options2.data === void 0 ? null : options2.data;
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
      addEventListener(type, handler, options2 = {}) {
        for (const listener of this.listeners(type)) {
          if (!options2[kForOnEventAttribute] && listener[kListener] === handler && !listener[kForOnEventAttribute]) {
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
        wrapper[kForOnEventAttribute] = !!options2[kForOnEventAttribute];
        wrapper[kListener] = handler;
        if (options2.once) {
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
    var { randomBytes, createHash: createHash2 } = __require("crypto");
    var { Duplex, Readable: Readable2 } = __require("stream");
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
      constructor(address, protocols, options2) {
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
            if (!options2 || options2.protocols === void 0) {
              protocols = [];
            } else if (Array.isArray(options2.protocols)) {
              protocols = options2.protocols;
            } else {
              protocols = [options2.protocols];
            }
          } else if (!Array.isArray(protocols)) {
            if (typeof protocols === "object" && protocols !== null) {
              options2 = protocols;
              if (options2.protocols === void 0) {
                protocols = [];
              } else if (Array.isArray(options2.protocols)) {
                protocols = options2.protocols;
              } else {
                protocols = [options2.protocols];
              }
            } else {
              protocols = [protocols];
            }
          }
          options2 = initAsClient(this, address, protocols, options2);
        } else {
          this._isServer = true;
        }
        if (options2.autoPong) {
          this._autoPong = true;
          this._autoPongComplete = () => autoPongComplete(this);
          this._pendingAutoPongs = 0;
          this._maxPendingAutoPongs = options2.maxPendingAutoPongs | 0;
        }
        this._closeTimeout = options2.closeTimeout;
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
      setSocket(socket, head, options2) {
        const receiver = new Receiver2({
          allowSynchronousEvents: options2.allowSynchronousEvents,
          binaryType: this.binaryType,
          extensions: this._extensions,
          isServer: this._isServer,
          maxBufferedChunks: options2.maxBufferedChunks,
          maxFragments: options2.maxFragments,
          maxPayload: options2.maxPayload,
          skipUTF8Validation: options2.skipUTF8Validation
        });
        const sender = new Sender2(socket, this._extensions, options2.generateMask);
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
      send(data, options2, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof options2 === "function") {
          cb = options2;
          options2 = {};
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
          ...options2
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
    function initAsClient(websocket, address, protocols, options2) {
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
        ...options2,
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
          const headers = options2 && options2.headers;
          options2 = { ...options2, headers: {} };
          if (headers) {
            for (const [key2, value] of Object.entries(headers)) {
              options2.headers[key2.toLowerCase()] = value;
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
        if (opts.auth && !options2.headers.authorization) {
          options2.headers.authorization = "Basic " + Buffer.from(opts.auth).toString("base64");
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
          initAsClient(websocket, addr, protocols, options2);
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
        const digest = createHash2("sha1").update(key + GUID).digest("base64");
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
    function netConnect(options2) {
      options2.path = options2.socketPath;
      return net.connect(options2);
    }
    function tlsConnect(options2) {
      options2.path = void 0;
      if (!options2.servername && options2.servername !== "") {
        options2.servername = net.isIP(options2.host) ? "" : options2.host;
      }
      return tls.connect(options2);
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
    function createWebSocketStream2(ws, options2) {
      let terminateOnDestroy = true;
      const duplex = new Duplex({
        ...options2,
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
    var { createHash: createHash2 } = __require("crypto");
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
      constructor(options2, callback) {
        super();
        options2 = {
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
          ...options2
        };
        if (options2.port == null && !options2.server && !options2.noServer || options2.port != null && (options2.server || options2.noServer) || options2.server && options2.noServer) {
          throw new TypeError(
            'One and only one of the "port", "server", or "noServer" options must be specified'
          );
        }
        if (options2.port != null) {
          this._server = http.createServer((req, res) => {
            const body = http.STATUS_CODES[426];
            res.writeHead(426, {
              "Content-Length": body.length,
              "Content-Type": "text/plain"
            });
            res.end(body);
          });
          this._server.listen(
            options2.port,
            options2.host,
            options2.backlog,
            callback
          );
        } else if (options2.server) {
          this._server = options2.server;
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
        if (options2.perMessageDeflate === true) options2.perMessageDeflate = {};
        if (options2.clientTracking) {
          this.clients = /* @__PURE__ */ new Set();
          this._shouldEmitClose = false;
        }
        this.options = options2;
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
        const digest = createHash2("sha1").update(key + GUID).digest("base64");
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

// node_modules/pend/index.js
var require_pend = __commonJS({
  "node_modules/pend/index.js"(exports, module) {
    module.exports = Pend;
    function Pend() {
      this.pending = 0;
      this.max = Infinity;
      this.listeners = [];
      this.waiting = [];
      this.error = null;
    }
    Pend.prototype.go = function(fn) {
      if (this.pending < this.max) {
        pendGo(this, fn);
      } else {
        this.waiting.push(fn);
      }
    };
    Pend.prototype.wait = function(cb) {
      if (this.pending === 0) {
        cb(this.error);
      } else {
        this.listeners.push(cb);
      }
    };
    Pend.prototype.hold = function() {
      return pendHold(this);
    };
    function pendHold(self) {
      self.pending += 1;
      var called = false;
      return onCb;
      function onCb(err2) {
        if (called) throw new Error("callback called twice");
        called = true;
        self.error = self.error || err2;
        self.pending -= 1;
        if (self.waiting.length > 0 && self.pending < self.max) {
          pendGo(self, self.waiting.shift());
        } else if (self.pending === 0) {
          var listeners = self.listeners;
          self.listeners = [];
          listeners.forEach(cbListener);
        }
      }
      function cbListener(listener) {
        listener(self.error);
      }
    }
    function pendGo(self, fn) {
      fn(pendHold(self));
    }
  }
});

// node_modules/yauzl/fd-slicer.js
var require_fd_slicer = __commonJS({
  "node_modules/yauzl/fd-slicer.js"(exports) {
    var fs = __require("fs");
    var util = __require("util");
    var stream = __require("stream");
    var Readable2 = stream.Readable;
    var PassThrough = stream.PassThrough;
    var Pend = require_pend();
    var EventEmitter = __require("events").EventEmitter;
    exports.BufferSlicer = BufferSlicer;
    exports.FdSlicer = FdSlicer;
    util.inherits(FdSlicer, EventEmitter);
    function FdSlicer(fd) {
      EventEmitter.call(this);
      this.fd = fd;
      this.pend = new Pend();
      this.pend.max = 1;
      this.refCount = 0;
    }
    FdSlicer.prototype.read = function(buffer, offset, length, position, callback) {
      var self = this;
      self.pend.go(function(cb) {
        fs.read(self.fd, buffer, offset, length, position, function(err2, bytesRead, buffer2) {
          cb();
          callback(err2, bytesRead, buffer2);
        });
      });
    };
    FdSlicer.prototype.createReadStream = function(options2) {
      return new ReadStream(this, options2);
    };
    FdSlicer.prototype.ref = function() {
      this.refCount += 1;
    };
    FdSlicer.prototype.unref = function() {
      var self = this;
      self.refCount -= 1;
      if (self.refCount < 0) throw new Error("invalid unref");
      if (self.refCount > 0) return;
      fs.close(self.fd, onCloseDone);
      function onCloseDone(err2) {
        if (err2) {
          self.emit("error", err2);
        } else {
          self.emit("close");
        }
      }
    };
    util.inherits(ReadStream, Readable2);
    function ReadStream(context, options2) {
      options2 = options2 || {};
      Readable2.call(this, options2);
      this.context = context;
      this.context.ref();
      this.start = options2.start || 0;
      this.endOffset = options2.end;
      this.pos = this.start;
    }
    ReadStream.prototype._read = function(n) {
      var self = this;
      var toRead = Math.min(self._readableState.highWaterMark, n);
      if (self.endOffset != null) {
        toRead = Math.min(toRead, self.endOffset - self.pos);
      }
      if (toRead <= 0) {
        self.push(null);
        this._cleanup();
        return;
      }
      self.context.pend.go(function(cb) {
        var buffer = Buffer.allocUnsafe(toRead);
        fs.read(self.context.fd, buffer, 0, toRead, self.pos, function(err2, bytesRead) {
          if (err2) {
            self.destroy(err2);
          } else if (bytesRead === 0) {
            self.push(null);
            self._cleanup();
          } else {
            self.pos += bytesRead;
            self.push(buffer.slice(0, bytesRead));
          }
          cb();
        });
      });
    };
    ReadStream.prototype._destroy = function(err2, cb) {
      this._cleanup();
      cb(err2);
    };
    ReadStream.prototype._cleanup = function() {
      if (this.context != null) {
        this.context.unref();
        this.context = null;
      }
    };
    util.inherits(BufferSlicer, EventEmitter);
    function BufferSlicer(buffer) {
      EventEmitter.call(this);
      this.refCount = 0;
      this.buffer = buffer;
    }
    BufferSlicer.prototype.read = function(buffer, offset, length, position, callback) {
      if (!(0 <= offset && offset <= buffer.length)) throw new RangeError("offset outside buffer: 0 <= " + offset + " <= " + buffer.length);
      if (position < 0) throw new RangeError("position is negative: " + position);
      if (offset + length > buffer.length) {
        length = buffer.length - offset;
      }
      if (position + length > this.buffer.length) {
        length = this.buffer.length - position;
      }
      if (length <= 0) {
        setImmediate(function() {
          callback(null, 0);
        });
        return;
      }
      this.buffer.copy(buffer, offset, position, position + length);
      setImmediate(function() {
        callback(null, length);
      });
    };
    BufferSlicer.prototype.createReadStream = function(options2) {
      options2 = options2 || {};
      var readStream = new PassThrough(options2);
      readStream.start = options2.start || 0;
      readStream.endOffset = options2.end;
      readStream.pos = readStream.endOffset || this.buffer.length;
      var entireSlice = this.buffer.slice(readStream.start, readStream.pos);
      var maxChunkSize = 65536;
      var offset = 0;
      while (true) {
        var nextOffset = offset + maxChunkSize;
        if (nextOffset >= entireSlice.length) {
          if (offset < entireSlice.length) {
            readStream.write(entireSlice.slice(offset, entireSlice.length));
          }
          break;
        }
        readStream.write(entireSlice.slice(offset, nextOffset));
        offset = nextOffset;
      }
      readStream.end();
      return readStream;
    };
    BufferSlicer.prototype.ref = function() {
      this.refCount += 1;
    };
    BufferSlicer.prototype.unref = function() {
      this.refCount -= 1;
      if (this.refCount < 0) {
        throw new Error("invalid unref");
      }
    };
  }
});

// node_modules/yauzl/crc32.js
var require_crc32 = __commonJS({
  "node_modules/yauzl/crc32.js"(exports, module) {
    var CRC_TABLE = new Int32Array([
      0,
      1996959894,
      3993919788,
      2567524794,
      124634137,
      1886057615,
      3915621685,
      2657392035,
      249268274,
      2044508324,
      3772115230,
      2547177864,
      162941995,
      2125561021,
      3887607047,
      2428444049,
      498536548,
      1789927666,
      4089016648,
      2227061214,
      450548861,
      1843258603,
      4107580753,
      2211677639,
      325883990,
      1684777152,
      4251122042,
      2321926636,
      335633487,
      1661365465,
      4195302755,
      2366115317,
      997073096,
      1281953886,
      3579855332,
      2724688242,
      1006888145,
      1258607687,
      3524101629,
      2768942443,
      901097722,
      1119000684,
      3686517206,
      2898065728,
      853044451,
      1172266101,
      3705015759,
      2882616665,
      651767980,
      1373503546,
      3369554304,
      3218104598,
      565507253,
      1454621731,
      3485111705,
      3099436303,
      671266974,
      1594198024,
      3322730930,
      2970347812,
      795835527,
      1483230225,
      3244367275,
      3060149565,
      1994146192,
      31158534,
      2563907772,
      4023717930,
      1907459465,
      112637215,
      2680153253,
      3904427059,
      2013776290,
      251722036,
      2517215374,
      3775830040,
      2137656763,
      141376813,
      2439277719,
      3865271297,
      1802195444,
      476864866,
      2238001368,
      4066508878,
      1812370925,
      453092731,
      2181625025,
      4111451223,
      1706088902,
      314042704,
      2344532202,
      4240017532,
      1658658271,
      366619977,
      2362670323,
      4224994405,
      1303535960,
      984961486,
      2747007092,
      3569037538,
      1256170817,
      1037604311,
      2765210733,
      3554079995,
      1131014506,
      879679996,
      2909243462,
      3663771856,
      1141124467,
      855842277,
      2852801631,
      3708648649,
      1342533948,
      654459306,
      3188396048,
      3373015174,
      1466479909,
      544179635,
      3110523913,
      3462522015,
      1591671054,
      702138776,
      2966460450,
      3352799412,
      1504918807,
      783551873,
      3082640443,
      3233442989,
      3988292384,
      2596254646,
      62317068,
      1957810842,
      3939845945,
      2647816111,
      81470997,
      1943803523,
      3814918930,
      2489596804,
      225274430,
      2053790376,
      3826175755,
      2466906013,
      167816743,
      2097651377,
      4027552580,
      2265490386,
      503444072,
      1762050814,
      4150417245,
      2154129355,
      426522225,
      1852507879,
      4275313526,
      2312317920,
      282753626,
      1742555852,
      4189708143,
      2394877945,
      397917763,
      1622183637,
      3604390888,
      2714866558,
      953729732,
      1340076626,
      3518719985,
      2797360999,
      1068828381,
      1219638859,
      3624741850,
      2936675148,
      906185462,
      1090812512,
      3747672003,
      2825379669,
      829329135,
      1181335161,
      3412177804,
      3160834842,
      628085408,
      1382605366,
      3423369109,
      3138078467,
      570562233,
      1426400815,
      3317316542,
      2998733608,
      733239954,
      1555261956,
      3268935591,
      3050360625,
      752459403,
      1541320221,
      2607071920,
      3965973030,
      1969922972,
      40735498,
      2617837225,
      3943577151,
      1913087877,
      83908371,
      2512341634,
      3803740692,
      2075208622,
      213261112,
      2463272603,
      3855990285,
      2094854071,
      198958881,
      2262029012,
      4057260610,
      1759359992,
      534414190,
      2176718541,
      4139329115,
      1873836001,
      414664567,
      2282248934,
      4279200368,
      1711684554,
      285281116,
      2405801727,
      4167216745,
      1634467795,
      376229701,
      2685067896,
      3608007406,
      1308918612,
      956543938,
      2808555105,
      3495958263,
      1231636301,
      1047427035,
      2932959818,
      3654703836,
      1088359270,
      936918e3,
      2847714899,
      3736837829,
      1202900863,
      817233897,
      3183342108,
      3401237130,
      1404277552,
      615818150,
      3134207493,
      3453421203,
      1423857449,
      601450431,
      3009837614,
      3294710456,
      1567103746,
      711928724,
      3020668471,
      3272380065,
      1510334235,
      755167117
    ]);
    function crc32(buf) {
      let crc = -1;
      for (let x of buf) {
        crc = CRC_TABLE[(crc ^ x) & 255] ^ crc >>> 8;
      }
      return (crc ^ -1) >>> 0;
    }
    module.exports = crc32;
  }
});

// node_modules/yauzl/index.js
var require_yauzl = __commonJS({
  "node_modules/yauzl/index.js"(exports) {
    var fs = __require("fs");
    var zlib = __require("zlib");
    var fd_slicer = require_fd_slicer();
    var util = __require("util");
    var EventEmitter = __require("events").EventEmitter;
    var Transform = __require("stream").Transform;
    var PassThrough = __require("stream").PassThrough;
    var Writable = __require("stream").Writable;
    var crc32 = typeof zlib.crc32 === "function" ? zlib.crc32 : require_crc32();
    exports.open = open;
    exports.fromFd = fromFd;
    exports.fromBuffer = fromBuffer;
    exports.fromRandomAccessReader = fromRandomAccessReader;
    exports.openPromise = openPromise;
    exports.fromFdPromise = fromFdPromise;
    exports.fromBufferPromise = fromBufferPromise;
    exports.fromRandomAccessReaderPromise = fromRandomAccessReaderPromise;
    exports.dosDateTimeToDate = dosDateTimeToDate;
    exports.getFileNameLowLevel = getFileNameLowLevel;
    exports.validateFileName = validateFileName;
    exports.parseExtraFields = parseExtraFields;
    exports.ZipFile = ZipFile;
    exports.Entry = Entry;
    exports.LocalFileHeader = LocalFileHeader;
    exports.RandomAccessReader = RandomAccessReader;
    function openPromise(path, options2) {
      return new Promise((resolve4, reject) => {
        open(path, { ...options2, lazyEntries: true }, function(err2, zipfile) {
          if (err2) return reject(err2);
          resolve4(zipfile);
        });
      });
    }
    function fromFdPromise(fd, options2) {
      return new Promise((resolve4, reject) => {
        fromFd(fd, { ...options2, lazyEntries: true }, function(err2, zipfile) {
          if (err2) return reject(err2);
          resolve4(zipfile);
        });
      });
    }
    function fromBufferPromise(buffer, options2) {
      return new Promise((resolve4, reject) => {
        fromBuffer(buffer, { ...options2, lazyEntries: true }, function(err2, zipfile) {
          if (err2) return reject(err2);
          resolve4(zipfile);
        });
      });
    }
    function fromRandomAccessReaderPromise(reader, totalSize, options2) {
      return new Promise((resolve4, reject) => {
        fromRandomAccessReader(reader, totalSize, { ...options2, lazyEntries: true }, function(err2, zipfile) {
          if (err2) return reject(err2);
          resolve4(zipfile);
        });
      });
    }
    function open(path, options2, callback) {
      if (typeof options2 === "function") {
        callback = options2;
        options2 = null;
      }
      if (options2 == null) options2 = {};
      if (options2.autoClose == null) options2.autoClose = true;
      if (options2.lazyEntries == null) options2.lazyEntries = false;
      if (options2.decodeStrings == null) options2.decodeStrings = true;
      if (options2.validateEntrySizes == null) options2.validateEntrySizes = true;
      if (options2.strictFileNames == null) options2.strictFileNames = false;
      if (callback == null) callback = defaultCallback;
      fs.open(path, "r", function(err2, fd) {
        if (err2) return callback(err2);
        fromFd(fd, options2, function(err3, zipfile) {
          if (err3) fs.close(fd, defaultCallback);
          callback(err3, zipfile);
        });
      });
    }
    function fromFd(fd, options2, callback) {
      if (typeof options2 === "function") {
        callback = options2;
        options2 = null;
      }
      if (options2 == null) options2 = {};
      if (options2.autoClose == null) options2.autoClose = false;
      if (options2.lazyEntries == null) options2.lazyEntries = false;
      if (options2.decodeStrings == null) options2.decodeStrings = true;
      if (options2.validateEntrySizes == null) options2.validateEntrySizes = true;
      if (options2.strictFileNames == null) options2.strictFileNames = false;
      if (callback == null) callback = defaultCallback;
      fs.fstat(fd, function(err2, stats) {
        if (err2) return callback(err2);
        var reader = new fd_slicer.FdSlicer(fd);
        fromRandomAccessReader(reader, stats.size, options2, callback);
      });
    }
    function fromBuffer(buffer, options2, callback) {
      if (typeof options2 === "function") {
        callback = options2;
        options2 = null;
      }
      if (options2 == null) options2 = {};
      options2.autoClose = false;
      if (options2.lazyEntries == null) options2.lazyEntries = false;
      if (options2.decodeStrings == null) options2.decodeStrings = true;
      if (options2.validateEntrySizes == null) options2.validateEntrySizes = true;
      if (options2.strictFileNames == null) options2.strictFileNames = false;
      var reader = new fd_slicer.BufferSlicer(buffer);
      fromRandomAccessReader(reader, buffer.length, options2, callback);
    }
    function fromRandomAccessReader(reader, totalSize, options2, callback) {
      if (typeof options2 === "function") {
        callback = options2;
        options2 = null;
      }
      if (options2 == null) options2 = {};
      if (options2.autoClose == null) options2.autoClose = true;
      if (options2.lazyEntries == null) options2.lazyEntries = false;
      if (options2.decodeStrings == null) options2.decodeStrings = true;
      var decodeStrings = !!options2.decodeStrings;
      if (options2.validateEntrySizes == null) options2.validateEntrySizes = true;
      if (options2.strictFileNames == null) options2.strictFileNames = false;
      if (callback == null) callback = defaultCallback;
      if (typeof totalSize !== "number") throw new Error("expected totalSize parameter to be a number");
      if (totalSize > Number.MAX_SAFE_INTEGER) {
        throw new Error("zip file too large. only file sizes up to 2^52 are supported due to JavaScript's Number type being an IEEE 754 double.");
      }
      reader.ref();
      var eocdrWithoutCommentSize = 22;
      var zip64EocdlSize = 20;
      var maxCommentSize = 65535;
      var bufferSize = Math.min(zip64EocdlSize + eocdrWithoutCommentSize + maxCommentSize, totalSize);
      var buffer = newBuffer(bufferSize);
      var bufferReadStart = totalSize - buffer.length;
      readAndAssertNoEof(reader, buffer, 0, bufferSize, bufferReadStart, function(err2) {
        if (err2) return callback(err2);
        for (var i = bufferSize - eocdrWithoutCommentSize; i >= 0; i -= 1) {
          if (buffer.readUInt32LE(i) !== 101010256) continue;
          var eocdrBuffer = buffer.subarray(i);
          var diskNumber = eocdrBuffer.readUInt16LE(4);
          var entryCount = eocdrBuffer.readUInt16LE(10);
          var centralDirectoryOffset = eocdrBuffer.readUInt32LE(16);
          var commentLength = eocdrBuffer.readUInt16LE(20);
          var expectedCommentLength = eocdrBuffer.length - eocdrWithoutCommentSize;
          if (commentLength !== expectedCommentLength) {
            return callback(new Error("Invalid comment length. Expected: " + expectedCommentLength + ". Found: " + commentLength + ". Are there extra bytes at the end of the file? Or is the end of central dir signature `PK\u263A\u263B` in the comment?"));
          }
          var comment = decodeStrings ? decodeBuffer(eocdrBuffer.subarray(22), false) : eocdrBuffer.subarray(22);
          if (i - zip64EocdlSize >= 0 && buffer.readUInt32LE(i - zip64EocdlSize) === 117853008) {
            var zip64EocdlBuffer = buffer.subarray(i - zip64EocdlSize, i - zip64EocdlSize + zip64EocdlSize);
            var zip64EocdrOffset = readUInt64LE(zip64EocdlBuffer, 8);
            var zip64EocdrBuffer = newBuffer(56);
            return readAndAssertNoEof(reader, zip64EocdrBuffer, 0, zip64EocdrBuffer.length, zip64EocdrOffset, function(err3) {
              if (err3) return callback(err3);
              if (zip64EocdrBuffer.readUInt32LE(0) !== 101075792) {
                return callback(new Error("invalid zip64 end of central directory record signature"));
              }
              diskNumber = zip64EocdrBuffer.readUInt32LE(16);
              if (diskNumber !== 0) {
                return callback(new Error("multi-disk zip files are not supported: found disk number: " + diskNumber));
              }
              entryCount = readUInt64LE(zip64EocdrBuffer, 32);
              centralDirectoryOffset = readUInt64LE(zip64EocdrBuffer, 48);
              return callback(null, new ZipFile(reader, centralDirectoryOffset, totalSize, entryCount, comment, options2.autoClose, options2.lazyEntries, decodeStrings, options2.validateEntrySizes, options2.strictFileNames));
            });
          }
          if (diskNumber !== 0) {
            return callback(new Error("multi-disk zip files are not supported: found disk number: " + diskNumber));
          }
          return callback(null, new ZipFile(reader, centralDirectoryOffset, totalSize, entryCount, comment, options2.autoClose, options2.lazyEntries, decodeStrings, options2.validateEntrySizes, options2.strictFileNames));
        }
        callback(new Error("End of central directory record signature not found. Either not a zip file, or file is truncated."));
      });
    }
    util.inherits(ZipFile, EventEmitter);
    function ZipFile(reader, centralDirectoryOffset, fileSize, entryCount, comment, autoClose, lazyEntries, decodeStrings, validateEntrySizes, strictFileNames) {
      var self = this;
      EventEmitter.call(self);
      self.reader = reader;
      self.reader.on("error", function(err2) {
        emitError(self, err2);
      });
      self.reader.once("close", function() {
        self.emit("close");
      });
      self.readEntryCursor = centralDirectoryOffset;
      self.fileSize = fileSize;
      self.entryCount = entryCount;
      self.comment = comment;
      self.entriesRead = 0;
      self.autoClose = !!autoClose;
      self.lazyEntries = !!lazyEntries;
      self.decodeStrings = !!decodeStrings;
      self.validateEntrySizes = !!validateEntrySizes;
      self.strictFileNames = !!strictFileNames;
      self.isOpen = true;
      self.emittedError = false;
      self.hasEachEntryBeenCalled = false;
      if (!self.lazyEntries) self._readEntry();
    }
    ZipFile.prototype.close = function() {
      if (!this.isOpen) return;
      this.isOpen = false;
      this.reader.unref();
    };
    function emitErrorAndAutoClose(self, err2) {
      if (self.autoClose) self.close();
      emitError(self, err2);
    }
    function emitError(self, err2) {
      if (self.emittedError) return;
      self.emittedError = true;
      self.emit("error", err2);
    }
    ZipFile.prototype.readEntry = function() {
      if (!this.lazyEntries) throw new Error("readEntry() called without lazyEntries:true");
      this._readEntry();
    };
    ZipFile.prototype._readEntry = function() {
      var self = this;
      if (self.entryCount === self.entriesRead) {
        setImmediate(function() {
          if (self.autoClose) self.close();
          if (self.emittedError) return;
          self.emit("end");
        });
        return;
      }
      if (self.emittedError) return;
      var buffer = newBuffer(46);
      readAndAssertNoEof(self.reader, buffer, 0, buffer.length, self.readEntryCursor, function(err2) {
        if (err2) return emitErrorAndAutoClose(self, err2);
        if (self.emittedError) return;
        var entry = new Entry();
        var signature = buffer.readUInt32LE(0);
        if (signature !== 33639248) return emitErrorAndAutoClose(self, new Error("invalid central directory file header signature: 0x" + signature.toString(16)));
        entry.versionMadeBy = buffer.readUInt16LE(4);
        entry.versionNeededToExtract = buffer.readUInt16LE(6);
        entry.generalPurposeBitFlag = buffer.readUInt16LE(8);
        entry.compressionMethod = buffer.readUInt16LE(10);
        entry.lastModFileTime = buffer.readUInt16LE(12);
        entry.lastModFileDate = buffer.readUInt16LE(14);
        entry.crc32 = buffer.readUInt32LE(16);
        entry.compressedSize = buffer.readUInt32LE(20);
        entry.uncompressedSize = buffer.readUInt32LE(24);
        entry.fileNameLength = buffer.readUInt16LE(28);
        entry.extraFieldLength = buffer.readUInt16LE(30);
        entry.fileCommentLength = buffer.readUInt16LE(32);
        entry.internalFileAttributes = buffer.readUInt16LE(36);
        entry.externalFileAttributes = buffer.readUInt32LE(38);
        entry.relativeOffsetOfLocalHeader = buffer.readUInt32LE(42);
        if (entry.generalPurposeBitFlag & 64) return emitErrorAndAutoClose(self, new Error("strong encryption is not supported"));
        self.readEntryCursor += 46;
        buffer = newBuffer(entry.fileNameLength + entry.extraFieldLength + entry.fileCommentLength);
        readAndAssertNoEof(self.reader, buffer, 0, buffer.length, self.readEntryCursor, function(err3) {
          if (err3) return emitErrorAndAutoClose(self, err3);
          if (self.emittedError) return;
          entry.fileNameRaw = buffer.subarray(0, entry.fileNameLength);
          var fileCommentStart = entry.fileNameLength + entry.extraFieldLength;
          entry.extraFieldRaw = buffer.subarray(entry.fileNameLength, fileCommentStart);
          entry.fileCommentRaw = buffer.subarray(fileCommentStart, fileCommentStart + entry.fileCommentLength);
          try {
            entry.extraFields = parseExtraFields(entry.extraFieldRaw);
          } catch (err4) {
            return emitErrorAndAutoClose(self, err4);
          }
          if (self.decodeStrings) {
            var isUtf8 = (entry.generalPurposeBitFlag & 2048) !== 0;
            entry.fileComment = decodeBuffer(entry.fileCommentRaw, isUtf8);
            entry.fileName = getFileNameLowLevel(entry.generalPurposeBitFlag, entry.fileNameRaw, entry.extraFields, self.strictFileNames);
            var errorMessage = validateFileName(entry.fileName);
            if (errorMessage != null) return emitErrorAndAutoClose(self, new Error(errorMessage));
          } else {
            entry.fileComment = entry.fileCommentRaw;
            entry.fileName = entry.fileNameRaw;
          }
          entry.comment = entry.fileComment;
          self.readEntryCursor += buffer.length;
          self.entriesRead += 1;
          for (var i = 0; i < entry.extraFields.length; i++) {
            var extraField = entry.extraFields[i];
            if (extraField.id !== 1) continue;
            var zip64EiefBuffer = extraField.data;
            var index = 0;
            if (entry.uncompressedSize === 4294967295) {
              if (index + 8 > zip64EiefBuffer.length) {
                return emitErrorAndAutoClose(self, new Error("zip64 extended information extra field does not include uncompressed size"));
              }
              entry.uncompressedSize = readUInt64LE(zip64EiefBuffer, index);
              index += 8;
            }
            if (entry.compressedSize === 4294967295) {
              if (index + 8 > zip64EiefBuffer.length) {
                return emitErrorAndAutoClose(self, new Error("zip64 extended information extra field does not include compressed size"));
              }
              entry.compressedSize = readUInt64LE(zip64EiefBuffer, index);
              index += 8;
            }
            if (entry.relativeOffsetOfLocalHeader === 4294967295) {
              if (index + 8 > zip64EiefBuffer.length) {
                return emitErrorAndAutoClose(self, new Error("zip64 extended information extra field does not include relative header offset"));
              }
              entry.relativeOffsetOfLocalHeader = readUInt64LE(zip64EiefBuffer, index);
              index += 8;
            }
            break;
          }
          if (self.validateEntrySizes && entry.compressionMethod === 0) {
            var expectedCompressedSize = entry.uncompressedSize;
            if (entry.isEncrypted()) {
              expectedCompressedSize += 12;
            }
            if (entry.compressedSize !== expectedCompressedSize) {
              var msg = "compressed/uncompressed size mismatch for stored file: " + entry.compressedSize + " != " + entry.uncompressedSize;
              return emitErrorAndAutoClose(self, new Error(msg));
            }
          }
          self.emit("entry", entry);
          if (!self.lazyEntries) self._readEntry();
        });
      });
    };
    ZipFile.prototype.eachEntry = function() {
      const self = this;
      if (!self.lazyEntries) throw new Error("eachEntry() requires lazyEntries: true");
      if (self.hasEachEntryBeenCalled) throw new Error("eachEntry() must only be called once per ZipFile");
      self.hasEachEntryBeenCalled = true;
      let pendingResolveReject = null;
      self.on("entry", onEntry);
      self.on("end", onEnd);
      self.on("error", onError);
      function cleanup() {
        self.removeListener("entry", onEntry);
        self.removeListener("end", onEnd);
        self.removeListener("error", onError);
        if (self.autoClose) self.close();
      }
      function onEntry(entry) {
        let { resolve: resolve4 } = pendingResolveReject;
        pendingResolveReject = null;
        resolve4({ value: entry });
      }
      function onEnd() {
        let { resolve: resolve4 } = pendingResolveReject;
        pendingResolveReject = null;
        cleanup();
        resolve4({ done: true });
      }
      function onError(err2) {
        let { reject } = pendingResolveReject;
        pendingResolveReject = null;
        cleanup();
        reject(err2);
      }
      return {
        [Symbol.asyncIterator]() {
          return this;
        },
        next() {
          const promise = new Promise((resolve4, reject) => {
            if (pendingResolveReject != null) throw new Error("next() called before previous Promise was resolved.");
            pendingResolveReject = { resolve: resolve4, reject };
          });
          self.readEntry();
          return promise;
        },
        return(value) {
          cleanup();
          return Promise.resolve({ done: true, value });
        },
        throw(value) {
          cleanup();
          return Promise.reject(value);
        }
      };
    };
    ZipFile.prototype.openReadStream = function(entry, options2, callback) {
      var self = this;
      var relativeStart = 0;
      var relativeEnd = entry.compressedSize;
      if (callback == null) {
        callback = options2;
        options2 = null;
      }
      if (options2 == null) {
        options2 = {};
      } else {
        if (options2.decodeFileData === false) {
          if (options2.decrypt != null) {
            throw new Error("cannot use options.decrypt when options.decodeFileData === false");
          }
          if (options2.decompress != null) {
            throw new Error("cannot use options.decompress when options.decodeFileData === false");
          }
        } else {
          if (options2.decrypt != null) {
            if (!entry.isEncrypted()) {
              throw new Error("options.decrypt can only be specified for encrypted entries. See also option decodeFileData.");
            }
            if (options2.decrypt !== false) throw new Error("invalid options.decrypt value: " + options2.decrypt);
            if (entry.isCompressed()) {
              if (options2.decompress !== false) throw new Error("entry is encrypted and compressed, and options.decompress !== false. See also option decodeFileData.");
            }
          }
          if (options2.decompress != null) {
            if (!entry.isCompressed()) {
              throw new Error("options.decompress can only be specified for compressed entries. See also option decodeFileData.");
            }
            if (!(options2.decompress === false || options2.decompress === true)) {
              throw new Error("invalid options.decompress value: " + options2.decompress);
            }
            decompress = options2.decompress;
          }
        }
        if (options2.start != null) {
          relativeStart = options2.start;
          if (relativeStart < 0) throw new Error("options.start < 0");
          if (relativeStart > entry.compressedSize) throw new Error("options.start > entry.compressedSize");
        }
        if (options2.end != null) {
          relativeEnd = options2.end;
          if (relativeEnd < 0) throw new Error("options.end < 0");
          if (relativeEnd > entry.compressedSize) throw new Error("options.end > entry.compressedSize");
          if (relativeEnd < relativeStart) throw new Error("options.end < options.start");
        }
      }
      var rawMode = options2.decodeFileData === false || // Explicitly requested raw.
      (entry.compressionMethod === 0 || // Naturally without compression.
      entry.compressionMethod === 8 && options2.decompress === false) && (!entry.isEncrypted() || // Naturally without encryption.
      options2.decrypt === false);
      if (options2.start != null || options2.end != null) {
        if (!rawMode) throw new Error("start/end range require options.decodeFileData === false for non-trivial encoded entries.");
      }
      if (!self.isOpen) return callback(new Error("closed"));
      if (entry.isEncrypted() && !rawMode) {
        if (options2.decrypt !== false) return callback(new Error("entry is encrypted, and options.decodeFileData !== false"));
      }
      var decompress;
      if (rawMode) {
        decompress = false;
      } else if (entry.compressionMethod === 8) {
        decompress = options2.decodeFileData !== true;
      } else {
        return callback(new Error("unsupported compression method: " + entry.compressionMethod));
      }
      self.readLocalFileHeader(entry, { minimal: true }, function(err2, localFileHeader) {
        if (err2) return callback(err2);
        self.openReadStreamLowLevel(
          localFileHeader.fileDataStart,
          entry.compressedSize,
          relativeStart,
          relativeEnd,
          decompress,
          entry.uncompressedSize,
          callback
        );
      });
    };
    ZipFile.prototype.openReadStreamLowLevel = function(fileDataStart, compressedSize, relativeStart, relativeEnd, decompress, uncompressedSize, callback) {
      var self = this;
      var fileDataEnd = fileDataStart + compressedSize;
      var readStream = self.reader.createReadStream({
        start: fileDataStart + relativeStart,
        end: fileDataStart + relativeEnd
      });
      var endpointStream = readStream;
      if (decompress) {
        var destroyed = false;
        var inflateFilter = zlib.createInflateRaw();
        readStream.on("error", function(err2) {
          setImmediate(function() {
            if (!destroyed) inflateFilter.emit("error", err2);
          });
        });
        readStream.pipe(inflateFilter);
        if (self.validateEntrySizes) {
          endpointStream = new AssertByteCountStream(uncompressedSize);
          inflateFilter.on("error", function(err2) {
            setImmediate(function() {
              if (!destroyed) endpointStream.emit("error", err2);
            });
          });
          inflateFilter.pipe(endpointStream);
        } else {
          endpointStream = inflateFilter;
        }
        installDestroyFn(endpointStream, function() {
          destroyed = true;
          if (inflateFilter !== endpointStream) inflateFilter.unpipe(endpointStream);
          readStream.unpipe(inflateFilter);
          readStream.destroy();
        });
      }
      callback(null, endpointStream);
    };
    ZipFile.prototype.readLocalFileHeader = function(entry, options2, callback) {
      var self = this;
      if (callback == null) {
        callback = options2;
        options2 = null;
      }
      if (options2 == null) options2 = {};
      self.reader.ref();
      var buffer = newBuffer(30);
      readAndAssertNoEof(self.reader, buffer, 0, buffer.length, entry.relativeOffsetOfLocalHeader, function(err2) {
        try {
          if (err2) return callback(err2);
          var signature = buffer.readUInt32LE(0);
          if (signature !== 67324752) {
            return callback(new Error("invalid local file header signature: 0x" + signature.toString(16)));
          }
          var fileNameLength = buffer.readUInt16LE(26);
          var extraFieldLength = buffer.readUInt16LE(28);
          var fileDataStart = entry.relativeOffsetOfLocalHeader + 30 + fileNameLength + extraFieldLength;
          if (fileDataStart + entry.compressedSize > self.fileSize) {
            return callback(new Error("file data overflows file bounds: " + fileDataStart + " + " + entry.compressedSize + " > " + self.fileSize));
          }
          if (options2.minimal) {
            return callback(null, { fileDataStart });
          }
          var localFileHeader = new LocalFileHeader();
          localFileHeader.fileDataStart = fileDataStart;
          localFileHeader.versionNeededToExtract = buffer.readUInt16LE(4);
          localFileHeader.generalPurposeBitFlag = buffer.readUInt16LE(6);
          localFileHeader.compressionMethod = buffer.readUInt16LE(8);
          localFileHeader.lastModFileTime = buffer.readUInt16LE(10);
          localFileHeader.lastModFileDate = buffer.readUInt16LE(12);
          localFileHeader.crc32 = buffer.readUInt32LE(14);
          localFileHeader.compressedSize = buffer.readUInt32LE(18);
          localFileHeader.uncompressedSize = buffer.readUInt32LE(22);
          localFileHeader.fileNameLength = fileNameLength;
          localFileHeader.extraFieldLength = extraFieldLength;
          buffer = newBuffer(fileNameLength + extraFieldLength);
          self.reader.ref();
          readAndAssertNoEof(self.reader, buffer, 0, buffer.length, entry.relativeOffsetOfLocalHeader + 30, function(err3) {
            try {
              if (err3) return callback(err3);
              localFileHeader.fileName = buffer.subarray(0, fileNameLength);
              localFileHeader.extraField = buffer.subarray(fileNameLength);
              return callback(null, localFileHeader);
            } finally {
              self.reader.unref();
            }
          });
        } finally {
          self.reader.unref();
        }
      });
    };
    ZipFile.prototype.openReadStreamPromise = function(entry, options2) {
      return new Promise((resolve4, reject) => {
        this.openReadStream(entry, options2, function(err2, readStream) {
          if (err2) return reject(err2);
          resolve4(readStream);
        });
      });
    };
    ZipFile.prototype.openReadStreamLowLevelPromise = function(fileDataStart, compressedSize, relativeStart, relativeEnd, decompress, uncompressedSize) {
      return new Promise((resolve4, reject) => {
        this.openReadStream(fileDataStart, compressedSize, relativeStart, relativeEnd, decompress, uncompressedSize, function(err2, readStream) {
          if (err2) return reject(err2);
          resolve4(readStream);
        });
      });
    };
    ZipFile.prototype.readLocalFileHeaderPromise = function(entry, options2) {
      return new Promise((resolve4, reject) => {
        this.readLocalFileHeader(entry, options2, function(err2, localFileHeader) {
          if (err2) return reject(err2);
          resolve4(localFileHeader);
        });
      });
    };
    function Entry() {
    }
    Entry.prototype.getLastModDate = function(options2) {
      if (options2 == null) options2 = {};
      if (!options2.forceDosFormat) {
        for (var i = 0; i < this.extraFields.length; i++) {
          var extraField = this.extraFields[i];
          if (extraField.id === 21589) {
            var data = extraField.data;
            if (data.length < 5) continue;
            var flags = data[0];
            var HAS_MTIME = 1;
            if (!(flags & HAS_MTIME)) continue;
            var posixTimestamp = data.readInt32LE(1);
            return new Date(posixTimestamp * 1e3);
          } else if (extraField.id === 10) {
            var data = extraField.data;
            if (data.length !== 32) continue;
            if (data.readUInt16LE(4) !== 1) continue;
            if (data.readUInt16LE(6) !== 24) continue;
            var hundredNanoSecondsSince1601 = data.readUInt32LE(8) + 4294967296 * data.readInt32LE(12);
            var millisecondsSince1970 = hundredNanoSecondsSince1601 / 1e4 - 116444736e5;
            return new Date(millisecondsSince1970);
          }
        }
      }
      return dosDateTimeToDate(this.lastModFileDate, this.lastModFileTime, options2.timezone);
    };
    Entry.prototype.canDecodeFileData = function() {
      return !this.isEncrypted() && (this.compressionMethod === 0 || this.compressionMethod === 8);
    };
    Entry.prototype.isEncrypted = function() {
      return (this.generalPurposeBitFlag & 1) !== 0;
    };
    Entry.prototype.isCompressed = function() {
      return this.compressionMethod === 8;
    };
    function LocalFileHeader() {
    }
    function dosDateTimeToDate(date, time, timezone) {
      var day = date & 31;
      var month = (date >> 5 & 15) - 1;
      var year = (date >> 9 & 127) + 1980;
      var millisecond = 0;
      var second = (time & 31) * 2;
      var minute = time >> 5 & 63;
      var hour = time >> 11 & 31;
      if (timezone == null || timezone === "local") {
        return new Date(year, month, day, hour, minute, second, millisecond);
      } else if (timezone === "UTC") {
        return new Date(Date.UTC(year, month, day, hour, minute, second, millisecond));
      } else {
        throw new Error("unrecognized options.timezone: " + options.timezone);
      }
    }
    function getFileNameLowLevel(generalPurposeBitFlag, fileNameBuffer, extraFields, strictFileNames) {
      var fileName = null;
      for (var i = 0; i < extraFields.length; i++) {
        var extraField = extraFields[i];
        if (extraField.id === 28789) {
          if (extraField.data.length < 6) {
            continue;
          }
          if (extraField.data.readUInt8(0) !== 1) {
            continue;
          }
          var oldNameCrc32 = extraField.data.readUInt32LE(1);
          if (crc32(fileNameBuffer) !== oldNameCrc32) {
            continue;
          }
          fileName = decodeBuffer(extraField.data.subarray(5), true);
          break;
        }
      }
      if (fileName == null) {
        var isUtf8 = (generalPurposeBitFlag & 2048) !== 0;
        fileName = decodeBuffer(fileNameBuffer, isUtf8);
      }
      if (!strictFileNames) {
        fileName = fileName.replace(/\\/g, "/");
      }
      return fileName;
    }
    function validateFileName(fileName) {
      if (fileName.indexOf("\\") !== -1) {
        return "invalid characters in fileName: " + fileName;
      }
      if (/^[a-zA-Z]:/.test(fileName) || /^\//.test(fileName)) {
        return "absolute path: " + fileName;
      }
      if (fileName.split("/").indexOf("..") !== -1) {
        return "invalid relative path: " + fileName;
      }
      return null;
    }
    function parseExtraFields(extraFieldBuffer) {
      var extraFields = [];
      var i = 0;
      while (i < extraFieldBuffer.length - 3) {
        var headerId = extraFieldBuffer.readUInt16LE(i + 0);
        var dataSize = extraFieldBuffer.readUInt16LE(i + 2);
        var dataStart = i + 4;
        var dataEnd = dataStart + dataSize;
        if (dataEnd > extraFieldBuffer.length) throw new Error("extra field length exceeds extra field buffer size");
        var dataBuffer = extraFieldBuffer.subarray(dataStart, dataEnd);
        extraFields.push({
          id: headerId,
          data: dataBuffer
        });
        i = dataEnd;
      }
      return extraFields;
    }
    function readAndAssertNoEof(reader, buffer, offset, length, position, callback) {
      if (length === 0) {
        return setImmediate(function() {
          callback(null, newBuffer(0));
        });
      }
      reader.read(buffer, offset, length, position, function(err2, bytesRead) {
        if (err2) return callback(err2);
        if (bytesRead < length) {
          return callback(new Error("unexpected EOF"));
        }
        callback();
      });
    }
    util.inherits(AssertByteCountStream, Transform);
    function AssertByteCountStream(byteCount) {
      Transform.call(this);
      this.actualByteCount = 0;
      this.expectedByteCount = byteCount;
    }
    AssertByteCountStream.prototype._transform = function(chunk, encoding, cb) {
      this.actualByteCount += chunk.length;
      if (this.actualByteCount > this.expectedByteCount) {
        var msg = "too many bytes in the stream. expected " + this.expectedByteCount + ". got at least " + this.actualByteCount;
        return cb(new Error(msg));
      }
      cb(null, chunk);
    };
    AssertByteCountStream.prototype._flush = function(cb) {
      if (this.actualByteCount < this.expectedByteCount) {
        var msg = "not enough bytes in the stream. expected " + this.expectedByteCount + ". got only " + this.actualByteCount;
        return cb(new Error(msg));
      }
      cb();
    };
    util.inherits(RandomAccessReader, EventEmitter);
    function RandomAccessReader() {
      EventEmitter.call(this);
      this.refCount = 0;
    }
    RandomAccessReader.prototype.ref = function() {
      this.refCount += 1;
    };
    RandomAccessReader.prototype.unref = function() {
      var self = this;
      self.refCount -= 1;
      if (self.refCount > 0) return;
      if (self.refCount < 0) throw new Error("invalid unref");
      self.close(onCloseDone);
      function onCloseDone(err2) {
        if (err2) return self.emit("error", err2);
        self.emit("close");
      }
    };
    RandomAccessReader.prototype.createReadStream = function(options2) {
      if (options2 == null) options2 = {};
      var start = options2.start;
      var end = options2.end;
      if (start === end) {
        var emptyStream = new PassThrough();
        setImmediate(function() {
          emptyStream.end();
        });
        return emptyStream;
      }
      var stream = this._readStreamForRange(start, end);
      var destroyed = false;
      var refUnrefFilter = new RefUnrefFilter(this);
      stream.on("error", function(err2) {
        setImmediate(function() {
          if (!destroyed) refUnrefFilter.emit("error", err2);
        });
      });
      installDestroyFn(refUnrefFilter, function() {
        stream.unpipe(refUnrefFilter);
        refUnrefFilter.unref();
        stream.destroy();
      });
      var byteCounter = new AssertByteCountStream(end - start);
      refUnrefFilter.on("error", function(err2) {
        setImmediate(function() {
          if (!destroyed) byteCounter.emit("error", err2);
        });
      });
      installDestroyFn(byteCounter, function() {
        destroyed = true;
        refUnrefFilter.unpipe(byteCounter);
        refUnrefFilter.destroy();
      });
      return stream.pipe(refUnrefFilter).pipe(byteCounter);
    };
    RandomAccessReader.prototype._readStreamForRange = function(start, end) {
      throw new Error("not implemented");
    };
    RandomAccessReader.prototype.read = function(buffer, offset, length, position, callback) {
      var readStream = this.createReadStream({ start: position, end: position + length });
      var writeStream = new Writable();
      var written = 0;
      writeStream._write = function(chunk, encoding, cb) {
        chunk.copy(buffer, offset + written, 0, chunk.length);
        written += chunk.length;
        cb();
      };
      writeStream.on("finish", callback);
      readStream.on("error", function(error) {
        callback(error);
      });
      readStream.pipe(writeStream);
    };
    RandomAccessReader.prototype.close = function(callback) {
      setImmediate(callback);
    };
    util.inherits(RefUnrefFilter, PassThrough);
    function RefUnrefFilter(context) {
      PassThrough.call(this);
      this.context = context;
      this.context.ref();
      this.unreffedYet = false;
    }
    RefUnrefFilter.prototype._flush = function(cb) {
      this.unref();
      cb();
    };
    RefUnrefFilter.prototype.unref = function(cb) {
      if (this.unreffedYet) return;
      this.unreffedYet = true;
      this.context.unref();
    };
    var cp437 = "\0\u263A\u263B\u2665\u2666\u2663\u2660\u2022\u25D8\u25CB\u25D9\u2642\u2640\u266A\u266B\u263C\u25BA\u25C4\u2195\u203C\xB6\xA7\u25AC\u21A8\u2191\u2193\u2192\u2190\u221F\u2194\u25B2\u25BC !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~\u2302\xC7\xFC\xE9\xE2\xE4\xE0\xE5\xE7\xEA\xEB\xE8\xEF\xEE\xEC\xC4\xC5\xC9\xE6\xC6\xF4\xF6\xF2\xFB\xF9\xFF\xD6\xDC\xA2\xA3\xA5\u20A7\u0192\xE1\xED\xF3\xFA\xF1\xD1\xAA\xBA\xBF\u2310\xAC\xBD\xBC\xA1\xAB\xBB\u2591\u2592\u2593\u2502\u2524\u2561\u2562\u2556\u2555\u2563\u2551\u2557\u255D\u255C\u255B\u2510\u2514\u2534\u252C\u251C\u2500\u253C\u255E\u255F\u255A\u2554\u2569\u2566\u2560\u2550\u256C\u2567\u2568\u2564\u2565\u2559\u2558\u2552\u2553\u256B\u256A\u2518\u250C\u2588\u2584\u258C\u2590\u2580\u03B1\xDF\u0393\u03C0\u03A3\u03C3\xB5\u03C4\u03A6\u0398\u03A9\u03B4\u221E\u03C6\u03B5\u2229\u2261\xB1\u2265\u2264\u2320\u2321\xF7\u2248\xB0\u2219\xB7\u221A\u207F\xB2\u25A0\xA0";
    function decodeBuffer(buffer, isUtf8) {
      if (isUtf8) {
        return buffer.toString("utf8");
      } else {
        var result = "";
        for (var i = 0; i < buffer.length; i++) {
          result += cp437[buffer[i]];
        }
        return result;
      }
    }
    function readUInt64LE(buffer, offset) {
      var lower32 = buffer.readUInt32LE(offset);
      var upper32 = buffer.readUInt32LE(offset + 4);
      return upper32 * 4294967296 + lower32;
    }
    var newBuffer;
    if (typeof Buffer.allocUnsafe === "function") {
      newBuffer = function(len) {
        return Buffer.allocUnsafe(len);
      };
    } else {
      newBuffer = function(len) {
        return new Buffer(len);
      };
    }
    function installDestroyFn(stream, fn) {
      if (typeof stream.destroy === "function") {
        stream._destroy = function(err2, cb) {
          fn();
          if (cb != null) cb(err2);
        };
      } else {
        stream.destroy = fn;
      }
    }
    function defaultCallback(err2) {
      if (err2) throw err2;
    }
  }
});

// src/app/cli-main.ts
import { existsSync as existsSync4 } from "node:fs";
import { homedir as homedir3 } from "node:os";
import { dirname as dirname4, join as join8 } from "node:path";
import { fileURLToPath } from "node:url";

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
var DEFAULT_SELLER = "Quixel Megascans";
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
var FileUid = class _FileUid {
  #value;
  constructor(value) {
    this.#value = value;
  }
  static parse(raw) {
    const trimmed = raw.trim();
    if (!LISTING_UID_PATTERN.test(trimmed)) {
      return err({ kind: "invalid_file_uid", input: raw });
    }
    return ok(new _FileUid(trimmed));
  }
  toString() {
    return this.#value;
  }
  toJSON() {
    return this.#value;
  }
};
function parseSellerFilter(raw) {
  if (raw === void 0 || raw.trim() === "") {
    return ok({ kind: "seller", name: DEFAULT_SELLER });
  }
  const trimmed = raw.trim();
  if (trimmed.toLowerCase() === "all" || trimmed === "*") {
    return ok({ kind: "all" });
  }
  if (trimmed.length > 120 || /[\r\n\0]/.test(trimmed)) {
    return err({ kind: "invalid_seller", input: raw });
  }
  return ok({ kind: "seller", name: trimmed });
}
var LISTING_TYPES = [
  "3d-model",
  "material",
  "decal",
  "hdri",
  "audio",
  "vfx",
  "tool-and-plugin",
  "animation",
  "game-template",
  "all"
];
function parseListingTypeWithAlias(raw) {
  if (raw === void 0 || raw.trim() === "") {
    return ok({ listingType: "3d-model" });
  }
  const normalized = raw.trim().toLowerCase();
  if (normalized === "plant" || normalized === "plants" || normalized === "foliage") {
    return ok({ listingType: "3d-model", impliedCategory: "nature-plants" });
  }
  if (normalized === "animations") {
    return ok({ listingType: "animation" });
  }
  if (normalized === "textures" || normalized === "surface" || normalized === "surfaces") {
    return ok({ listingType: "material" });
  }
  if (LISTING_TYPES.includes(normalized)) {
    return ok({ listingType: normalized });
  }
  return err({ kind: "invalid_listing_type", input: raw });
}
var FORMAT_PREFERENCES = [
  "gltf",
  "fbx",
  "usd",
  "obj",
  "texture",
  "blender",
  "ue",
  "any"
];
function parseFormatPreference(raw) {
  if (raw === void 0 || raw.trim() === "") {
    return ok("gltf");
  }
  const normalized = raw.trim().toLowerCase();
  if (normalized === "glb" || normalized === "gltf2") return ok("gltf");
  if (normalized === "usdz") return ok("usd");
  if (normalized === "blend") return ok("blender");
  if (normalized === "textures" || normalized === "texture-set" || normalized === "pbr") return ok("texture");
  if (normalized === "unreal" || normalized === "unreal-engine" || normalized === "uasset") return ok("ue");
  if (FORMAT_PREFERENCES.includes(normalized)) {
    return ok(normalized);
  }
  return err({ kind: "invalid_format", input: raw });
}
var QUALITY_TIERS = ["low", "medium", "high", "raw", "any"];
function parseQualityTier(raw) {
  if (raw === void 0 || raw.trim() === "") {
    return ok("medium");
  }
  const normalized = raw.trim().toLowerCase();
  if (normalized === "mid" || normalized === "med") return ok("medium");
  if (QUALITY_TIERS.includes(normalized)) {
    return ok(normalized);
  }
  return err({ kind: "invalid_quality_tier", input: raw });
}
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

// src/infra/fab-gateway.ts
import { mkdirSync as mkdirSync2, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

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
async function launchCleanBrowserUntilClosed(options2) {
  try {
    mkdirSync(options2.profileDir, { recursive: true });
  } catch (error) {
    return err({
      kind: "io_error",
      message: `Failed to create browser profile directory: ${error instanceof Error ? error.message : String(error)}`
    });
  }
  const child = spawn(
    options2.executablePath,
    [
      `--user-data-dir=${options2.profileDir}`,
      "--no-first-run",
      "--no-default-browser-check",
      options2.initialUrl
    ],
    {
      stdio: "ignore",
      windowsHide: false
    }
  );
  return new Promise((resolve4) => {
    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
      }
      resolve4(
        err({
          kind: "browser_timeout",
          message: `Timed out waiting for login browser window to close after ${Math.round(options2.timeoutMs / 1e3)}s.`
        })
      );
    }, options2.timeoutMs);
    child.once("error", (error) => {
      clearTimeout(timer);
      resolve4(
        err({
          kind: "browser_unavailable",
          message: `Failed to launch browser for login: ${error.message}`
        })
      );
    });
    child.once("exit", () => {
      clearTimeout(timer);
      resolve4(ok(void 0));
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
    return new Promise((resolve4, reject) => {
      const ws = new wrapper_default(wsUrl);
      const timer = setTimeout(() => {
        ws.terminate();
        reject(new Error(`Timed out connecting to browser DevTools endpoint after ${timeoutMs}ms`));
      }, timeoutMs);
      ws.once("open", () => {
        clearTimeout(timer);
        resolve4(new _RawCdpConnection(ws));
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
    return new Promise((resolve4, reject) => {
      const timer = setTimeout(() => {
        this.#pending.delete(id);
        reject(new Error(`CDP call "${method}" timed out after ${timeoutMs}ms`));
      }, timeoutMs);
      this.#pending.set(id, {
        resolve: (value) => resolve4(value),
        reject,
        timer
      });
      const payload = { id, method, params };
      if (sessionId) payload.sessionId = sessionId;
      this.#ws.send(JSON.stringify(payload));
    });
  }
  waitForEvent(eventName, predicate, timeoutMs) {
    return new Promise((resolve4, reject) => {
      const listener = (params) => {
        if (!predicate(params)) return;
        cleanup();
        resolve4(params);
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
    await new Promise((resolve4) => setTimeout(resolve4, 100));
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
  return new Promise((resolve4, reject) => {
    let stderrBuffer = "";
    let settled = false;
    let exitGraceTimer = null;
    const finishResolve = (wsUrl) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve4(wsUrl);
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
  static async launch(options2) {
    try {
      mkdirSync(options2.profileDir, { recursive: true });
    } catch (error) {
      return err({
        kind: "io_error",
        message: `Failed to create browser profile directory: ${error instanceof Error ? error.message : String(error)}`
      });
    }
    await closeStaleProfileBrowserIfPresent(options2.profileDir);
    const launchStartedMs = Date.now() - 1500;
    const args = [
      "--remote-debugging-port=0",
      `--user-data-dir=${options2.profileDir}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-default-apps",
      "--disable-sync",
      "--disable-background-networking",
      "--window-size=1280,900"
    ];
    if (process.platform === "win32" && /msedge(\.exe)?$/i.test(options2.executablePath)) {
      args.push("--edge-skip-compat-layer-relaunch");
    }
    if (!options2.visible) {
      args.push("--headless=new");
    }
    args.push(options2.initialUrl ?? "about:blank");
    const child = spawn(options2.executablePath, args, {
      stdio: ["ignore", "ignore", "pipe"],
      windowsHide: !options2.visible
    });
    const startupTimeoutMs = options2.startupTimeoutMs ?? 2e4;
    let conn = null;
    try {
      const browserWsUrl = await waitForDevToolsEndpoint(
        child,
        options2.profileDir,
        startupTimeoutMs,
        launchStartedMs
      );
      conn = await RawCdpConnection.connect(browserWsUrl, startupTimeoutMs);
      const targetsResp = await conn.send("Target.getTargets", {}, 1e4);
      let pageTargetId = targetsResp.targetInfos?.find((t) => t.type === "page")?.targetId;
      if (!pageTargetId) {
        const created = await conn.send(
          "Target.createTarget",
          { url: options2.initialUrl ?? "about:blank" },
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
      return ok(new _CdpBrowserSession(child, conn, attached.sessionId, options2.profileDir));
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
  async fetchInPage(path, options2 = {}) {
    if (!this.isAlive()) {
      return err({ kind: "browser_unavailable", message: "Browser session is no longer running." });
    }
    const timeoutMs = options2.timeoutMs ?? 3e4;
    const spec = JSON.stringify({
      path,
      method: options2.method ?? "GET",
      headers: options2.headers ?? {},
      body: options2.body,
      formFields: options2.formFields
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
      await new Promise((resolve4) => {
        const timer = setTimeout(() => {
          try {
            this.#child.kill();
          } catch {
          }
          resolve4();
        }, 2e3);
        this.#child.once("exit", () => {
          clearTimeout(timer);
          resolve4();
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
async function readFabCookiesFromRunningBrowser(options2 = {}) {
  const endpoint = await resolveCdpWsEndpoint(options2.cdpUrl);
  if (!endpoint.ok) return endpoint;
  const connectTimeoutMs = Math.max(options2.timeoutMs ?? 6e4, 15e3);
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
  return new Promise((resolve4) => {
    const chunks = [];
    let total = 0;
    let settled = false;
    req.on("data", (chunk) => {
      if (settled) return;
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        settled = true;
        resolve4(err({ kind: "parse_error", endpoint: "/sync-fab-session", message: "Sync payload too large." }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (settled) return;
      settled = true;
      resolve4(ok(Buffer.concat(chunks).toString("utf8")));
    });
    req.on("error", (error) => {
      if (settled) return;
      settled = true;
      resolve4(err({ kind: "network_error", message: `Failed reading sync request: ${error.message}` }));
    });
  });
}
async function bindFirstFreePort(server, ports) {
  for (const port of ports) {
    const bound = await new Promise((resolve4) => {
      const onError = () => {
        server.off("listening", onListening);
        resolve4(void 0);
      };
      const onListening = () => {
        server.off("error", onError);
        const addr = server.address();
        resolve4(typeof addr === "object" && addr ? addr.port : port);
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
async function waitForExtensionPairing(options2) {
  const ports = options2.ports ?? PAIRING_PORTS;
  let resolved = false;
  let finishPromise;
  const done = new Promise(
    (resolve4) => {
      finishPromise = resolve4;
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
        const verified = await options2.onCookiesReceived(jar.value);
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
  options2.onListening?.(boundPort);
  const timer = setTimeout(() => {
    if (resolved) return;
    resolved = true;
    finishPromise(
      err({
        kind: "browser_timeout",
        message: `Timed out waiting for a click in the "Fab & Megascans MCP Connect" browser extension after ${Math.round(options2.timeoutMs / 1e3)}s.`
      })
    );
  }, options2.timeoutMs);
  try {
    return await done;
  } finally {
    clearTimeout(timer);
    await new Promise((resolve4) => {
      server.close(() => resolve4());
    });
  }
}

// src/infra/fab-gateway.ts
var DEFAULT_IDLE_CLOSE_MS = 9e4;
function defaultSleep(ms) {
  return new Promise((resolve4) => setTimeout(resolve4, ms));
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
  async waitForExtensionSync(options2 = {}) {
    return this.#serialize(async () => {
      return waitForExtensionPairing({
        timeoutMs: options2.timeoutMs ?? this.#config.loginTimeoutMs,
        onListening: options2.onListening,
        onCookiesReceived: (jar) => this.#installCookiesAndVerifyUnlocked(jar)
      });
    });
  }
  async syncFromRunningBrowser(options2 = {}) {
    return this.#serialize(async () => {
      const read = await this.#readRunningBrowserCookies(options2);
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

// src/infra/native-host-installer.ts
import { spawnSync } from "node:child_process";
import { chmodSync, mkdirSync as mkdirSync3, writeFileSync as writeFileSync2 } from "node:fs";
import { homedir as homedir2 } from "node:os";
import { join as join4, resolve as resolve2 } from "node:path";

// src/core/native-messaging.ts
var NATIVE_HOST_NAME = "io.github.guangminju.fab_megascans_mcp";
var EXTENSION_ID = "pekjobjnmoenbmjgoiocdobkfnlejoca";
var EXTENSION_ORIGIN = `chrome-extension://${EXTENSION_ID}/`;
var MAX_NATIVE_MESSAGE_BYTES = 1024 * 1024;
function buildNativeHostManifest(executablePath, extraAllowedOrigins = []) {
  const origins = [EXTENSION_ORIGIN];
  for (const extra of extraAllowedOrigins) {
    const trimmed = extra.trim();
    if (trimmed.startsWith("chrome-extension://") && trimmed.endsWith("/") && !origins.includes(trimmed)) {
      origins.push(trimmed);
    }
  }
  return {
    name: NATIVE_HOST_NAME,
    description: "Native messaging host for Fab & Quixel Megascans MCP 1-click session sync.",
    path: executablePath,
    type: "stdio",
    allowed_origins: origins
  };
}

// src/infra/native-host-installer.ts
function unixManifestDirectories(platform, home, env) {
  if (platform === "darwin") {
    const base = join4(home, "Library", "Application Support");
    return [
      join4(base, "Google", "Chrome", "NativeMessagingHosts"),
      join4(base, "Microsoft Edge", "NativeMessagingHosts"),
      join4(base, "BraveSoftware", "Brave-Browser", "NativeMessagingHosts"),
      join4(base, "Chromium", "NativeMessagingHosts")
    ];
  }
  const cfg = env.XDG_CONFIG_HOME ?? join4(home, ".config");
  return [
    join4(cfg, "google-chrome", "NativeMessagingHosts"),
    join4(cfg, "microsoft-edge", "NativeMessagingHosts"),
    join4(cfg, "BraveSoftware", "Brave-Browser", "NativeMessagingHosts"),
    join4(cfg, "chromium", "NativeMessagingHosts")
  ];
}
function registerNativeMessagingHost(options2) {
  const platform = options2.platform ?? process.platform;
  const home = options2.home ?? homedir2();
  const env = options2.env ?? process.env;
  const nodePath = resolve2(options2.nodeExecutable ?? process.execPath);
  const scriptPath = resolve2(options2.nativeHostScriptPath);
  const hostDir = join4(resolve2(options2.dataDir), "native-host");
  try {
    mkdirSync3(hostDir, { recursive: true });
  } catch (error) {
    return err({
      kind: "io_error",
      message: `Failed creating native-host directory ${hostDir}: ${error instanceof Error ? error.message : String(error)}`
    });
  }
  if (platform === "win32") {
    const wrapperPath2 = join4(hostDir, "fab-megascans-native-host.cmd");
    const manifestPath = join4(hostDir, `${NATIVE_HOST_NAME}.json`);
    const manifest2 = buildNativeHostManifest(wrapperPath2, options2.extraAllowedOrigins);
    try {
      writeFileSync2(wrapperPath2, `@echo off\r
"${nodePath}" "${scriptPath}"\r
`, "utf8");
      writeFileSync2(manifestPath, `${JSON.stringify(manifest2, null, 2)}
`, "utf8");
    } catch (error) {
      return err({
        kind: "io_error",
        message: `Failed writing Windows native host files: ${error instanceof Error ? error.message : String(error)}`
      });
    }
    const keys = [
      `HKCU\\Software\\Google\\Chrome\\NativeMessagingHosts\\${NATIVE_HOST_NAME}`,
      `HKCU\\Software\\Microsoft\\Edge\\NativeMessagingHosts\\${NATIVE_HOST_NAME}`,
      `HKCU\\Software\\BraveSoftware\\Brave-Browser\\NativeMessagingHosts\\${NATIVE_HOST_NAME}`
    ];
    const registeredKeys = [];
    for (const key of keys) {
      const res = spawnSync("reg", ["add", key, "/ve", "/t", "REG_SZ", "/d", manifestPath, "/f"], {
        encoding: "utf8",
        windowsHide: true
      });
      if (res.status === 0) {
        registeredKeys.push(key);
      }
    }
    if (registeredKeys.length === 0) {
      return err({
        kind: "io_error",
        message: "Failed registering Native Messaging host keys in Windows HKCU registry."
      });
    }
    return ok({
      hostName: NATIVE_HOST_NAME,
      wrapperPath: wrapperPath2,
      manifestPaths: [manifestPath],
      registryKeys: registeredKeys
    });
  }
  const wrapperPath = join4(hostDir, "fab-megascans-native-host.sh");
  const manifest = buildNativeHostManifest(wrapperPath, options2.extraAllowedOrigins);
  const manifestJson = `${JSON.stringify(manifest, null, 2)}
`;
  try {
    const escapedNode = nodePath.replace(/'/g, `'\\''`);
    const escapedScript = scriptPath.replace(/'/g, `'\\''`);
    writeFileSync2(wrapperPath, `#!/usr/bin/env sh
exec '${escapedNode}' '${escapedScript}'
`, "utf8");
    chmodSync(wrapperPath, 493);
    const manifestPaths = [];
    for (const dir of unixManifestDirectories(platform, home, env)) {
      mkdirSync3(dir, { recursive: true });
      const target = join4(dir, `${NATIVE_HOST_NAME}.json`);
      writeFileSync2(target, manifestJson, "utf8");
      manifestPaths.push(target);
    }
    return ok({
      hostName: NATIVE_HOST_NAME,
      wrapperPath,
      manifestPaths,
      registryKeys: []
    });
  } catch (error) {
    return err({
      kind: "io_error",
      message: `Failed writing Native Messaging host files: ${error instanceof Error ? error.message : String(error)}`
    });
  }
}

// src/app/asset-service.ts
import { rmSync as rmSync4 } from "node:fs";
import { extname, join as join7 } from "node:path";

// src/core/asset-selector.ts
import { join as join5 } from "node:path";
function freeLicenseRank(slug, label) {
  const lower = `${slug} ${label}`.toLowerCase();
  if (lower.includes("uefn")) return 99;
  if (slug.toLowerCase() === "personal") return 0;
  if (slug.toLowerCase() === "standard") return 1;
  if (slug.toLowerCase() === "professional") return 2;
  return 10;
}
function evaluateEntitlement(detail) {
  if (detail.isOwned) {
    return { kind: "already_owned" };
  }
  const freeLicenses = detail.licenses.filter((lic) => lic.isFree).sort((a, b) => freeLicenseRank(a.slug, a.label) - freeLicenseRank(b.slug, b.label));
  const bestFree = freeLicenses[0];
  if (bestFree) {
    if (bestFree.offerId.length > 0) {
      return { kind: "claim_free", offerId: bestFree.offerId };
    }
    return { kind: "free_direct" };
  }
  if (detail.isFree) {
    return { kind: "free_direct" };
  }
  return {
    kind: "blocked_paid",
    priceUsd: detail.lowestPriceUsd >= 0 ? detail.lowestPriceUsd : -1
  };
}
var FORMAT_FALLBACK_ORDER = {
  gltf: ["gltf", "fbx", "usd", "obj", "texture", "blender", "any", "ue"],
  fbx: ["fbx", "gltf", "usd", "obj", "texture", "blender", "any", "ue"],
  usd: ["usd", "gltf", "fbx", "obj", "texture", "blender", "any", "ue"],
  obj: ["obj", "fbx", "gltf", "usd", "texture", "blender", "any", "ue"],
  texture: ["texture", "gltf", "fbx", "any", "usd", "obj", "blender", "ue"],
  blender: ["blender", "gltf", "fbx", "usd", "obj", "texture", "any", "ue"],
  ue: ["ue", "gltf", "fbx", "usd", "obj", "texture", "blender", "any"],
  any: ["gltf", "fbx", "texture", "usd", "obj", "blender", "any", "ue"]
};
var TIER_PREFERENCE_ORDER = {
  low: ["low", "medium", "any", "high", "raw"],
  medium: ["medium", "low", "any", "high", "raw"],
  high: ["high", "medium", "raw", "any", "low"],
  raw: ["raw", "high", "medium", "any", "low"],
  any: ["medium", "high", "low", "any", "raw"]
};
function selectAssetFile(uid, files, preferredFormat, preferredTier, strictFormat, explicitFileUid) {
  const downloadable = files.filter(
    (file) => file.formatCode.toLowerCase() !== "uefn" && !file.fileName.startsWith("/")
  );
  if (explicitFileUid) {
    const exact = downloadable.find((file) => file.fileUid === explicitFileUid);
    if (!exact) {
      return err({
        kind: "format_unavailable",
        uid,
        requestedFormat: preferredFormat,
        availableFormats: downloadable.map((f) => `${f.fileUid}:${f.fileName}`),
        message: `File UID "${explicitFileUid}" was not found on listing ${uid}. Run fab_inspect to list valid fileUid entries.`
      });
    }
    return ok(exact);
  }
  if (downloadable.length === 0) {
    return err({
      kind: "format_unavailable",
      uid,
      requestedFormat: preferredFormat,
      availableFormats: [],
      message: `Listing ${uid} has no directly downloadable file entries.`
    });
  }
  const directFiles = downloadable.filter((file) => file.downloadKind === "direct_file");
  const candidateBase = preferredFormat === "ue" || directFiles.length === 0 ? downloadable : directFiles;
  const formatOrder = FORMAT_FALLBACK_ORDER[preferredFormat];
  const tierOrder = TIER_PREFERENCE_ORDER[preferredTier];
  const matchingFormat = preferredFormat === "any" ? candidateBase : candidateBase.filter((file) => file.normalizedFormat === preferredFormat);
  if (strictFormat && preferredFormat !== "any" && matchingFormat.length === 0) {
    const available = [...new Set(downloadable.map((f) => `${f.formatCode}(${f.normalizedFormat})`))];
    return err({
      kind: "format_unavailable",
      uid,
      requestedFormat: preferredFormat,
      availableFormats: available,
      message: `Listing ${uid} does not provide format "${preferredFormat}". Available: ${available.join(", ")}.`
    });
  }
  const pool = matchingFormat.length > 0 ? matchingFormat : candidateBase;
  const ranked = [...pool].sort((a, b) => {
    const fmtDiff = formatOrder.indexOf(a.normalizedFormat) - formatOrder.indexOf(b.normalizedFormat);
    if (fmtDiff !== 0) return fmtDiff;
    const tierDiff = tierOrder.indexOf(a.tier) - tierOrder.indexOf(b.tier);
    if (tierDiff !== 0) return tierDiff;
    const sizeA = a.sizeBytes ?? Number.MAX_SAFE_INTEGER;
    const sizeB = b.sizeBytes ?? Number.MAX_SAFE_INTEGER;
    return sizeA - sizeB;
  });
  const best = ranked[0];
  if (!best) {
    return err({
      kind: "format_unavailable",
      uid,
      requestedFormat: preferredFormat,
      availableFormats: [],
      message: `No downloadable file matched for listing ${uid}.`
    });
  }
  return ok(best);
}
function sanitizeSegment(raw) {
  const cleaned = raw.trim().replace(/[^A-Za-z0-9._-]+/g, "_").replace(/^_+|_+$/g, "").replace(/\.{2,}/g, ".");
  return cleaned.length > 0 ? cleaned.slice(0, 80) : "asset";
}
function buildCacheSlotDir(cacheDir, uid, formatCode, tier, fileUid) {
  const suffix = fileUid ? `_${sanitizeSegment(fileUid).slice(0, 8)}` : "";
  return join5(
    cacheDir,
    "assets",
    sanitizeSegment(uid),
    `${sanitizeSegment(formatCode)}_${sanitizeSegment(tier)}${suffix}`
  );
}
function filterCachedAssets(records, filter) {
  const q = filter.query?.trim().toLowerCase();
  const seller = filter.seller?.trim().toLowerCase();
  return records.filter((rec) => {
    if (filter.uid && rec.uid !== filter.uid) return false;
    if (filter.format && filter.format !== "any" && rec.normalizedFormat !== filter.format) return false;
    if (seller && seller !== "all" && !rec.seller.toLowerCase().includes(seller)) return false;
    if (q && q.length > 0) {
      const hay = `${rec.uid} ${rec.title} ${rec.seller} ${rec.formatCode} ${rec.fileName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

// src/infra/archive-downloader.ts
var import_yauzl = __toESM(require_yauzl(), 1);
import { createHash } from "node:crypto";
import { createWriteStream, mkdirSync as mkdirSync4, openSync, readSync, closeSync, renameSync as renameSync2, rmSync as rmSync2 } from "node:fs";
import { dirname as dirname2, relative, resolve as resolve3, sep } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
function parseContentDispositionFilename(header) {
  if (!header) return void 0;
  const utf8Match = /filename\*=UTF-8''([^;\r\n]+)/i.exec(header);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]).replace(/[/\\]/g, "_");
    } catch {
      return utf8Match[1].replace(/[/\\]/g, "_");
    }
  }
  const asciiMatch = /filename="?([^";\r\n]+)"?/i.exec(header);
  return asciiMatch?.[1]?.replace(/[/\\]/g, "_");
}
function isZipMagic(filePath) {
  const fd = openSync(filePath, "r");
  try {
    const header = Buffer.alloc(4);
    const bytesRead = readSync(fd, header, 0, 4, 0);
    return bytesRead === 4 && header[0] === 80 && header[1] === 75 && (header[2] === 3 || header[2] === 5 || header[2] === 7) && (header[3] === 4 || header[3] === 6 || header[3] === 8);
  } finally {
    closeSync(fd);
  }
}
function resolveSafeZipEntryPath(rootDir, entryFileName) {
  if (entryFileName.includes("\0") || entryFileName.startsWith("/") || entryFileName.startsWith("\\")) {
    return err({
      kind: "io_error",
      message: `Refused unsafe archive entry path: ${entryFileName}`
    });
  }
  const normalizedRoot = resolve3(rootDir);
  const resolvedEntry = resolve3(normalizedRoot, entryFileName);
  if (resolvedEntry !== normalizedRoot && !resolvedEntry.startsWith(normalizedRoot + sep)) {
    return err({
      kind: "io_error",
      message: `Refused archive entry escaping destination directory: ${entryFileName}`
    });
  }
  return ok(resolvedEntry);
}
var DefaultArchiveDownloader = class {
  async download(url, destPath, timeoutMs) {
    mkdirSync4(dirname2(destPath), { recursive: true });
    const partPath = `${destPath}.part-${process.pid}-${Date.now()}`;
    try {
      const response = await fetch(url.toRequestUrl(), {
        redirect: "follow",
        signal: AbortSignal.timeout(Math.max(timeoutMs, 12e4))
      });
      if (!response.ok || !response.body) {
        return err({
          kind: "network_error",
          message: `CDN download from ${url.host()} failed with HTTP ${response.status}.`
        });
      }
      const hash = createHash("sha256");
      let sizeBytes = 0;
      const nodeReadable = Readable.fromWeb(response.body);
      nodeReadable.on("data", (chunk) => {
        sizeBytes += chunk.length;
        hash.update(chunk);
      });
      const out = createWriteStream(partPath);
      await pipeline(nodeReadable, out);
      if (sizeBytes === 0) {
        rmSync2(partPath, { force: true });
        return err({
          kind: "network_error",
          message: `CDN download from ${url.host()} produced an empty file.`
        });
      }
      renameSync2(partPath, destPath);
      return ok({
        path: destPath,
        sizeBytes,
        sha256: hash.digest("hex"),
        suggestedFileName: parseContentDispositionFilename(response.headers.get("content-disposition"))
      });
    } catch (error) {
      rmSync2(partPath, { force: true });
      return err({
        kind: "network_error",
        message: `Download from ${url.host()} failed: ${error instanceof Error ? error.message : String(error)}`
      });
    }
  }
  async extractIfZip(archivePath, extractDir) {
    try {
      if (!isZipMagic(archivePath)) {
        return ok([]);
      }
    } catch (error) {
      return err({
        kind: "io_error",
        message: `Failed to inspect downloaded archive header: ${error instanceof Error ? error.message : String(error)}`
      });
    }
    mkdirSync4(extractDir, { recursive: true });
    const extracted = [];
    return new Promise((resolvePromise) => {
      import_yauzl.default.open(archivePath, { lazyEntries: true }, (openErr, zipFile) => {
        if (openErr || !zipFile) {
          resolvePromise(
            err({
              kind: "io_error",
              message: `Failed to open ZIP archive: ${openErr?.message ?? "unknown error"}`
            })
          );
          return;
        }
        let failed = false;
        const fail = (error) => {
          if (failed) return;
          failed = true;
          try {
            zipFile.close();
          } catch {
          }
          resolvePromise(err(error));
        };
        zipFile.on("error", (zipErr) => {
          fail({ kind: "io_error", message: `ZIP read error: ${zipErr.message}` });
        });
        zipFile.on("entry", (entry) => {
          if (failed) return;
          const safePath = resolveSafeZipEntryPath(extractDir, entry.fileName);
          if (!safePath.ok) {
            fail(safePath.error);
            return;
          }
          if (/\/$/.test(entry.fileName)) {
            try {
              mkdirSync4(safePath.value, { recursive: true });
              zipFile.readEntry();
            } catch (dirErr) {
              fail({
                kind: "io_error",
                message: `Failed creating archive directory: ${dirErr instanceof Error ? dirErr.message : String(dirErr)}`
              });
            }
            return;
          }
          zipFile.openReadStream(entry, (streamErr, readStream) => {
            if (streamErr || !readStream) {
              fail({
                kind: "io_error",
                message: `Failed reading archive entry ${entry.fileName}: ${streamErr?.message ?? "unknown"}`
              });
              return;
            }
            try {
              mkdirSync4(dirname2(safePath.value), { recursive: true });
              const writeStream = createWriteStream(safePath.value);
              readStream.on("error", (e) => fail({ kind: "io_error", message: e.message }));
              writeStream.on("error", (e) => fail({ kind: "io_error", message: e.message }));
              writeStream.on("finish", () => {
                extracted.push(relative(extractDir, safePath.value).replace(/\\/g, "/"));
                zipFile.readEntry();
              });
              readStream.pipe(writeStream);
            } catch (writeErr) {
              fail({
                kind: "io_error",
                message: `Failed extracting ${entry.fileName}: ${writeErr instanceof Error ? writeErr.message : String(writeErr)}`
              });
            }
          });
        });
        zipFile.on("end", () => {
          if (!failed) {
            resolvePromise(ok(extracted));
          }
        });
        zipFile.readEntry();
      });
    });
  }
};

// src/infra/cache-store.ts
import {
  cpSync,
  existsSync as existsSync3,
  mkdirSync as mkdirSync5,
  readFileSync as readFileSync2,
  renameSync as renameSync3,
  rmSync as rmSync3,
  writeFileSync as writeFileSync3
} from "node:fs";
import { dirname as dirname3, join as join6 } from "node:path";
var CacheStore = class {
  #cacheDir;
  #indexPath;
  constructor(cacheDir) {
    this.#cacheDir = cacheDir;
    this.#indexPath = join6(cacheDir, "index.json");
  }
  #readIndex() {
    if (!existsSync3(this.#indexPath)) {
      return ok([]);
    }
    try {
      const parsed = JSON.parse(readFileSync2(this.#indexPath, "utf8"));
      if (!Array.isArray(parsed.assets)) {
        return ok([]);
      }
      return ok(parsed.assets.filter((rec) => typeof rec?.uid === "string" && existsSync3(rec.assetDir)));
    } catch (error) {
      return err({
        kind: "io_error",
        message: `Failed reading cache index ${this.#indexPath}: ${error instanceof Error ? error.message : String(error)}`
      });
    }
  }
  #writeIndexAtomic(records) {
    try {
      mkdirSync5(dirname3(this.#indexPath), { recursive: true });
      const payload = { schemaVersion: 1, assets: records };
      const tempPath = `${this.#indexPath}.tmp-${process.pid}-${Date.now()}`;
      writeFileSync3(tempPath, `${JSON.stringify(payload, null, 2)}
`, "utf8");
      renameSync3(tempPath, this.#indexPath);
      return ok(void 0);
    } catch (error) {
      return err({
        kind: "io_error",
        message: `Failed updating cache index: ${error instanceof Error ? error.message : String(error)}`
      });
    }
  }
  createStagingDir(uid) {
    const dir = join6(
      this.#cacheDir,
      ".staging",
      `${sanitizeSegment(uid)}-${process.pid}-${Date.now()}`
    );
    try {
      mkdirSync5(dir, { recursive: true });
      return ok(dir);
    } catch (error) {
      return err({
        kind: "io_error",
        message: `Failed creating staging directory: ${error instanceof Error ? error.message : String(error)}`
      });
    }
  }
  slotDir(uid, formatCode, tier, fileUid) {
    return buildCacheSlotDir(this.#cacheDir, uid, formatCode, tier, fileUid);
  }
  findCached(uid, preferredFormat, preferredTier, explicitFileUid) {
    const index = this.#readIndex();
    if (!index.ok) return index;
    const candidates = index.value.filter((rec) => rec.uid === uid && existsSync3(rec.assetDir));
    if (candidates.length === 0) return ok(void 0);
    if (explicitFileUid) {
      return ok(candidates.find((rec) => rec.fileUid === explicitFileUid));
    }
    const exact = candidates.find(
      (rec) => (preferredFormat === "any" || rec.normalizedFormat === preferredFormat) && (preferredTier === "any" || rec.tier === preferredTier)
    );
    if (exact) return ok(exact);
    if (preferredTier === "any") {
      const formatMatch = candidates.find(
        (rec) => preferredFormat === "any" || rec.normalizedFormat === preferredFormat
      );
      if (formatMatch) return ok(formatMatch);
    }
    return ok(void 0);
  }
  // Transactional commit: manifest is written inside staging, then swapped into final slot before index update.
  commitPrepared(stagingDir, record) {
    const finalDir = record.assetDir;
    const backupDir = `${finalDir}.old-${process.pid}-${Date.now()}`;
    let movedOld = false;
    try {
      const manifestPath = join6(stagingDir, "asset-manifest.json");
      writeFileSync3(manifestPath, `${JSON.stringify(record, null, 2)}
`, "utf8");
      mkdirSync5(dirname3(finalDir), { recursive: true });
      if (existsSync3(finalDir)) {
        renameSync3(finalDir, backupDir);
        movedOld = true;
      }
      renameSync3(stagingDir, finalDir);
      if (movedOld) {
        rmSync3(backupDir, { recursive: true, force: true });
      }
    } catch (error) {
      if (movedOld && existsSync3(backupDir) && !existsSync3(finalDir)) {
        try {
          renameSync3(backupDir, finalDir);
        } catch {
        }
      }
      return err({
        kind: "io_error",
        message: `Failed committing cached asset to ${finalDir}: ${error instanceof Error ? error.message : String(error)}`
      });
    }
    const current = this.#readIndex();
    if (!current.ok) return current;
    const updated = [
      ...current.value.filter(
        (rec) => !(rec.uid === record.uid && (record.fileUid ? rec.fileUid === record.fileUid : rec.formatCode === record.formatCode && rec.tier === record.tier))
      ),
      record
    ];
    const saved = this.#writeIndexAtomic(updated);
    if (!saved.ok) return saved;
    return ok(record);
  }
  copyToOutput(record, outputDir) {
    const folderName = `${sanitizeSegment(record.title)}_${sanitizeSegment(record.uid)}`;
    const targetDir = join6(outputDir, folderName);
    try {
      mkdirSync5(targetDir, { recursive: true });
      cpSync(record.assetDir, targetDir, { recursive: true, force: true });
      return ok(targetDir);
    } catch (error) {
      return err({
        kind: "io_error",
        message: `Failed copying cached asset to ${targetDir}: ${error instanceof Error ? error.message : String(error)}`
      });
    }
  }
  list(filter = {}) {
    const index = this.#readIndex();
    if (!index.ok) return index;
    return ok(filterCachedAssets(index.value, filter));
  }
};

// src/app/asset-service.ts
function thumbnailFilePath(thumbnailDir, uid, thumbnailUrl) {
  let ext = ".jpg";
  try {
    const parsedExt = extname(new URL(thumbnailUrl).pathname).toLowerCase();
    if (parsedExt === ".png" || parsedExt === ".webp" || parsedExt === ".jpeg" || parsedExt === ".jpg") {
      ext = parsedExt;
    }
  } catch {
  }
  return join7(thumbnailDir, `${sanitizeSegment(uid)}${ext}`);
}
var AssetService = class {
  #config;
  #gateway;
  #cache;
  #downloader;
  #nowIso;
  constructor(deps) {
    this.#config = deps.config;
    this.#gateway = deps.gateway;
    this.#cache = deps.cache ?? new CacheStore(deps.config.cacheDir.toString());
    this.#downloader = deps.downloader ?? new DefaultArchiveDownloader();
    this.#nowIso = deps.nowIso ?? (() => (/* @__PURE__ */ new Date()).toISOString());
  }
  authStatus() {
    return this.#gateway.checkAuthStatus();
  }
  login(timeoutMs) {
    return this.#gateway.interactiveLogin(timeoutMs);
  }
  syncFromExtension(options2 = {}) {
    return this.#gateway.waitForExtensionSync(options2);
  }
  syncBrowserSession(options2 = {}) {
    return this.#gateway.syncFromRunningBrowser(options2);
  }
  importSession(rawText) {
    return this.#gateway.importSessionFromText(rawText);
  }
  async search(raw) {
    const seller = parseSellerFilter(raw.seller);
    if (!seller.ok) return seller;
    const listingType = parseListingTypeWithAlias(raw.listingType);
    if (!listingType.ok) return listingType;
    const limit = Math.min(Math.max(raw.limit ?? 12, 1), 24);
    const categories = (raw.categories ?? []).map((c) => c.trim()).filter((c) => c.length > 0);
    if (listingType.value.impliedCategory && !categories.includes(listingType.value.impliedCategory)) {
      categories.push(listingType.value.impliedCategory);
    }
    const tags = (raw.tags ?? []).map((t) => t.trim()).filter((t) => t.length > 0);
    const page = await this.#gateway.search({
      query: raw.query,
      seller: seller.value,
      listingType: listingType.value.listingType,
      categories,
      tags,
      freeOnly: raw.freeOnly ?? true,
      limit,
      cursor: raw.cursor,
      sortBy: raw.sortBy
    });
    if (!page.ok) return page;
    const items = [];
    for (const item of page.value.items.slice(0, limit)) {
      let localThumbnailPath;
      if (raw.fetchThumbnails && item.thumbnailUrl) {
        const dest = thumbnailFilePath(
          this.#config.thumbnailDir.toString(),
          item.uid.toString(),
          item.thumbnailUrl
        );
        const saved = await this.#gateway.downloadThumbnail(item.thumbnailUrl, dest);
        if (saved.ok) localThumbnailPath = saved.value;
      }
      items.push({
        uid: item.uid.toString(),
        title: item.title,
        seller: item.seller,
        listingType: item.listingType,
        categories: item.categories,
        isFree: item.isFree,
        priceUsd: item.priceUsd,
        thumbnailUrl: item.thumbnailUrl,
        localThumbnailPath,
        listingUrl: item.listingUrl
      });
    }
    return ok({
      items,
      nextCursor: page.value.nextCursor,
      countHint: page.value.countHint
    });
  }
  async searchLibrary(raw = {}) {
    const limit = Math.min(Math.max(raw.limit ?? 20, 1), 50);
    const page = await this.#gateway.searchLibrary({
      query: raw.query,
      limit,
      cursor: raw.cursor,
      sortBy: raw.sortBy
    });
    if (!page.ok) return page;
    const items = [];
    for (const item of page.value.items.slice(0, limit)) {
      let localThumbnailPath;
      if (raw.fetchThumbnails && item.thumbnailUrl) {
        const dest = thumbnailFilePath(
          this.#config.thumbnailDir.toString(),
          item.uid.toString(),
          item.thumbnailUrl
        );
        const saved = await this.#gateway.downloadThumbnail(item.thumbnailUrl, dest);
        if (saved.ok) localThumbnailPath = saved.value;
      }
      items.push({
        uid: item.uid.toString(),
        title: item.title,
        seller: item.seller,
        listingType: item.listingType,
        acquiredAt: item.acquiredAt,
        availableFormats: item.availableFormats,
        thumbnailUrl: item.thumbnailUrl,
        localThumbnailPath,
        listingUrl: item.listingUrl
      });
    }
    return ok({ items, nextCursor: page.value.nextCursor });
  }
  async inspect(rawUid, fetchThumbnail = true) {
    const uid = ListingUid.parse(rawUid);
    if (!uid.ok) return uid;
    const detail = await this.#gateway.getAssetDetail(uid.value);
    if (!detail.ok) return detail;
    let localThumbnailPath;
    if (fetchThumbnail && detail.value.thumbnailUrl) {
      const dest = thumbnailFilePath(
        this.#config.thumbnailDir.toString(),
        uid.value.toString(),
        detail.value.thumbnailUrl
      );
      const saved = await this.#gateway.downloadThumbnail(detail.value.thumbnailUrl, dest);
      if (saved.ok) localThumbnailPath = saved.value;
    }
    const decision = evaluateEntitlement(detail.value);
    const entitlement = decision.kind === "already_owned" ? "already_owned" : decision.kind === "blocked_paid" ? "paid" : "free";
    return ok({
      asset: detail.value,
      entitlement,
      localThumbnailPath
    });
  }
  async download(raw) {
    const uid = ListingUid.parse(raw.uid);
    if (!uid.ok) return uid;
    let explicitFileUid;
    if (raw.fileUid !== void 0 && raw.fileUid.trim().length > 0) {
      const parsedFile = FileUid.parse(raw.fileUid);
      if (!parsedFile.ok) return parsedFile;
      explicitFileUid = parsedFile.value;
    }
    const preferredFormat = parseFormatPreference(raw.format);
    if (!preferredFormat.ok) return preferredFormat;
    const preferredTier = parseQualityTier(raw.tier);
    if (!preferredTier.ok) return preferredTier;
    let outputDir;
    if (raw.outputDir !== void 0 && raw.outputDir.trim().length > 0) {
      const parsedDir = SafeDirPath.parse(raw.outputDir);
      if (!parsedDir.ok) return parsedDir;
      outputDir = parsedDir.value;
    }
    if (!raw.forceRedownload) {
      const cached = this.#cache.findCached(
        uid.value.toString(),
        preferredFormat.value,
        preferredTier.value,
        explicitFileUid?.toString()
      );
      if (!cached.ok) return cached;
      if (cached.value) {
        let copiedToDir;
        if (outputDir) {
          const copied = this.#cache.copyToOutput(cached.value, outputDir.toString());
          if (!copied.ok) return copied;
          copiedToDir = copied.value;
        }
        return ok({
          fromCache: true,
          claimedFreeLicense: false,
          record: cached.value,
          copiedToDir
        });
      }
    }
    const detail = await this.#gateway.getAssetDetail(uid.value);
    if (!detail.ok) return detail;
    const entitlement = evaluateEntitlement(detail.value);
    let claimedFreeLicense = false;
    switch (entitlement.kind) {
      case "already_owned":
      case "free_direct":
        break;
      case "claim_free": {
        const claimed = await this.#gateway.claimFreeAsset(uid.value, entitlement.offerId);
        if (!claimed.ok) return claimed;
        claimedFreeLicense = true;
        break;
      }
      case "blocked_paid":
        return err({
          kind: "paid_asset_blocked",
          uid: uid.value.toString(),
          title: detail.value.title,
          priceUsd: entitlement.priceUsd,
          message: `Refused to acquire paid asset "${detail.value.title}" (${uid.value.toString()}, price=$${entitlement.priceUsd}). Only free or already-owned Fab assets are downloadable.`
        });
      default:
        assertNever(entitlement);
    }
    let files = detail.value.files;
    if (files.length === 0) {
      const refetched = await this.#gateway.fetchAssetFormats(uid.value);
      if (refetched.ok) files = refetched.value;
    }
    const chosen = selectAssetFile(
      uid.value.toString(),
      files,
      preferredFormat.value,
      preferredTier.value,
      raw.strictFormat ?? false,
      explicitFileUid?.toString()
    );
    if (!chosen.ok) return chosen;
    const signedUrl = await this.#gateway.resolveDownloadUrl(
      uid.value,
      chosen.value.formatCode,
      chosen.value.fileUid,
      chosen.value.fileName
    );
    if (!signedUrl.ok) return signedUrl;
    const staging = this.#cache.createStagingDir(uid.value.toString());
    if (!staging.ok) return staging;
    const stagingDir = staging.value;
    try {
      const safeFileName = sanitizeSegment(chosen.value.fileName);
      const archiveStagingPath = join7(stagingDir, safeFileName);
      const downloaded = await this.#downloader.download(
        signedUrl.value,
        archiveStagingPath,
        this.#config.requestTimeoutMs
      );
      if (!downloaded.ok) {
        rmSync4(stagingDir, { recursive: true, force: true });
        return downloaded;
      }
      const filesDir = join7(stagingDir, "files");
      const extracted = await this.#downloader.extractIfZip(downloaded.value.path, filesDir);
      if (!extracted.ok) {
        rmSync4(stagingDir, { recursive: true, force: true });
        return extracted;
      }
      const wasZip = extracted.value.length > 0;
      const keepArchive = raw.keepArchive ?? !wasZip;
      if (wasZip && !keepArchive) {
        rmSync4(downloaded.value.path, { force: true });
      }
      const finalSlotDir = this.#cache.slotDir(
        uid.value.toString(),
        chosen.value.formatCode,
        chosen.value.tier,
        chosen.value.fileUid
      );
      const record = {
        uid: uid.value.toString(),
        fileUid: chosen.value.fileUid,
        title: detail.value.title,
        seller: detail.value.seller,
        formatCode: chosen.value.formatCode,
        normalizedFormat: chosen.value.normalizedFormat,
        tier: chosen.value.tier,
        fileName: downloaded.value.suggestedFileName ?? chosen.value.fileName,
        assetDir: finalSlotDir,
        archivePath: keepArchive ? join7(finalSlotDir, safeFileName) : void 0,
        extractedFiles: wasZip ? extracted.value.map((rel) => `files/${rel}`) : [safeFileName],
        sizeBytes: downloaded.value.sizeBytes,
        sha256: downloaded.value.sha256,
        downloadedAt: this.#nowIso(),
        listingUrl: detail.value.listingUrl
      };
      const committed = this.#cache.commitPrepared(stagingDir, record);
      if (!committed.ok) {
        rmSync4(stagingDir, { recursive: true, force: true });
        return committed;
      }
      let copiedToDir;
      if (outputDir) {
        const copied = this.#cache.copyToOutput(committed.value, outputDir.toString());
        if (!copied.ok) return copied;
        copiedToDir = copied.value;
      }
      return ok({
        fromCache: false,
        claimedFreeLicense,
        record: committed.value,
        copiedToDir
      });
    } catch (error) {
      rmSync4(stagingDir, { recursive: true, force: true });
      return err({
        kind: "io_error",
        message: `Unexpected error during asset staging: ${error instanceof Error ? error.message : String(error)}`
      });
    }
  }
  listCache(raw = {}) {
    let format = void 0;
    if (raw.format !== void 0 && raw.format.trim().length > 0) {
      const parsed = parseFormatPreference(raw.format);
      if (!parsed.ok) return parsed;
      format = parsed.value;
    }
    const filter = {
      query: raw.query,
      uid: raw.uid,
      format,
      seller: raw.seller
    };
    return this.#cache.list(filter);
  }
  close() {
    return this.#gateway.close();
  }
};
function formatAppError(error) {
  switch (error.kind) {
    case "auth_required":
      return {
        code: "AUTH_REQUIRED",
        message: error.message,
        action: 'Click "Sync Fab Session" in the Fab & Megascans MCP browser extension (or run `fab-megascans login`).'
      };
    case "verification_required":
      return {
        code: "VERIFICATION_REQUIRED",
        message: error.message,
        action: 'Open https://www.fab.com/ in Chrome/Edge to complete verification, then click "Sync Fab Session" in the browser extension.'
      };
    case "rate_limited":
      return {
        code: "RATE_LIMITED",
        message: error.message,
        action: error.retryAfterMs ? `Wait ${Math.ceil(error.retryAfterMs / 1e3)} seconds before retrying.` : "Wait a few seconds and retry at a slower pace."
      };
    case "not_found":
      return { code: "NOT_FOUND", message: error.message };
    case "paid_asset_blocked":
      return {
        code: "PAID_ASSET_BLOCKED",
        message: error.message,
        action: "Pick a free asset or ask the user to purchase it directly on fab.com first."
      };
    case "format_unavailable":
      return {
        code: "FORMAT_UNAVAILABLE",
        message: error.message,
        action: `Retry with format="any" or one of: ${error.availableFormats.join(", ") || "none"}.`
      };
    case "ue_manifest_unsupported":
      return {
        code: "UE_MANIFEST_UNSUPPORTED",
        message: error.message,
        action: "Call fab_inspect and choose a direct_file format (gltf, fbx, obj, usd, blender, or texture) or use Epic Games Launcher for chunked UE manifests."
      };
    case "browser_unavailable":
      return {
        code: "BROWSER_UNAVAILABLE",
        message: error.message,
        action: "Install Google Chrome or Microsoft Edge, or set FAB_BROWSER_PATH."
      };
    case "browser_timeout":
      return { code: "BROWSER_TIMEOUT", message: error.message };
    case "network_error":
      return { code: "NETWORK_ERROR", message: error.message };
    case "parse_error":
      return { code: "PARSE_ERROR", message: error.message };
    case "io_error":
      return { code: "IO_ERROR", message: error.message };
    case "invalid_listing_uid":
      return { code: "INVALID_INPUT", message: `Invalid Fab listing UID or URL: "${error.input}".` };
    case "invalid_file_uid":
      return { code: "INVALID_INPUT", message: `Invalid Fab file UID: "${error.input}".` };
    case "invalid_seller":
      return { code: "INVALID_INPUT", message: `Invalid seller filter: "${error.input}".` };
    case "invalid_listing_type":
      return { code: "INVALID_INPUT", message: `Invalid listing type: "${error.input}".` };
    case "invalid_format":
      return { code: "INVALID_INPUT", message: `Invalid format preference: "${error.input}".` };
    case "invalid_quality_tier":
      return { code: "INVALID_INPUT", message: `Invalid quality tier: "${error.input}".` };
    case "invalid_dir_path":
      return { code: "INVALID_INPUT", message: `Invalid directory path: "${error.input}".` };
    case "invalid_csrf_token":
      return { code: "AUTH_REQUIRED", message: "Session CSRF token is missing or invalid." };
    case "invalid_download_url":
      return { code: "PARSE_ERROR", message: "Fab returned an invalid download URL." };
    default:
      assertNever(error);
  }
}

// src/app/cli-main.ts
var USAGE = `fab-megascans \u2014 Quixel Megascans & Fab.com asset fetcher

Commands:
  status                                  Check Fab.com browser login status
  register-extension [--native-host <js>] Register Chrome/Edge Native Messaging host for 1-click
                                          session sync from the companion extension
  login [options]                         Save Fab.com login session locally
    --extension                           Wait for 1 click in the bundled Chrome/Edge extension (default)
    --from-browser                        Sync ONLY fab.com cookies via chrome://inspect/#remote-debugging
    --cdp-url <url>                       Optional explicit CDP endpoint (e.g. http://127.0.0.1:9222)
    --browser-window                      Open a separate clean Chrome/Edge window to sign in manually
    --timeout <sec>                       Wait timeout in seconds
  import-session                          Import fab.com cookies from stdin (raw Cookie header or
                                          DevTools "Copy as cURL" snippet from any browser)
  search [query] [options]                Search Fab listings (default seller: Quixel Megascans)
    --seller <name|all>                   Seller filter (default: "Quixel Megascans")
    --type <3d-model|material|...|all>    Listing type (default: 3d-model)
    --category <slug>                     Category slug (repeatable, e.g. buildings-architecture)
    --tag <slug>                          Tag slug (repeatable)
    --include-paid                        Include paid listings in search results
    --limit <n>                           Max items (1-24, default 12)
    --cursor <cursor>                     Pagination cursor
    --thumbnails                          Cache preview thumbnails locally
  library [query] [options]               List or search assets owned in your Fab.com Library
    --limit <n>                           Max items (1-50, default 20)
    --cursor <cursor>                     Pagination cursor
    --thumbnails                          Cache preview thumbnails locally
  inspect <uid|url> [--no-thumbnail]      Inspect listing details and downloadable files
  download <uid|url> [options]            Download free/owned asset to cache (and optional folder)
    --file-uid <uid>                      Download an exact fileUid shown by inspect
    --format <gltf|fbx|usd|obj|texture|blender|ue|any>  Preferred format (default: gltf)
    --tier <low|medium|high|raw|any>      Preferred quality tier (default: medium)
    --strict-format                       Fail if preferred format is unavailable
    --out <dir>                           Copy downloaded asset into this directory
    --keep-archive                        Keep original ZIP archive alongside extracted files
    --force                               Re-download even if cached locally
  cache [query] [--format <fmt>]          List cached assets on disk
`;
function parseFlags(argv) {
  const positional = [];
  const flags = /* @__PURE__ */ new Map();
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (next !== void 0 && !next.startsWith("--")) {
        const list = flags.get(key) ?? [];
        list.push(next);
        flags.set(key, list);
        i++;
      } else {
        const list = flags.get(key) ?? [];
        list.push("true");
        flags.set(key, list);
      }
    } else {
      positional.push(arg);
    }
  }
  return { positional, flags };
}
function flagOne(flags, key) {
  return flags.get(key)?.[0];
}
function flagBool(flags, key) {
  return flags.has(key);
}
async function main() {
  const [command, ...rest] = process.argv.slice(2);
  if (!command || command === "--help" || command === "-h" || command === "help") {
    process.stdout.write(USAGE);
    return;
  }
  const parsedConfig = parseConfig(process.env, process.platform, homedir3());
  if (!parsedConfig.ok) {
    const err2 = parsedConfig.error;
    switch (err2.kind) {
      case "invalid_data_dir":
      case "invalid_browser_path":
      case "invalid_boolean":
        process.stderr.write(`Config error: ${err2.key}="${err2.value}"
`);
        break;
      case "invalid_number":
        process.stderr.write(`Config error: ${err2.key}="${err2.value}" (${err2.min}..${err2.max})
`);
        break;
      default:
        assertNever(err2);
    }
    process.exitCode = 1;
    return;
  }
  const gateway = new FabGateway({ config: parsedConfig.value });
  const service = new AssetService({ config: parsedConfig.value, gateway });
  const { positional, flags } = parseFlags(rest);
  try {
    if (command === "register-extension") {
      const explicitHost = flagOne(flags, "native-host");
      const nativeHostPath = explicitHost ?? join8(dirname4(fileURLToPath(import.meta.url)), "native-host.mjs");
      if (!existsSync4(nativeHostPath)) {
        process.stderr.write(`Native host script not found: ${nativeHostPath}. Run npm run build first.
`);
        process.exitCode = 1;
        return;
      }
      const res = registerNativeMessagingHost({
        dataDir: parsedConfig.value.dataDir.toString(),
        nativeHostScriptPath: nativeHostPath
      });
      if (!res.ok) {
        process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res.error) }, null, 2)}
`);
        process.exitCode = 1;
        return;
      }
      process.stdout.write(`${JSON.stringify({ ok: true, ...res.value }, null, 2)}
`);
      return;
    }
    if (command === "status") {
      const res = await service.authStatus();
      if (!res.ok) {
        process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res.error) }, null, 2)}
`);
        process.exitCode = 1;
        return;
      }
      process.stdout.write(`${JSON.stringify({ ok: true, auth: res.value }, null, 2)}
`);
      return;
    }
    if (command === "login") {
      const timeoutSec = flagOne(flags, "timeout");
      const timeoutMs = timeoutSec ? Number.parseInt(timeoutSec, 10) * 1e3 : void 0;
      if (flagBool(flags, "browser-window")) {
        process.stderr.write(
          "Opening a clean Chrome/Edge window to https://www.fab.com/ \u2014 sign into Epic Games, wait until fab.com shows your account, then close the browser window to finish...\n"
        );
        const res2 = await service.login(Number.isFinite(timeoutMs) ? timeoutMs : void 0);
        if (!res2.ok) {
          process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res2.error) }, null, 2)}
`);
          process.exitCode = 1;
          return;
        }
        process.stdout.write(`${JSON.stringify({ ok: true, mode: "browser_window", auth: res2.value }, null, 2)}
`);
        return;
      }
      if (flagBool(flags, "from-browser") || flagOne(flags, "cdp-url")) {
        process.stderr.write(
          'Connecting to your running Chrome/Edge remote debugging session (click "Allow" if prompted in the browser)...\n'
        );
        const res2 = await service.syncBrowserSession({
          cdpUrl: flagOne(flags, "cdp-url"),
          timeoutMs: Number.isFinite(timeoutMs) ? timeoutMs : void 0
        });
        if (!res2.ok) {
          process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res2.error) }, null, 2)}
`);
          process.exitCode = 1;
          return;
        }
        process.stdout.write(`${JSON.stringify({ ok: true, mode: "sync_browser", ...res2.value }, null, 2)}
`);
        return;
      }
      const res = await service.syncFromExtension({
        timeoutMs: Number.isFinite(timeoutMs) ? timeoutMs : 18e4,
        onListening: (port) => {
          process.stderr.write(
            `Listening on http://127.0.0.1:${port} \u2014 click the "Fab & Megascans MCP Connect" extension icon in Chrome/Edge and press "Sync Fab Session"...
`
          );
        }
      });
      if (!res.ok) {
        process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res.error) }, null, 2)}
`);
        process.exitCode = 1;
        return;
      }
      process.stdout.write(`${JSON.stringify({ ok: true, mode: "extension", ...res.value }, null, 2)}
`);
      return;
    }
    if (command === "import-session") {
      const chunks = [];
      for await (const chunk of process.stdin) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const rawText = Buffer.concat(chunks).toString("utf8");
      const res = await service.importSession(rawText);
      if (!res.ok) {
        process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res.error) }, null, 2)}
`);
        process.exitCode = 1;
        return;
      }
      process.stdout.write(`${JSON.stringify({ ok: true, mode: "import_session", ...res.value }, null, 2)}
`);
      return;
    }
    if (command === "search") {
      const limitStr = flagOne(flags, "limit");
      const res = await service.search({
        query: positional.join(" ") || void 0,
        seller: flagOne(flags, "seller"),
        listingType: flagOne(flags, "type"),
        categories: flags.get("category"),
        tags: flags.get("tag"),
        freeOnly: !flagBool(flags, "include-paid"),
        limit: limitStr ? Number.parseInt(limitStr, 10) : void 0,
        cursor: flagOne(flags, "cursor"),
        sortBy: flagOne(flags, "sort"),
        fetchThumbnails: flagBool(flags, "thumbnails")
      });
      if (!res.ok) {
        process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res.error) }, null, 2)}
`);
        process.exitCode = 1;
        return;
      }
      process.stdout.write(`${JSON.stringify({ ok: true, ...res.value }, null, 2)}
`);
      return;
    }
    if (command === "library") {
      const limitStr = flagOne(flags, "limit");
      const res = await service.searchLibrary({
        query: positional.join(" ") || void 0,
        limit: limitStr ? Number.parseInt(limitStr, 10) : void 0,
        cursor: flagOne(flags, "cursor"),
        sortBy: flagOne(flags, "sort"),
        fetchThumbnails: flagBool(flags, "thumbnails")
      });
      if (!res.ok) {
        process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res.error) }, null, 2)}
`);
        process.exitCode = 1;
        return;
      }
      process.stdout.write(`${JSON.stringify({ ok: true, ...res.value }, null, 2)}
`);
      return;
    }
    if (command === "inspect") {
      const uid = positional[0];
      if (!uid) {
        process.stderr.write("Usage: fab-megascans inspect <uid|url>\n");
        process.exitCode = 1;
        return;
      }
      const res = await service.inspect(uid, !flagBool(flags, "no-thumbnail"));
      if (!res.ok) {
        process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res.error) }, null, 2)}
`);
        process.exitCode = 1;
        return;
      }
      process.stdout.write(`${JSON.stringify({ ok: true, ...res.value }, null, 2)}
`);
      return;
    }
    if (command === "download") {
      const uid = positional[0];
      if (!uid) {
        process.stderr.write("Usage: fab-megascans download <uid|url> [--format gltf] [--tier medium] [--out <dir>]\n");
        process.exitCode = 1;
        return;
      }
      const res = await service.download({
        uid,
        fileUid: flagOne(flags, "file-uid"),
        format: flagOne(flags, "format"),
        tier: flagOne(flags, "tier"),
        strictFormat: flagBool(flags, "strict-format"),
        outputDir: flagOne(flags, "out"),
        keepArchive: flagBool(flags, "keep-archive"),
        forceRedownload: flagBool(flags, "force")
      });
      if (!res.ok) {
        process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res.error) }, null, 2)}
`);
        process.exitCode = 1;
        return;
      }
      process.stdout.write(`${JSON.stringify({ ok: true, ...res.value }, null, 2)}
`);
      return;
    }
    if (command === "cache") {
      const res = service.listCache({
        query: positional.join(" ") || void 0,
        format: flagOne(flags, "format"),
        seller: flagOne(flags, "seller")
      });
      if (!res.ok) {
        process.stderr.write(`${JSON.stringify({ ok: false, error: formatAppError(res.error) }, null, 2)}
`);
        process.exitCode = 1;
        return;
      }
      process.stdout.write(`${JSON.stringify({ ok: true, count: res.value.length, items: res.value }, null, 2)}
`);
      return;
    }
    process.stderr.write(`Unknown command "${command}".

${USAGE}`);
    process.exitCode = 1;
  } finally {
    await service.close();
  }
}
await main();
