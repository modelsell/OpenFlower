const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { promises: fs } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { entry, migrate } = require('./migrate-private-audio.cjs');
const hash = data => createHash('sha256').update(data).digest('hex');
test('compare under lock, verify bytes, resume and preserve the source on all paths', async () => {
  const root = await fs.mkdtemp(join(tmpdir(), 'audio-migration-'));
  const stage=join(root,'staging'), dest=join(root,'private');
  const original='https://synthetic.example/audio/mimo-tts-1.wav', bytes='local fixture';
  const item=entry({ table:'audio_generation', column:'audioUrl', id:1, owner:7, objectSha256:hash(bytes), urlSha256:hash(original), ext:'wav' });
  const state={ url:original, writes:0, conflict:false };
  const db={ beginTransaction:async()=>{},commit:async()=>{},rollback:async()=>{},execute:async (sql, args)=>{
    if(sql.startsWith('UPDATE')) { state.url=args[0]; state.writes++; return [{affectedRows:1}]; }
    return [[{value:sql.endsWith('FOR UPDATE') && state.conflict ? 'concurrent change' : state.url}]];
  }};
  try {
    await fs.mkdir(stage); await fs.mkdir(dest,{mode:0o700});await fs.writeFile(join(stage,item.objectSha256),bytes);
    assert.equal(await migrate(db,stage,dest,item,false),'checked');assert.deepEqual(await fs.readdir(dest),[]);
    state.conflict=true;await assert.rejects(migrate(db,stage,dest,item,true));assert.equal(state.writes,0);
    state.conflict=false;assert.equal(await migrate(db,stage,dest,item,true),'migrated');
    assert.equal(await migrate(db,stage,dest,item,true),'alreadyPrivate');assert.equal(state.writes,1);
    assert.equal(await fs.readFile(join(stage,item.objectSha256),'utf8'),bytes);
    await fs.writeFile(join(stage,item.objectSha256),'changed');await assert.rejects(migrate(db,stage,dest,item,true));
  } finally { await fs.rm(root,{recursive:true,force:true}); }
});
