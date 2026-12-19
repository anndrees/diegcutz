import { View } from "react-native";

import { Panel, Sub } from "@/components/dc/Sub";
import { Tx } from "@/components/dc/Tx";
import { useThemeColors } from "@/lib/theme";

const sections: { title: string; text: string; items?: string[] }[] = [
  {
    title: "1. Información que recopilamos",
    text: "Recopilamos la información que nos proporcionas directamente al usar la app o la web:",
    items: ["Nombre completo y nombre de usuario", "Número de teléfono o dirección de correo electrónico", "Información de las citas reservadas", "Historial de servicios, valoraciones y sellos de fidelización", "Los mensajes que escribes a la barbería"],
  },
  {
    title: "2. Uso de la información",
    text: "Utilizamos la información recopilada para:",
    items: ["Gestionar tus reservas y citas", "Comunicarnos contigo sobre tus citas", "Mejorar nuestros servicios", "Administrar tu programa de fidelidad y tu membresía"],
  },
  {
    title: "3. Permisos del teléfono",
    text: "La app pide permiso para enviarte avisos solo si activas los recordatorios de cita; esos recordatorios se programan en tu propio teléfono. La cámara se usa únicamente en las cuentas del equipo de la barbería, para escanear tarjetas de fidelización. La app no accede a tu ubicación, tus contactos ni tus fotos.",
  },
  {
    title: "4. Protección de datos",
    text: "Implementamos medidas de seguridad técnicas y organizativas para proteger tu información personal contra acceso no autorizado, pérdida o alteración.",
  },
  {
    title: "5. Compartir información",
    text: "No vendemos ni compartimos tu información personal con terceros, excepto cuando sea necesario para proporcionar nuestros servicios o cuando la ley lo requiera. La app no incluye publicidad ni rastreo.",
  },
  {
    title: "6. Tus derechos",
    text: "Tienes derecho a:",
    items: ["Acceder a tu información personal", "Rectificar datos incorrectos", "Eliminar tu cuenta y tus datos desde Perfil → Eliminar cuenta", "Oponerte al procesamiento de tus datos"],
  },
  {
    title: "7. Contacto",
    text: "Si tienes preguntas sobre esta política de privacidad, puedes contactarnos directamente en la barbería o por WhatsApp.",
  },
];

export default function PrivacyScreen() {
  const c = useThemeColors();
  return (
    <Sub place="Información legal" kicker="Información legal / 01" title="Política de" accent="privacidad.">
      <Panel gap={20}>
        {sections.map((section) => (
          <View key={section.title} style={{ gap: 8 }}>
            <Tx accessibilityRole="header" font="displayBold" size={17}>
              {section.title}
            </Tx>
            <Tx size={15} lh={1.55} color={c.mutedForeground}>
              {section.text}
            </Tx>
            {section.items?.map((item) => (
              <View key={item} style={{ flexDirection: "row", gap: 10, paddingLeft: 4 }}>
                <View style={{ width: 5, height: 5, borderRadius: 3, marginTop: 9, backgroundColor: c.primary }} />
                <Tx size={15} lh={1.55} color={c.mutedForeground} style={{ flex: 1 }}>
                  {item}
                </Tx>
              </View>
            ))}
          </View>
        ))}
        <Tx size={13} color={c.mutedForeground}>
          Última actualización: diciembre de 2026
        </Tx>
      </Panel>
    </Sub>
  );
}
