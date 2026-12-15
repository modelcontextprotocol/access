import {
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  openSync,
  readSync,
  readdirSync,
} from 'node:fs';
import { join } from 'node:path';
import { parse } from 'smol-toml';

const MAX_BYTES = 64 * 1024;
const MAX_ENTRIES = 2048;
const MAX_NODES = 4096;
const MAX_DEPTH = 32;

export function directoryEntries(directory: string, kind: 'file' | 'directory'): string[] {
  if (!lstatSync(directory).isDirectory()) throw new Error(`Invalid directory: ${directory}`);
  const entries = readdirSync(directory, { withFileTypes: true });
  if (entries.length > MAX_ENTRIES) throw new Error(`Too many entries in ${directory}`);
  for (const entry of entries) {
    if (!(kind === 'file' ? entry.isFile() : entry.isDirectory())) {
      throw new Error(`Unexpected ${entry.name} in ${directory}`);
    }
  }
  return entries.map((entry) => entry.name).sort();
}

/** Parse standard TOML, accepting only bounded JSON-compatible data. */
export function parseRosterToml(source: string): unknown {
  if (Buffer.byteLength(source) > MAX_BYTES) throw new Error('TOML input is too large');
  const data = parse(source, { integersAsBigInt: 'asNeeded', unsafeKeyBehaviour: 'throw' });
  let nodes = 0;

  function validate(value: unknown, depth: number): void {
    if (++nodes > MAX_NODES || depth > MAX_DEPTH) throw new Error('TOML is too complex');
    if (typeof value === 'string' || typeof value === 'boolean') return;
    if (typeof value === 'number') {
      if (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value))) {
        throw new Error('Unsupported TOML number');
      }
      return;
    }
    if (Array.isArray(value)) {
      for (const item of value) validate(item, depth + 1);
      return;
    }
    if (value && typeof value === 'object') {
      const prototype = Object.getPrototypeOf(value);
      if (prototype === null || prototype === Object.prototype) {
        for (const [key, item] of Object.entries(value)) {
          if (['__proto__', 'constructor', 'prototype'].includes(key)) {
            throw new Error('Unsafe TOML key');
          }
          validate(item, depth + 1);
        }
        return;
      }
    }
    throw new Error('Unsupported TOML value (dates, times and large integers are not allowed)');
  }

  validate(data, 0);
  return data;
}

export function readRosterToml(directory: string, file: string): unknown {
  if (!/^[a-z0-9][a-z0-9@._+-]*\.toml$/.test(file)) {
    throw new Error(`Invalid TOML filename: ${file}`);
  }
  if (!lstatSync(directory).isDirectory()) throw new Error(`Invalid directory: ${directory}`);
  const fd = openSync(
    join(directory, file),
    constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK
  );
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.size > MAX_BYTES) throw new Error(`Invalid TOML file: ${file}`);
    const bytes = Buffer.alloc(MAX_BYTES + 1);
    let length = 0;
    while (length < bytes.length) {
      const read = readSync(fd, bytes, length, bytes.length - length, null);
      if (!read) break;
      length += read;
    }
    if (length > MAX_BYTES) throw new Error(`TOML file too large: ${file}`);
    const source = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, length));
    return parseRosterToml(source);
  } finally {
    closeSync(fd);
  }
}
