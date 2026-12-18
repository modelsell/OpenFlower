import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const require = createRequire(join(root, 'apps/api/package.json'));
const mysql = require('mysql2/promise');
const { UNUSED_TABLES, inspectCleanup, cleanupUnusedTables } = require(join(root, 'scripts/lib/unused-database-tables.cjs'));
const fixturePath = process.argv[2];
const fixture = fixturePath ? JSON.parse(readFileSync(fixturePath, 'utf8')) : null;
const name = `openflower-cleanup-test-${process.pid}`;
const database = 'openflower_cleanup_test';
const dir = mkdtempSync(join(tmpdir(), name));
const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
let connection;
let writer;
let started = false;
try {
  // Every connection below targets this newly created, loopback-only container.
  // No project .env or existing database credentials are read.
  docker('run', '-d', '--rm', '--name', name, '--platform', 'linux/amd64', '-p', '127.0.0.1::3306',
    '-e', 'MYSQL_ALLOW_EMPTY_PASSWORD=yes', 'mysql:5.7.44',
    '--character-set-server=utf8mb4', '--collation-server=utf8mb4_unicode_ci');
  started = true;
  const port = Number(docker('port', name, '3306/tcp').split(':').at(-1));
  const options = { host: '127.0.0.1', port, user: 'root', connectTimeout: 1000, multipleStatements: true };
  for (let attempt = 0; attempt < 100; attempt++) {
    try { connection = await mysql.createConnection(options); await connection.query('SELECT 1'); break; }
    catch { if (connection) await connection.end(); connection = undefined; await new Promise(resolve => setTimeout(resolve, 500)); }
  }
  assert.ok(connection, 'disposable MySQL ready');
  await connection.query(`CREATE DATABASE ${database} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await connection.query(`USE ${database}`);
  writer = await mysql.createConnection({ ...options, database });
  if (fixture) {
    await connection.query('SET FOREIGN_KEY_CHECKS=0');
    for (const definition of fixture.createStatements) await connection.query(definition.sql);
    await connection.query('SET FOREIGN_KEY_CHECKS=1');
    for (const migration of fixture.migrations) {
      await connection.query('INSERT INTO migrations (id, timestamp, name) VALUES (?, ?, ?)', [migration.id, migration.timestamp, migration.name]);
    }
  } else {
    await connection.query('CREATE TABLE users (id INT PRIMARY KEY) ENGINE=InnoDB');
    await connection.query('CREATE TABLE migrations (id INT PRIMARY KEY, timestamp BIGINT, name VARCHAR(255)) ENGINE=InnoDB');
    await connection.query("INSERT INTO migrations VALUES (1, 1, 'PreservedMigration')");
    for (const table of UNUSED_TABLES) {
      await connection.query(`CREATE TABLE \`${table}\` (id INT PRIMARY KEY AUTO_INCREMENT) ENGINE=InnoDB`);
    }
    await connection.query('ALTER TABLE fingerprint_log ADD fingerprint VARCHAR(255), ADD model3Count INT, ADD model4Count INT, ADD drawMjCount INT');
    await connection.query('ALTER TABLE agent_runs ADD agentId INT, ADD userId INT, ADD FOREIGN KEY (agentId) REFERENCES agents(id), ADD FOREIGN KEY (userId) REFERENCES users(id)');
    await connection.query('ALTER TABLE script_storyline ADD parentId INT, ADD FOREIGN KEY (parentId) REFERENCES script_storyline(id)');
  }
  await connection.query('CREATE TABLE cleanup_keep_marker (id INT PRIMARY KEY, value VARCHAR(20)) ENGINE=InnoDB');
  await connection.query("INSERT INTO cleanup_keep_marker VALUES (1, 'preserve')");
  const before = await inspectCleanup(connection, database);
  const foreignKeys = async () => (await connection.query(`
    SELECT TABLE_NAME, CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
    FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
    WHERE TABLE_SCHEMA = ? AND REFERENCED_TABLE_NAME IS NOT NULL
    ORDER BY TABLE_NAME, CONSTRAINT_NAME, ORDINAL_POSITION`, [database]))[0];
  const beforeForeignKeys = await foreignKeys();
  assert.equal(before.existing.length, 32);
  await assert.rejects(inspectCleanup(connection, 'wrong_database'), /identity/);
  console.log('PASS inspect mode and explicit database identity guard');

  const insertCandidate = () => writer.query("INSERT INTO fingerprint_log (fingerprint, model3Count, model4Count, drawMjCount) VALUES ('cleanup-test', 0, 0, 0)");
  await insertCandidate();
  await assert.rejects(cleanupUnusedTables(connection, { expectedDatabase: database, backupDirectory: join(dir, 'nonempty') }), /nonempty/);
  await writer.query('DELETE FROM fingerprint_log');
  assert.equal((await inspectCleanup(connection, database)).existing.length, 32);
  console.log('PASS nonempty table aborts the entire cleanup before any DROP');

  await connection.query('CREATE TABLE cleanup_referenced (id INT, FOREIGN KEY (id) REFERENCES models_type(id)) ENGINE=InnoDB');
  await assert.rejects(cleanupUnusedTables(connection, { expectedDatabase: database, backupDirectory: join(dir, 'external-fk') }), /reference cleanup candidates/);
  await connection.query('DROP TABLE cleanup_referenced');
  console.log('PASS retained foreign-key references prevent deletion');

  await assert.rejects(cleanupUnusedTables(connection, { expectedDatabase: database, backupDirectory: dir }), /EEXIST/);
  assert.equal((await inspectCleanup(connection, database)).existing.length, 32);
  console.log('PASS backup directory failures cannot delete tables');

  const originalQuery = connection.query.bind(connection);
  let injected = false;
  connection.query = async (...args) => {
    const sql = typeof args[0] === 'string' ? args[0] : args[0].sql;
    if (!injected && sql.startsWith('LOCK TABLES ')) { injected = true; await insertCandidate(); }
    return originalQuery(...args);
  };
  await assert.rejects(cleanupUnusedTables(connection, { expectedDatabase: database, backupDirectory: join(dir, 'raced-write') }), /nonempty/);
  connection.query = originalQuery;
  await writer.query('DELETE FROM fingerprint_log');
  assert.equal((await inspectCleanup(connection, database)).existing.length, 32);
  console.log('PASS an insert between inspection and lock acquisition is caught');

  const receipt = await cleanupUnusedTables(connection, { expectedDatabase: database, backupDirectory: join(dir, 'success') });
  assert.equal(receipt.dropped.length, 32);
  const after = await inspectCleanup(connection, database);
  assert.deepEqual(after.retained, before.retained);
  assert.equal(after.migrationHash, before.migrationHash);
  assert.deepEqual((await connection.query('SELECT * FROM cleanup_keep_marker'))[0], [{ id: 1, value: 'preserve' }]);
  assert.equal((await connection.query('SELECT @@foreign_key_checks AS checks'))[0][0].checks, 1);
  console.log('PASS 32 tables removed, retained data and migration records preserved, foreign key checks enabled');

  const repeated = await cleanupUnusedTables(connection, { expectedDatabase: database });
  assert.equal(repeated.alreadyClean, true);
  console.log('PASS repeated cleanup is a no-op');

  await connection.query(readFileSync(receipt.restorePath, 'utf8'));
  const restored = await inspectCleanup(connection, database);
  assert.deepEqual(restored.existing, before.existing);
  assert.equal(restored.migrationHash, before.migrationHash);
  assert.deepEqual(await foreignKeys(), beforeForeignKeys);
  console.log('PASS backup SQL restores all 32 empty tables and their foreign keys');
} finally {
  if (writer) await writer.end();
  if (connection) await connection.end();
  if (started) try { docker('rm', '-f', name); } catch {}
  rmSync(dir, { recursive: true, force: true });
}
