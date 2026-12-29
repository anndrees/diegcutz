import { useEffect, type ReactNode } from "react";
import type { QueryClient } from "@tanstack/react-query";
import { QueryClientProvider } from "@tanstack/react-query";
import {
  ClientOnly,
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useLocation } from "@/lib/router-compat";
import { reportLovableError } from "@/lib/lovable-error-reporting";
import { AuthProvider, useAuth } from "@/hooks/useAuth";
import { ForcePasswordChange } from "@/components/ForcePasswordChange";
import { CompleteProfileForm } from "@/components/CompleteProfileForm";
import { FloatingChat } from "@/components/chat/FloatingChat";
import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { RouteTransition } from "@/components/fx/RouteTransition";
import { PersistentMobileHeader } from "@/components/mobile/PersistentMobileHeader";
import { SplashScreen } from "@/components/fx/SplashScreen";
import { ScrollToTop } from "@/components/fx/ScrollToTop";
import { MobileTabBar } from "@/components/mobile/MobileTabBar";
import { KonamiCode } from "@/components/fx/KonamiCode";
import { AdminAppearanceProvider } from "@/components/admin/AdminAppearance";
import { TemporaryClosureProvider } from "@/hooks/useTemporaryClosure";
import { ClosureModal } from "@/components/closure/ClosureModal";
import { GradeOneFarewell, GradeOneNotice } from "@/components/gradeone/GradeOneNotice";
import { useHandover } from "@/hooks/useHandover";
import NotFound from "@/pages/NotFound";
import appCss from "../styles.css?url";
// The app-wide visual identity must load after the legacy global styles above.
import editorialCss from "../styles/editorial.css?url";

const TITLE = "DIEGCUTZ. — Barbería urbana en Monóvar | Reserva online";
const SOCIAL_TITLE = "DIEGCUTZ. — Barbería urbana en Monóvar";
const DESCRIPTION =
  "Cortes, fades y barba con precisión en el estudio DIEGCUTZ de Monóvar. Elige día y hora, reserva en segundos y paga en la barbería.";
const SOCIAL_DESCRIPTION =
  "Cortes, fades y barba con precisión. Reserva tu cita online en segundos y paga en la barbería.";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content:
          "width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover",
      },
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { name: "author", content: "DIEGCUTZ" },
      { name: "theme-color", content: "#07090C" },
      { name: "mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "DIEGCUTZ" },
      { name: "application-name", content: "DIEGCUTZ" },
      { name: "msapplication-TileColor", content: "#07090C" },
      { name: "msapplication-tap-highlight", content: "no" },
      { name: "format-detection", content: "telephone=no" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "DIEGCUTZ" },
      { property: "og:locale", content: "es_ES" },
      { property: "og:url", content: "https://diegcutz.es/" },
      { property: "og:image", content: "https://diegcutz.es/og-image.jpg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Logo DC y DIEGCUTZ, barbería urbana en Monóvar" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@diegcutz" },
      { name: "twitter:image", content: "https://diegcutz.es/og-image.jpg" },
      { property: "og:title", content: SOCIAL_TITLE },
      { name: "twitter:title", content: SOCIAL_TITLE },
      { property: "og:description", content: SOCIAL_DESCRIPTION },
      { name: "twitter:description", content: SOCIAL_DESCRIPTION },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&family=Instrument+Serif:ital@0;1&family=DM+Sans:wght@300;400;500;600;700&display=swap",
      },
      { rel: "stylesheet", href: appCss },
      { rel: "stylesheet", href: editorialCss },
      { rel: "icon", type: "image/png", sizes: "64x64", href: "/favicon.png" },
      { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32x32.png" },
      { rel: "icon", type: "image/png", sizes: "16x16", href: "/favicon-16x16.png" },
      { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      { rel: "mask-icon", href: "/safari-pinned-tab.svg", color: "#E1341E" },
      { rel: "manifest", href: "/manifest.webmanifest" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFound,
  errorComponent: RootError,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

/** Forced password change and profile completion take over the whole app; the two games render without the customer shell. */
function AppContent() {
  const location = useLocation();
  const {
    user,
    profile,
    requiresPasswordChange,
    requiresProfileCompletion,
    clearPasswordChangeRequirement,
    refreshProfile,
  } = useAuth();

  const handedOver = useHandover();

  // From 4 January the farewell replaces the whole site; the admin panel keeps its own sign-in.
  if (handedOver && !location.pathname.startsWith("/admin")) return <GradeOneFarewell />;

  if (location.pathname === "/paradox-run" || location.pathname === "/tilt-fade") return <Outlet />;

  if (user && requiresPasswordChange) {
    return (
      <ForcePasswordChange
        userId={user.id}
        onPasswordChanged={() => {
          clearPasswordChangeRequirement();
          refreshProfile();
        }}
      />
    );
  }

  if (user && profile && requiresProfileCompletion) {
    return (
      <CompleteProfileForm
        userId={user.id}
        currentName={profile.full_name}
        onProfileCompleted={() => {
          refreshProfile();
        }}
      />
    );
  }

  return (
    <>
      <PersistentMobileHeader />
      <RouteTransition>
        <Outlet />
      </RouteTransition>
      <MobileTabBar />
      <FloatingChat />
      <InstallPrompt />
      <ClosureModal />
      {!handedOver && <GradeOneNotice />}
    </>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <>
            <Toaster />
            <Sonner />
            <ScrollToTop />
            <ClientOnly><SplashScreen /></ClientOnly>
            <KonamiCode />
            <TemporaryClosureProvider>
              <AdminAppearanceProvider>
                <AppContent />
              </AdminAppearanceProvider>
            </TemporaryClosureProvider>
          </>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

function RootError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  useEffect(() => {
    console.error(error);
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
      <div className="max-w-md text-center">
        <h1 className="text-3xl font-semibold">Esta página no se ha cargado</h1>
        <p className="mt-3 text-muted-foreground">Algo ha fallado. Puedes intentarlo de nuevo o volver al inicio.</p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            type="button"
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
            onClick={() => {
              router.invalidate();
              reset();
            }}
          >
            Intentar de nuevo
          </button>
          <a className="rounded-md border border-border px-4 py-2 text-sm font-medium" href="/">
            Ir al inicio
          </a>
        </div>
      </div>
    </div>
  );
}
