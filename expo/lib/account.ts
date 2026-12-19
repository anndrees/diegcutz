// Who is signed in on this phone. The same accounts as the website: sign-in goes through the backend so the
// contact behind a username never reaches the phone; the session itself lives in the Supabase client.
import type { Session } from "@supabase/supabase-js";
import { useSyncExternalStore } from "react";

import { supabase } from "@/integrations/supabase/client";
import { apiStatus } from "@/lib/api-errors";
import { getMe, signInWithUsername, type GetMeOutput } from "@/lib/api.gen";
import { sampleDataOn, sampleMe, subscribeSampleData } from "@/lib/sample-data";

type Snapshot = { ready: boolean; session: Session | null; me: GetMeOutput | null };

let snapshot: Snapshot = { ready: false, session: null, me: null };
const listeners = new Set<() => void>();
let started = false;

function publish(next: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((listener) => listener());
}

async function loadMe(session: Session | null) {
  if (!session) return publish({ me: null });
  try {
    publish({ me: await getMe() });
  } catch (error) {
    // A suspended account is signed out, as on the website.
    if (apiStatus(error) === 403) await supabase.auth.signOut();
  }
}

function start() {
  if (started) return;
  started = true;
  supabase.auth.getSession().then(({ data }) => {
    publish({ ready: true, session: data.session });
    void loadMe(data.session);
  });
  supabase.auth.onAuthStateChange((_event, session) => {
    const changed = session?.user.id !== snapshot.session?.user.id;
    publish({ ready: true, session, ...(changed ? { me: null } : {}) });
    // Supabase forbids awaiting its own calls inside this callback.
    if (changed) setTimeout(() => void loadMe(session), 0);
  });
}

function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAccount() {
  const state = useSyncExternalStore(subscribe, () => snapshot, () => snapshot);
  // Store screenshots show a made-up customer in place of whoever is signed in.
  const sample = useSyncExternalStore(subscribeSampleData, sampleDataOn, sampleDataOn);
  if (sample) return { ready: true, signedIn: true, me: sampleMe };
  return { ready: state.ready, signedIn: !!state.session, me: state.me };
}

/** Reads the signed-in person again, after they change their name, username or password. */
export const refreshMe = () => loadMe(snapshot.session);

export const USERNAME_PATTERN = /^[a-z0-9_.]+$/;
export const cleanUsername = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9_.]/g, "");

/** The website's username rules, in the person's words; null when the name is fine. */
export function usernameProblem(username: string): string | null {
  if (username.length < 3) return "Al menos 3 caracteres";
  if (username.length > 30) return "Como máximo 30 caracteres";
  if (!USERNAME_PATTERN.test(username)) return "Solo minúsculas, números, punto y guion bajo";
  if (username.startsWith(".") || username.endsWith(".")) return "No puede empezar ni terminar con punto";
  if (username.includes("..")) return "No puede tener dos puntos seguidos";
  return null;
}

export async function signInWithCredentials(username: string, password: string): Promise<void> {
  const tokens = await signInWithUsername({ username, password });
  const { error } = await supabase.auth.setSession({ access_token: tokens.accessToken, refresh_token: tokens.refreshToken });
  if (error) throw error;
}

export type Registration = {
  fullName: string;
  username: string;
  contactType: "phone" | "email";
  contact: string;
  password: string;
};

/** Creates the account as the website does. Resolves "confirm-email" when the address must be confirmed first. */
export async function register(input: Registration): Promise<"signed-in" | "confirm-email"> {
  const profile = { full_name: input.fullName.trim(), username: input.username, contact_method: input.contactType };
  if (input.contactType === "email") {
    const email = input.contact.trim();
    const { data, error } = await supabase.auth.signUp({
      email,
      password: input.password,
      options: { data: { ...profile, contact_value: email } },
    });
    if (error) throw error;
    return data.session ? "signed-in" : "confirm-email";
  }
  const raw = input.contact.replace(/[\s().-]+/g, "");
  const phone = raw.startsWith("+") ? raw : `+34${raw}`;
  const { data, error } = await supabase.auth.signUp({
    phone,
    password: input.password,
    options: { data: { ...profile, contact_value: phone } },
  });
  if (error) throw error;
  if (!data.session) await signInWithCredentials(input.username, input.password);
  return "signed-in";
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}

/** Sets a new password. `current` is checked first, except for the temporary password the shop handed over. */
export async function changePassword(next: string, current?: string): Promise<void> {
  if (current !== undefined) {
    if (!snapshot.me) throw new Error("not signed in");
    await signInWithUsername({ username: snapshot.me.username, password: current });
  }
  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) throw error;
}
