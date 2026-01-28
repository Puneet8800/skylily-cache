#!/usr/bin/env node
/**
 * skylily-cache v1.0.0
 * Simple file-based caching utility
 */

import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync, statSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';

const c = { reset: '\x1b[0m', bright: '\x1b[1m', dim: '\x1b[2m', red: '\x1b[31m', green: '\x1b[32m', yellow: '\x1b[33m', cyan: '\x1b[36m', magenta: '\x1b[35m' };

const CACHE_DIR = join(homedir(), '.skylily', 'cache');

function ensureDir() {
  if (!existsSync(CACHE_DIR)) mkdirSync(CACHE_DIR, { recursive: true });
}

function hash(key: string): string {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = ((h << 5) - h + key.charCodeAt(i)) | 0;
  return Math.abs(h).toString(36);
}

function set(key: string, value: string, ttlMs?: number): void {
  ensureDir();
  const data = { value, expires: ttlMs ? Date.now() + ttlMs : null };
  writeFileSync(join(CACHE_DIR, hash(key) + '.json'), JSON.stringify(data));
  console.log(`${c.green}✓${c.reset} Cached: ${key}`);
}

function get(key: string): string | null {
  const path = join(CACHE_DIR, hash(key) + '.json');
  if (!existsSync(path)) return null;
  
  const data = JSON.parse(readFileSync(path, 'utf8'));
  if (data.expires && Date.now() > data.expires) {
    unlinkSync(path);
    return null;
  }
  return data.value;
}

function remove(key: string): void {
  const path = join(CACHE_DIR, hash(key) + '.json');
  if (existsSync(path)) {
    unlinkSync(path);
    console.log(`${c.green}✓${c.reset} Removed: ${key}`);
  } else {
    console.log(`${c.dim}Not found${c.reset}`);
  }
}

function clear(): void {
  ensureDir();
  const files = readdirSync(CACHE_DIR).filter(f => f.endsWith('.json'));
  for (const f of files) unlinkSync(join(CACHE_DIR, f));
  console.log(`${c.green}✓${c.reset} Cleared ${files.length} entries`);
}

function list(): void {
  ensureDir();
  const files = readdirSync(CACHE_DIR).filter(f => f.endsWith('.json'));
  console.log(`\n${c.bright}${c.magenta}📦 Cache${c.reset}`);
  console.log(`${c.dim}Location: ${CACHE_DIR}${c.reset}\n`);
  console.log(`  ${files.length} entries\n`);
}

const args = process.argv.slice(2);
if (args.includes('--version') || args.includes('-V')) { console.log('sky-cache v1.0.0'); process.exit(0); }
if (args.includes('--help') || args.includes('-h') || args.length === 0) {
  console.log(`\n${c.magenta}📦 sky-cache${c.reset}\n\nUsage:\n  sky-cache set <key> <value> [--ttl <ms>]\n  sky-cache get <key>\n  sky-cache rm <key>\n  sky-cache list\n  sky-cache clear\n`);
  process.exit(0);
}

const cmd = args[0];
switch (cmd) {
  case 'set': {
    const ttlIdx = args.indexOf('--ttl');
    const ttl = ttlIdx >= 0 ? parseInt(args[ttlIdx + 1]) : undefined;
    set(args[1], args.slice(2).filter(a => a !== '--ttl' && a !== args[ttlIdx + 1]).join(' '), ttl);
    break;
  }
  case 'get': console.log(get(args[1]) ?? `${c.dim}(not found)${c.reset}`); break;
  case 'rm': case 'remove': remove(args[1]); break;
  case 'list': case 'ls': list(); break;
  case 'clear': clear(); break;
}
