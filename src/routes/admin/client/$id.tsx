import { createFileRoute } from "@tanstack/react-router";
import ClientProfile from "@/pages/ClientProfile";

export const Route = createFileRoute("/admin/client/$id")({
  component: ClientProfile,
});
