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

export interface AdminCancelBookingInput {
  id: string;
}
export interface AdminCancelBookingOutput {
  cancelled: true | "__unknown__";
}
/** For the shop's admins: cancels any appointment and frees its slot. */
export function adminCancelBooking(input: AdminCancelBookingInput): Promise<AdminCancelBookingOutput> {
  const { id, ...rest } = input;
  return api.delete<AdminCancelBookingOutput>(`/api/public/admin/bookings/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"cancelled":{"enum":[true]}}}) as AdminCancelBookingOutput);
}

export interface AdminRescheduleBookingInput {
  id: string;
  date: string;
  time: string;
}
export interface AdminRescheduleBookingOutput {
  date: string;
  time: string;
}
/** For the shop's admins: moves any appointment to another day and hour, with no notice period. */
export function adminRescheduleBooking(input: AdminRescheduleBookingInput): Promise<AdminRescheduleBookingOutput> {
  const { id, ...rest } = input;
  return api.patch<AdminRescheduleBookingOutput>(`/api/public/admin/bookings/${encodeURIComponent(String(id))}`, rest);
}

export interface AdminScanLoyaltyInput {
  token: string;
}
export interface AdminScanLoyaltyOutput {
  fullName: string;
  username: string;
  totalVisits: number;
}
/** For the shop's admins: adds a stamp to the customer whose loyalty card was scanned. */
export function adminScanLoyalty(input: AdminScanLoyaltyInput): Promise<AdminScanLoyaltyOutput> {
  return api.post<AdminScanLoyaltyOutput>(`/api/public/admin/loyalty-scan`, input);
}

export interface CancelBookingInput {
  id: string;
}
export interface CancelBookingOutput {
  cancelled: true | "__unknown__";
}
/** Cancels the signed-in customer's appointment, with 48 hours' notice; the slot is free again. */
export function cancelBooking(input: CancelBookingInput): Promise<CancelBookingOutput> {
  const { id, ...rest } = input;
  return api.delete<CancelBookingOutput>(`/api/public/bookings/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"cancelled":{"enum":[true]}}}) as CancelBookingOutput);
}

export interface ChangeAdminClientMembershipInput {
  clientId: string;
  action: "activate" | "renew" | "pause" | "resume" | "cancel";
  planId?: string;
}
export interface ChangeAdminClientMembershipOutput {
  plans: {
    id: string;
    name: string;
    price: number;
  }[];
  active: {
    planId: string;
    planName: string;
    startDate: string;
    endDate: string;
    paused: boolean;
    freeServicesRemaining: number;
    beardsRemaining: number;
  } | null;
}
/** For the shop's admins: starts a 30-day club plan for a customer, renews it, pauses or resumes it, or cancels it. */
export function changeAdminClientMembership(input: ChangeAdminClientMembershipInput): Promise<ChangeAdminClientMembershipOutput> {
  return api.post<ChangeAdminClientMembershipOutput>(`/api/public/admin/client-membership`, input);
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
  freeCut?: boolean;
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

export interface DeleteAdminCatalogItemInput {
  id: string;
  kind: "service" | "pack" | "addon";
}
export interface DeleteAdminCatalogItemOutput {
  id: string;
}
/** For the shop's admins: removes a service, pack or extra. A service that a pack includes cannot be removed. */
export function deleteAdminCatalogItem(input: DeleteAdminCatalogItemInput): Promise<DeleteAdminCatalogItemOutput> {
  return api.delete<DeleteAdminCatalogItemOutput>(`/api/public/admin/catalog` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface DeleteAdminCouponInput {
  id: string;
}
export interface DeleteAdminCouponOutput {
  id: string;
}
/** For the shop's admins: removes a discount code. */
export function deleteAdminCoupon(input: DeleteAdminCouponInput): Promise<DeleteAdminCouponOutput> {
  return api.delete<DeleteAdminCouponOutput>(`/api/public/admin/coupons` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface DeleteAdminGiveawayInput {
  id: string;
}
export interface DeleteAdminGiveawayOutput {
  id: string;
}
/** For the shop's admins: removes a giveaway and its entries. */
export function deleteAdminGiveaway(input: DeleteAdminGiveawayInput): Promise<DeleteAdminGiveawayOutput> {
  return api.delete<DeleteAdminGiveawayOutput>(`/api/public/admin/giveaways` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface DeleteAdminHomeItemInput {
  id: string;
  kind: "story" | "line";
}
export interface DeleteAdminHomeItemOutput {
  id: string;
}
/** For the shop's admins: removes a story or a line of the moving band from the home screen. */
export function deleteAdminHomeItem(input: DeleteAdminHomeItemInput): Promise<DeleteAdminHomeItemOutput> {
  return api.delete<DeleteAdminHomeItemOutput>(`/api/public/admin/stories` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface DeleteAdminSpecialDayInput {
  id: string;
}
export interface DeleteAdminSpecialDayOutput {
  id: string;
}
/** For the shop's admins: removes a dated exception, so that date follows the weekly hours again. */
export function deleteAdminSpecialDay(input: DeleteAdminSpecialDayInput): Promise<DeleteAdminSpecialDayOutput> {
  return api.delete<DeleteAdminSpecialDayOutput>(`/api/public/admin/hours` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface DeleteMyAccountOutput {
  deleted: true | "__unknown__";
}
/** Deletes the signed-in customer's account with its bookings, ratings and loyalty. */
export function deleteMyAccount(): Promise<DeleteMyAccountOutput> {
  return api.delete<DeleteMyAccountOutput>(`/api/public/account`).then((data) => _knownEnums(data, {"props":{"deleted":{"enum":[true]}}}) as DeleteMyAccountOutput);
}

export interface DrawAdminGiveawayWinnerInput {
  id: string;
}
export interface DrawAdminGiveawayWinnerOutput {
  id: string;
  title: string;
  prize: string;
  description: string;
  requirements: string;
  endDate: string;
  finished: boolean;
  winnerName: string | null;
  winnerUsername: string | null;
  instagramUrl: string | null;
  participants: number;
}
/** For the shop's admins: picks a winner at random among the people who joined and closes the giveaway. */
export function drawAdminGiveawayWinner(input: DrawAdminGiveawayWinnerInput): Promise<DrawAdminGiveawayWinnerOutput> {
  return api.put<DrawAdminGiveawayWinnerOutput>(`/api/public/admin/giveaways`, input);
}

export interface FinishPasswordChangeOutput {
  done: true | "__unknown__";
}
/** Marks the temporary password the shop gave as replaced, after the customer set their own. */
export function finishPasswordChange(): Promise<FinishPasswordChangeOutput> {
  return api.post<FinishPasswordChangeOutput>(`/api/public/profile`).then((data) => _knownEnums(data, {"props":{"done":{"enum":[true]}}}) as FinishPasswordChangeOutput);
}

export interface GetAdminChatInput {
  id: string;
}
export interface GetAdminChatOutput {
  fullName: string;
  username: string;
  messages: {
    id: string;
    text: string;
    from: "customer" | "shop" | "__unknown__";
    sentAt: string;
  }[];
}
/** For the shop's admins: one customer conversation, oldest message first; reading it marks it read. */
export function getAdminChat(input: GetAdminChatInput): Promise<GetAdminChatOutput> {
  const { id, ...rest } = input;
  return api.get<GetAdminChatOutput>(`/api/public/admin/chats/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"messages":{"items":{"props":{"from":{"enum":["customer","shop"]}}}}}}) as GetAdminChatOutput);
}

export interface GetAdminClientInput {
  id: string;
}
export interface GetAdminClientOutput {
  id: string;
  fullName: string;
  username: string;
  contactMethod: string;
  contact: string;
  memberSince: string | null;
  banned: boolean;
  stamps: number;
  totalVisits: number;
  freeCuts: number;
  membershipName: string | null;
  upcoming: {
    id: string;
    date: string;
    time: string;
    services: string[];
    total: number;
  }[];
  past: {
    id: string;
    date: string;
    time: string;
    services: string[];
    total: number;
  }[];
}
/** For the shop's admins: one customer's details, loyalty, membership and appointments. */
export function getAdminClient(input: GetAdminClientInput): Promise<GetAdminClientOutput> {
  const { id, ...rest } = input;
  return api.get<GetAdminClientOutput>(`/api/public/admin/clients/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface GetAdminClientMembershipInput {
  clientId: string;
}
export interface GetAdminClientMembershipOutput {
  plans: {
    id: string;
    name: string;
    price: number;
  }[];
  active: {
    planId: string;
    planName: string;
    startDate: string;
    endDate: string;
    paused: boolean;
    freeServicesRemaining: number;
    beardsRemaining: number;
  } | null;
}
/** For the shop's admins: the club plans on offer and the one a customer has now. */
export function getAdminClientMembership(input: GetAdminClientMembershipInput): Promise<GetAdminClientMembershipOutput> {
  return api.get<GetAdminClientMembershipOutput>(`/api/public/admin/client-membership` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetAdminDayInput {
  date?: string;
}
export interface GetAdminDayOutput {
  date: string;
  today: string;
  closure: {
    active: boolean;
    reason: string;
  };
  unreadChats: number;
  count: number;
  revenue: number;
  bookings: {
    id: string;
    time: string;
    clientName: string;
    clientContact: string;
    userId: string | null;
    services: string[];
    total: number;
    cancelled: boolean;
    playlistUrl: string | null;
  }[];
}
/** For the shop's admins: one day's appointments with who booked them, and the day's figures. */
export function getAdminDay(input: GetAdminDayInput = {}): Promise<GetAdminDayOutput> {
  return api.get<GetAdminDayOutput>(`/api/public/admin/day` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface GetAdminHoursOutput {
  week: {
    day: number;
    closed: boolean;
    /**
     * @maxItems 4
     */
    ranges: {
      start: string;
      end: string;
    }[];
  }[];
  special: {
    id: string;
    date: string;
    closed: boolean;
    /**
     * @maxItems 4
     */
    ranges: {
      start: string;
      end: string;
    }[];
    note: string;
  }[];
}
/** For the shop's admins: the weekly opening hours and the dated exceptions still to come. */
export function getAdminHours(): Promise<GetAdminHoursOutput> {
  return api.get<GetAdminHoursOutput>(`/api/public/admin/hours`);
}

export interface GetAdminStatsInput {
  month?: string;
}
export interface GetAdminStatsOutput {
  month: string;
  current: {
    bookings: number;
    cancelled: number;
    revenue: number;
    averageTicket: number;
  };
  previous: {
    bookings: number;
    cancelled: number;
    revenue: number;
    averageTicket: number;
  };
  topServices: {
    name: string;
    count: number;
  }[];
  byWeekday: number[];
  newClients: number;
  totalClients: number;
  activeMembers: number;
  averageRating: number | null;
}
/** For the shop's admins: one month's appointments and income against the month before, with the busiest services and weekdays. */
export function getAdminStats(input: GetAdminStatsInput = {}): Promise<GetAdminStatsOutput> {
  return api.get<GetAdminStatsOutput>(`/api/public/admin/stats` + "?input=" + encodeURIComponent(JSON.stringify(input)));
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

export interface GetChatInput {
  peek?: boolean;
}
export interface GetChatOutput {
  messages: {
    id: string;
    text: string;
    from: "customer" | "shop" | "__unknown__";
    sentAt: string;
  }[];
  unread: number;
}
/** The signed-in customer's conversation with the shop, oldest message first; reading it marks it read. */
export function getChat(input: GetChatInput = {}): Promise<GetChatOutput> {
  return api.get<GetChatOutput>(`/api/public/chat` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"messages":{"items":{"props":{"from":{"enum":["customer","shop"]}}}}}}) as GetChatOutput);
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

export interface GetLoyaltyOutput {
  enabled: boolean;
  stamps: number;
  totalVisits: number;
  freeCuts: number;
  qrToken: string | null;
  freeCutServices: string[];
}
/** The signed-in customer's loyalty card: stamps, free cuts and the code the shop scans. */
export function getLoyalty(): Promise<GetLoyaltyOutput> {
  return api.get<GetLoyaltyOutput>(`/api/public/loyalty`);
}

export interface GetMeOutput {
  fullName: string;
  username: string;
  restrictedUntil: string | null;
  membership: {
    name: string;
    extrasDiscountPercent: number;
  } | null;
  mustChangePassword?: boolean;
  isAdmin?: boolean;
}
/** The signed-in customer: name, booking restriction and membership discount. */
export function getMe(): Promise<GetMeOutput> {
  return api.get<GetMeOutput>(`/api/public/me`);
}

export interface GetProfileOutput {
  fullName: string;
  username: string;
  contactMethod: string;
  contactValue: string;
  avatarUrl?: string | null;
  membership?: {
    name: string;
    endDate: string;
    paused: boolean;
    freeServicesRemaining: number;
    beardsRemaining: number;
    benefits: string[];
    surveyDue: boolean;
  } | null;
  achievements: {
    id: string;
    name: string;
    description: string;
    icon: string;
    awardedAt: string | null;
  }[];
}
/** The signed-in customer's own details and every achievement, earned or not. */
export function getProfile(): Promise<GetProfileOutput> {
  return api.get<GetProfileOutput>(`/api/public/profile`);
}

export interface GetStyleAdviceInput {
  description: string;
  preferences?: string;
}
export interface GetStyleAdviceOutput {
  message: string;
  serviceIds: string[];
  slot: {
    date: string;
    time: string;
    label: string;
  } | null;
}
/** The style advisor: suggests services, and a free slot when asked, for what the signed-in customer describes. */
export function getStyleAdvice(input: GetStyleAdviceInput): Promise<GetStyleAdviceOutput> {
  return api.post<GetStyleAdviceOutput>(`/api/public/style-advice`, input);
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

export interface ListAdminBroadcastsOutput {
  sent: {
    id: string;
    title: string;
    body: string;
    toEveryone: boolean;
    recipient: string | null;
    delivered: number;
    createdAt: string;
  }[];
}
/** For the shop's admins: the last notices sent to customers, to one or to everyone. */
export function listAdminBroadcasts(): Promise<ListAdminBroadcastsOutput> {
  return api.get<ListAdminBroadcastsOutput>(`/api/public/admin/broadcast`);
}

export interface ListAdminCatalogOutput {
  items: {
    id: string;
    kind: "service" | "pack" | "addon" | "__unknown__";
    name: string;
    price: number;
    description: string;
    comingSoon: boolean;
    includedServiceIds: string[];
  }[];
}
/** For the shop's admins: every service, pack and extra, including the ones not on sale yet. */
export function listAdminCatalog(): Promise<ListAdminCatalogOutput> {
  return api.get<ListAdminCatalogOutput>(`/api/public/admin/catalog`).then((data) => _knownEnums(data, {"props":{"items":{"items":{"props":{"kind":{"enum":["service","pack","addon"]}}}}}}) as ListAdminCatalogOutput);
}

export interface ListAdminChatsOutput {
  chats: {
    id: string;
    fullName: string;
    username: string;
    lastMessage: string;
    lastAt: string;
    unread: boolean;
    archived: boolean;
  }[];
}
/** For the shop's admins: customer conversations, the latest first. */
export function listAdminChats(): Promise<ListAdminChatsOutput> {
  return api.get<ListAdminChatsOutput>(`/api/public/admin/chats`);
}

export interface ListAdminClientsInput {
  search?: string;
}
export interface ListAdminClientsOutput {
  total: number;
  clients: {
    id: string;
    fullName: string;
    username: string;
    contact: string;
    banned: boolean;
    restricted: boolean;
  }[];
}
/** For the shop's admins: customers by name or username, newest first. */
export function listAdminClients(input: ListAdminClientsInput = {}): Promise<ListAdminClientsOutput> {
  return api.get<ListAdminClientsOutput>(`/api/public/admin/clients` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface ListAdminCouponsOutput {
  coupons: {
    id: string;
    code: string;
    description: string;
    discountType: "percentage" | "fixed" | "__unknown__";
    discountValue: number;
    minPurchase: number;
    maxUses: number | null;
    uses: number;
    endDate: string | null;
    active: boolean;
  }[];
}
/** For the shop's admins: every discount code with how many times it has been used. */
export function listAdminCoupons(): Promise<ListAdminCouponsOutput> {
  return api.get<ListAdminCouponsOutput>(`/api/public/admin/coupons`).then((data) => _knownEnums(data, {"props":{"coupons":{"items":{"props":{"discountType":{"enum":["percentage","fixed"]}}}}}}) as ListAdminCouponsOutput);
}

export interface ListAdminGiveawaysOutput {
  giveaways: {
    id: string;
    title: string;
    prize: string;
    description: string;
    requirements: string;
    endDate: string;
    finished: boolean;
    winnerName: string | null;
    winnerUsername: string | null;
    instagramUrl: string | null;
    participants: number;
  }[];
}
/** For the shop's admins: every giveaway with how many people joined and who won. */
export function listAdminGiveaways(): Promise<ListAdminGiveawaysOutput> {
  return api.get<ListAdminGiveawaysOutput>(`/api/public/admin/giveaways`);
}

export interface ListAdminPlansOutput {
  plans: {
    id: string;
    name: string;
    price: number;
    active: boolean;
    comingSoon: boolean;
    members: number;
  }[];
}
/** For the shop's admins: every club plan, on sale or not, with how many members it has now. */
export function listAdminPlans(): Promise<ListAdminPlansOutput> {
  return api.get<ListAdminPlansOutput>(`/api/public/admin/plans`);
}

export interface ListAdminStoriesOutput {
  stories: {
    id: string;
    url: string;
    video: boolean;
    createdAt: string;
    expiresAt: string | null;
    linkLabel: string | null;
  }[];
  lines: {
    id: string;
    text: string;
    active: boolean;
  }[];
}
/** For the shop's admins: the stories on the home screen and the lines of its moving band. */
export function listAdminStories(): Promise<ListAdminStoriesOutput> {
  return api.get<ListAdminStoriesOutput>(`/api/public/admin/stories`);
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
    freeServicesPerMonth?: number;
    beardsIncluded?: number;
    productDiscountPercent?: number;
    freeProducts?: {
      count: number;
      everyMonths: number;
    };
    imageConsulting?: boolean;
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
    canChange: boolean;
    serviceIds: string[];
    rating: number | null;
    ratingComment: string | null;
  }[];
  past: {
    id: string;
    date: string;
    time: string;
    services: string[];
    total: number;
    canChange: boolean;
    serviceIds: string[];
    rating: number | null;
    ratingComment: string | null;
  }[];
}
/** The signed-in customer's appointments: the ones to come, soonest first, and the past ones, newest first. */
export function listMyBookings(): Promise<ListMyBookingsOutput> {
  return api.get<ListMyBookingsOutput>(`/api/public/bookings`);
}

export interface ListNotificationsOutput {
  items: {
    id: string;
    kind: string;
    title: string;
    body: string;
    createdAt: string;
  }[];
  preferences: {
    bookingReminders: boolean;
    bookingConfirmations: boolean;
    chatMessages: boolean;
    giveaways: boolean;
    promotions: boolean;
  };
}
/** The signed-in customer's own notices from the shop, newest first, and which kinds they want. */
export function listNotifications(): Promise<ListNotificationsOutput> {
  return api.get<ListNotificationsOutput>(`/api/public/notifications`);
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
  freeCut?: boolean;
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

export interface RateBookingInput {
  bookingId: string;
  rating: number;
  comment?: string;
}
export interface RateBookingOutput {
  rating: number;
}
/** Rates one of the signed-in customer's past appointments, once. */
export function rateBooking(input: RateBookingInput): Promise<RateBookingOutput> {
  return api.post<RateBookingOutput>(`/api/public/ratings`, input);
}

export interface ReplyAdminChatInput {
  id: string;
  message: string;
}
export interface ReplyAdminChatOutput {
  id: string;
  text: string;
  from: "customer" | "shop" | "__unknown__";
  sentAt: string;
}
/** For the shop's admins: answers a customer in their conversation and tells them. */
export function replyAdminChat(input: ReplyAdminChatInput): Promise<ReplyAdminChatOutput> {
  const { id, ...rest } = input;
  return api.post<ReplyAdminChatOutput>(`/api/public/admin/chats/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"from":{"enum":["customer","shop"]}}}) as ReplyAdminChatOutput);
}

export interface ReportReviewInput {
  reviewId: string;
}
export interface ReportReviewOutput {
  reported: true | "__unknown__";
}
/** Reports a customer review to the shop: it reaches the shop's inbox as a message from the signed-in person. */
export function reportReview(input: ReportReviewInput): Promise<ReportReviewOutput> {
  return api.post<ReportReviewOutput>(`/api/public/review-reports`, input).then((data) => _knownEnums(data, {"props":{"reported":{"enum":[true]}}}) as ReportReviewOutput);
}

export interface RequestPasswordResetInput {
  identifier: string;
}
export interface RequestPasswordResetOutput {
  requested: true | "__unknown__";
}
/** Asks the shop for a new password for a username or phone. The answer never says whether the account exists. */
export function requestPasswordReset(input: RequestPasswordResetInput): Promise<RequestPasswordResetOutput> {
  return api.post<RequestPasswordResetOutput>(`/api/public/password-reset`, input).then((data) => _knownEnums(data, {"props":{"requested":{"enum":[true]}}}) as RequestPasswordResetOutput);
}

export interface RescheduleBookingInput {
  id: string;
  date: string;
  time: string;
}
export interface RescheduleBookingOutput {
  id: string;
  date: string;
  time: string;
  services: string[];
  total: number;
}
/** Moves the signed-in customer's appointment to another free slot, with 48 hours' notice. */
export function rescheduleBooking(input: RescheduleBookingInput): Promise<RescheduleBookingOutput> {
  const { id, ...rest } = input;
  return api.patch<RescheduleBookingOutput>(`/api/public/bookings/${encodeURIComponent(String(id))}`, rest);
}

export interface SaveAdminBandLineInput {
  id?: string;
  text: string;
  active?: boolean;
}
export interface SaveAdminBandLineOutput {
  id: string;
  text: string;
  active: boolean;
}
/** For the shop's admins: adds a line to the home screen's moving band, or changes one when an id is sent. */
export function saveAdminBandLine(input: SaveAdminBandLineInput): Promise<SaveAdminBandLineOutput> {
  return api.post<SaveAdminBandLineOutput>(`/api/public/admin/stories`, input);
}

export interface SaveAdminCatalogItemInput {
  id?: string;
  kind: "service" | "pack" | "addon";
  name: string;
  price: number;
  description?: string;
  comingSoon?: boolean;
  /**
   * @maxItems 20
   */
  includedServiceIds?: string[];
}
export interface SaveAdminCatalogItemOutput {
  id: string;
  kind: "service" | "pack" | "addon" | "__unknown__";
  name: string;
  price: number;
  description: string;
  comingSoon: boolean;
  includedServiceIds: string[];
}
/** For the shop's admins: creates a service, pack or extra, or changes one when an id is sent. */
export function saveAdminCatalogItem(input: SaveAdminCatalogItemInput): Promise<SaveAdminCatalogItemOutput> {
  return api.post<SaveAdminCatalogItemOutput>(`/api/public/admin/catalog`, input).then((data) => _knownEnums(data, {"props":{"kind":{"enum":["service","pack","addon"]}}}) as SaveAdminCatalogItemOutput);
}

export interface SaveAdminCouponInput {
  id?: string;
  code: string;
  description?: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  minPurchase?: number;
  maxUses?: number | null;
  endDate?: string | null;
  active?: boolean;
}
export interface SaveAdminCouponOutput {
  id: string;
  code: string;
  description: string;
  discountType: "percentage" | "fixed" | "__unknown__";
  discountValue: number;
  minPurchase: number;
  maxUses: number | null;
  uses: number;
  endDate: string | null;
  active: boolean;
}
/** For the shop's admins: creates a discount code, or changes one when an id is sent. */
export function saveAdminCoupon(input: SaveAdminCouponInput): Promise<SaveAdminCouponOutput> {
  return api.post<SaveAdminCouponOutput>(`/api/public/admin/coupons`, input).then((data) => _knownEnums(data, {"props":{"discountType":{"enum":["percentage","fixed"]}}}) as SaveAdminCouponOutput);
}

export interface SaveAdminGiveawayInput {
  id?: string;
  title: string;
  prize: string;
  description?: string;
  requirements?: string;
  endDate: string;
  instagramUrl?: string | null;
}
export interface SaveAdminGiveawayOutput {
  id: string;
  title: string;
  prize: string;
  description: string;
  requirements: string;
  endDate: string;
  finished: boolean;
  winnerName: string | null;
  winnerUsername: string | null;
  instagramUrl: string | null;
  participants: number;
}
/** For the shop's admins: opens a giveaway and tells every customer, or changes one when an id is sent. */
export function saveAdminGiveaway(input: SaveAdminGiveawayInput): Promise<SaveAdminGiveawayOutput> {
  return api.post<SaveAdminGiveawayOutput>(`/api/public/admin/giveaways`, input);
}

export interface SaveAdminPlanInput {
  id: string;
  name: string;
  price: number;
  active: boolean;
  comingSoon: boolean;
}
export interface SaveAdminPlanOutput {
  id: string;
  name: string;
  price: number;
  active: boolean;
  comingSoon: boolean;
}
/** For the shop's admins: changes a club plan's name or monthly price, or whether it is on sale. */
export function saveAdminPlan(input: SaveAdminPlanInput): Promise<SaveAdminPlanOutput> {
  return api.post<SaveAdminPlanOutput>(`/api/public/admin/plans`, input);
}

export interface SaveAdminSpecialDayInput {
  date: string;
  closed: boolean;
  /**
   * @maxItems 4
   */
  ranges: {
    start: string;
    end: string;
  }[];
  note?: string;
}
export interface SaveAdminSpecialDayOutput {
  id: string;
  date: string;
  closed: boolean;
  /**
   * @maxItems 4
   */
  ranges: {
    start: string;
    end: string;
  }[];
  note: string;
}
/** For the shop's admins: gives one date its own hours or closes it, replacing what that date had. */
export function saveAdminSpecialDay(input: SaveAdminSpecialDayInput): Promise<SaveAdminSpecialDayOutput> {
  return api.post<SaveAdminSpecialDayOutput>(`/api/public/admin/hours`, input);
}

export interface SendAdminBroadcastInput {
  title: string;
  body: string;
}
export interface SendAdminBroadcastOutput {
  delivered: number;
}
/** For the shop's admins: sends a notice to every customer; it reaches browsers with notifications on and every customer's inbox in the app. */
export function sendAdminBroadcast(input: SendAdminBroadcastInput): Promise<SendAdminBroadcastOutput> {
  return api.post<SendAdminBroadcastOutput>(`/api/public/admin/broadcast`, input);
}

export interface SendChatMessageInput {
  message: string;
}
export interface SendChatMessageOutput {
  id: string;
  text: string;
  from: "customer" | "shop" | "__unknown__";
  sentAt: string;
}
/** Sends the shop a message from the signed-in customer. */
export function sendChatMessage(input: SendChatMessageInput): Promise<SendChatMessageOutput> {
  return api.post<SendChatMessageOutput>(`/api/public/chat`, input).then((data) => _knownEnums(data, {"props":{"from":{"enum":["customer","shop"]}}}) as SendChatMessageOutput);
}

export interface SetAdminClosureInput {
  active: boolean;
  reason?: string;
}
export interface SetAdminClosureOutput {
  active: boolean;
  reason: string;
}
/** For the shop's admins: opens or closes booking for everyone, with the reason customers read. */
export function setAdminClosure(input: SetAdminClosureInput): Promise<SetAdminClosureOutput> {
  return api.put<SetAdminClosureOutput>(`/api/public/admin/closure`, input);
}

export interface SetAdminWeekdayInput {
  day: number;
  closed: boolean;
  /**
   * @maxItems 4
   */
  ranges: {
    start: string;
    end: string;
  }[];
}
export interface SetAdminWeekdayOutput {
  day: number;
  closed: boolean;
  /**
   * @maxItems 4
   */
  ranges: {
    start: string;
    end: string;
  }[];
}
/** For the shop's admins: sets one weekday's opening hours, or closes it. */
export function setAdminWeekday(input: SetAdminWeekdayInput): Promise<SetAdminWeekdayOutput> {
  return api.put<SetAdminWeekdayOutput>(`/api/public/admin/hours`, input);
}

export interface SetAvatarInput {
  mime: "image/jpeg" | "image/png" | "image/webp";
  imageBase64: string;
}
export interface SetAvatarOutput {
  avatarUrl: string;
}
/** Replaces the signed-in customer's profile photo with the picture sent. */
export function setAvatar(input: SetAvatarInput): Promise<SetAvatarOutput> {
  return api.post<SetAvatarOutput>(`/api/public/avatar`, input);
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

export interface SubmitMembershipSurveyInput {
  rating: number;
  comment?: string;
}
export interface SubmitMembershipSurveyOutput {
  done: true | "__unknown__";
}
/** A club member's rating of their plan, with an optional comment. */
export function submitMembershipSurvey(input: SubmitMembershipSurveyInput): Promise<SubmitMembershipSurveyOutput> {
  return api.post<SubmitMembershipSurveyOutput>(`/api/public/membership-survey`, input).then((data) => _knownEnums(data, {"props":{"done":{"enum":[true]}}}) as SubmitMembershipSurveyOutput);
}

export interface UpdateNotificationPreferencesInput {
  bookingReminders?: boolean;
  bookingConfirmations?: boolean;
  chatMessages?: boolean;
  giveaways?: boolean;
  promotions?: boolean;
}
export interface UpdateNotificationPreferencesOutput {
  bookingReminders: boolean;
  bookingConfirmations: boolean;
  chatMessages: boolean;
  giveaways: boolean;
  promotions: boolean;
}
/** Turns kinds of notices from the shop on or off for the signed-in customer. */
export function updateNotificationPreferences(input: UpdateNotificationPreferencesInput = {}): Promise<UpdateNotificationPreferencesOutput> {
  return api.patch<UpdateNotificationPreferencesOutput>(`/api/public/notifications`, input);
}

export interface UpdateProfileInput {
  fullName?: string;
  username?: string;
  contact?:
    | {
        method: "phone";
        value: string;
      }
    | {
        method: "email";
        value: string;
      };
}
export interface UpdateProfileOutput {
  fullName: string;
  username: string;
  contactMethod?: string;
  contactValue?: string;
}
/** Changes the signed-in customer's name, username or the phone or email the shop reaches them on. */
export function updateProfile(input: UpdateProfileInput = {}): Promise<UpdateProfileOutput> {
  return api.patch<UpdateProfileOutput>(`/api/public/profile`, input);
}
