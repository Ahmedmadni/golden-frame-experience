-- All fixtures are synthetic entries in a disposable database.
INSERT INTO auth.users VALUES ('11111111-1111-4111-8111-111111111111','fixture@example.test','{}');
INSERT INTO public.user_roles(user_id,role) VALUES ('11111111-1111-4111-8111-111111111111','admin');
INSERT INTO public.gallery_items(title,category,image_path,published) VALUES ('fixture public','wedding','fixture-public.jpg',true),('fixture draft','wedding','fixture-draft.jpg',false);
INSERT INTO storage.objects(bucket_id,name) VALUES ('gallery','fixture-public.jpg'),('gallery','fixture-draft.jpg');
SET ROLE anon;
DO $$ BEGIN
  IF (SELECT count(*) FROM storage.objects) <> 1 THEN RAISE EXCEPTION 'Public storage scope incorrect'; END IF;
END $$;
INSERT INTO public.bookings(full_name,phone,email,event_type,event_date) VALUES ('Fixture guest','00000000','guest@example.test','wedding','2030-01-01');
DO $$ BEGIN
  BEGIN
    INSERT INTO public.bookings(full_name,phone,email,event_type,event_date,status) VALUES ('Fixture invalid','00000000','fixture@example.test','wedding','2030-01-01','accepted');
    RAISE EXCEPTION 'Initial booking status restriction missing';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
DO $$ BEGIN
  IF (SELECT count(*) FROM storage.objects) <> 2 THEN RAISE EXCEPTION 'Admin storage scope incorrect'; END IF;
END $$;
INSERT INTO public.bookings(user_id,full_name,phone,email,event_type,event_date) VALUES ('11111111-1111-4111-8111-111111111111','Fixture account','00000000','account@example.test','wedding','2030-01-01');
DO $$ BEGIN
  BEGIN
    INSERT INTO public.bookings(user_id,full_name,phone,email,event_type,event_date,status) VALUES ('11111111-1111-4111-8111-111111111111','Fixture invalid','00000000','fixture@example.test','wedding','2030-01-01','completed');
    RAISE EXCEPTION 'Authenticated initial booking status restriction missing';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;
DO $$ BEGIN
  IF (SELECT count(*) FROM public.bookings WHERE status='pending') <> 2 THEN RAISE EXCEPTION 'Expected exactly two pending fixtures'; END IF;
END $$;
SELECT 'Disposable database policy checks passed' AS receipt;
