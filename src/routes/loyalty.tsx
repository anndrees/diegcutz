import { createFileRoute } from "@tanstack/react-router";
import Loyalty from "@/pages/Loyalty";

export const Route = createFileRoute("/loyalty")({
  component: Loyalty,
});
