// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface CheckUsernameInput {
  username: string;
}
export interface CheckUsernameOutput {
  available: boolean;
}
/** Whether a username is still free, for the sign-up form. */
export function checkUsername(input: CheckUsernameInput): Promise<CheckUsernameOutput> {
  return api.get<CheckUsernameOutput>(`/api/public/username-check` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface CreateBookingInput {
  date: string;
  time: string;
  packId?: string | null;
  /**
   * @maxItems 20
   */
  serviceIds?: string[];
  /**
   * @maxItems 20
   */
  addonIds?: string[];
  couponCode?: string;
  playlistUrl?: string;
}
export interface CreateBookingOutput {
  id: string;
  date: string;
  time: string;
  services: string[];
  total: number;
}
/** Books a free slot for the signed-in customer; payment is at the shop. */
export function createBooking(input: CreateBookingInput): Promise<CreateBookingOutput> {
  return api.post<CreateBookingOutput>(`/api/public/bookings`, input);
}

export interface DeleteMyAccountOutput {
  deleted: true | "__unknown__";
}
/** Deletes the signed-in customer's account with its bookings, ratings and loyalty. */
export function deleteMyAccount(): Promise<DeleteMyAccountOutput> {
  return api.delete<DeleteMyAccountOutput>(`/api/public/account`).then((data) => _knownEnums(data, {"props":{"deleted":{"enum":[true]}}}) as DeleteMyAccountOutput);
}

export interface GetAppLinksOutput {
  privacyUrl: string;
  termsUrl: string;
}
/** Web pages the phone app opens for a person: privacy and terms. */
export function getAppLinks(): Promise<GetAppLinksOutput> {
  return api.get<GetAppLinksOutput>(`/api/public/app-links`);
}

export interface GetAvailabilityOutput {
  days: {
    date: string;
    state: "open" | "few" | "full" | "closed" | "__unknown__";
    slots: {
      time: string;
      free: boolean;
    }[];
  }[];
}
/** Every bookable day from today to two months ahead, with its one-hour slots. */
export function getAvailability(): Promise<GetAvailabilityOutput> {
  return api.get<GetAvailabilityOutput>(`/api/public/availability`).then((data) => _knownEnums(data, {"props":{"days":{"items":{"props":{"state":{"enum":["open","few","full","closed"]}}}}}}) as GetAvailabilityOutput);
}

export interface GetBookingCatalogOutput {
  services: {
    id: string;
    name: string;
    price: number;
    description: string | null;
    comingSoon: boolean;
  }[];
  packs: {
    id: string;
    name: string;
    price: number;
    description: string | null;
    comingSoon: boolean;
    includedServiceIds: string[];
    extras: {
      name: string;
      price: number;
    }[];
  }[];
  addons: {
    id: string;
    name: string;
    price: number;
    comingSoon: boolean;
  }[];
  closure: {
    active: boolean;
    reason: string;
  };
}
/** Services, packs and extras that can be booked, and whether the shop is taking bookings. */
export function getBookingCatalog(): Promise<GetBookingCatalogOutput> {
  return api.get<GetBookingCatalogOutput>(`/api/public/booking-catalog`);
}

export interface GetHomeOutput {
  igEnabled: boolean;
  stories: {
    key: string;
    name: string;
    items: {
      id: string;
      url: string;
      video: boolean;
      linkUrl: string | null;
      linkLabel: string | null;
    }[];
  }[];
  marquee: string[];
  giveaway: {
    title: string;
    prize: string;
  } | null;
  week: {
    day: string;
    today: boolean;
    closed: boolean;
    text: string;
  }[];
  reviews: {
    average: number;
    count: number;
    items: {
      id: string;
      rating: number;
      comment: string | null;
      username: string | null;
      date: string;
    }[];
  };
}
/** The home screen: stories, notices, the active giveaway, this week's opening hours and reviews. */
export function getHome(): Promise<GetHomeOutput> {
  return api.get<GetHomeOutput>(`/api/public/home`);
}

export interface GetMeOutput {
  fullName: string;
  username: string;
  restrictedUntil: string | null;
  membership: {
    name: string;
    extrasDiscountPercent: number;
  } | null;
}
/** The signed-in customer: name, booking restriction and membership discount. */
export function getMe(): Promise<GetMeOutput> {
  return api.get<GetMeOutput>(`/api/public/me`);
}

export interface JoinGiveawayInput {
  giveawayId: string;
}
export interface JoinGiveawayOutput {
  joined: true | "__unknown__";
}
/** Enters the signed-in person in a giveaway that is running now. */
export function joinGiveaway(input: JoinGiveawayInput): Promise<JoinGiveawayOutput> {
  return api.post<JoinGiveawayOutput>(`/api/public/giveaways`, input).then((data) => _knownEnums(data, {"props":{"joined":{"enum":[true]}}}) as JoinGiveawayOutput);
}

export interface ListGiveawaysOutput {
  giveaways: {
    id: string;
    title: string;
    description: string | null;
    requirements: string | null;
    prize: string;
    startDate: string;
    endDate: string;
    state: "active" | "upcoming" | "finished" | "__unknown__";
    winnerUsername: string | null;
    instagramUrl: string | null;
    participants: number;
    joined: boolean;
  }[];
}
/** Every giveaway, newest first, with how many people joined and whether the caller did. */
export function listGiveaways(): Promise<ListGiveawaysOutput> {
  return api.get<ListGiveawaysOutput>(`/api/public/giveaways`).then((data) => _knownEnums(data, {"props":{"giveaways":{"items":{"props":{"state":{"enum":["active","upcoming","finished"]}}}}}}) as ListGiveawaysOutput);
}

export interface ListMembershipsOutput {
  plans: {
    id: string;
    name: string;
    price: number;
    benefits: string[];
    comingSoon: boolean;
  }[];
  activePlanId: string | null;
}
/** The club's plans in order, and which one the caller has. */
export function listMemberships(): Promise<ListMembershipsOutput> {
  return api.get<ListMembershipsOutput>(`/api/public/memberships`);
}

export interface ListMyBookingsOutput {
  upcoming: {
    id: string;
    date: string;
    time: string;
    services: string[];
    total: number;
  }[];
}
/** The signed-in customer's appointments from today on, soonest first. */
export function listMyBookings(): Promise<ListMyBookingsOutput> {
  return api.get<ListMyBookingsOutput>(`/api/public/bookings`);
}

export interface QuoteBookingInput {
  packId?: string | null;
  /**
   * @maxItems 20
   */
  serviceIds?: string[];
  /**
   * @maxItems 20
   */
  addonIds?: string[];
  couponCode?: string;
}
export interface QuoteBookingOutput {
  items: {
    label: string;
    price: number;
  }[];
  subtotal: number;
  discount: number;
  total: number;
  membershipName: string | null;
  coupon: {
    valid: boolean;
    code: string;
    message: string;
  } | null;
}
/** The price of a selection for the signed-in customer, with an optional coupon. */
export function quoteBooking(input: QuoteBookingInput = {}): Promise<QuoteBookingOutput> {
  return api.post<QuoteBookingOutput>(`/api/public/booking-quote`, input);
}

export interface SignInWithUsernameInput {
  username: string;
  password: string;
}
export interface SignInWithUsernameOutput {
  accessToken: string;
  refreshToken: string;
}
/** Signs a customer in with their username and password and returns the session. */
export function signInWithUsername(input: SignInWithUsernameInput): Promise<SignInWithUsernameOutput> {
  return api.post<SignInWithUsernameOutput>(`/api/public/sign-in`, input);
}
