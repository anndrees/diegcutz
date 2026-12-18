import { createFileRoute } from "@tanstack/react-router";
import TvMode from "@/pages/TvMode";

export const Route = createFileRoute("/tv")({
  component: TvMode,
});
