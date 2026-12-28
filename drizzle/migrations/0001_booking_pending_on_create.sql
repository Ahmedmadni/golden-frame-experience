-- Ensure new inquiries always start pending, and preserve current account ownership restrictions.
DROP POLICY IF EXISTS "Anyone can submit a booking" ON public.bookings;
--> statement-breakpoint
DROP POLICY IF EXISTS "Guests can submit bookings" ON public.bookings;
--> statement-breakpoint
CREATE POLICY "Guests can submit bookings" ON public.bookings FOR INSERT TO anon
WITH CHECK (user_id IS NULL AND status = 'pending'::public.booking_status);
--> statement-breakpoint
DROP POLICY IF EXISTS "Users can submit their bookings" ON public.bookings;
--> statement-breakpoint
CREATE POLICY "Users can submit their bookings" ON public.bookings FOR INSERT TO authenticated
WITH CHECK ((user_id IS NULL OR user_id = auth.uid()) AND status = 'pending'::public.booking_status);

-- Keep the published-only Storage read restriction on both migration lanes.
DROP POLICY IF EXISTS "Public read gallery bucket" ON storage.objects;
--> statement-breakpoint
DROP POLICY IF EXISTS "Read published gallery files" ON storage.objects;
--> statement-breakpoint
CREATE POLICY "Read published gallery files" ON storage.objects FOR SELECT TO anon, authenticated
USING (
  bucket_id = 'gallery' AND (
    EXISTS (SELECT 1 FROM public.gallery_items g WHERE g.image_path = storage.objects.name AND g.published = true)
    OR private.has_role(auth.uid(), 'admin'::public.app_role)
  )
);
