import { createServerFn } from "@tanstack/react-start";

export const getVapidKey = createServerFn({ method: "GET" }).handler(async () => {
  const publicKey = process.env["VAPID_PUBLIC_KEY"];
  if (!publicKey) throw new Error("VAPID key not configured");
  return { publicKey };
});
