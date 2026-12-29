CREATE OR REPLACE FUNCTION public.block_bookings_after_handover()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.booking_date::date > DATE '2027-01-03'
     AND (TG_OP = 'INSERT' OR NEW.booking_date IS DISTINCT FROM OLD.booking_date) THEN
    RAISE EXCEPTION 'DIEGCUTZ_GRADE_ONE_HANDOVER: Desde el 4 de enero las citas se piden en Grade One 2.0.'
      USING ERRCODE = 'P0001', HINT = 'grade_one_handover';
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.block_bookings_after_handover() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS block_bookings_after_handover ON public.bookings;
CREATE TRIGGER block_bookings_after_handover BEFORE INSERT OR UPDATE OF booking_date ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.block_bookings_after_handover();