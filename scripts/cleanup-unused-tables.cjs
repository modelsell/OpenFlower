#!/usr/bin/env node
'use strict';

const { readFileSync } = require('node:fs');
const { createRequire } = require('node:module');
const { resolve } = require('node:path');
const { inspectCleanup, cleanupUnusedTables } = require('./lib/unused-database-tables.cjs');

async function main() {
  const args = process.argv.slice(2);
  const options = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--apply') options.apply = true;
    else if (['--api-dir', '--database', '--backup-dir'].includes(args[i]) && args[i + 1] && !args[i + 1].startsWith('--')) options[args[i].slice(2)] = args[++i];
    else throw new Error('Usage: node scripts/cleanup-unused-tables.cjs --api-dir <API directory> --database <exact database> [--apply --backup-dir <new absolute directory>]');
  }
  if (!options['api-dir'] || !options.database) throw new Error('--api-dir and --database are required; the default mode is read-only inspection');
  const apiDirectory = resolve(options['api-dir']);
  const apiRequire = createRequire(resolve(apiDirectory, 'package.json'));
  const env = apiRequire('dotenv').parse(readFileSync(resolve(apiDirectory, '.env')));
  if (env.DB_DATABASE !== options.database) throw new Error('Configured database differs from --database');
  if (env.NODE_ENV === 'production' && env.DB_SYNC !== 'false') throw new Error('Production DB_SYNC must be false');
  const connection = await apiRequire('mysql2/promise').createConnection({ host: env.DB_HOST, port: Number(env.DB_PORT),
    user: env.DB_USER, password: env.DB_PASS, database: env.DB_DATABASE, connectTimeout: 8000 });
  try {
    const result = options.apply
      ? await cleanupUnusedTables(connection, { expectedDatabase: options.database, backupDirectory: options['backup-dir'] })
      : await inspectCleanup(connection, options.database);
    console.log(JSON.stringify({ mode: options.apply ? 'apply' : 'inspect', ...result }, null, 2));
  } finally { await connection.end(); }
}

main().catch(error => { console.error(error.code || error.message); process.exitCode = 1; });
