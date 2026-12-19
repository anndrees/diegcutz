import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiError, apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { requireAdmin } from "@/lib/phone-admin.server";

const Kind = z.enum(["service", "pack", "addon"]);
const Item = z.object({
  id: z.uuid(),
  kind: Kind,
  name: z.string(),
  price: z.number(),
  description: z.string(),
  comingSoon: z.boolean(),
  includedServiceIds: z.array(z.uuid()),
});
const COLUMNS = "id, name, price, service_type, description, coming_soon, included_service_ids";
type ServiceRow = { id: string; name: string; price: number; service_type: string; description: string | null; coming_soon: boolean; included_service_ids: string[] | null };
const fromService = (s: ServiceRow) => ({
  id: s.id,
  kind: s.service_type === "pack" ? ("pack" as const) : ("service" as const),
  name: s.name,
  price: Number(s.price),
  description: s.description ?? "",
  comingSoon: !!s.coming_soon,
  includedServiceIds: s.included_service_ids ?? [],
});
const fromAddon = (a: { id: string; name: string; price: number; coming_soon: boolean }) => ({
  id: a.id,
  kind: "addon" as const,
  name: a.name,
  price: Number(a.price),
  description: "",
  comingSoon: !!a.coming_soon,
  includedServiceIds: [],
});

export const Route = createFileRoute("/api/public/admin/catalog")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listAdminCatalog",
        summary: "For the shop's admins: every service, pack and extra, including the ones not on sale yet.",
        output: z.object({ items: z.array(Item) }),
        handler: async ({ supabase, userId }) => {
          await requireAdmin(userId);
          const [services, addons] = await Promise.all([
            supabase.from("services").select(COLUMNS).order("service_type", { ascending: false }).order("price"),
            supabase.from("optional_addons").select("id, name, price, coming_soon").order("price"),
          ]);
          if (services.error) throw services.error;
          return { items: [...services.data.map(fromService), ...(addons.data ?? []).map(fromAddon)] };
        },
      }),
      apiPost({
        name: "saveAdminCatalogItem",
        summary: "For the shop's admins: creates a service, pack or extra, or changes one when an id is sent.",
        input: z.object({
          id: z.uuid().optional(),
          kind: Kind,
          name: z.string().trim().min(1).max(80),
          price: z.number().min(0).max(1000),
          description: z.string().trim().max(400).default(""),
          comingSoon: z.boolean().default(false),
          includedServiceIds: z.array(z.uuid()).max(20).default([]),
        }),
        output: Item,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          if (input.kind === "addon") {
            const values = { name: input.name, price: input.price, coming_soon: input.comingSoon };
            const query = input.id
              ? supabase.from("optional_addons").update(values).eq("id", input.id)
              : supabase.from("optional_addons").insert(values);
            const { data, error } = await query.select("id, name, price, coming_soon").single();
            if (error) throw error;
            return fromAddon(data);
          }
          if (input.kind === "pack" && input.includedServiceIds.length < 2) throw apiError(400, "Un pack necesita al menos dos servicios.");
          const values = {
            name: input.name,
            price: input.price,
            description: input.description || null,
            coming_soon: input.comingSoon,
            service_type: input.kind,
            included_service_ids: input.kind === "pack" ? input.includedServiceIds : [],
          };
          const query = input.id ? supabase.from("services").update(values).eq("id", input.id) : supabase.from("services").insert(values);
          const { data, error } = await query.select(COLUMNS).single();
          if (error) throw error;
          return fromService(data);
        },
      }),
      apiDelete({
        name: "deleteAdminCatalogItem",
        summary: "For the shop's admins: removes a service, pack or extra. A service that a pack includes cannot be removed.",
        input: z.object({ id: z.uuid(), kind: Kind }),
        output: z.object({ id: z.uuid() }),
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(userId);
          if (input.kind === "addon") {
            const { error } = await supabase.from("optional_addons").delete().eq("id", input.id);
            if (error) throw error;
            return { id: input.id };
          }
          // Checked for every row of the services table, whatever kind the phone sent: a pack is in no other pack.
          {
            const { data: packs } = await supabase.from("services").select("name").eq("service_type", "pack").contains("included_service_ids", [input.id]);
            if (packs?.length) throw apiError(409, `Este servicio está dentro de ${packs.map((p) => p.name).join(", ")}. Quítalo del pack antes de borrarlo.`);
          }
          const { error } = await supabase.from("services").delete().eq("id", input.id);
          if (error) throw error;
          return { id: input.id };
        },
      }),
    ),
  },
});
