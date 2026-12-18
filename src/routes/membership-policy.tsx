import { createFileRoute } from "@tanstack/react-router";
import MembershipPolicy from "@/pages/MembershipPolicy";

export const Route = createFileRoute("/membership-policy")({
  component: MembershipPolicy,
});
