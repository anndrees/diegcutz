import { createMiddleware } from "@tanstack/react-start";

/** Sends the signed-in session token with every server-function call, so the server can derive the caller from it. */
export const attachSupabaseAuth = createMiddleware({ type: "function" }).client(async ({ next }) => {
  // Loaded here, not at module scope: this module is also evaluated by the server entry.
  const { supabase } = await import("@/integrations/supabase/client");
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return next(token ? { headers: { Authorization: `Bearer ${token}` } } : {});
});
