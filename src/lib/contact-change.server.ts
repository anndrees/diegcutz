// Changes the phone or email of an account in its sign-in and its profile together. Server only.
import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { type Contact, normalizeContact, signInChangeFor } from "./contact-change";

export class ContactChangeError extends Error {
  constructor(
    message: string,
    readonly status: 400 | 409,
  ) {
    super(message);
  }
}

/** The caller has already proved it is `userId`; nothing here trusts the request for identity. */
export async function changeContact(userId: string, requested: Contact): Promise<Contact> {
  const contact = normalizeContact(requested);
  const taken = contact.method === "phone" ? "Ese teléfono ya está en otra cuenta." : "Ese correo ya está en otra cuenta.";
  const { data: used } = await supabaseAdmin.rpc("contact_taken", { p_contact: contact.value, p_exclude: userId });
  if (used) throw new ContactChangeError(taken, 409);

  const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);
  if (error || !data.user) throw new ContactChangeError("No se pudo comprobar tu cuenta.", 400);
  const change = signInChangeFor(
    { phone: data.user.phone || null, email: data.user.email || null, providers: (data.user.identities ?? []).map((i) => i.provider) },
    contact,
  );
  if ("refused" in change) throw new ContactChangeError(change.refused, 400);

  // The sign-in changes first: if it is refused, the profile keeps matching the sign-in that still works.
  const { error: authError } = await supabaseAdmin.auth.admin.updateUserById(userId, {
    ...(change.phone ? { phone: change.phone, phone_confirm: true } : {}),
    ...(change.email ? { email: change.email, email_confirm: true } : {}),
  });
  if (authError) {
    console.error("[contact] sign-in update refused", authError.message);
    throw new ContactChangeError(taken, 409);
  }
  const { error: profileError } = await supabaseAdmin.from("profiles").update({ contact_method: contact.method, contact_value: contact.value }).eq("id", userId);
  if (profileError) throw profileError;
  return contact;
}
