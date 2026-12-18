import { createFileRoute } from "@tanstack/react-router";
import ParadoxRoute from "@/features/paradox-run/Route";

export const Route = createFileRoute("/paradox-run")({
  component: () => <ParadoxRoute />,
});
