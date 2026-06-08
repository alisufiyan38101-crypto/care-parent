// shim.js - Import this at the very top of index.js

// Node.js core modules polyfills
import { EventEmitter } from 'events';
import { ReadableStream, WritableStream } from 'stream/web';

// Global EventEmitter
global.EventEmitter = EventEmitter;

// Ensure stream exists
global.Stream = global.Stream || {};
global.Stream.Readable = ReadableStream;

// Fetch shim for Supabase (your existing code)
module.exports = {
  default: global.fetch,
  fetch: global.fetch,
  Headers: global.Headers,
  Request: global.Request,
  Response: global.Response,
};