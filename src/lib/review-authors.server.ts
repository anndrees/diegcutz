import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

// Only review IDs and public usernames cross the profile privacy boundary.
export async function loadReviewAuthors(supabase: SupabaseClient<Database>, reviewIds: string[]) {
  if (!reviewIds.length) return new Map<string, string>();
  const { data, error } = await supabase.rpc("review_author_names", { p_review_ids: reviewIds.slice(0, 30) });
  if (error) throw error;
  return new Map((data ?? []).map((row) => [row.review_id, row.username]));
}