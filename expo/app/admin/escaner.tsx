import { useRef, useState } from "react";
import { View } from "react-native";

import { CircleCheck, QrCode, TriangleAlert } from "@/components/dc/icons";
import { Pill } from "@/components/dc/Pill";
import { Panel, Sub } from "@/components/dc/Sub";
import { Tx } from "@/components/dc/Tx";
import { apiMessage } from "@/lib/api-errors";
import { adminScanLoyalty, type AdminScanLoyaltyOutput } from "@/lib/api.gen";
import { camera } from "@/lib/camera";
import { success } from "@/lib/haptics";
import { alpha, useThemeColors } from "@/lib/theme";

type CameraPackage = NonNullable<typeof camera>;

function Scanner({ pkg }: { pkg: CameraPackage }) {
  const c = useThemeColors();
  const [permission, request] = pkg.useCameraPermissions();
  const [result, setResult] = useState<AdminScanLoyaltyOutput | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // One code is read many times a second: only the first reading of a scan is sent.
  const locked = useRef(false);

  const scan = async (token: string) => {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setProblem(null);
    try {
      setResult(await adminScanLoyalty({ token }));
      success();
    } catch (error) {
      setProblem(apiMessage(error) || "No se pudo añadir el sello. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  };
  const again = () => {
    setResult(null);
    setProblem(null);
    locked.current = false;
  };

  if (!permission) return <Panel>{null}</Panel>;
  if (!permission.granted) {
    return (
      <Panel gap={14}>
        <QrCode size={36} color={c.primary} />
        <Tx size={15} color={c.mutedForeground}>
          {permission.canAskAgain
            ? "Para escanear la tarjeta de un cliente, DIEGCUTZ necesita usar la cámara."
            : "La cámara está desactivada para DIEGCUTZ. Actívala en los ajustes del teléfono para escanear tarjetas."}
        </Tx>
        {permission.canAskAgain ? <Pill label="Permitir cámara" onPress={() => void request()} /> : null}
      </Panel>
    );
  }
  if (result || problem) {
    return (
      <Panel gap={14}>
        {result ? <CircleCheck size={44} color={c.success} /> : <TriangleAlert size={44} color={c.warning} />}
        {result ? (
          <>
            <Tx font="displayBold" size={20}>
              ¡Sello añadido!
            </Tx>
            <Tx size={15} color={c.mutedForeground}>
              {result.fullName} (@{result.username}) lleva {result.totalVisits} visita{result.totalVisits === 1 ? "" : "s"}: {result.totalVisits % 10}/10 sellos.
            </Tx>
          </>
        ) : (
          <Tx accessibilityLiveRegion="polite" size={15}>
            {problem}
          </Tx>
        )}
        <Pill label="Escanear otra tarjeta" onPress={again} />
      </Panel>
    );
  }
  return (
    <>
      <View style={{ aspectRatio: 1, borderRadius: 22, overflow: "hidden", borderWidth: 2, borderColor: alpha(c.primary, 0.6), backgroundColor: c.foreground, opacity: busy ? 0.5 : 1 }}>
        <pkg.CameraView style={{ flex: 1 }} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr"] }} onBarcodeScanned={({ data }) => void scan(data)} />
      </View>
      <Tx size={14} color={c.mutedForeground} style={{ textAlign: "center" }}>
        {busy ? "Añadiendo sello…" : "Apunta al código QR de la tarjeta de fidelización del cliente."}
      </Tx>
    </>
  );
}

export default function AdminScannerScreen() {
  return (
    <Sub place="Administración" kicker="Fidelización" title="Escanear" accent="tarjeta.">
      {camera ? (
        <Scanner pkg={camera} />
      ) : (
        <Panel>
          <Tx size={15}>Esta versión instalada de la app todavía no incluye el escáner. Actualiza la app para usarlo.</Tx>
        </Panel>
      )}
    </Sub>
  );
}
