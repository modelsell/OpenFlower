'use strict';

const { createHash } = require('node:crypto');
const { closeSync, fsyncSync, mkdirSync, openSync, readFileSync, writeFileSync } = require('node:fs');
const { isAbsolute, join } = require('node:path');

// Explicitly audited on 2026-09-08. Never infer deletion targets from empty tables.
const UNUSED_TABLES = Object.freeze([
  'agents', 'agent_categories', 'agent_credentials', 'agent_runs', 'agent_topics',
  'missions', 'mission_applications', 'mission_resources', 'mission_social_accounts', 'mission_work_uploads',
  'script', 'script_chapter', 'script_character', 'script_character_relationship', 'script_episode',
  'script_inspiration', 'script_storyline', 'script_synopsis', 'script_task', 'script_worldview',
  'novel', 'novel_chapter', 'novel_prompt', 'novel_prompt_collect', 'novel_role',
  'chat_thesis', 'chat_thesis_task', 'ppt', 'docmee_ppt', 'slider_show',
  'fingerprint_log', 'models_type',
]);
const names = new Set(UNUSED_TABLES);
const identifier = value => '`' + value.replaceAll('`', '``') + '`';
const digest = value => createHash('sha256').update(value).digest('hex');
async function query(connection, sql, values = []) {
  const [rows] = await connection.query({ sql, timeout: 10000 }, values);
  return rows;
}

function deletionOrder(tables, foreignKeys) {
  const remaining = new Set(tables);
  const result = [];
  while (remaining.size) {
    const child = [...remaining].find(table => !foreignKeys.some(fk =>
      fk.parent === table && fk.child !== table && remaining.has(fk.child)));
    if (!child) throw new Error('Cyclic foreign keys require a separate cleanup plan');
    result.push(child);
    remaining.delete(child);
  }
  return result;
}

async function assertNoExternalDependencies(connection, database) {
  const foreignKeys = await query(connection, `
    SELECT TABLE_SCHEMA AS childSchema, TABLE_NAME AS child,
           REFERENCED_TABLE_SCHEMA AS parentSchema, REFERENCED_TABLE_NAME AS parent
    FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
    WHERE REFERENCED_TABLE_SCHEMA = ?`, [database]);
  const external = foreignKeys.filter(fk => names.has(fk.parent) &&
    (fk.childSchema !== database || !names.has(fk.child)));
  if (external.length) throw new Error('Retained or external tables reference cleanup candidates: ' +
    external.map(fk => `${fk.childSchema}.${fk.child} -> ${fk.parent}`).join(', '));
  // These database objects require an explicit dependency review before deletion.
  for (const [catalog, schemaColumn] of [
    ['VIEWS', 'TABLE_SCHEMA'], ['TRIGGERS', 'TRIGGER_SCHEMA'],
    ['EVENTS', 'EVENT_SCHEMA'], ['ROUTINES', 'ROUTINE_SCHEMA'],
  ]) {
    const [row] = await query(connection, `SELECT COUNT(*) AS count FROM INFORMATION_SCHEMA.${catalog} WHERE ${schemaColumn} = ?`, [database]);
    if (Number(row.count)) throw new Error(`${catalog} exist; review their dependencies before cleanup`);
  }
  return foreignKeys.filter(fk => fk.childSchema === database && names.has(fk.child) && names.has(fk.parent));
}

async function assertEmpty(connection, tables) {
  for (const table of tables) {
    const [row] = await query(connection, `SELECT COUNT(*) AS count FROM ${identifier(table)}`);
    if (Number(row.count) !== 0) throw new Error(`Refusing to delete nonempty table: ${table}`);
  }
}

async function inspectCleanup(connection, expectedDatabase) {
  const [identity] = await query(connection, 'SELECT DATABASE() AS name, @@foreign_key_checks AS foreignKeyChecks');
  if (!expectedDatabase || identity.name !== expectedDatabase) throw new Error('Database identity does not match the explicit target');
  if (Number(identity.foreignKeyChecks) !== 1) throw new Error('Foreign key checks must remain enabled');
  await query(connection, 'SET SESSION MAX_EXECUTION_TIME = 3000');
  await query(connection, 'SET SESSION lock_wait_timeout = 5');
  const tables = await query(connection, 'SELECT TABLE_NAME AS name, TABLE_TYPE AS type FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ? ORDER BY TABLE_NAME', [expectedDatabase]);
  const targets = tables.filter(table => names.has(table.name));
  if (targets.some(table => table.type !== 'BASE TABLE')) throw new Error('A cleanup target is not a base table');
  const foreignKeys = await assertNoExternalDependencies(connection, expectedDatabase);
  await assertEmpty(connection, targets.map(table => table.name));
  const migrations = await query(connection, 'SELECT id, timestamp, name FROM migrations ORDER BY id');
  return {
    database: expectedDatabase,
    existing: targets.map(table => table.name),
    absent: UNUSED_TABLES.filter(name => !targets.some(table => table.name === name)),
    retained: tables.filter(table => !names.has(table.name)).map(table => table.name),
    order: deletionOrder(targets.map(table => table.name), foreignKeys),
    migrationCount: migrations.length,
    migrationHash: digest(JSON.stringify(migrations)),
  };
}

function saveFile(path, data) {
  const fd = openSync(path, 'wx', 0o600);
  try { writeFileSync(fd, data); fsyncSync(fd); } finally { closeSync(fd); }
}

async function cleanupUnusedTables(connection, { expectedDatabase, backupDirectory }) {
  const plan = await inspectCleanup(connection, expectedDatabase);
  if (!plan.existing.length) return { ...plan, dropped: [], alreadyClean: true };
  if (!backupDirectory || !isAbsolute(backupDirectory)) throw new Error('An absolute, new backup directory is required');
  mkdirSync(backupDirectory, { mode: 0o700 });
  const dropped = [];
  let locked = false;
  try {
    // Protect the final emptiness check from concurrent inserts. Locks have a
    // short wait limit and cover only the explicitly named obsolete tables.
    await query(connection, 'LOCK TABLES ' + plan.existing.map(name => `${identifier(name)} WRITE`).join(', '));
    locked = true;
    await assertEmpty(connection, plan.existing);
    await assertNoExternalDependencies(connection, expectedDatabase);
    const definitions = [];
    for (const table of plan.existing) {
      const [row] = await query(connection, `SHOW CREATE TABLE ${identifier(table)}`);
      definitions.push({ table, sql: row['Create Table'] });
    }
    const restoreSql = '-- Empty tables verified under WRITE locks before deletion.\n' +
      'SET @OPENFLOWER_OLD_FK_CHECKS=@@FOREIGN_KEY_CHECKS;\nSET FOREIGN_KEY_CHECKS=0;\n' +
      definitions.map(item => item.sql.replace(/^CREATE TABLE /, 'CREATE TABLE IF NOT EXISTS ') + ';').join('\n\n') +
      '\nSET FOREIGN_KEY_CHECKS=@OPENFLOWER_OLD_FK_CHECKS;\n';
    const restorePath = join(backupDirectory, 'restore-empty-tables.sql');
    saveFile(restorePath, restoreSql);
    saveFile(join(backupDirectory, 'before.json'), JSON.stringify({ ...plan, definitions, observedAt: new Date().toISOString() }, null, 2) + '\n');
    if (digest(readFileSync(restorePath)) !== digest(restoreSql)) throw new Error('Backup verification failed');
    // Do not disable foreign_key_checks. Unexpected references must stop DDL.
    // MySQL 5.7 DDL is not transactional; each completed step is recoverable from
    // the verified backup and recorded separately if an error interrupts cleanup.
    for (const table of plan.order) {
      await query(connection, `DROP TABLE ${identifier(table)}`);
      dropped.push(table);
    }
    await query(connection, 'UNLOCK TABLES');
    locked = false;
    const after = await inspectCleanup(connection, expectedDatabase);
    if (after.existing.length || JSON.stringify(after.retained) !== JSON.stringify(plan.retained) || after.migrationHash !== plan.migrationHash) {
      throw new Error('Post-cleanup verification failed');
    }
    const receipt = { database: expectedDatabase, dropped, retainedTableCount: after.retained.length,
      migrationCount: after.migrationCount, migrationHash: after.migrationHash,
      restorePath, restoreSha256: digest(restoreSql), completedAt: new Date().toISOString() };
    saveFile(join(backupDirectory, 'receipt.json'), JSON.stringify(receipt, null, 2) + '\n');
    return receipt;
  } catch (error) {
    saveFile(join(backupDirectory, 'failure.json'), JSON.stringify({ dropped, error: error.code || error.message, failedAt: new Date().toISOString() }, null, 2) + '\n');
    throw error;
  } finally {
    if (locked) await query(connection, 'UNLOCK TABLES');
  }
}

module.exports = { UNUSED_TABLES, inspectCleanup, cleanupUnusedTables, deletionOrder };
