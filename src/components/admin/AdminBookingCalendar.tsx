import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import "./admin-booking-calendar.css";

type Props = {
  currentDates: Date[];
  pastDates: Date[];
  onSelectDay: (date: Date) => void;
};

/** Editorial presentation of the existing admin day picker; booking rules stay with its caller. */
export function AdminBookingCalendar({ currentDates, pastDates, onSelectDay }: Props) {
  const [selected, setSelected] = useState<Date>();
  return (
    <section className="admin-booking-calendar" aria-labelledby="admin-booking-calendar-heading">
      <h2 id="admin-booking-calendar-heading" className="admin-booking-calendar__heading">
        <CalendarDays aria-hidden="true" /> Calendario de reservas
      </h2>
      <Calendar
        mode="single"
        selected={selected}
        weekStartsOn={1}
        onSelect={(date) => {
          if (!date) return;
          setSelected(date);
          onSelectDay(date);
        }}
        className="abc-calendar pointer-events-auto"
        classNames={{
          months: "abc-months", month: "abc-month", caption: "abc-caption",
          caption_label: "abc-caption-label", nav: "abc-nav",
          nav_button: "abc-nav-button", nav_button_previous: "abc-nav-previous",
          nav_button_next: "abc-nav-next", table: "abc-table", head_row: "abc-weekdays",
          head_cell: "abc-weekday", row: "abc-week", cell: "abc-cell", day: "abc-day",
          day_today: "abc-today", day_selected: "abc-selected", day_outside: "abc-outside",
          day_hidden: "abc-hidden",
        }}
        modifiers={{ currentBooking: currentDates, pastBooking: pastDates }}
        modifiersClassNames={{ currentBooking: "abc-current", pastBooking: "abc-past" }}
        labels={{ labelPrevious: () => "Mes anterior", labelNext: () => "Mes siguiente" }}
      />
      <footer className="admin-booking-calendar__legend">
        <span><i aria-hidden="true" /> Citas de hoy y próximas</span>
        <span><i className="abc-past-dot" aria-hidden="true" /> Citas anteriores</span>
      </footer>
    </section>
  );
}