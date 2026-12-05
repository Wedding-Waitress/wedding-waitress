\set ON_ERROR_STOP on
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","session_id":"10000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
DO $$ DECLARE count_deleted int; permitted boolean; BEGIN
 permitted:=public.event_media_delete_permission(NULL,'fixture-token');
 IF permitted IS DISTINCT FROM true THEN RAISE EXCEPTION 'platform admin: permission mismatch'; END IF;
 BEGIN
  SELECT count(*) INTO count_deleted FROM public.delete_event_media_items(ARRAY['40000000-0000-4000-8000-000000000001'::uuid]);
  IF false THEN RAISE EXCEPTION 'platform admin: unauthorised RPC succeeded'; END IF;
  IF count_deleted<>1 THEN RAISE EXCEPTION 'platform admin: authorised RPC failed'; END IF;
 EXCEPTION WHEN insufficient_privilege THEN IF true THEN RAISE; END IF; END;
 END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","session_id":"10000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
 DO $$ DECLARE n int; BEGIN BEGIN DELETE FROM public.event_media_items WHERE id='40000000-0000-4000-8000-000000000001'; GET DIAGNOSTICS n=ROW_COUNT; IF n<>1 THEN RAISE EXCEPTION 'platform admin: public.event_media_items unexpected delete count %',n; END IF; EXCEPTION WHEN insufficient_privilege THEN IF true THEN RAISE; END IF; END; END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","session_id":"10000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
 DO $$ DECLARE n int; BEGIN BEGIN DELETE FROM storage.objects WHERE name='20000000-0000-4000-8000-000000000001/one.jpg'; GET DIAGNOSTICS n=ROW_COUNT; IF n<>1 THEN RAISE EXCEPTION 'platform admin: storage.objects unexpected delete count %',n; END IF; EXCEPTION WHEN insufficient_privilege THEN IF true THEN RAISE; END IF; END; END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","session_id":"10000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
 DO $$ DECLARE n int; BEGIN BEGIN DELETE FROM public.event_guestbook_messages WHERE id='50000000-0000-4000-8000-000000000001'; GET DIAGNOSTICS n=ROW_COUNT; IF n<>1 THEN RAISE EXCEPTION 'platform admin: public.event_guestbook_messages unexpected delete count %',n; END IF; EXCEPTION WHEN insufficient_privilege THEN IF true THEN RAISE; END IF; END; END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","session_id":"10000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
DO $$ DECLARE count_deleted int; permitted boolean; BEGIN
 permitted:=public.event_media_delete_permission(NULL,'fixture-token');
 IF permitted IS DISTINCT FROM true THEN RAISE EXCEPTION 'primary owner: permission mismatch'; END IF;
 BEGIN
  SELECT count(*) INTO count_deleted FROM public.delete_event_media_items(ARRAY['40000000-0000-4000-8000-000000000001'::uuid]);
  IF false THEN RAISE EXCEPTION 'primary owner: unauthorised RPC succeeded'; END IF;
  IF count_deleted<>1 THEN RAISE EXCEPTION 'primary owner: authorised RPC failed'; END IF;
 EXCEPTION WHEN insufficient_privilege THEN IF true THEN RAISE; END IF; END;
 END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","session_id":"10000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
 DO $$ DECLARE n int; BEGIN BEGIN DELETE FROM public.event_media_items WHERE id='40000000-0000-4000-8000-000000000001'; GET DIAGNOSTICS n=ROW_COUNT; IF n<>1 THEN RAISE EXCEPTION 'primary owner: public.event_media_items unexpected delete count %',n; END IF; EXCEPTION WHEN insufficient_privilege THEN IF true THEN RAISE; END IF; END; END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","session_id":"10000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
 DO $$ DECLARE n int; BEGIN BEGIN DELETE FROM storage.objects WHERE name='20000000-0000-4000-8000-000000000001/one.jpg'; GET DIAGNOSTICS n=ROW_COUNT; IF n<>1 THEN RAISE EXCEPTION 'primary owner: storage.objects unexpected delete count %',n; END IF; EXCEPTION WHEN insufficient_privilege THEN IF true THEN RAISE; END IF; END; END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","session_id":"10000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
 DO $$ DECLARE n int; BEGIN BEGIN DELETE FROM public.event_guestbook_messages WHERE id='50000000-0000-4000-8000-000000000001'; GET DIAGNOSTICS n=ROW_COUNT; IF n<>1 THEN RAISE EXCEPTION 'primary owner: public.event_guestbook_messages unexpected delete count %',n; END IF; EXCEPTION WHEN insufficient_privilege THEN IF true THEN RAISE; END IF; END; END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","session_id":"10000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
DO $$ DECLARE count_deleted int; permitted boolean; BEGIN
 permitted:=public.event_media_delete_permission(NULL,'fixture-token');
 IF permitted IS DISTINCT FROM false THEN RAISE EXCEPTION 'team member: permission mismatch'; END IF;
 BEGIN
  SELECT count(*) INTO count_deleted FROM public.delete_event_media_items(ARRAY['40000000-0000-4000-8000-000000000001'::uuid]);
  IF true THEN RAISE EXCEPTION 'team member: unauthorised RPC succeeded'; END IF;
  IF count_deleted<>1 THEN RAISE EXCEPTION 'team member: authorised RPC failed'; END IF;
 EXCEPTION WHEN insufficient_privilege THEN IF false THEN RAISE; END IF; END;
 END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","session_id":"10000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
 DO $$ DECLARE n int; BEGIN BEGIN DELETE FROM public.event_media_items WHERE id='40000000-0000-4000-8000-000000000001'; GET DIAGNOSTICS n=ROW_COUNT; IF n<>0 THEN RAISE EXCEPTION 'team member: public.event_media_items unexpected delete count %',n; END IF; EXCEPTION WHEN insufficient_privilege THEN IF false THEN RAISE; END IF; END; END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","session_id":"10000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
 DO $$ DECLARE n int; BEGIN BEGIN DELETE FROM storage.objects WHERE name='20000000-0000-4000-8000-000000000001/one.jpg'; GET DIAGNOSTICS n=ROW_COUNT; IF n<>0 THEN RAISE EXCEPTION 'team member: storage.objects unexpected delete count %',n; END IF; EXCEPTION WHEN insufficient_privilege THEN IF false THEN RAISE; END IF; END; END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","session_id":"10000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
 DO $$ DECLARE n int; BEGIN BEGIN DELETE FROM public.event_guestbook_messages WHERE id='50000000-0000-4000-8000-000000000001'; GET DIAGNOSTICS n=ROW_COUNT; IF n<>0 THEN RAISE EXCEPTION 'team member: public.event_guestbook_messages unexpected delete count %',n; END IF; EXCEPTION WHEN insufficient_privilege THEN IF false THEN RAISE; END IF; END; END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","session_id":"10000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
DO $$ DECLARE count_deleted int; permitted boolean; BEGIN
 permitted:=public.event_media_delete_permission(NULL,'fixture-token');
 IF permitted IS DISTINCT FROM false THEN RAISE EXCEPTION 'guest: permission mismatch'; END IF;
 BEGIN
  SELECT count(*) INTO count_deleted FROM public.delete_event_media_items(ARRAY['40000000-0000-4000-8000-000000000001'::uuid]);
  IF true THEN RAISE EXCEPTION 'guest: unauthorised RPC succeeded'; END IF;
  IF count_deleted<>1 THEN RAISE EXCEPTION 'guest: authorised RPC failed'; END IF;
 EXCEPTION WHEN insufficient_privilege THEN IF false THEN RAISE; END IF; END;
 END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","session_id":"10000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
 DO $$ DECLARE n int; BEGIN BEGIN DELETE FROM public.event_media_items WHERE id='40000000-0000-4000-8000-000000000001'; GET DIAGNOSTICS n=ROW_COUNT; IF n<>0 THEN RAISE EXCEPTION 'guest: public.event_media_items unexpected delete count %',n; END IF; EXCEPTION WHEN insufficient_privilege THEN IF false THEN RAISE; END IF; END; END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","session_id":"10000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
 DO $$ DECLARE n int; BEGIN BEGIN DELETE FROM storage.objects WHERE name='20000000-0000-4000-8000-000000000001/one.jpg'; GET DIAGNOSTICS n=ROW_COUNT; IF n<>0 THEN RAISE EXCEPTION 'guest: storage.objects unexpected delete count %',n; END IF; EXCEPTION WHEN insufficient_privilege THEN IF false THEN RAISE; END IF; END; END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","session_id":"10000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
 DO $$ DECLARE n int; BEGIN BEGIN DELETE FROM public.event_guestbook_messages WHERE id='50000000-0000-4000-8000-000000000001'; GET DIAGNOSTICS n=ROW_COUNT; IF n<>0 THEN RAISE EXCEPTION 'guest: public.event_guestbook_messages unexpected delete count %',n; END IF; EXCEPTION WHEN insufficient_privilege THEN IF false THEN RAISE; END IF; END; END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000005","session_id":"10000000-0000-4000-8000-000000000005","role":"authenticated"}',true);
DO $$ DECLARE count_deleted int; permitted boolean; BEGIN
 permitted:=public.event_media_delete_permission(NULL,'fixture-token');
 IF permitted IS DISTINCT FROM false THEN RAISE EXCEPTION 'original guest uploader: permission mismatch'; END IF;
 BEGIN
  SELECT count(*) INTO count_deleted FROM public.delete_event_media_items(ARRAY['40000000-0000-4000-8000-000000000001'::uuid]);
  IF true THEN RAISE EXCEPTION 'original guest uploader: unauthorised RPC succeeded'; END IF;
  IF count_deleted<>1 THEN RAISE EXCEPTION 'original guest uploader: authorised RPC failed'; END IF;
 EXCEPTION WHEN insufficient_privilege THEN IF false THEN RAISE; END IF; END;
 END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000005","session_id":"10000000-0000-4000-8000-000000000005","role":"authenticated"}',true);
 DO $$ DECLARE n int; BEGIN BEGIN DELETE FROM public.event_media_items WHERE id='40000000-0000-4000-8000-000000000001'; GET DIAGNOSTICS n=ROW_COUNT; IF n<>0 THEN RAISE EXCEPTION 'original guest uploader: public.event_media_items unexpected delete count %',n; END IF; EXCEPTION WHEN insufficient_privilege THEN IF false THEN RAISE; END IF; END; END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000005","session_id":"10000000-0000-4000-8000-000000000005","role":"authenticated"}',true);
 DO $$ DECLARE n int; BEGIN BEGIN DELETE FROM storage.objects WHERE name='20000000-0000-4000-8000-000000000001/one.jpg'; GET DIAGNOSTICS n=ROW_COUNT; IF n<>0 THEN RAISE EXCEPTION 'original guest uploader: storage.objects unexpected delete count %',n; END IF; EXCEPTION WHEN insufficient_privilege THEN IF false THEN RAISE; END IF; END; END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000005","session_id":"10000000-0000-4000-8000-000000000005","role":"authenticated"}',true);
 DO $$ DECLARE n int; BEGIN BEGIN DELETE FROM public.event_guestbook_messages WHERE id='50000000-0000-4000-8000-000000000001'; GET DIAGNOSTICS n=ROW_COUNT; IF n<>0 THEN RAISE EXCEPTION 'original guest uploader: public.event_guestbook_messages unexpected delete count %',n; END IF; EXCEPTION WHEN insufficient_privilege THEN IF false THEN RAISE; END IF; END; END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000007","session_id":"10000000-0000-4000-8000-000000000007","role":"authenticated"}',true);
DO $$ DECLARE count_deleted int; permitted boolean; BEGIN
 permitted:=public.event_media_delete_permission(NULL,'fixture-token');
 IF permitted IS DISTINCT FROM false THEN RAISE EXCEPTION 'other account: permission mismatch'; END IF;
 BEGIN
  SELECT count(*) INTO count_deleted FROM public.delete_event_media_items(ARRAY['40000000-0000-4000-8000-000000000001'::uuid]);
  IF true THEN RAISE EXCEPTION 'other account: unauthorised RPC succeeded'; END IF;
  IF count_deleted<>1 THEN RAISE EXCEPTION 'other account: authorised RPC failed'; END IF;
 EXCEPTION WHEN insufficient_privilege THEN IF false THEN RAISE; END IF; END;
 END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000007","session_id":"10000000-0000-4000-8000-000000000007","role":"authenticated"}',true);
 DO $$ DECLARE n int; BEGIN BEGIN DELETE FROM public.event_media_items WHERE id='40000000-0000-4000-8000-000000000001'; GET DIAGNOSTICS n=ROW_COUNT; IF n<>0 THEN RAISE EXCEPTION 'other account: public.event_media_items unexpected delete count %',n; END IF; EXCEPTION WHEN insufficient_privilege THEN IF false THEN RAISE; END IF; END; END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000007","session_id":"10000000-0000-4000-8000-000000000007","role":"authenticated"}',true);
 DO $$ DECLARE n int; BEGIN BEGIN DELETE FROM storage.objects WHERE name='20000000-0000-4000-8000-000000000001/one.jpg'; GET DIAGNOSTICS n=ROW_COUNT; IF n<>0 THEN RAISE EXCEPTION 'other account: storage.objects unexpected delete count %',n; END IF; EXCEPTION WHEN insufficient_privilege THEN IF false THEN RAISE; END IF; END; END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000007","session_id":"10000000-0000-4000-8000-000000000007","role":"authenticated"}',true);
 DO $$ DECLARE n int; BEGIN BEGIN DELETE FROM public.event_guestbook_messages WHERE id='50000000-0000-4000-8000-000000000001'; GET DIAGNOSTICS n=ROW_COUNT; IF n<>0 THEN RAISE EXCEPTION 'other account: public.event_guestbook_messages unexpected delete count %',n; END IF; EXCEPTION WHEN insufficient_privilege THEN IF false THEN RAISE; END IF; END; END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE anon; SELECT set_config('request.jwt.claims','{"role":"anon"}',true);
DO $$ DECLARE count_deleted int; permitted boolean; BEGIN
 permitted:=public.event_media_delete_permission(NULL,'fixture-token');
 IF permitted IS DISTINCT FROM false THEN RAISE EXCEPTION 'logged out: permission mismatch'; END IF;
 BEGIN
  SELECT count(*) INTO count_deleted FROM public.delete_event_media_items(ARRAY['40000000-0000-4000-8000-000000000001'::uuid]);
  IF true THEN RAISE EXCEPTION 'logged out: unauthorised RPC succeeded'; END IF;
  IF count_deleted<>1 THEN RAISE EXCEPTION 'logged out: authorised RPC failed'; END IF;
 EXCEPTION WHEN insufficient_privilege THEN IF false THEN RAISE; END IF; END;
 END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE anon; SELECT set_config('request.jwt.claims','{"role":"anon"}',true);
 DO $$ DECLARE n int; BEGIN BEGIN DELETE FROM public.event_media_items WHERE id='40000000-0000-4000-8000-000000000001'; GET DIAGNOSTICS n=ROW_COUNT; IF n<>0 THEN RAISE EXCEPTION 'logged out: public.event_media_items unexpected delete count %',n; END IF; EXCEPTION WHEN insufficient_privilege THEN IF false THEN RAISE; END IF; END; END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE anon; SELECT set_config('request.jwt.claims','{"role":"anon"}',true);
 DO $$ DECLARE n int; BEGIN BEGIN DELETE FROM storage.objects WHERE name='20000000-0000-4000-8000-000000000001/one.jpg'; GET DIAGNOSTICS n=ROW_COUNT; IF n<>0 THEN RAISE EXCEPTION 'logged out: storage.objects unexpected delete count %',n; END IF; EXCEPTION WHEN insufficient_privilege THEN IF false THEN RAISE; END IF; END; END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE anon; SELECT set_config('request.jwt.claims','{"role":"anon"}',true);
 DO $$ DECLARE n int; BEGIN BEGIN DELETE FROM public.event_guestbook_messages WHERE id='50000000-0000-4000-8000-000000000001'; GET DIAGNOSTICS n=ROW_COUNT; IF n<>0 THEN RAISE EXCEPTION 'logged out: public.event_guestbook_messages unexpected delete count %',n; END IF; EXCEPTION WHEN insufficient_privilege THEN IF false THEN RAISE; END IF; END; END $$; ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","session_id":"10000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
DO $$ BEGIN BEGIN PERFORM public.delete_event_media_items(ARRAY['40000000-0000-4000-8000-000000000001'::uuid,'40000000-0000-4000-8000-000000000002'::uuid]); RAISE EXCEPTION 'Cross-event substitution succeeded'; EXCEPTION WHEN insufficient_privilege THEN NULL; END; IF NOT EXISTS(SELECT 1 FROM public.event_media_items WHERE id='40000000-0000-4000-8000-000000000001') THEN RAISE EXCEPTION 'Mixed batch partly deleted'; END IF; END $$;ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","session_id":"10000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
DO $$ BEGIN BEGIN UPDATE public.event_media_items SET event_id='20000000-0000-4000-8000-000000000002' WHERE id='40000000-0000-4000-8000-000000000001'; RAISE EXCEPTION 'Media relocation succeeded'; EXCEPTION WHEN insufficient_privilege THEN NULL; END; BEGIN UPDATE public.events SET user_id=auth.uid() WHERE id='20000000-0000-4000-8000-000000000001'; RAISE EXCEPTION 'Event takeover succeeded'; EXCEPTION WHEN insufficient_privilege THEN NULL; END; BEGIN DELETE FROM public.events WHERE id='20000000-0000-4000-8000-000000000001'; RAISE EXCEPTION 'Team cascade deletion succeeded'; EXCEPTION WHEN insufficient_privilege THEN NULL; END; END $$;ROLLBACK;
BEGIN; UPDATE private.test_admins SET expires_at=now()-interval '1 minute'; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","session_id":"10000000-0000-4000-8000-000000000001","role":"authenticated"}',true); DO $$ BEGIN IF public.event_media_delete_permission(NULL,'fixture-token') THEN RAISE EXCEPTION 'Expired admin proof accepted'; END IF; END $$;ROLLBACK;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true); DO $$ BEGIN IF public.event_media_delete_permission(NULL,'fixture-token') THEN RAISE EXCEPTION 'Owner without recognised session accepted'; END IF; END $$;ROLLBACK;
SELECT 'PASS: 41 disposable database authorization checks' result;
BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000007","session_id":"10000000-0000-4000-8000-000000000007","role":"authenticated"}',true);
 DO $$ BEGIN BEGIN INSERT INTO public.event_media_items VALUES(gen_random_uuid(),'20000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000001/one.jpg','guest_upload'); RAISE EXCEPTION 'Forged storage path accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END; END $$;ROLLBACK;
 BEGIN; SET LOCAL ROLE authenticated; SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","session_id":"10000000-0000-4000-8000-000000000002","role":"authenticated"}',true); DELETE FROM public.events WHERE id='20000000-0000-4000-8000-000000000001'; ROLLBACK;
 SELECT 'PASS: 43 disposable database authorization checks' result;