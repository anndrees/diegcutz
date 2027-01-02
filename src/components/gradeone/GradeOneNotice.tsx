import { useRef, useState, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowRight, Check } from "lucide-react";
import { useLocation } from "@/lib/router-compat";
import { GRADE_ONE_BOOKING_URL, GRADE_ONE_INSTAGRAM_URL } from "@/lib/grade-one-transition";
import { GradeOneLogo } from "./GradeOneLogo";

function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="go-layout">
      <div className="go-layout__logo">
        <a className="go-logo-link" href={GRADE_ONE_INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label="Instagram de Grade One 2.0 (se abre en otra pestaña)">
          <GradeOneLogo />
        </a>
      </div>
      <div className="go-layout__text">
        <p className="go-kicker">DIEGCUTZ <ArrowRight aria-hidden="true" /> GRADE ONE 2.0</p>
        {children}
      </div>
    </div>
  );
}

/** Until 3 January: shown on every visit, closed with one button so customers can keep booking. */
export function GradeOneNotice() {
  const [open, setOpen] = useState(true);
  const understood = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  if (!open || pathname.startsWith("/admin") || pathname === "/tv") return null;
  return (
    <DialogPrimitive.Root open onOpenChange={next => { if (!next) setOpen(false); }}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="go-backdrop" />
        <DialogPrimitive.Content className="go-screen" aria-describedby="go-notice-text" onInteractOutside={event => event.preventDefault()}
          onOpenAutoFocus={event => { event.preventDefault(); understood.current?.focus(); }}>
          <Layout>
            <DialogPrimitive.Title asChild><h2 className="go-title">Gracias por cada corte.</h2></DialogPrimitive.Title>
            <div id="go-notice-text" className="go-copy">
              <p>DIEGCUTZ nació en un estudio pequeño y creció gracias a vosotros: a cada cita, a cada charla en el sillón y a cada persona que confió en nosotros.</p>
              <p>Ahora empieza una etapa nueva. A partir del <strong>4 de enero</strong>, nos unimos a la familia <strong>Grade One 2.0</strong>, en Monóvar. El mismo trato y las mismas manos, en una casa nueva, y os llevamos a todos con nosotros.</p>
              <p>Hasta el <strong>3 de enero</strong> puedes seguir reservando aquí como siempre. Desde el día 4, las citas se piden en Grade One.</p>
              <p>Gracias por acompañarnos hasta aquí. Nos vemos en el sillón.</p>
            </div>
            <p className="go-sign">— El equipo de DIEGCUTZ</p>
            <div className="go-actions">
              <DialogPrimitive.Close asChild>
                <button ref={understood} type="button" className="go-button"><Check aria-hidden="true" /> Entendido</button>
              </DialogPrimitive.Close>
            </div>
          </Layout>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** From 4 January: the whole site is this farewell; only the way to Grade One remains. */
export function GradeOneFarewell() {
  return (
    <main className="go-screen go-screen--page">
      <Layout>
        <h1 className="go-title">Se apaga la luz del estudio. Lo vivido se queda.</h1>
        <div className="go-copy">
          <p className="go-lead">Esto es para ti.</p>
          <p>
            Para ti, que reservaste la primera vez sin conocernos y te fiaste.<br />
            Para ti, que volviste, y volviste, y seguiste volviendo.<br />
            Para ti, que hablaste de nosotros a los tuyos.<br />
            Para ti, que viniste una sola vez: también formas parte de esto.
          </p>
          <p>Hay sitios que son más que un sitio, y este lo fue gracias a ti. DIEGCUTZ empezó siendo un sueño pequeño, con una silla, una máquina y muchas ganas de hacerlo bien. Todo lo demás lo pusiste tú: la confianza, la paciencia, las conversaciones y las ganas de volver.</p>
          <p>Nunca fue solo cortar el pelo. Fue el rato que pasábamos juntos, lo que nos contabas, lo que nos reíamos y esa mirada al espejo al terminar. Cada vez que te levantabas del sillón contento, todo el esfuerzo tenía sentido. Eso es lo que nos llevamos, y no cabe en ninguna web, pero queríamos dejarlo escrito para que no se pierda.</p>
          <p>Hemos crecido contigo. Hemos aprendido contigo. Y en el camino nos hemos encontrado con algo que no esperábamos: una familia.</p>
          <p>No sabemos decir adiós, así que no lo vamos a decir. Desde el <strong>4 de enero</strong> formamos parte de la familia <strong>Grade One 2.0</strong>, en Monóvar, y no damos este paso solos: os llevamos a todos con nosotros. Cambia la puerta. Las manos, el trato y el cariño son los mismos, y te esperamos allí igual que siempre.</p>
          <p>Esta página se queda encendida, tal cual, como recuerdo de todo lo que construimos juntos. Vuelve a ella cuando quieras.</p>
          <p>Gracias por hacernos un hueco en tu vida. Gracias por cada corte, por cada charla y por cada vez que elegiste venir. Gracias, de corazón, por tanto.</p>
          <p><strong>Lo mejor de DIEGCUTZ siempre fuiste tú.</strong></p>
          <p>Nos vemos en el sillón.</p>
        </div>
        <p className="go-sign">— El equipo de DIEGCUTZ</p>
        <div className="go-actions">
          {GRADE_ONE_BOOKING_URL ? (
            <a className="go-button" href={GRADE_ONE_BOOKING_URL} rel="noopener">Reservar en Grade One <ArrowRight aria-hidden="true" /></a>
          ) : (
            <>
              <button type="button" className="go-button" disabled>Reservar en Grade One <ArrowRight aria-hidden="true" /></button>
              <span className="go-soon">Muy pronto</span>
            </>
          )}
        </div>
      </Layout>
    </main>
  );
}
