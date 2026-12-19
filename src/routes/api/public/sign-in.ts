import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiHandlers, apiPost } from "@/lib/api-route";

const WRONG = "Usuario o contraseña incorrectos";

export const Route = createFileRoute("/api/public/sign-in")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "signInWithUsername",
        summary: "Signs a customer in with their username and password and returns the session.",
        // Signing in cannot require a session. The contact behind a username never leaves the server.
        public: true,
        input: z.object({ username: z.string().trim().min(1).max(60), password: z.string().min(1).max(200) }),
        output: z.object({ accessToken: z.string(), refreshToken: z.string() }),
        handler: async ({ input, supabase }) => {
          const username = input.username.toLowerCase().replace(/[^a-z0-9_.]/g, "");
          const { data: profile } = await supabase.rpc("login_lookup", { p_username: username }).maybeSingle();
          if (!profile) throw apiError(401, WRONG);

          const password = input.password;
          const contact = profile.contact_value;
          let session = null;
          if (contact.includes("@") || profile.contact_method === "email") {
            session = (await supabase.auth.signInWithPassword({ email: contact, password })).data.session;
          } else {
            const raw = contact.replace(/\s+/g, "");
            const phone = raw.startsWith("+") ? raw : `+34${raw}`;
            session = (await supabase.auth.signInWithPassword({ phone, password })).data.session;
            // Accounts first created with Google keep a generated address instead of the phone.
            session ??= (
              await supabase.auth.signInWithPassword({ email: `${phone.replace("+", "")}@phone.diegcutz.local`, password })
            ).data.session;
          }
          if (!session) throw apiError(401, WRONG);
          if (profile.is_banned) {
            throw apiError(403, profile.ban_reason || "Tu cuenta ha sido suspendida. Contacta con el administrador.");
          }
          return { accessToken: session.access_token, refreshToken: session.refresh_token };
        },
      }),
    ),
  },
});
