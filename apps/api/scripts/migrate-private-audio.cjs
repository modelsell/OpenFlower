'use strict';
// Run against the restored database and independently exported objects first; default is read-only.
const { promises: fs, constants } = require('node:fs');
const { resolve, join, sep } = require('node:path');
const { createHash, randomUUID } = require('node:crypto');
const hash = data => createHash('sha256').update(data).digest('hex');
const digest = /^[a-f0-9]{64}$/;
const fields = {
  audio_generation: { audioUrl: /^$/, requestMetadata: /^(audioUrl|referenceAudioUrl)$/, resultMetadata: /^outputs\.(0|[1-9]\d*)\.audioUrl$/ },
  audio_voice: { sampleUrl: /^$/, referenceAudioUrl: /^$/ },
};
function entry(input) {
  const { table, column, path = '', id, owner, urlSha256, objectSha256, ext } = input;
  if (!Object.hasOwn(fields, table) || !Object.hasOwn(fields[table], column) || typeof path !== 'string' || !fields[table][column].test(path) ||
      !Number.isSafeInteger(id) || id < 1 || !Number.isSafeInteger(owner) || owner < 1 || !digest.test(urlSha256) || !digest.test(objectSha256) ||
      !/^(mp3|wav|ogg|opus|flac|m4a|aac|pcm|pcm16|webm|mp4)$/.test(ext)) throw Error('invalid inventory entry');
  const hex = hash(owner + '\n' + urlSha256 + '\n' + objectSha256);
  const uuid = [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20,32)].join('-');
  return { table, column, path, id, owner, urlSha256, objectSha256, key: owner + '_' + uuid + '.' + ext };
}
async function copy(stage, dest, item, apply) {
  const src = await fs.open(join(stage, item.objectSha256), constants.O_RDONLY | constants.O_NOFOLLOW);
  let bytes;
  try {
    const stat = await src.stat();
    if (!stat.isFile() || stat.size < 1 || stat.size > 80 * 1024 * 1024) throw Error('invalid staged object');
    bytes = await src.readFile();
  } finally { await src.close(); }
  if (hash(bytes) !== item.objectSha256) throw Error('staged object checksum mismatch');
  if (!apply) return;
  const target = join(dest, item.key);
  const temp = join(dest, '.copy-' + randomUUID());
  const handle = await fs.open(temp, 'wx', 0o600);
  try {
    try { await handle.writeFile(bytes); await handle.sync(); } finally { await handle.close(); }
    try { await fs.link(temp, target); } catch (e) { if (e.code !== 'EEXIST') throw e; }
    const installed = await fs.open(target, constants.O_NOFOLLOW | constants.O_RDONLY);
    try {
      const stat = await installed.stat();
      if (!stat.isFile() || (stat.mode & 0o077) || stat.size !== bytes.length || hash(await installed.readFile()) !== item.objectSha256) throw Error('private copy differs');
    } finally { await installed.close(); }
    const directory = await fs.open(dest, 'r');
    try { await directory.sync(); } finally { await directory.close(); }
  } finally { await fs.unlink(temp); }
}
function resolveField(value, path) {
  if (!path) return { value };
  const obj = typeof value === 'string' ? JSON.parse(value) : value;
  const keys = path.split('.');
  let parent = obj;
  for (const key of keys.slice(0,-1)) parent = parent?.[key];
  const key = keys.at(-1);
  return { value: parent?.[key], replace(ref) { parent[key] = ref; return JSON.stringify(obj); } };
}
async function migrate(db, stage, dest, item, apply) {
  const { table, column, id, owner, path, urlSha256, key } = item;
  const select = 'SELECT `' + column + '` AS value FROM `' + table + '` WHERE id=? AND userId=?';
  const ref = 'private-audio:' + key;
  function check(rows) {
    if (rows.length !== 1) throw Error('missing owned row');
    const field = resolveField(rows[0].value, path);
    if (field.value !== ref && (typeof field.value !== 'string' || hash(field.value) !== urlSha256)) throw Error('stored reference changed');
    return field;
  }
  check((await db.execute(select, [id, owner]))[0]);
  await copy(stage, dest, item, apply);
  if (!apply) return 'checked';
  await db.beginTransaction();
  try {
    const field = check((await db.execute(select + ' FOR UPDATE', [id, owner]))[0]);
    const changed = field.value !== ref;
    if (changed) {
      const [updated] = await db.execute('UPDATE `'+table+'` SET `'+column+'`=? WHERE id=? AND userId=?', [field.replace ? field.replace(ref) : ref, id, owner]);
      if (updated.affectedRows !== 1) throw Error('row changed');
    }
    await db.commit();
    return changed ? 'migrated' : 'alreadyPrivate';
  } catch (err) { await db.rollback(); throw err; }
}
async function inventory(db, file) {
  const [available] = await db.execute("SELECT TABLE_NAME AS tbl,COLUMN_NAME AS col FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME IN ('audio_generation','audio_voice')");
  const out = await fs.open(file, 'wx', 0o600);
  let first = true;
  const counts = { private: 0, legacy: 0, unresolved: 0 };
  async function record(table, column, path, row, raw) {
    if (!raw) return;
    if (typeof raw === 'string' && raw.startsWith('private-audio:')) { counts.private++; return; }
    const item = { table, column, path, id: row.id, owner: row.userId, urlSha256: hash(String(raw)) };
    try {
      const url = new URL(raw, 'https://relative.invalid');
      if (!['http:','https:'].includes(url.protocol) || url.username || url.password) throw Error();
      item.locator = url.origin === 'https://relative.invalid' ? url.pathname : url.origin + url.pathname;
      item.ext = url.pathname.match(/\.(mp3|wav|ogg|opus|flac|m4a|aac|pcm|pcm16|webm|mp4)$/i)?.[1]?.toLowerCase() || '';
      counts.legacy++;
    } catch { counts.unresolved++; }
    // A locator identifies an object for the operator. It is never fetched by this tool.
    await out.writeFile((first ? '' : ',\n') + JSON.stringify(item));
    first = false;
  }
  try {
    await out.writeFile('[\n');
    for (const [table, allowed] of Object.entries(fields)) {
      const columns = Object.keys(allowed).filter(c => available.some(x => x.tbl === table && x.col === c));
      if (!columns.length) continue;
      let last = 0;
      for (;;) {
        const [rows] = await db.execute('SELECT id,userId,'+columns.map(c => '`'+c+'`').join(',')+' FROM `'+table+'` WHERE id>? ORDER BY id LIMIT 250',[last]);
        if (!rows.length) break;
        for (const row of rows) {
          for (const column of columns) {
            if (column !== 'requestMetadata' && column !== 'resultMetadata') { await record(table, column, '', row, row[column]); continue; }
            const obj = typeof row[column] === 'string' ? JSON.parse(row[column]) : row[column];
            if (column === 'requestMetadata') {
              for (const key of ['audioUrl','referenceAudioUrl']) await record(table,column,key,row,obj?.[key]);
            } else if (Array.isArray(obj?.outputs)) {
              for (const [i, output] of obj.outputs.entries()) await record(table,column,'outputs.'+i+'.audioUrl',row,output?.audioUrl);
            }
          }
        }
        last = rows.at(-1).id;
      }
    }
    await out.writeFile('\n]\n'); await out.sync();
  } finally { await out.close(); }
  return counts;
}
function connect() {
  return require('mysql2/promise').createConnection({ host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER, password: process.env.DB_PASS, database: process.env.DB_DATABASE });
}

async function main() {
  const [mode, inventoryFile, staging] = process.argv.slice(2);
  if (mode === '--inventory' && inventoryFile && !staging) {
    const db = await connect();
    try { console.log(JSON.stringify(await inventory(db, inventoryFile))); } finally { await db.end(); }
    return;
  }
  if (!['--check','--apply'].includes(mode) || !inventoryFile || !staging || !process.env.OPENFLOWER_PRIVATE_MEDIA_DIR) throw Error('usage: --check|--apply inventory.json staging-directory');
  const entries = JSON.parse(await fs.readFile(inventoryFile, 'utf8')).map(entry);
  const stage = await fs.realpath(staging), dest = await fs.realpath(process.env.OPENFLOWER_PRIVATE_MEDIA_DIR);
  const publicTree = resolve('public');
  if (dest === stage || dest === publicTree || dest.startsWith(publicTree + sep) || ((await fs.stat(dest)).mode & 0o077)) throw Error('use a restricted private directory');
  const db = await connect();
  const counts = { checked: 0, migrated: 0, alreadyPrivate: 0 };
  try {
    for (const item of entries) {
      try { counts[await migrate(db, stage, dest, item, mode === '--apply')]++; }
      catch { throw Error('verification failed at '+item.table+'/'+item.id+'/'+item.column+'/'+item.path); }
    }
  } finally { await db.end(); }
  console.log(JSON.stringify(counts));
}
if (require.main === module) main().catch(e => { console.error(e?.message?.startsWith('verification failed at ') ? e.message : 'Migration stopped. Verify local inputs and database configuration.'); process.exitCode = 1; });
module.exports = { entry, copy, migrate, resolveField, inventory };
