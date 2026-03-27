export interface Booking {
  id: number;
  date: string;
  start_time: string;
  duration: number;
  guests: number;
  booking_type: string;
  name: string;
  email: string;
  phone: string;
  notes: string | null;
  status: "pending" | "confirmed" | "cancelled";
  locale: string;
  created_at: string;
  updated_at: string;
}

export interface BusinessHours {
  open: string;
  close: string;
  dinnerOpen?: string;
  dinnerClose?: string;
}

/** Day-of-week (0=Sun, 1=Mon, ..., 6=Sat) → hours or null (closed) */
export type HoursMap = Record<number, BusinessHours | null>;

export interface BusinessSettings {
  business_name: string;
  min_guests: number;
  max_guests: number;
  slot_duration_minutes: number;
  slot_interval_minutes: number;
  hours: HoursMap;
  booking_types: string[];
  require_approval: boolean;
}

export interface SlotGroup {
  label: string;
  slots: string[];
}

export interface CreateBookingData {
  date: string;
  start_time: string;
  duration: number;
  guests: number;
  booking_type: string;
  name: string;
  email: string;
  phone: string;
  notes?: string;
  locale: string;
}
