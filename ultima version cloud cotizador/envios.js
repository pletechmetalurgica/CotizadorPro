// Tipos de envío. El monto se carga a mano.
export const TARIFAS_ENVIO = [
  { etiqueta: "Retiro en fábrica", monto: 0 },
  { etiqueta: "Correo Argentino", monto: 0 },
  { etiqueta: "Andreani", monto: 0 },
  { etiqueta: "Vía Cargo", monto: 0 },
];

export function cargarTarifasEnvio(selectTarifa) {
  selectTarifa.replaceChildren(
    ...TARIFAS_ENVIO.map((t) => new Option(t.etiqueta, t.monto))
  );
}
