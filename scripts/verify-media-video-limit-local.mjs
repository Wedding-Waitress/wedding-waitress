// Isolated synthetic SQL fixtures. No hosted connections or customer records.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
const { PGlite } = await import(pathToFileURL(process.argv[2]).href);
const db = new PGlite();
await db.exec(`
  create schema storage;
  create table public.event_media_limits (
    id integer generated always as identity primary key,
    max_video_bytes bigint default 629145600,
    max_video_duration_sec integer default 300 check(max_video_duration_sec between 1 and 300),
    max_total_bytes bigint default 214748364800,
    updated_at timestamptz default now()
  );
  create table storage.buckets(id text primary key,file_size_limit bigint,public boolean default false);
  insert into public.event_media_limits(max_video_bytes) values(629145600),(104857600),(3221225472);
  insert into storage.buckets values('event-media',null,false),('unrelated',100,false);
`);
const sql = fs.readFileSync('supabase/migrations/20261202080203_increase_guest_video_file_allowance.sql','utf8');
await db.exec(sql);
let rows = (await db.query('select * from public.event_media_limits order by id')).rows;
assert.deepEqual(rows.map(row => Number(row.max_video_bytes)),[2147483648,104857600,3221225472]);
assert(rows.every(row => row.max_video_duration_sec === 300 && Number(row.max_total_bytes) === 214748364800));
await db.exec('insert into public.event_media_limits default values');
assert.equal(Number((await db.query('select max_video_bytes from public.event_media_limits where id=4')).rows[0].max_video_bytes),2147483648);
await assert.rejects(db.exec('insert into public.event_media_limits(max_video_duration_sec) values(301)'));
assert.deepEqual((await db.query('select * from storage.buckets order by id')).rows,[{id:'event-media',file_size_limit:null,public:false},{id:'unrelated',file_size_limit:100,public:false}]);
await db.exec("update storage.buckets set file_size_limit=629145600 where id='event-media'");
await db.exec(sql);
assert.equal(Number((await db.query("select file_size_limit from storage.buckets where id='event-media'")).rows[0].file_size_limit),2147483648);
await db.exec("update storage.buckets set file_size_limit=3221225472 where id='event-media'");
await db.exec(sql);
assert.equal(Number((await db.query("select file_size_limit from storage.buckets where id='event-media'")).rows[0].file_size_limit),3221225472);
assert.equal((await db.query("select current_setting('request.jwt.claim.role',true) as role")).rows[0].role,'');
await db.close();
console.log('PASS: existing/default 2 GiB videos, custom limits preserved, five minutes retained, storage/privacy unchanged, idempotent migration.');
