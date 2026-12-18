import { createFileRoute } from "@tanstack/react-router";
import TiltFadeRoute from "@/features/tilt-fade/Route";

export const Route = createFileRoute("/tilt-fade")({
  component: () => <TiltFadeRoute />,
});
