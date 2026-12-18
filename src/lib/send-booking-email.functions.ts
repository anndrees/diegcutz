import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const Input = z.object({
  clientName: z.string().min(1).max(200),
  clientContact: z.string().max(200),
  bookingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  bookingTime: z.string().max(20),
  services: z.array(z.string().max(200)).max(30),
  totalPrice: z.number().min(0).max(100000),
  playlistUrl: z.string().url().max(1000).optional(),
  isFreeCut: z.boolean().optional(),
});

const esc = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);

/** Emails the shop about a new booking. Signed-in customers only, so the endpoint is not an open mail relay. */
export const sendBookingEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data }) => {
    const apiKey = process.env["RESEND_API_KEY"];
    if (!apiKey) throw new Error("Email is not configured");
    const { clientName, clientContact, bookingDate, bookingTime, services, totalPrice, playlistUrl } = data;
    const date = new Date(bookingDate).toLocaleDateString("es-ES", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
    const playlist = playlistUrl
      ? `<br><br><strong style="color: #00ffff;">🎵 Playlist:</strong> <a href="${esc(playlistUrl)}" style="color: #ff00ff;">${esc(playlistUrl)}</a>`
      : "";

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        from: "DIEGCUTZ <reservas@updates.diegcutz.es>",
        to: ["diegodiegolopezgarcia279@gmail.com"],
        subject: `🔥 Nueva Reserva - ${clientName}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #00ffff; text-align: center;">🔥 NUEVA RESERVA</h1>
            <div style="background: #1a1a1a; padding: 20px; border-radius: 10px; border: 2px solid #00ffff;">
              <h2 style="color: #fff; margin-top: 0;">Detalles de la Reserva:</h2>
              <p style="color: #fff; font-size: 16px;">
                <strong style="color: #00ffff;">Cliente:</strong> ${esc(clientName)}<br>
                <strong style="color: #00ffff;">Contacto:</strong> ${esc(clientContact)}<br>
                <strong style="color: #00ffff;">Fecha:</strong> ${date}<br>
                <strong style="color: #00ffff;">Hora:</strong> ${esc(bookingTime)}<br>
                <strong style="color: #00ffff;">Servicios:</strong><br>
                ${services.map((s) => `&nbsp;&nbsp;• ${esc(s)}`).join("<br>")}<br>
                <strong style="color: #00ffff;">TOTAL:</strong> <span style="font-size: 20px; color: #ff00ff;">${totalPrice}€</span>
                ${playlist}
              </p>
            </div>
            <p style="color: #666; text-align: center; margin-top: 20px; font-size: 14px;">
              DIEGCUTZ - Carrer Sant Antoni, Monóvar, Alicante
            </p>
          </div>
        `,
      }),
    });
    if (!response.ok) {
      console.error("Resend API error:", response.status, await response.text());
      throw new Error("Failed to send email");
    }
    return { success: true };
  });
