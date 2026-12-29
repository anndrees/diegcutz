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
        <h1 className="go-title">Gracias por tanto.</h1>
        <div className="go-copy">
          <p>Aquí empezó todo. En un estudio pequeño, con una silla, una máquina y muchas ganas. Lo que vino después lo pusisteis vosotros.</p>
          <p>Gracias a quien vino una vez y a quien no faltó ningún mes. A quien nos recomendó a un amigo, a quien esperó su turno con paciencia y a quien nos confió su imagen antes de un día importante. Cada corte, cada charla y cada risa en el sillón forman parte de esta historia.</p>
          <p>DIEGCUTZ no se acaba: crece. Desde el <strong>4 de enero</strong> formamos parte de la familia <strong>Grade One 2.0</strong>, en Monóvar, y os llevamos a todos con nosotros. El mismo trato y las mismas manos, en una casa nueva.</p>
          <p>Esta web se queda aquí como recuerdo de todo lo que construimos juntos.</p>
          <p>Gracias de corazón. Nos vemos en el sillón.</p>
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
