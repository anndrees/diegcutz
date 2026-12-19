import { Link } from "@/lib/router-compat";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CustomerPage } from "@/components/customer/CustomerPage";

const PrivacyPolicy = () => {
  return (
    <CustomerPage><div className="min-h-screen bg-background">
      <div className="legal-editorial">
        <Link to="/">
          <Button variant="ghost" className="mb-6">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver al inicio
          </Button>
        </Link>

        <p className="customer-kicker">INFORMACIÓN LEGAL / 01</p><h1>Política de<br />Privacidad</h1>

        <div className="prose prose-neutral dark:prose-invert max-w-none space-y-6">
          <section>
            <h2 className="text-xl font-semibold mb-3">1. Información que Recopilamos</h2>
            <p className="text-muted-foreground">
              Recopilamos información que nos proporcionas directamente, incluyendo:
            </p>
            <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
              <li>Nombre completo y nombre de usuario</li>
              <li>Número de teléfono o dirección de correo electrónico</li>
              <li>Información de las citas reservadas</li>
              <li>Historial de servicios utilizados</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">2. Uso de la Información</h2>
            <p className="text-muted-foreground">
              Utilizamos la información recopilada para:
            </p>
            <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
              <li>Gestionar tus reservas y citas</li>
              <li>Comunicarnos contigo sobre tus citas</li>
              <li>Mejorar nuestros servicios</li>
              <li>Administrar tu programa de fidelidad</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">3. Protección de Datos</h2>
            <p className="text-muted-foreground">
              Implementamos medidas de seguridad técnicas y organizativas para proteger tu información personal contra acceso no autorizado, pérdida o alteración.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">4. Compartir Información</h2>
            <p className="text-muted-foreground">
              No vendemos ni compartimos tu información personal con terceros, excepto cuando sea necesario para proporcionar nuestros servicios o cuando la ley lo requiera.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">5. Tus Derechos</h2>
            <p className="text-muted-foreground">
              Tienes derecho a:
            </p>
            <ul className="list-disc pl-6 text-muted-foreground space-y-2 mt-2">
              <li>Acceder a tu información personal</li>
              <li>Rectificar datos incorrectos</li>
              <li>Solicitar la eliminación de tus datos</li>
              <li>Oponerte al procesamiento de tus datos</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">6. Aplicación móvil</h2>
            <p className="text-muted-foreground">
              La app de DIEGCUTZ para iPhone y Android usa la misma cuenta y los mismos datos que esta web, incluidos los mensajes que escribes a la barbería. Pide permiso para enviarte avisos solo si activas los recordatorios de cita, que se programan en tu propio teléfono. La cámara se usa únicamente en las cuentas del equipo de la barbería, para escanear tarjetas de fidelización. La app no accede a tu ubicación, tus contactos ni tus fotos, y no incluye publicidad ni rastreo.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">7. Eliminar tu cuenta</h2>
            <p className="text-muted-foreground">
              Puedes eliminar tu cuenta y todos sus datos (citas, puntos de fidelización, valoraciones y mensajes) desde la app, en Perfil → Eliminar cuenta. También puedes pedirlo por WhatsApp al <a className="underline" href="https://wa.me/34641637576">641 63 75 76</a> o directamente en la barbería, y lo haremos por ti.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-3">8. Contacto</h2>
            <p className="text-muted-foreground">
              Si tienes preguntas sobre esta política de privacidad, puedes contactarnos directamente en la barbería.
            </p>
          </section>

          <p className="text-sm text-muted-foreground mt-8">
            Última actualización: Diciembre 2026
          </p>
        </div>
      </div>
    </div></CustomerPage>
  );
};

export default PrivacyPolicy;
