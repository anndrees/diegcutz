-- Public reviews: only what the site shows, never user or booking ids.
CREATE OR REPLACE FUNCTION public.public_reviews(p_limit integer DEFAULT 30, p_newest boolean DEFAULT false, p_commented boolean DEFAULT false)
RETURNS TABLE(id uuid, rating integer, comment text, created_at timestamptz, username text, services text[], total bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $$
  SELECT r.id, r.rating, r.comment, r.created_at, p.username,
    CASE WHEN jsonb_typeof(b.services) = 'array' THEN ARRAY(
      SELECT n FROM (
        SELECT CASE jsonb_typeof(s) WHEN 'string' THEN s #>> '{}' WHEN 'object' THEN s ->> 'name' END AS n
        FROM jsonb_array_elements(b.services) s
      ) x WHERE n IS NOT NULL AND n <> ''
    ) ELSE ARRAY[]::text[] END,
    count(*) OVER ()
  FROM public.ratings r
  LEFT JOIN public.profiles p ON p.id = r.user_id
  LEFT JOIN public.bookings b ON b.id = r.booking_id
  WHERE NOT coalesce(p_commented, false) OR nullif(btrim(r.comment), '') IS NOT NULL
  ORDER BY CASE WHEN coalesce(p_newest, false) THEN 0 ELSE r.rating END DESC, r.created_at DESC
  LIMIT least(greatest(coalesce(p_limit, 30), 1), 50);
$$;

CREATE OR REPLACE FUNCTION public.public_review(p_review_id uuid)
RETURNS TABLE(id uuid, rating integer, comment text, username text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $$
  SELECT r.id, r.rating, r.comment, p.username
  FROM public.ratings r
  LEFT JOIN public.profiles p ON p.id = r.user_id
  WHERE r.id = p_review_id;
$$;

-- Public giveaways: counts and the caller's own entry, never who else entered.
CREATE OR REPLACE FUNCTION public.public_giveaways()
RETURNS TABLE(id uuid, title text, description text, requirements text, prize text, start_date timestamptz, end_date timestamptz, is_finished boolean, has_winner boolean, winner_username text, instagram_url text, participants bigint, joined boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO ''
AS $$
  SELECT g.id, g.title, g.description, g.requirements, g.prize, g.start_date, g.end_date,
    coalesce(g.is_finished, false), g.winner_id IS NOT NULL, g.winner_username, g.instagram_url,
    (SELECT count(*) FROM public.giveaway_participants gp WHERE gp.giveaway_id = g.id),
    EXISTS (SELECT 1 FROM public.giveaway_participants gp WHERE gp.giveaway_id = g.id AND gp.user_id = (SELECT auth.uid()))
  FROM public.giveaways g
  ORDER BY g.start_date DESC;
$$;

GRANT EXECUTE ON FUNCTION public.public_reviews(integer, boolean, boolean) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.public_review(uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.public_giveaways() TO anon, authenticated, service_role;

-- Table reads: owner or admin only.
DROP POLICY IF EXISTS "Public read" ON public.ratings;
CREATE POLICY "Own or admin read" ON public.ratings FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS "Public read" ON public.giveaway_participants;
CREATE POLICY "Own or admin read" ON public.giveaway_participants FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()) OR public.is_admin());

DROP POLICY IF EXISTS "Public read" ON public.user_achievements;
CREATE POLICY "Own read" ON public.user_achievements FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- Admins keep reading giveaways through the existing "Admin write" policy.
DROP POLICY IF EXISTS "Public read" ON public.giveaways;

REVOKE ALL ON public.ratings, public.giveaways, public.giveaway_participants, public.user_achievements FROM anon;

-- Homepage images: anyone can view, only admins can add, replace or delete.
DROP POLICY IF EXISTS "Public insert homepage" ON storage.objects;
DROP POLICY IF EXISTS "Public update homepage" ON storage.objects;
DROP POLICY IF EXISTS "Public delete homepage" ON storage.objects;
CREATE POLICY "Admins add homepage files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'homepage' AND public.has_role((SELECT auth.uid()), 'admin'::public.app_role));
CREATE POLICY "Admins replace homepage files" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'homepage' AND public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  WITH CHECK (bucket_id = 'homepage' AND public.has_role((SELECT auth.uid()), 'admin'::public.app_role));
CREATE POLICY "Admins delete homepage files" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'homepage' AND public.has_role((SELECT auth.uid()), 'admin'::public.app_role));