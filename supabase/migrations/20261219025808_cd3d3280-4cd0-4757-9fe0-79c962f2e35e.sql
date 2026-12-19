CREATE FUNCTION public.review_author_names(p_review_ids uuid[])
RETURNS TABLE(review_id uuid, username text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
 SELECT r.id, p.username FROM public.ratings r
 JOIN public.profiles p ON p.id = r.user_id
 WHERE r.id = ANY(p_review_ids)
 AND cardinality(p_review_ids) <= 30;
$$;
REVOKE ALL ON FUNCTION public.review_author_names(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.review_author_names(uuid[]) TO anon, authenticated, service_role;