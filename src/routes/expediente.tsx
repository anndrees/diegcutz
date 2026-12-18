import { lazy, Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";

const Investigation = lazy(() => import("@/features/golden-scissors/Investigation"));

export const Route = createFileRoute("/expediente")({
  component: () => (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <Investigation />
    </Suspense>
  ),
});
