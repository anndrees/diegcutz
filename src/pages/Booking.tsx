import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { BookingCoupon } from "@/components/booking/BookingCoupon";
import { Button } from "@/components/ui/button";
import { DatePickerEditorial, TimePickerEditorial } from "@/components/booking/DateTimePicker";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useNavigate, useLocation } from "@/lib/router-compat";
import { supabase } from "@/integrations/supabase/client";
import { sendBookingEmail } from "@/lib/send-booking-email.functions";
import { useToast } from "@/hooks/use-toast";
import { BookingSuccessAnimation } from "@/components/booking/BookingSuccessAnimation";
import { sendBookingConfirmation } from "@/lib/pushNotifications";
import { useAuth } from "@/hooks/useAuth";
import { useIsMobile } from "@/hooks/use-mobile";
import { format, isSameDay } from "date-fns";
import { es } from "date-fns/locale";
import { ArrowLeft, Clock, Package, Sparkles, LogIn, Gift, Music, Ticket, X, Check, Loader2, ClipboardPaste } from "lucide-react";
import { CalendarDays, Scissors, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { z } from "zod";
import { MobileStep } from "@/components/booking/MobileStep";
import { ChevronDown, TriangleAlert, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { PlaylistPreview } from "@/components/booking/PlaylistPreview";
import { StyleAdvisor } from "@/components/booking/StyleAdvisor";
import { BookingConfirmation } from "@/components/booking/BookingConfirmation";
import { CustomerPage } from "@/components/customer/CustomerPage";
import { isClosureError } from "@/hooks/useTemporaryClosure";
import { HANDOVER_REFUSAL, LAST_BOOKING_DATE, isHandoverError } from "@/lib/grade-one-transition";
import { RejectedBookingScreen } from "@/components/closure/RejectedBookingScreen";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

// Validation schema for playlist URL
const playlistUrlSchema = z.string().max(500, "URL demasiado larga").refine(
  (val) => {
    if (!val || val.trim() === "") return true; // Empty is OK
    try {
      const url = new URL(val);
      // Only allow http/https protocols
      return url.protocol === "http:" || url.protocol === "https:";
    } catch {
      return false;
    }
  },
  { message: "Por favor ingresa una URL válida (ej: https://spotify.com/...)" }
);

type CustomExtra = {
  name: string;
  price: number;
};

type Pack = {
  id: string;
  name: string;
  price: number;
  description?: string | undefined;
  included_service_ids?: string[];
  custom_extras?: CustomExtra[];
  coming_soon?: boolean;
};

type Service = {
  id: string;
  name: string;
  price: number;
  description?: string | undefined;
  coming_soon?: boolean;
};

type OptionalAddon = {
  id: string;
  name: string;
  price: number;
  coming_soon: boolean;
};

type TimeRange = {
  start: string;
  end: string;
};

type BusinessHour = {
  day_of_week: number;
  is_closed: boolean;
  is_24h: boolean;
  time_ranges: TimeRange[];
};

const Booking = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { user, profile, loading: authLoading, checkAccountStatus, signOut } = useAuth();
  const isMobile = useIsMobile();
  const hoursRef = useRef<HTMLDivElement>(null);
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [selectedPack, setSelectedPack] = useState<string | null>(null);
  const [bookedTimes, setBookedTimes] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [services, setServices] = useState<Service[]>([]);
  const [packs, setPacks] = useState<Pack[]>([]);
  const [optionalAddons, setOptionalAddons] = useState<OptionalAddon[]>([]);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [businessHours, setBusinessHours] = useState<BusinessHour[]>([]);
  const [bookingsByDate, setBookingsByDate] = useState<Record<string, number>>({});
  const [isFreeCutReservation, setIsFreeCutReservation] = useState(false);
  const [restrictionTimeLeft, setRestrictionTimeLeft] = useState<string>("");
  const [playlistUrl, setPlaylistUrl] = useState<string>("");
  const [playlistUrlError, setPlaylistUrlError] = useState<string>("");
  const [mobileStep, setMobileStep] = useState<1 | 2 | 3 | 4>(1);
  const [blockSameDayEnabled, setBlockSameDayEnabled] = useState(false);
  const [blockSameDayFromHour, setBlockSameDayFromHour] = useState(13);
  const [membershipDiscount, setMembershipDiscount] = useState(0);
  const [membershipFreeServices, setMembershipFreeServices] = useState(0);
  const [useMembershipService, setUseMembershipService] = useState(false);
  const [membershipName, setMembershipName] = useState("");
  const [showSuccess, setShowSuccess] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<{ id: string; booking_date: string; booking_time: string; services: string[] } | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [closureRejection, setClosureRejection] = useState<string | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const mobileSummaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isMobile || !summaryOpen) return;
    const dismissOutside = (event: Event) => {
      const target = event.target;
      if (target instanceof Node && mobileSummaryRef.current?.contains(target)) return;
      setSummaryOpen(false);
    };
    const events = ["pointerdown", "touchstart", "touchmove", "wheel", "scroll"] as const;
    events.forEach(name => document.addEventListener(name, dismissOutside, { capture: true, passive: true }));
    return () => events.forEach(name => document.removeEventListener(name, dismissOutside, true));
  }, [isMobile, summaryOpen]);

  useEffect(() => {
    if (!isMobile) return;
    const header = document.querySelector(".customer-header, .mh-top");
    const tabs = document.querySelector(".m-tabbar");
    const sync = () => {
      document.body.style.setProperty("--booking-header-height", `${header?.getBoundingClientRect().height || 80}px`);
      document.body.style.setProperty("--booking-tabbar-height", `${tabs?.getBoundingClientRect().height || 76}px`);
    };
    const observer = new ResizeObserver(sync);
    if (header) observer.observe(header);
    if (tabs) observer.observe(tabs);
    sync();
    return () => observer.disconnect();
  }, [isMobile]);

  useEffect(() => { setSummaryOpen(false); }, [mobileStep]);
  
  // Coupon state
  const [couponCode, setCouponCode] = useState<string>("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    id: string;
    code: string;
    description: string | null;
    discount_type: string;
    discount_value: number;
  } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string>("");

  // Check account status on mount and periodically
  useEffect(() => {
    const checkStatus = async () => {
      if (!user) return;
      
      const status = await checkAccountStatus();
      
      if (status.isBanned) {
        toast({
          title: "Cuenta suspendida",
          description: status.banReason,
          variant: "destructive",
        });
        await signOut();
        navigate("/auth");
        return;
      }
      
      if (status.isRestricted && status.restrictionEndsAt) {
        const endTime = new Date(status.restrictionEndsAt);
        const now = new Date();
        const diff = endTime.getTime() - now.getTime();
        
        if (diff > 0) {
          const hours = Math.floor(diff / (1000 * 60 * 60));
          const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((diff % (1000 * 60)) / 1000);
          setRestrictionTimeLeft(`${hours}h ${minutes}m ${seconds}s`);
        }
      }
    };
    
    checkStatus();
    const interval = setInterval(checkStatus, 1000);
    return () => clearInterval(interval);
  }, [user]);

  // Repeat a previous visit while always asking for a new date and available time.
  useEffect(() => {
    const bookingId = new URLSearchParams(location.search).get("repeat_booking_id");
    if (!bookingId || !user || loadingServices) return;
    const loadPreviousSelection = async () => {
      const { data } = await supabase.from("bookings").select("service_ids,services").eq("id", bookingId).eq("user_id", user.id).maybeSingle();
      if (!data) return;
      const knownIds = new Set([...services.map(s => s.id), ...packs.map(p => p.id)]);
      const savedIds = Array.isArray(data.service_ids) ? data.service_ids.filter((id): id is string => typeof id === "string" && knownIds.has(id)) : [];
      const legacyNames = Array.isArray(data.services) ? data.services.filter((name): name is string => typeof name === "string") : [];
      const matchedServices = savedIds.filter(id => services.some(s => s.id === id));
      const matchedPack = savedIds.find(id => packs.some(p => p.id === id)) || packs.find(p => legacyNames.some(name => name.startsWith(p.name)))?.id || null;
      const legacyServiceIds = services.filter(service => legacyNames.some(name => name.startsWith(service.name))).map(service => service.id);
      setSelectedServices(matchedServices.length ? matchedServices : legacyServiceIds);
      setSelectedPack(matchedPack);
      toast({ title: "Tu última visita está preparada", description: "Elige una nueva fecha y hora; puedes ajustar los servicios antes de confirmar." });
    };
    loadPreviousSelection();
  }, [location.search, user, loadingServices, services, packs]);

  // Advance only when the client actually changes a decision, so revisiting an earlier step stays there.
  const lastDateRef = useRef<string>("");
  const lastTimeRef = useRef<string>("");
  useEffect(() => {
    const key = selectedDate ? selectedDate.toDateString() : "";
    if (key && key !== lastDateRef.current) setMobileStep(step => (step === 1 ? 2 : step));
    lastDateRef.current = key;
  }, [selectedDate]);
  useEffect(() => {
    if (selectedTime && selectedTime !== lastTimeRef.current) setMobileStep(step => (step === 2 ? 3 : step));
    lastTimeRef.current = selectedTime;
  }, [selectedTime]);
  useEffect(() => {
    if (!isMobile) return;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [mobileStep, isMobile]);

  // Check if this is a free cut reservation from URL params
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("free_cut") === "true") {
      setIsFreeCutReservation(true);
    }
  }, [location.search]);

  // Load services, packs and business hours from database
  useEffect(() => {
    loadServicesFromDB();
    loadBusinessHours();
    loadSameDaySettings();
    loadMembershipBenefits();
    loadUpcomingBookingsCounts();
  }, []);

  const loadBusinessHours = async () => {
    const { data, error } = await supabase
      .from("business_hours")
      .select("*")
      .order("day_of_week");

    if (!error && data) {
      const formatted = data.map(d => ({
        ...d,
        time_ranges: Array.isArray(d.time_ranges) ? d.time_ranges as TimeRange[] : []
      }));
      setBusinessHours(formatted);
    }
  };

  const loadSameDaySettings = async () => {
    const { data } = await supabase
      .from("app_settings")
      .select("key, value")
      .in("key", ["block_same_day_enabled", "block_same_day_from_hour"]);

    if (data) {
      data.forEach((item) => {
        if (item.key === "block_same_day_enabled") {
          setBlockSameDayEnabled(item.value === true);
        } else if (item.key === "block_same_day_from_hour") {
          setBlockSameDayFromHour(typeof item.value === "number" ? item.value : 13);
        }
      });
    }
  };

  const loadMembershipBenefits = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("user_memberships")
      .select("free_services_remaining, membership:memberships(name, product_discount_percent)")
      .eq("user_id", user.id)
      .eq("status", "active")
      .maybeSingle();

    if (data) {
      const membership = Array.isArray(data.membership) ? data.membership[0] : data.membership;
      setMembershipDiscount((membership as any)?.product_discount_percent || 0);
      setMembershipFreeServices(data.free_services_remaining || 0);
      setMembershipName((membership as any)?.name || "");
    }
  };

  const loadServicesFromDB = async () => {
    setLoadingServices(true);
    
    // Load services
    const { data, error } = await supabase
      .from("services")
      .select("*")
      .order("name");

    if (error) {
      console.error("Error loading services:", error);
      toast({
        title: "Error",
        description: "No se pudieron cargar los servicios",
        variant: "destructive",
      });
      setLoadingServices(false);
      return;
    }

    if (data) {
      // Services - show ALL but mark coming_soon ones
      const dbServices = data.filter(s => s.service_type === 'service').map(s => ({
        id: s.id,
        name: s.name,
        price: parseFloat(s.price.toString()),
        description: s.description || undefined,
        coming_soon: s.coming_soon || false,
      }));
      
      // Packs - show ALL but mark coming_soon ones, include custom_extras
      const dbPacks = data.filter(s => s.service_type === 'pack').map(s => ({
        id: s.id,
        name: s.name,
        price: parseFloat(s.price.toString()),
        description: s.description || undefined,
        included_service_ids: s.included_service_ids || [],
        custom_extras: Array.isArray(s.custom_extras) ? s.custom_extras as CustomExtra[] : [],
        coming_soon: s.coming_soon || false,
      }));
      
      setServices(dbServices);
      setPacks(dbPacks);
    }

    // Load optional addons
    const { data: addonsData } = await supabase
      .from("optional_addons")
      .select("*")
      .order("name");
    
    if (addonsData) {
      setOptionalAddons(addonsData as OptionalAddon[]);
    }

    setLoadingServices(false);
  };

  // Restore booking state from localStorage if redirected from auth
  useEffect(() => {
    const savedBookingState = localStorage.getItem("pendingBooking");
    if (savedBookingState && user) {
      const state = JSON.parse(savedBookingState);
      const restoredDate = state.date ? new Date(state.date) : undefined;
      setSelectedDate(restoredDate);
      setSelectedTime(state.time || "");
      setSelectedServices(state.services || []);
      setSelectedPack(state.pack || null);
      setSelectedAddons(state.addons || []);
      setPlaylistUrl(state.playlist || "");
      localStorage.removeItem("pendingBooking");
      // Land straight on the confirmation step when everything was already chosen.
      const ready = !!restoredDate && !!state.time && (!!state.pack || (state.services || []).length > 0);
      window.setTimeout(() => setMobileStep(ready ? 4 : restoredDate ? 2 : 1), 0);
      if (restoredDate && state.time) toast({ title: "Seguimos donde lo dejaste", description: "Tu fecha, hora y servicios siguen seleccionados." });

      // Check if the saved time is still available
      if (state.date && state.time) {
        checkTimeAvailability(new Date(state.date), state.time);
      }
    }
  }, [user]);

  const checkTimeAvailability = async (date: Date, time: string) => {
    const day = format(date, "yyyy-MM-dd");
    const { data, error } = await supabase.rpc("booked_slots", { p_from: day, p_to: day });

    if (!error && data) {
      const bookedTimesForDate = data.map((b) => b.booking_time);
      if (bookedTimesForDate.includes(time)) {
        toast({
          title: "Hora no disponible",
          description: "La hora que habías seleccionado ya no está disponible. Por favor selecciona otra.",
          variant: "destructive",
        });
        setSelectedTime("");
        setSelectedDate(undefined);
        setSelectedServices([]);
        setSelectedPack(null);
      }
    }
  };

  useEffect(() => {
    if (selectedDate) {
      loadBookedTimes();
    }
  }, [selectedDate]);

  const loadBookedTimes = async () => {
    if (!selectedDate) return;

    const day = format(selectedDate, "yyyy-MM-dd");
    const { data, error } = await supabase.rpc("booked_slots", { p_from: day, p_to: day });

    if (error) {
      console.error("Error loading bookings:", error);
      return;
    }

    setBookedTimes(data.map((b) => b.booking_time));
  };

  // Load booking counts for the next ~60 days, used to color the calendar.
  const loadUpcomingBookingsCounts = async () => {
    const today = new Date();
    const end = new Date();
    end.setDate(end.getDate() + 60);
    const { data, error } = await supabase.rpc("booked_slots", { p_from: format(today, "yyyy-MM-dd"), p_to: format(end, "yyyy-MM-dd") });
    if (error || !data) return;
    const counts: Record<string, number> = {};
    data.forEach((b: any) => {
      counts[b.booking_date] = (counts[b.booking_date] || 0) + 1;
    });
    setBookingsByDate(counts);
  };

  // Count of free 1h slots in a given date based on business hours.
  const slotsForDate = (date: Date): number => {
    if (businessHours.length === 0) return 0;
    const dc = businessHours.find(h => h.day_of_week === date.getDay());
    if (!dc || dc.is_closed) return 0;
    if (dc.is_24h) return 23;
    let n = 0;
    dc.time_ranges.forEach(r => {
      const s = toMinutes(r.start), e = toMinutes(r.end);
      for (let i = s; i + 60 <= e; i += 60) n++;
    });
    return n;
  };

  const getDayAvailability = (date: Date): "full" | "few" | "open" | "closed" => {
    if (isDayClosed(date)) return "closed";
    const total = slotsForDate(date);
    if (total === 0) return "closed";
    const booked = bookingsByDate[format(date, "yyyy-MM-dd")] || 0;
    const free = Math.max(0, total - booked);
    if (free === 0) return "full";
    if (free <= 2) return "few";
    return "open";
  };

  // Returns available 1h slots as minutes-from-midnight, considering:
  // - exact range start times (supports non-:00 starts like 14:40)
  // - slot must fully fit inside its range (slot + 60 <= range.end)
  // - overlaps with existing bookings (each booking occupies 60 min)
  // - 30-min safety buffer for today
  const toMinutes = (hhmm: string): number => {
    const [h, m] = hhmm.split(":").map((n) => parseInt(n));
    return (h || 0) * 60 + (m || 0);
  };

  const getAvailableHours = (): number[] => {
    if (!selectedDate || businessHours.length === 0) return [];

    const dayOfWeek = selectedDate.getDay();
    const dayConfig = businessHours.find(h => h.day_of_week === dayOfWeek);
    if (!dayConfig || dayConfig.is_closed) return [];

    const slotsSet: Set<number> = new Set();

    if (dayConfig.is_24h) {
      for (let h = 0; h < 23; h++) slotsSet.add(h * 60);
    } else {
      dayConfig.time_ranges.forEach(range => {
        const startMin = toMinutes(range.start);
        const endMin = toMinutes(range.end);
        // Generate 60-min slots starting at range.start, step 60, must fit fully
        for (let s = startMin; s + 60 <= endMin; s += 60) {
          slotsSet.add(s);
        }
      });
    }

    // Filter out slots that overlap with any existing booking (bookings last 60 min)
    const bookedMinutes = bookedTimes.map((t) => toMinutes(t));
    let slots = Array.from(slotsSet).filter((s) => {
      // overlap if |s - b| < 60 for any booked b
      return !bookedMinutes.some((b) => Math.abs(s - b) < 60);
    });

    // For today: 30-min buffer
    const now = new Date();
    const isToday = selectedDate.toDateString() === now.toDateString();
    if (isToday) {
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      slots = slots.filter((s) => s - currentMinutes >= 30);
    }

    return slots.sort((a, b) => a - b);
  };

  // Returns ALL day slots (open ranges), regardless of booked/availability.
  // Used to render occupied slots visibly in the grid.
  const getAllDaySlots = (): number[] => {
    if (!selectedDate || businessHours.length === 0) return [];
    const dayOfWeek = selectedDate.getDay();
    const dayConfig = businessHours.find(h => h.day_of_week === dayOfWeek);
    if (!dayConfig || dayConfig.is_closed) return [];
    const slotsSet: Set<number> = new Set();
    if (dayConfig.is_24h) {
      for (let h = 0; h < 23; h++) slotsSet.add(h * 60);
    } else {
      dayConfig.time_ranges.forEach(range => {
        const startMin = toMinutes(range.start);
        const endMin = toMinutes(range.end);
        for (let s = startMin; s + 60 <= endMin; s += 60) slotsSet.add(s);
      });
    }
    return Array.from(slotsSet).sort((a, b) => a - b);
  };

  // Bookings are only accepted up to two months ahead.
  const maxBookingDate = (() => {
    const limit = new Date();
    limit.setMonth(limit.getMonth() + 2);
    limit.setHours(23, 59, 59, 999);
    // Nothing is booked here from 4 January on: DIEGCUTZ moves to Grade One.
    const last = new Date(`${LAST_BOOKING_DATE}T23:59:59.999`);
    return limit > last ? last : limit;
  })();

  const isDayDisabled = (date: Date): boolean => {
    // Past dates
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (date < today) return true;

    // Beyond the two-month booking window
    if (date > maxBookingDate) return true;

    // Closed days
    if (isDayClosed(date)) return true;
    
    // Same-day blocking logic
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    
    if (isToday && blockSameDayEnabled) {
      const currentHour = now.getHours();
      if (currentHour >= blockSameDayFromHour) return true;
    }
    
    return false;
  };

  const isDayClosed = (date: Date): boolean => {
    if (businessHours.length === 0) return false;
    const dayOfWeek = date.getDay();
    const dayConfig = businessHours.find(h => h.day_of_week === dayOfWeek);
    return dayConfig?.is_closed ?? false;
  };

  const handlePackChange = (packId: string) => {
    if (isFreeCutReservation) return; // Cannot select packs for free cut
    
    if (selectedPack === packId) {
      setSelectedPack(null);
      return;
    }
    setSelectedPack(packId);
    // Remove services included in the pack
    const pack = packs.find(p => p.id === packId);
    if (pack && pack.included_service_ids) {
      setSelectedServices(selectedServices.filter(s => !pack.included_service_ids?.includes(s)));
    }
  };

  const handleServiceChange = (serviceId: string) => {
    // For free cut, DEGRADADO and VACIAR are pre-selected and cannot be deselected
    if (isFreeCutReservation) {
      const service = services.find(s => s.id === serviceId);
      if (service && (service.name.includes("DEGRADADO") || service.name.includes("VACIAR") || service.name.includes("TEXTURIZADO"))) {
        return; // Cannot toggle these for free cut
      }
    }
    
    if (selectedServices.includes(serviceId)) {
      setSelectedServices(selectedServices.filter(s => s !== serviceId));
    } else {
      setSelectedServices([...selectedServices, serviceId]);
    }
  };

  const isServiceDisabled = (serviceId: string) => {
    if (!selectedPack) return false;
    const pack = packs.find(p => p.id === selectedPack);
    return pack && pack.included_service_ids ? pack.included_service_ids.includes(serviceId) : false;
  };

  // Get the IDs of DEGRADADO and VACIAR/TEXTURIZADO services for free cut
  const getFreeCutServiceIds = (): string[] => {
    return services
      .filter(s => s.name.includes("DEGRADADO") || s.name.includes("VACIAR") || s.name.includes("TEXTURIZADO"))
      .map(s => s.id);
  };

  // Auto-select free cut services
  useEffect(() => {
    if (isFreeCutReservation && services.length > 0) {
      const freeCutIds = getFreeCutServiceIds();
      setSelectedServices(prev => {
        const combined = new Set([...prev, ...freeCutIds]);
        return Array.from(combined);
      });
    }
  }, [isFreeCutReservation, services]);

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const discount = calculateDiscount();
    return Math.max(0, subtotal - discount);
  };

  const getSelectedItems = () => {
    const items: string[] = [];
    
    if (selectedPack) {
      const pack = packs.find(p => p.id === selectedPack);
      if (pack) items.push(`${pack.name} (${pack.price}€)`);
    }
    
    selectedServices.forEach(serviceId => {
      const service = services.find(s => s.id === serviceId);
      if (service) {
        if (isFreeCutReservation && (service.name.includes("DEGRADADO") || service.name.includes("VACIAR") || service.name.includes("TEXTURIZADO"))) {
          items.push(`${service.name} (GRATIS - Corte gratis)`);
        } else {
          items.push(`${service.name} (${service.price}€)`);
        }
      }
    });
    
    // Add selected addons
    selectedAddons.forEach(addonId => {
      const addon = optionalAddons.find(a => a.id === addonId);
      if (addon) {
        if (membershipDiscount > 0) {
          const discounted = Math.round((addon.price * (1 - membershipDiscount / 100)) * 100) / 100;
          items.push(`${addon.name} (${discounted}€ — ${membershipDiscount}% dto. membresía)`);
        } else {
          items.push(`${addon.name} (${addon.price}€)`);
        }
      }
    });
    
    return items;
  };

  const handleAddonChange = (addonId: string) => {
    if (selectedAddons.includes(addonId)) {
      setSelectedAddons(selectedAddons.filter(id => id !== addonId));
    } else {
      setSelectedAddons([...selectedAddons, addonId]);
    }
  };

  // Coupon functions
  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    
    setCouponLoading(true);
    setCouponError("");
    
    const subtotal = calculateSubtotal();
    
    const { data, error } = await supabase.rpc('validate_coupon', {
      p_code: couponCode.trim(),
      ...(user?.id ? { p_user_id: user.id } : {}),
      p_total: subtotal
    });
    
    setCouponLoading(false);
    
    if (error) {
      setCouponError("Error al validar el cupón");
      return;
    }
    
    const result = data as { valid: boolean; error?: string; coupon_id?: string; code?: string; description?: string; discount_type?: string; discount_value?: number };
    
    if (!result.valid || !result.coupon_id || !result.code || !result.discount_type || result.discount_value === undefined) {
      setCouponError(result.error || "Cupón no válido");
      return;
    }
    
    setAppliedCoupon({
      id: result.coupon_id,
      code: result.code,
      description: result.description || null,
      discount_type: result.discount_type,
      discount_value: result.discount_value
    });
    setCouponCode("");
    toast({
      title: "¡Cupón aplicado!",
      description: `Descuento de ${result.discount_type === 'percentage' ? result.discount_value + '%' : result.discount_value + '€'} aplicado`,
    });
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponError("");
  };

  const calculateSubtotal = () => {
    let total = 0;
    
    if (selectedPack) {
      const pack = packs.find(p => p.id === selectedPack);
      if (pack) total += pack.price;
    }
    
    selectedServices.forEach(serviceId => {
      const service = services.find(s => s.id === serviceId);
      if (service) {
        if (isFreeCutReservation && (service.name.includes("DEGRADADO") || service.name.includes("VACIAR") || service.name.includes("TEXTURIZADO"))) {
          // Free!
        } else {
          total += service.price;
        }
      }
    });
    
    selectedAddons.forEach(addonId => {
      const addon = optionalAddons.find(a => a.id === addonId);
      if (addon) {
        const discountedPrice = membershipDiscount > 0 
          ? Math.round((addon.price * (1 - membershipDiscount / 100)) * 100) / 100 
          : addon.price;
        total += discountedPrice;
      }
    });
    
    return total;
  };

  const calculateDiscount = () => {
    if (!appliedCoupon) return 0;
    
    const subtotal = calculateSubtotal();
    
    if (appliedCoupon.discount_type === 'percentage') {
      return Math.round((subtotal * appliedCoupon.discount_value / 100) * 100) / 100;
    }
    
    return Math.min(appliedCoupon.discount_value, subtotal);
  };

  // Keep the whole selection so nothing is lost when the client signs in mid-booking.
  const buildPendingBooking = () => ({
    date: selectedDate?.toISOString(),
    time: selectedTime,
    services: selectedServices,
    pack: selectedPack,
    addons: selectedAddons,
    playlist: playlistUrl,
  });

  const requestConfirmation = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!user || !profile) {
      handleSubmit();
      return;
    }
    if (!selectedDate || !selectedTime) {
      toast({ title: "Error", description: "Por favor selecciona fecha y hora", variant: "destructive" });
      return;
    }
    if (!selectedPack && selectedServices.length === 0) {
      toast({ title: "Error", description: "Por favor selecciona al menos un servicio o pack", variant: "destructive" });
      return;
    }
    setConfirmOpen(true);
  };



  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setConfirmOpen(false);

    // Check if user is logged in
    if (!user || !profile) {
      localStorage.setItem("pendingBooking", JSON.stringify(buildPendingBooking()));
      
      toast({
        title: "Inicia sesión",
        description: "Debes iniciar sesión para completar tu reserva",
      });
      
      navigate("/auth", { state: { from: "/booking" } });
      return;
    }

    // Check for restriction
    const status = await checkAccountStatus();
    
    if (status.isBanned) {
      toast({
        title: "Cuenta suspendida",
        description: status.banReason,
        variant: "destructive",
      });
      await signOut();
      navigate("/auth");
      return;
    }
    
    if (status.isRestricted && status.restrictionEndsAt) {
      const endTime = new Date(status.restrictionEndsAt);
      const now = new Date();
      const diff = endTime.getTime() - now.getTime();
      
      if (diff > 0) {
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        
        toast({
          title: "No puedes reservar",
          description: `Tu cuenta está temporalmente restringida. Podrás volver a reservar en ${hours}h ${minutes}m ${seconds}s`,
          variant: "destructive",
        });
        return;
      }
    }

    if (!selectedDate || !selectedTime) {
      toast({
        title: "Error",
        description: "Por favor selecciona fecha y hora",
        variant: "destructive",
      });
      return;
    }

    if (!selectedPack && selectedServices.length === 0) {
      toast({
        title: "Error",
        description: "Por favor selecciona al menos un servicio o pack",
        variant: "destructive",
      });
      return;
    }

    // Validate playlist URL
    const playlistValidation = playlistUrlSchema.safeParse(playlistUrl);
    if (!playlistValidation.success) {
      setPlaylistUrlError(playlistValidation.error.errors[0]?.message || "URL no válida");
      toast({
        title: "Error",
        description: "Por favor corrige el enlace de la playlist",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    const totalPrice = calculateTotal();
    const servicesData = getSelectedItems();

    // If this is a free cut reservation, deduct from loyalty_rewards
    if (isFreeCutReservation) {
      await supabase.rpc("redeem_free_cut");
    }

    // Check if time slot is still available before inserting
    const slotDay = format(selectedDate, "yyyy-MM-dd");
    const { data: daySlots } = await supabase.rpc("booked_slots", { p_from: slotDay, p_to: slotDay });
    const existingBooking = (daySlots || []).filter((b) => b.booking_time.slice(0, 5) === selectedTime.slice(0, 5));

    if (existingBooking && existingBooking.length > 0) {
      setLoading(false);
      toast({
        title: "Oh... alguien ha sido más rápido",
        description: "Esa hora acaba de ocuparse. Elige otra hora y seguimos.",
        variant: "destructive",
      });
      setSelectedTime("");
      setMobileStep(2);
      loadBookedTimes();
      return;
    }

    const discountAmount = calculateDiscount();
    const originalPrice = calculateSubtotal();

    const { data: bookingData, error } = await supabase.from("bookings").insert({
      booking_date: format(selectedDate, "yyyy-MM-dd"),
      booking_time: selectedTime,
      client_name: profile.full_name,
      client_contact: profile.contact_value,
      services: servicesData,
      total_price: totalPrice,
      original_price: originalPrice,
      discount_amount: discountAmount,
      coupon_id: appliedCoupon?.id || null,
      user_id: user.id,
      playlist_url: playlistUrl || null,
      service_ids: [selectedPack, ...selectedServices, ...selectedAddons].filter((id): id is string => Boolean(id)),
    }).select().single();

    // Record coupon use if applied
    if (!error && bookingData && appliedCoupon) {
      await supabase.from("coupon_uses").insert({
        coupon_id: appliedCoupon.id,
        user_id: user.id,
        booking_id: bookingData.id,
        discount_applied: discountAmount,
      });
    }

    if (error) {
      setLoading(false);
      if (isClosureError(error)) {
        const m = /Motivo: ([\s\S]*)$/.exec(error.message || "");
        setClosureRejection(m?.[1] ?? "");
        return;
      }
      if (isHandoverError(error)) {
        toast({ title: "Reservas cerradas", description: HANDOVER_REFUSAL, variant: "destructive" });
        return;
      }
      // The database guards the slot, so a duplicate means someone confirmed it first.
      const slotTaken = error.code === "23505";
      toast({
        title: slotTaken ? "Oh... alguien ha sido más rápido" : "Error",
        description: slotTaken
          ? "Esa hora acaba de ocuparse mientras confirmabas. Elige otra hora, por favor."
          : "No se pudo completar la reserva. Inténtalo de nuevo.",
        variant: "destructive",
      });
      if (slotTaken) {
        setSelectedTime("");
        setMobileStep(2);
      }
      loadBookedTimes();
      return;
    }

    // Send email notification
    try {
      await sendBookingEmail({
        data: {
          clientName: profile.full_name,
          clientContact: profile.contact_value,
          bookingDate: format(selectedDate, "yyyy-MM-dd"),
          bookingTime: selectedTime,
          services: servicesData,
          totalPrice,
          isFreeCut: isFreeCutReservation,
          ...(playlistUrl ? { playlistUrl } : {}),
        },
      });
    } catch (emailError) {
      console.error("Error sending email notification:", emailError);
    }

    // Send push notification confirmation
    try {
      await sendBookingConfirmation(
        user.id,
        format(selectedDate, "yyyy-MM-dd"),
        selectedTime,
        servicesData
      );
    } catch (pushError) {
      console.error("Error sending push notification:", pushError);
    }

    setLoading(false);

    const message = isFreeCutReservation 
      ? `¡Tu corte gratis está confirmado! Te esperamos el ${format(selectedDate, "d 'de' MMMM", { locale: es })} a las ${selectedTime}.`
      : `Te esperamos el ${format(selectedDate, "d 'de' MMMM", { locale: es })} a las ${selectedTime}. Total: ${totalPrice}€`;

    toast({
      title: "¡Reserva confirmada!",
      description: message,
    });

    // Reset form
    setSelectedDate(undefined);
    setSelectedTime("");
    setSelectedServices([]);
    setSelectedPack(null);
    setIsFreeCutReservation(false);
    setPlaylistUrl("");
    setPlaylistUrlError("");
    setAppliedCoupon(null);
    setCouponCode("");
    setCouponError("");
    
    setShowSuccess(true);
    setConfirmedBooking({ id: bookingData.id, booking_date: bookingData.booking_date, booking_time: bookingData.booking_time, services: servicesData });
  };

  const availableHours = getAvailableHours();
  const totalPrice = calculateTotal();

  const renderCoupon = () => <BookingCoupon code={couponCode} onCode={value => { setCouponCode(value); setCouponError(""); }} applied={appliedCoupon} loading={couponLoading} error={couponError} onApply={handleApplyCoupon} onRemove={removeCoupon} />;
  const renderSummary = () => <div className="booking-summary__body">
    <div className="booking-summary__row"><span><CalendarDays /> Fecha</span><div><p>{selectedDate ? format(selectedDate, "EEEE, d MMMM", { locale: es }) : "Por elegir"}</p>{selectedDate && <Button variant="link" size="sm" onClick={() => setMobileStep(1)}>Editar</Button>}</div></div>
    <div className="booking-summary__row"><span><Clock /> Hora</span><div><p>{selectedTime ? selectedTime.slice(0, 5) : "Por elegir"}</p>{selectedTime && <Button variant="link" size="sm" onClick={() => setMobileStep(2)}>Editar</Button>}</div></div>
    <div className="booking-summary__row"><span><Scissors /> Servicios</span><div><p>{getSelectedItems().length ? getSelectedItems().map(item => item.replace(/\s*\([^)]*\)$/, "")).join(" · ") : "Por elegir"}</p>{selectedTime && <Button variant="link" size="sm" onClick={() => setMobileStep(3)}>Editar</Button>}</div></div>
    <div className="booking-summary__total"><span>Total en la barbería</span><strong>{totalPrice}€</strong></div>
    <AnimatePresence initial={false}>{mobileStep < 4 && !isFreeCutReservation && <motion.div key="coupon" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: .3 }} className="booking-summary__reveal">{renderCoupon()}</motion.div>}</AnimatePresence>
    {!isMobile && <AnimatePresence initial={false}>{mobileStep < 4 && <motion.div key="continue" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="booking-summary__reveal"><Button size="lg" className="w-full" disabled={(mobileStep === 1 && !selectedDate) || (mobileStep === 2 && !selectedTime) || (mobileStep === 3 && !selectedPack && !selectedServices.length)} onClick={() => setMobileStep(step => Math.min(4, step + 1) as 1 | 2 | 3 | 4)}>Continuar <ChevronRight /></Button></motion.div>}</AnimatePresence>}
  </div>;

  if (closureRejection !== null) return <RejectedBookingScreen reason={closureRejection} />;
  if (confirmedBooking) return <CustomerPage>{/* Allow the scissors entrance on first mount and retain the celebration for its exit. */}<AnimatePresence>{showSuccess && <BookingSuccessAnimation key="success" date={confirmedBooking.booking_date} time={confirmedBooking.booking_time} onDone={() => { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); setShowSuccess(false); }} />}</AnimatePresence><BookingConfirmation booking={confirmedBooking} onHome={() => navigate("/")} /></CustomerPage>;

  return (
    <CustomerPage footer={false}><div className="booking-editorial min-h-screen">
      <div className="noir-page-head"><div><p className="customer-kicker">RESERVA ONLINE- CONFIGURA TU CITA</p><div><h1 className="noir-title">Construye tu <em>cita.</em></h1><p className="noir-lede">Cuatro decisiones sencillas. Tú marcas el momento y nosotros preparamos el resto.</p></div></div></div>
      <div className="max-w-6xl mx-auto py-10 md:py-16 px-4 relative">
        {isFreeCutReservation && <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="booking-editorial__intro mb-10"
        >
          {isFreeCutReservation ? (
            <>
              <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 mb-4 border border-primary/40">
                <Gift className="h-5 w-5" />
                <span className="font-bold">CORTE GRATIS</span>
              </div>
              <h2 className="text-3xl md:text-5xl font-semibold mb-4">Tu corte gratis está listo.</h2>
              <p className="text-xl text-muted-foreground">
                Incluye DEGRADADO + VACIAR/TEXTURIZADO. Puedes añadir servicios extra.
              </p>
            </>
          ) : null}
        </motion.div>}

        <div className="booking-top-shell">
        <nav className="booking-progress booking-progress--new" aria-label="Progreso de la reserva">
          {[
            { n: 1, label: "Fecha", detail: selectedDate ? format(selectedDate, "d MMM", { locale: es }) : "Elige el día", complete: !!selectedDate },
            { n: 2, label: "Hora", detail: selectedTime ? selectedTime.slice(0, 5) : "Elige la hora", complete: !!selectedTime },
            { n: 3, label: "Servicios", detail: selectedPack || selectedServices.length ? `${selectedServices.length + (selectedPack ? 1 : 0)} elegidos` : "Diseña tu cita", complete: !!(selectedPack || selectedServices.length) },
            { n: 4, label: "Confirmar", detail: "Revisa y reserva", complete: false },
          ].map(step => {
            const enabled = step.n === 1 || (step.n === 2 && selectedDate) || (step.n === 3 && selectedDate && selectedTime) || (step.n === 4 && selectedDate && selectedTime && (selectedPack || selectedServices.length));
            return (
              <Button variant="ghost" key={step.n} type="button" disabled={!enabled} onClick={() => enabled && setMobileStep(step.n as 1 | 2 | 3 | 4)} className={`${mobileStep === step.n ? "is-active" : ""} ${step.complete ? "is-complete" : ""}`} aria-current={mobileStep === step.n ? "step" : undefined}>
                <span className="booking-progress__number">{step.complete ? <Check className="h-4 w-4" /> : String(step.n).padStart(2, "0")}</span>
                <span className="booking-progress__label"><strong>{step.label}</strong><small>{step.detail}</small></span>
              </Button>
            );
          })}
        </nav>

          {isMobile && <div ref={mobileSummaryRef} className="booking-mobile-summary">
            <Button variant="ghost" className="booking-mobile-summary__toggle" onClick={() => setSummaryOpen(open => !open)} aria-expanded={summaryOpen} aria-controls="mobile-booking-details">
              <span><strong>{selectedDate ? format(selectedDate, "d MMM", { locale: es }) : "Tu cita"}{selectedTime ? ` · ${selectedTime.slice(0, 5)}` : ""}</strong><small>{getSelectedItems().length ? `${getSelectedItems().length} servicios` : "Sin servicios elegidos"}</small></span>
              <b>{totalPrice}€</b><ChevronDown className={summaryOpen ? "is-open" : ""} />
            </Button>
            <AnimatePresence initial={false}>{summaryOpen && <motion.div id="mobile-booking-details" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: .3 }} className="booking-mobile-summary__details">{renderSummary()}</motion.div>}</AnimatePresence>
          </div>}
        </div>

        {/* Restriction Alert */}
        {profile?.is_restricted && restrictionTimeLeft && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-8 p-4 bg-yellow-500/10 border-l-2 border-yellow-500"
          >
            <div className="flex items-center gap-2 text-yellow-500 font-bold mb-1">
              <span>CUENTA RESTRINGIDA</span>
            </div>
            <p className="text-muted-foreground">
              No puedes hacer reservas temporalmente. Podrás volver a reservar en:{" "}
              <span className="font-mono text-yellow-500">{restrictionTimeLeft}</span>
            </p>
          </motion.div>
        )}

        <div className="booking-workspace pb-24 md:pb-0">
          <main className="booking-workspace__main">
        <MobileStep currentStep={mobileStep}>
          {mobileStep === 1 && <div>
            <DatePickerEditorial
              selected={selectedDate}
              onSelect={(d) => {
                if (!selectedDate || !isSameDay(d, selectedDate)) setSelectedTime("");
                setSelectedDate(d);
              }}
              isDisabled={isDayDisabled}
              availability={getDayAvailability}
              freeCount={(d) => Math.max(0, slotsForDate(d) - (bookingsByDate[format(d, "yyyy-MM-dd")] || 0))}
              maxDate={maxBookingDate}
            />
          </div>}

          {mobileStep === 2 && <div className="space-y-6" ref={hoursRef}>
            <AnimatePresence mode="wait">
              {selectedDate && (
                <motion.div
                  key={selectedDate.toISOString()}
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -30 }}
                  transition={{ duration: 0.4 }}
                >
                  <TimePickerEditorial
                    date={selectedDate}
                    slots={getAllDaySlots()}
                    available={availableHours}
                    selected={selectedTime}
                    onSelect={setSelectedTime}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>}

          {mobileStep === 3 && selectedTime && !loadingServices && <div className="booking-services space-y-6">
            <header className="booking-section-heading"><p className="dtp-kicker">03 / TU ESTILO</p><h2>El corte. <em>A tu manera.</em></h2><Scissors aria-hidden="true" /></header>
            <div className="booking-contact-note"><p>¿Necesitas un servicio que no aparece en la lista?</p><Button variant="link" asChild><a href="https://wa.me/34641637576" target="_blank" rel="noopener noreferrer">Escríbenos por WhatsApp <ArrowUpRight /></a></Button></div>
            {!isFreeCutReservation && <StyleAdvisor services={services.filter(service => !service.coming_soon)} onSelect={(id) => { setSelectedPack(null); setSelectedServices(current => current.includes(id) ? current : [...current, id]); }} onSlotSelect={({ date, time }) => { const [y = NaN, m = NaN, d = NaN] = date.split("-").map(Number); setSelectedDate(new Date(y, m - 1, d)); setSelectedTime(`${time}:00`); }} />}
            {/* Packs - Hidden for free cut reservations */}
            {!isFreeCutReservation && packs.length > 0 && (
              <Card className="booking-step-card overflow-hidden">
                <CardHeader className="border-b border-border">
                  <CardTitle className="text-xl md:text-2xl flex items-center gap-2">
                    <Package className="text-secondary" />
                    Selecciona un Pack
                  </CardTitle>
                  <CardDescription>Solo puedes seleccionar un pack</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 pt-6">
                  {packs.map((pack) => {
                    // Build the "Incluye" text with services + custom extras
                    const includedServiceNames = pack.included_service_ids?.map(sid => 
                      services.find(s => s.id === sid)?.name
                    ).filter(Boolean) || [];
                    const customExtraNames = pack.custom_extras?.map(e => e.name) || [];
                    const allIncluded = [...includedServiceNames, ...customExtraNames];
                    
                    return (
                      <div key={pack.id}>
                        <div
                          className={`p-4 border-2 rounded-lg transition-all ${
                            pack.coming_soon
                              ? 'opacity-60 cursor-not-allowed border-muted'
                              : selectedPack === pack.id
                              ? 'border-secondary bg-card/50 shadow-elegant cursor-pointer'
                              : selectedPack && selectedPack !== pack.id
                              ? 'border-muted opacity-50 cursor-pointer'
                              : 'border-border hover:border-primary cursor-pointer'
                          }`}
                          onClick={() => !pack.coming_soon && handlePackChange(pack.id)}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="font-bold text-lg text-secondary">{pack.name}</h4>
                                {pack.coming_soon && (
                                  <span className="text-xs font-bold text-primary uppercase bg-primary/10 px-2 py-0.5 rounded">
                                    Próximamente
                                  </span>
                                )}
                              </div>
                              {allIncluded.length > 0 && (
                                <p className="text-sm text-muted-foreground mt-1">
                                  Incluye: {allIncluded.join(', ')}
                                </p>
                              )}
                            </div>
                            <span className="text-xl font-bold text-primary">{pack.price}€</span>
                          </div>
                        </div>
                        
                        {/* Show optional addons for selected packs */}
                        {selectedPack === pack.id && !pack.coming_soon && optionalAddons.length > 0 && (
                          <div className="mt-2 space-y-2">
                            {optionalAddons.map((addon) => (
                              <div 
                                key={addon.id}
                                className={`p-3 border-2 rounded-lg transition-all ${
                                  addon.coming_soon
                                    ? 'border-dashed border-muted opacity-60'
                                    : selectedAddons.includes(addon.id)
                                    ? 'border-primary bg-primary/10 cursor-pointer'
                                    : 'border-border hover:border-primary cursor-pointer'
                                }`}
                                onClick={() => !addon.coming_soon && handleAddonChange(addon.id)}
                              >
                                <div className="flex justify-between items-center">
                                  <div className="flex items-center gap-2">
                                    {!addon.coming_soon && (
                                      <Checkbox
                                        checked={selectedAddons.includes(addon.id)}
                                        onClick={e => e.stopPropagation()}
                                        onCheckedChange={() => handleAddonChange(addon.id)}
                                      />
                                    )}
                                    <div>
                                      <h5 className="font-semibold text-sm">¿Añadir {addon.name}?</h5>
                                      <p className="text-xs text-muted-foreground mt-0.5">{addon.price}€</p>
                                    </div>
                                  </div>
                                  {addon.coming_soon && (
                                    <span className="text-xs font-bold text-primary uppercase bg-primary/10 px-2 py-1 rounded">
                                      Próximamente
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            )}

            {/* Services */}
            {services.length > 0 && (
              <Card className="booking-step-card overflow-hidden">
                <CardHeader className="border-b border-border">
                  <CardTitle className="text-xl md:text-2xl flex items-center gap-2">
                    <Sparkles className="text-primary" />
                    {isFreeCutReservation ? "Servicios (DEGRADADO y VACIAR incluidos)" : "Servicios Adicionales"}
                  </CardTitle>
                  <CardDescription>
                    {isFreeCutReservation 
                      ? "Los servicios marcados con ✓ GRATIS están incluidos en tu corte gratis"
                      : "Puedes seleccionar varios servicios"
                    }
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 pt-6">
                  {services.map((service) => {
                    const isFreeCutService = isFreeCutReservation && 
                      (service.name.includes("DEGRADADO") || service.name.includes("VACIAR") || service.name.includes("TEXTURIZADO"));
                    const disabled = isServiceDisabled(service.id) || service.coming_soon;
                    
                    return (
                      <Button variant="ghost" role="checkbox" aria-checked={selectedServices.includes(service.id)} aria-label={`${service.name}, ${service.price}€`} disabled={!!disabled || isFreeCutService}
                        key={service.id} onClick={() => handleServiceChange(service.id)}
                        className={`booking-service-option ${selectedServices.includes(service.id) ? "is-selected" : ""}`}>
                        <span className="booking-service-option__check" aria-hidden="true">{selectedServices.includes(service.id) && <Check />}</span>
                        <span className="booking-service-option__name"><strong>{service.name}</strong>{service.description && <small>{service.description}</small>}{isFreeCutService && <small>GRATIS · Incluido</small>}{service.coming_soon && <small>Próximamente</small>}{isServiceDisabled(service.id) && !isFreeCutService && <small>Incluido en tu pack</small>}</span>
                        <span className="booking-service-option__price">{isFreeCutService ? "0" : service.price}€</span>
                      </Button>
                    );
                  })}
                </CardContent>
              </Card>
            )}

            {/* Music Selection */}
            <Card className="booking-step-card overflow-hidden">
              <CardHeader className="border-b border-border">
                <CardTitle className="text-xl md:text-2xl flex items-center gap-2">
                  <Music className="text-primary animate-pulse" />
                  Elige tu música
                </CardTitle>
                <CardDescription>
                  Añade un enlace a tu playlist favorita (Spotify, YouTube) para ponerla durante tu cita
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="space-y-2">
                  <Label htmlFor="playlist">Enlace de playlist (opcional)</Label>
                  {(() => {
                    const url = playlistUrl.toLowerCase();
                    const isSpotify = /spotify\.com|spotify:/i.test(url);
                    const isYoutube = /youtube\.com|youtu\.be/i.test(url);
                    const showSpotify = !url || isSpotify;
                    const showYoutube = !url || isYoutube;
                    return (
                      <div className="relative">
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-2 pointer-events-none z-10">
                          {showSpotify && (
                            <svg
                              viewBox="0 0 24 24"
                              className={`w-5 h-5 transition-all ${isSpotify ? 'opacity-100 scale-110' : 'opacity-50'}`}
                              fill="#1DB954"
                              aria-label="Spotify"
                            >
                              <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.42 1.56-.299.421-1.02.599-1.559.3z"/>
                            </svg>
                          )}
                          {showYoutube && (
                            <svg
                              viewBox="0 0 24 24"
                              className={`w-5 h-5 transition-all ${isYoutube ? 'opacity-100 scale-110' : 'opacity-50'}`}
                              fill="#FF0000"
                              aria-label="YouTube"
                            >
                              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                            </svg>
                          )}
                        </div>
                        <Input
                          id="playlist"
                          type="url"
                          placeholder="https://open.spotify.com/playlist/... o https://youtube.com/..."
                          value={playlistUrl}
                          onChange={(e) => {
                            setPlaylistUrl(e.target.value);
                            setPlaylistUrlError("");
                          }}
                          className={`bg-background pr-12 ${showSpotify && showYoutube ? 'pl-16' : 'pl-11'} ${playlistUrlError ? 'border-destructive' : ''}`}
                          maxLength={500}
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const text = await navigator.clipboard.readText();
                              if (text) {
                                setPlaylistUrl(text.trim());
                                setPlaylistUrlError("");
                                toast({ title: "Pegado", description: "Enlace pegado desde el portapapeles" });
                              }
                            } catch {
                              toast({
                                title: "No se pudo pegar",
                                description: "Permite el acceso al portapapeles o pégalo manualmente",
                                variant: "destructive",
                              });
                            }
                          }}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md bg-primary/10 hover:bg-primary/20 text-primary hover:text-primary transition-all hover:scale-110 active:scale-95 z-10"
                          title="Pegar del portapapeles"
                          aria-label="Pegar enlace del portapapeles"
                        >
                          <ClipboardPaste className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })()}
                  {playlistUrlError ? (
                    <p className="text-xs text-destructive">{playlistUrlError}</p>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Añade tu playlist y la pondremos durante tu cita. ¡Disfruta de tu música favorita!
                    </p>
                  )}
                  {!playlistUrlError && playlistUrl && <PlaylistPreview url={playlistUrl} />}
                </div>
              </CardContent>
            </Card>

          </div>}

          {mobileStep === 4 && <div className="booking-confirm-step space-y-6">
            <header className="booking-section-heading"><p className="dtp-kicker">04 / TODO LISTO</p><h2>Tu próxima <em>visita.</em></h2><CheckCircle2 aria-hidden="true" /></header>
            <section className="booking-receipt">
              <div className="booking-receipt__date"><CalendarDays /><strong>{selectedDate ? format(selectedDate, "EEEE, d MMMM", { locale: es }) : ""}</strong><b>{selectedTime.slice(0, 5)}</b></div>
              <div className="booking-receipt__items">{getSelectedItems().map((item, i) => <p key={`${i}-${item}`}><Scissors />{item}</p>)}</div>
              {appliedCoupon && <div className="booking-receipt__discount"><span>Descuento · {appliedCoupon.code}</span><strong>−{calculateDiscount()}€</strong></div>}
              <div className="booking-receipt__total"><span>Total en la barbería</span><strong>{totalPrice}€</strong></div>
            </section>
            {!isFreeCutReservation && renderCoupon()}
            {/* User Info / Login Prompt */}
            <Card className="booking-step-card overflow-hidden">
              <CardHeader className="border-b border-border">
                <CardTitle className="text-xl md:text-2xl">
                  {user && profile ? "Tu perfil" : "Inicia sesión"}
                </CardTitle>
                <CardDescription>
                  {user && profile 
                    ? "Información de tu cuenta" 
                    : "Debes iniciar sesión para completar tu reserva"
                  }
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                {authLoading ? (
                  <p className="text-center py-4">Cargando...</p>
                ) : user && profile ? (
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Nombre</p>
                      <p className="text-lg font-semibold">{profile.full_name}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Contacto</p>
                      <p className="text-lg font-semibold">{profile.contact_value}</p>
                    </div>
                    <Button
                      onClick={requestConfirmation}
                      variant="default"
                      className="w-full h-10 sm:h-12 text-sm sm:text-base"
                      disabled={loading || (!selectedPack && selectedServices.length === 0)}
                    >
                      {loading ? "Reservando..." : isFreeCutReservation ? `¡Confirmar Corte Gratis!` : "Confirmar reserva"}
                    </Button>
                    <div className="booking-payment-note"><TriangleAlert aria-hidden="true" /><p><strong>No tienes que pagar ahora.</strong> El pago se realizará en la barbería.</p></div>
                  </div>
                ) : (
                  <Button
                    onClick={() => {
                      localStorage.setItem("pendingBooking", JSON.stringify(buildPendingBooking()));
                      navigate("/auth", { state: { from: "/booking" } });
                    }}
                    variant="premium"
                    className="w-full h-10 sm:h-12 text-sm sm:text-base"
                  >
                    <LogIn className="mr-2" />
                    Iniciar Sesión / Registrarse
                  </Button>
                )}
                {!user && <div className="booking-payment-note"><TriangleAlert aria-hidden="true" /><p><strong>No tienes que pagar ahora.</strong> El pago se realizará en la barbería.</p></div>}
              </CardContent>
            </Card>
            </div>}
        </MobileStep>
          </main>

          {!isMobile && <motion.aside layout className="booking-summary booking-summary--new" aria-label="Resumen de la reserva">
            <div className="booking-summary__head"><p className="dtp-kicker">DIEGCUTZ / TU CITA</p><h2>Todo encaja.</h2><Scissors /></div>
            {renderSummary()}
          </motion.aside>}
        </div>
      </div>

      {/* Mobile bottom nav */}
      {isMobile && createPortal(
        <div className="booking-mobile-actions">
          <div className="flex items-center gap-2 max-w-md mx-auto">
            <Button
              variant="outline"
              size="lg"
              disabled={mobileStep === 1}
              onClick={() => setMobileStep((s) => (Math.max(1, s - 1) as 1 | 2 | 3 | 4))}
              className="flex-1 border-primary/40"
            >
              <ChevronLeft className="h-4 w-4 mr-1" /> Atrás
            </Button>
            <Button
              variant="premium"
              size="lg"
              disabled={
                (mobileStep === 1 && !selectedDate) ||
                (mobileStep === 2 && !selectedTime) ||
                (mobileStep === 3 && !selectedPack && selectedServices.length === 0) || loading
              }
              onClick={() => {
                if (mobileStep < 4) { setMobileStep(s => Math.min(4, s + 1) as 1 | 2 | 3 | 4); return; }
                if (user && profile) requestConfirmation();
                else { localStorage.setItem("pendingBooking", JSON.stringify(buildPendingBooking())); navigate("/auth", { state: { from: "/booking" } }); }
              }}
              className="flex-1"
            >
              {mobileStep === 4 ? (user ? "Confirmar" : "Iniciar sesión") : "Siguiente"}
              {mobileStep !== 4 && <ChevronRight className="h-4 w-4 ml-1" />}
            </Button>
          </div>
        </div>, document.body
      )}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Confirmamos tu cita?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-left">
                <p className="text-base font-semibold text-foreground">
                  {selectedDate ? format(selectedDate, "EEEE, d 'de' MMMM", { locale: es }) : ""} · {selectedTime ? selectedTime.slice(0, 5) : ""}
                </p>
                <p>{getSelectedItems().map(item => item.replace(/\s*\([^)]*\)$/, "")).join(" · ")}{totalPrice > 0 ? ` — ${totalPrice}€` : ""}</p>
                <p>
                  Al confirmar reservas una hora en exclusiva para ti. Si no puedes venir, cancela con antelación:
                  las faltas sin avisar pueden suponer la suspensión temporal de tu cuenta DIEGCUTZ y no poder reservar durante un tiempo.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Revisar</AlertDialogCancel>
            <AlertDialogAction onClick={() => handleSubmit()} disabled={loading}>
              {loading ? "Reservando..." : "Sí, confirmar cita"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div></CustomerPage>
  );
};

export default Booking;
