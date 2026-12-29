# Architecture rules

- Keep installability manifest-only and messaging in /sw-push.js at /push/ scope; retain the same-path /sw.js Workbox cleanup for returning users for one release cycle, so retired app-shell caches cannot serve deleted chunks or cache private API data.

- Render and edit stories on the same fixed 360×640 composition scaled uniformly into each frame; stable overlay widths and local composition tokens preserve wrapping and appearance regardless of position, viewport or admin theme.
- Keep the active editorial Leaflet map separate from the preserved legacy Map component, so reverting providers or presentation never requires reconstructing the old implementation.
- Reuse the tested footer pointer state machine for temporary investigation revelation with scoped targets and document interruption listeners; revelation is local React state, never storage or authorization.

- The persistent customer mobile header owns safe-area spacing on every route, including home; page content must not duplicate that inset, so installed-app status bars never overlap header controls.

- Scope admin appearance tokens by the active admin route on the document root and persist selection locally; this includes portalled dialogs without theming customer pages or changing authentication.

- Keep TILT & FADE behind an independent desktop capability gate and lazy route; Matter.js owns fixed-step pinball physics, versioned level data stays separate, and local cheats never authorize admin actions or write competitive records.

- Keep PARADOX RUN isolated behind a PC capability gate with lazy 3D loading and no customer-route transforms or overlays; the game must not load on mobile or alter booking/admin behavior.
- Keep versioned city, race, skin and editor data separate from the Rapier capsule controller, camera, rendering and local persistence; new maps and appearances must reuse the existing game rules.
- Use one fixed-step physics owner and explicit gravity-relative movement; best-run ghosts replay recorded transforms and are invalidated when city/race geometry changes.
- Render architectural meshes with metre-based UVs, with seam-safe connector geometry, so texture density and collision layouts remain consistent across city sizes.
- Keep the investigation independent of PARADOX RUN; lazy-load its mobile-capable epilogue only after server-confirmed completion to avoid loading game physics on customer routes.
- Keep investigation answers, future evidence, release gates and visit-card consumption server-only; its service endpoint derives identity from a validated session and checks database roles for management, independently of legacy AdminGuard.

- Share session-derived admin role state in AuthProvider between AdminGuard and every footer, scoped to the current user and cleared on session changes; this avoids duplicate login prompts and stale permission visibility while RLS remains authoritative.

- Keep booking steps inside one keyed AnimatePresence boundary with wait mode; separate step boundaries reserve incoming space above outgoing content on backwards navigation.
- Mount mobile booking actions in a body portal and measure the header/tab bar for sticky offsets; route transforms must not trap viewport controls.
- Share one booking coupon renderer across summary and confirmation, showing it in only the active context; keep discount validation in the existing booking logic.
- Keep the booking celebration presence boundary's initial animations enabled; it first mounts with the success screen, so disabling them skips the scissors and jumps to the check.

- Keep homepage letter-photo animation in the homepage presentation, with one text-clipped photo overlay at a time; this preserves readable branding without changing configured carousel media or other pages.- Keep the app-wide visual identity in one stylesheet loaded after the legacy global styles and in Tailwind's palette remap; this restyles every page without touching page logic.
- On mobile, /admin renders AdminMobileShell (bottom tab bar + "Más" sheet + AdminToday) instead of the sidebar layout; desktop keeps AdminSidebar. Both share the same section components and dialogs, so new admin sections must be added to ADMIN_SECTION_TITLES and the more-groups list in AdminMobileShell.tsx as well as Admin.tsx.
- Privileged edge functions use `supabase/functions/_shared/caller.ts` to derive the caller from the session token and check `user_roles`; never trust user IDs or admin flags sent by the client.
- Temporary closure lives in app_settings key `temporary_closure`; a BEFORE INSERT trigger on bookings is the real enforcement, the UI modal/route guard are only presentation.
- Render both closure notices through the shared body-portalled Radix ClosureSurface with full-viewport CSS overrides; this keeps focus, scroll locking and mobile safe areas above headers, navigation and booking actions without changing closure rules.

- Route changes use an enter-only keyed fade, never AnimatePresence wait/exit; an interrupted exit left pages blank.
- Keep the admin booking calendar as a scoped editorial presentation of the shared Shadcn Calendar; its caller retains booking-date classification and day actions so appearance changes never alter booking rules or other date pickers.

- Use TanStack Start file routes in src/routes and keep legacy navigation calls on src/lib/router-compat.tsx; preserve account barriers and customer chrome in the root so upgrades do not bypass them.
- Keep the Tailwind v3 cascade in the v4 entry (base, component rules, utilities, legacy utilities, then editorial.css) and the brand palette remap; otherwise migrated pages silently change appearance.
- Migrated privileged actions use session-authenticated server functions and src/lib/admin-caller.server.ts for database role checks; attach the session in function middleware and retain request error/CSRF middleware, so client data never grants access.
- Dynamically load browser-only map modules behind ClientOnly on every import path; guarding only their usage cannot prevent SSR import-time crashes.
- The native phone app lives in expo/ and shares the web app's Supabase accounts and data; its screens reproduce the website's mobile version (wordmark header, five-section bar with the raised booking tile, same sections, order, copy, type and Lucide icons) from the web stylesheets' values via expo/components/dc and expo/lib/theme.ts, with a custom bar on JS tabs instead of platform tab bars, so the app and the mobile site read as one product.
- The phone app reads and writes only through zod-declared operations under src/routes/api/public (generated client in expo/lib/api.gen.ts); its Supabase client is for the session only, so installed builds survive schema changes.
- Phone bookings are priced and slot-checked on the server from src/lib/booking-rules.ts in the shop's time zone; the phone sends ids, never prices, so a modified app cannot change what a booking costs.
- Phone sign-in by username resolves the contact on the server and returns only the session; contact values never reach the phone.
- The phone's management screens live under expo/app/admin and call admin.* operations that re-check the admin role in the database through src/lib/phone-admin.server.ts; the isAdmin flag the phone receives only decides what is shown.
- Customer changes to an appointment (48-hour notice, free-cut pricing) are decided in src/lib/booking-rules.ts on the server and covered by tests; the phone only reflects the answer.
- Optional native modules (camera, video) load through a guard in expo/lib with a .web.ts sibling, so builds installed before the module was added keep launching.
- Phone reminders are local notifications derived from the shared upcoming-appointments store (expo/lib/bookings.ts); screens refresh that store instead of keeping their own copy.
- A customer's phone or email changes only through src/lib/contact-change.server.ts, which moves the sign-in and the profile together; sign-in resolves the contact from the profile, so changing one alone locks the account out.
- The phone app's notices are an inbox read through the my_notifications database function, and send-push-notification accepts only the service key, an admin, or a customer notifying themself; remote push to installed apps needs a Firebase connection first.
- Phone management screens share expo/components/dc/admin.tsx (loading, rows, switches, in-place delete confirmation); club periods, draws and month figures are pure modules in src/lib (membership-rules.ts, shop-stats.ts) with tests.
- The move to Grade One lives in src/lib/grade-one-transition.ts (last bookable day, handover moment, Grade One link); booking-rules.ts and a bookings trigger enforce the last day, and the root shell swaps the whole site for the farewell after the handover while /admin keeps its own sign-in, so the notice is never the only barrier.
