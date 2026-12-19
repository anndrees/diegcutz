import { ApiError } from "@/lib/lovable-api";

/** The backend's own words for a refused request, when it sent any. */
export function apiMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return "";
  const body = error.body as { error?: unknown } | null;
  return body && typeof body === "object" && typeof body.error === "string" ? body.error : "";
}

export const apiStatus = (error: unknown) => (error instanceof ApiError ? error.status : 0);
