import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { shopNow } from "@/lib/booking-rules";
import { beardAllowance, membershipPeriod, renewedPeriod, resumedEnd } from "@/lib/membership-rules";
import { requireAdmin } from "@/lib/phone-admin.server";

const State = z.object({
  plans: z.array(z.object({ id: z.uuid(), name: z.string(), price: z.number() })),
  active: z
    .object({
      planId: z.uuid(),
      planName: z.string(),
      startDate: z.string(),
      endDate: z.string(),
      paused: z.boolean(),
      freeServicesRemaining: z.number(),
      beardsRemaining: z.number(),
    })
    .nullable(),
});

type Db = Parameters<Parameters<typeof apiGet>[0]["handler"]>[0]["supabase"];

async function load(supabase: Db, clientId: string) {
  const [plans, active] = await Promise.all([
    supabase.from("memberships").select("id, name, price, free_services_per_month, includes_beard_count").eq("is_active", true).order("sort_order"),
    supabase
      .from("user_memberships")
      .select("id, membership_id, start_date, end_date, is_paused, paused_at, free_services_remaining, beard_services_remaining")
      .eq("user_id", clientId)
      .eq("status", "active")
      .maybeSingle(),
  ]);
  if (plans.error) throw plans.error;
  return { plans: plans.data, active: active.data };
}

function toState({ plans, active }: Awaited<ReturnType<typeof load>>) {
  return {
    plans: plans.map((p) => ({ id: p.id, name: p.name, price: Number(p.price) })),
    active: active
      ? {
          planId: active.membership_id,
          planName: plans.find((p) => p.id === active.membership_id)?.name ?? "Plan",
          startDate: active.start_date,
          endDate: active.end_date,
          paused: !!active.is_paused,
          freeServicesRemaining: active.free_services_remaining,
          beardsRemaining: active.beard_services_remaining,
        }
      : null,
  };
}

export const Route = createFileRoute("/api/public/admin/client-membership")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getAdminClientMembership",
        summary: "For the shop's admins: the club plans on offer and the one a customer has now.",
        input: z.object({ clientId: z.uuid() }),
        output: State,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          return toState(await load(supabase, input.clientId));
        },
      }),
      apiPost({
        name: "changeAdminClientMembership",
        summary: "For the shop's admins: starts a 30-day club plan for a customer, renews it, pauses or resumes it, or cancels it.",
        input: z.object({ clientId: z.uuid(), action: z.enum(["activate", "renew", "pause", "resume", "cancel"]), planId: z.uuid().optional() }),
        output: State,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          const { plans, active } = await load(supabase, input.clientId);
          const { data: client } = await supabase.from("profiles").select("full_name").eq("id", input.clientId).maybeSingle();
          if (!client) throw apiError(404, "Cliente no encontrado");
          const name = client.full_name;
          const history = (membershipId: string, action: string, details: string) =>
            supabase.from("membership_history").insert({ user_id: input.clientId, membership_id: membershipId, action, details });
          const log = (action_type: string, description: string) =>
            supabase.from("admin_action_logs").insert({ action_type, description, target_user_id: input.clientId, target_user_name: name });
          const notify = async (title: string, body: string, tag: string) => {
            try {
              await supabase.functions.invoke("send-push-notification", {
                body: { userId: input.clientId, notification: { title, body, tag, data: { type: tag, url: "/membership" } }, notificationType: tag.replace(/-/g, "_") },
              });
            } catch (pushError) {
              console.error("[api] changeAdminClientMembership: push failed", pushError);
            }
          };
          const spanish = (key: string) => new Date(`${key}T12:00:00Z`).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

          if (input.action === "activate") {
            const plan = plans.find((p) => p.id === input.planId);
            if (!plan) throw apiError(400, "Elige un plan.");
            if (active?.membership_id === plan.id) throw apiError(409, "El cliente ya tiene ese plan.");
            const previous = plans.find((p) => p.id === active?.membership_id);
            if (active) {
              const { error } = await supabase.from("user_memberships").update({ status: "cancelled" }).eq("id", active.id);
              if (error) throw error;
            }
            const period = membershipPeriod(shopNow().date);
            const { error } = await supabase.from("user_memberships").insert({
              user_id: input.clientId,
              membership_id: plan.id,
              start_date: period.start,
              end_date: period.end,
              status: "active",
              free_services_remaining: plan.free_services_per_month,
              beard_services_remaining: beardAllowance(plan.includes_beard_count),
            });
            if (error) throw error;
            await log(active ? "membership_upgraded" : "membership_activated", active ? `Membresía actualizada a "${plan.name}" para ${name}` : `Membresía "${plan.name}" activada para ${name}`);
            await history(plan.id, active ? "upgraded" : "activated", active ? `De ${previous?.name ?? "?"} a ${plan.name}` : `Plan: ${plan.name} (${Number(plan.price)}€/mes)`);
            await notify(active ? "Membresía actualizada" : "Membresía activada", `Tu membresía ${plan.name} está activa hasta el ${spanish(period.end)}.`, active ? "membership-upgraded" : "membership-activated");
          } else {
            if (!active) throw apiError(409, "El cliente no tiene una membresía activa.");
            const plan = plans.find((p) => p.id === active.membership_id);
            if (input.action === "renew") {
              if (!plan) throw apiError(409, "El plan de esta membresía ya no está a la venta.");
              const period = renewedPeriod(active.end_date);
              const { error } = await supabase
                .from("user_memberships")
                .update({
                  start_date: period.start,
                  end_date: period.end,
                  free_services_remaining: plan.free_services_per_month,
                  beard_services_remaining: beardAllowance(plan.includes_beard_count),
                  renewed_at: new Date().toISOString(),
                  payment_status: "paid",
                })
                .eq("id", active.id);
              if (error) throw error;
              await history(active.membership_id, "renewed", `Renovado hasta ${period.end}`);
              await notify("Membresía renovada", `Tu membresía ${plan.name} ha sido renovada hasta el ${spanish(period.end)}.`, "membership-renewed");
            } else if (input.action === "pause") {
              if (active.is_paused) throw apiError(409, "La membresía ya está en pausa.");
              const { error } = await supabase.from("user_memberships").update({ is_paused: true, paused_at: new Date().toISOString() }).eq("id", active.id);
              if (error) throw error;
              await history(active.membership_id, "paused", `Membresía ${plan?.name ?? ""} pausada`);
            } else if (input.action === "resume") {
              if (!active.is_paused) throw apiError(409, "La membresía no está en pausa.");
              const resumed = resumedEnd(active.end_date, active.paused_at ? new Date(active.paused_at) : null, new Date());
              const { error } = await supabase.from("user_memberships").update({ is_paused: false, paused_at: null, end_date: resumed.end }).eq("id", active.id);
              if (error) throw error;
              await history(active.membership_id, "resumed", `Reanudada (+${resumed.days} días compensados)`);
            } else {
              const { error } = await supabase.from("user_memberships").update({ status: "cancelled" }).eq("id", active.id);
              if (error) throw error;
              await log("membership_cancelled", `Membresía cancelada para ${name}`);
              await history(active.membership_id, "cancelled", `Plan: ${plan?.name ?? ""}`);
              await notify("Membresía cancelada", `Tu membresía ${plan?.name ?? ""} ha sido cancelada. Contacta con nosotros si quieres reactivarla.`, "membership-cancelled");
            }
          }
          return toState(await load(supabase, input.clientId));
        },
      }),
    ),
  },
});
