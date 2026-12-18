import { createFileRoute } from "@tanstack/react-router";
import MembershipPage from "@/pages/Membership";

export const Route = createFileRoute("/membership")({
  component: MembershipPage,
});
