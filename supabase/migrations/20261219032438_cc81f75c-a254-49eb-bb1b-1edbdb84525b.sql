CREATE OR REPLACE FUNCTION public.my_notifications(p_limit integer DEFAULT 40)
RETURNS TABLE (id uuid, notification_type text, title text, body text, created_at timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT h.id, h.notification_type, h.title, h.body, h.created_at
  FROM public.notification_history h
  WHERE auth.uid() IS NOT NULL
    AND (
      h.user_id = auth.uid()
      OR (
        h.user_id IS NULL
        AND h.created_at >= COALESCE((SELECT p.created_at FROM public.profiles p WHERE p.id = auth.uid()), now())
      )
    )
  ORDER BY h.created_at DESC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 40), 1), 60);
$$;

REVOKE ALL ON FUNCTION public.my_notifications(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_notifications(integer) TO authenticated, service_role;