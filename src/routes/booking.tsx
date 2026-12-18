import { createFileRoute } from "@tanstack/react-router";
import Booking from "@/pages/Booking";
import { BookingClosureGuard } from "@/components/closure/BookingClosureGuard";

export const Route = createFileRoute("/booking")({
  component: () => (
    <BookingClosureGuard>
      <Booking />
    </BookingClosureGuard>
  ),
});
