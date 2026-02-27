import type {JSX} from "react";

export type UserRole = 'U' | 'P' | 'D' | 'A';

export interface TabConfig {
  id: string;
  label: string;
  roles: UserRole[];
  icon: JSX.Element;
  isPublic?: boolean;
}

export interface UserProfile {
    id: string;
    email: string;
    permission: UserRole;
    auth0_id: string;
    name: string | null;
    b_active: boolean;
    created_at: string;
    b_registered: boolean;
}

export interface AdminUser {
  id: string; // lub number, zależnie co zwraca backend (tu założyłem UUID)
  email: string;
  permission: UserRole; // 'P' | 'D' | 'U' | 'A'
  b_registered: boolean;
}

export type VehicleType = 'T' | 'B';
export type EngineType = 'D' | 'H' | 'E' | 'L' | 'Y';

export interface Vehicle {
  id: string; // Numer taborowy
  type: VehicleType;
  vehicle_model: string;
  engine_type: EngineType;
  passenger_capacity: number;
  sections_count: number;
  b_low_floor: boolean;
  b_air_conditioning: boolean;
  b_usb_charging: boolean;
  b_cash_ticket_machine: boolean;        // Było rozbite
  b_contactless_ticket_machine: boolean; // Było rozbite
}

export const ENGINE_MAP: Record<EngineType, string> = {
  'D': 'Diesel',
  'H': 'Hybryda',
  'E': 'Elektryczny',
  'L': 'LNG',
  'Y': 'Wodór'
};

// --- KOMUNIKATY ---
export interface RouteShort {
  id: string;
  type: 'B' | 'T';
}

export interface Announcement {
  id: string;
  routes: string[];
  start_day: string;
  end_day: string;
  title: string;
  text: string;
}

// --- PRZYSTANKI ---
export interface Stop {
  id: number;
  name: string;
  b_bus: boolean;
  b_tram: boolean;
  latitude: number;
  longitude: number;
}

// --- ODJAZDY I ULUBIONE ---
export interface FavoriteStop {
  id: string;
  stop: number;
  user?: string;
}

export interface Departure {
  departure_time: string;
  line: string;
  variant: {
    id: number;
    name: string;
  };
  vehicle: any;
}

export interface Route {
  id: string;   // np. "144", "A"
  type: 'B' | 'T';
}

export interface RouteVariant {
  id: string;
  name: string;
  route: string;
  // start_day, end_day - readonly, ignorujemy przy wysyłaniu
}

// Struktura przystanku w wariancie (do wyświetlania listy)
export interface VariantStop {
  stop: Stop; // Pełny obiekt przystanku zagnieżdżony
  time_from_start: number;
}

// Struktura do wysyłania (POST)
export interface VariantStopPayload {
  stop_id: number;
  time_from_start: number;
}

export interface Trip {
  id: number;
  time: string; // "HH:MM:SS" lub "HH:MM"
  vehicle?: any;
}

// Trip już masz, ale upewnij się, że vehicle może być obiektem lub nullem
export interface Trip {
  id: number;
  time: string;
  vehicle: Vehicle | null; // Tu backend zwraca serializowany obiekt
}

export interface FavouriteConnection {
    id: string;
    start_stop: number;
    end_stop: number;
    user?: string;
}

export interface ConnectionResult {
    start_time: string;
    end_time: string;
    sub_trips: SubTrip[];
}

export interface SubTrip {
    start_stop: number;
    end_stop: number;
    start_time: string;
    end_time: string;
    line_name: string;
    vehicle: Vehicle; // Używamy istniejącego typu Vehicle
}
