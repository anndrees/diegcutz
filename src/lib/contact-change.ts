// How a customer's new phone or email reaches their sign-in, so the username keeps opening the same account.
export type Contact = { method: "phone" | "email"; value: string };
export type SignInIdentity = { phone: string | null; email: string | null; providers: string[] };
export type SignInChange = { phone?: string; email?: string } | { refused: string };

export const PHONE_MAIL_DOMAIN = "@phone.diegcutz.local";

/** Phones are kept as the shop writes them at sign-up: no spaces, Spain's prefix when none is given. */
export function normalizeContact(contact: Contact): Contact {
  if (contact.method === "email") return { method: "email", value: contact.value.trim().toLowerCase() };
  const raw = contact.value.replace(/\s+/g, "");
  return { method: "phone", value: raw.startsWith("+") ? raw : `+34${raw}` };
}

/**
 * Signing in looks the contact up by username and uses it with the password,
 * so the sign-in must carry the same phone or email as the profile.
 */
export function signInChangeFor(identity: SignInIdentity, contact: Contact): SignInChange {
  const social = identity.providers.some((p) => p !== "email" && p !== "phone");
  if (contact.method === "email") {
    if (social) return { refused: "Tu cuenta entra con Google, así que el correo se cambia en Google. Puedes poner un teléfono." };
    return { email: contact.value };
  }
  const placeholder = identity.email?.endsWith(PHONE_MAIL_DOMAIN) ?? false;
  return { phone: contact.value, ...(placeholder ? { email: `${contact.value.replace("+", "")}${PHONE_MAIL_DOMAIN}` } : {}) };
}
