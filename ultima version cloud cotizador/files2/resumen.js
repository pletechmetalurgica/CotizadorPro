// Totales del presupuesto. Orden:
//   1. Neto = piezas + palet (si corresponde).
//   2. Descuento sobre el neto, antes del IVA.
//   3. IVA sobre el neto con descuento.
//   4. Se suma el envío.
//   5. Ajuste sobre (IVA + envío). Negativo resta, positivo suma.
import { estado } from "./estado.js";
import { api } from "./api.js";
import { sesion } from "./sesion.js";
import { cargarTarifasEnvio } from "./envios.js";

const $ = (id) => document.getElementById(id);
const dinero = (n) => "$" + Math.round(Number(n) || 0).toLocaleString("es-AR");

const TASA_IVA = {
  general_21: 0.21,
  reducido_10_5: 0.105,
  sin_iva: 0,
};

const ETIQUETA_IVA = {
  general_21: "IVA GENERAL 21%",
  reducido_10_5: "IVA REDUCIDO 10,5%",
  sin_iva: "SIN IVA",
};

// Evita que una respuesta vieja del servidor pise una más nueva.
let versionPalet = 0;

function montoSobre(base, tipo, valor) {
  return tipo === "porcentaje" ? (base * valor) / 100 : valor;
}

export function calcularTotales() {
  const subtotalPiezas = estado.piezas.reduce(
    (suma, p) => suma + p.precioUnit * p.cantidad,
    0
  );
  const palet = Number(estado.palet?.importe) || 0;
  const subtotal = subtotalPiezas + palet;

  const descuento = Math.max(
    0,
    montoSobre(subtotal, $("desc-tipo").value, Number($("desc-valor").value) || 0)
  );
  const netoConDescuento = Math.max(0, subtotal - descuento);

  const iva = netoConDescuento * (TASA_IVA[$("iva-modo").value] ?? 0.21);
  const envio = Number($("env-monto").value) || 0;

  const conIvaYEnvio = netoConDescuento + iva + envio;
  const ajuste = montoSobre(
    conIvaYEnvio,
    $("aj-tipo").value,
    Number($("aj-valor").value) || 0
  );

  return {
    subtotalPiezas,
    palet,
    subtotal,
    descuento,
    iva: Math.round(iva),
    envio,
    ajuste: Math.round(ajuste),
    total: Math.round(conIvaYEnvio + ajuste),
  };
}

// Pide al servidor si corresponde palet y cuánto cuesta. Guarda el resultado en estado.palet.
export async function refrescarPalet() {
  const mi = ++versionPalet;

  if (!estado.piezas.length) {
    estado.palet = { importe: 0, advertencia: null };
    return;
  }

  const items = estado.piezas.map((p) => ({
    alto: p.alto,
    ancho: p.ancho,
    cantidad: p.cantidad,
    peso_unit_kg: p.calculo.peso_unit_kg,
  }));

  try {
    const r = await api.calcularPalet(
      sesion.obtener().token,
      items,
      $("palet-manual").checked
    );
    if (mi !== versionPalet) return;
    estado.palet = {
      importe: Number(r.importe) || 0,
      advertencia: r.advertencia || null,
    };
  } catch (e) {
    if (mi !== versionPalet) return;
    estado.palet = {
      importe: 0,
      advertencia: `No se pudo calcular el palet: ${e.message}`,
    };
  }
}

// Repinta los totales en pantalla con lo que hay en memoria (sin llamar al servidor).
export function pintarTotales() {
  const t = calcularTotales();

  $("res-subtotal").textContent = dinero(t.subtotal);
  $("res-palet").textContent = dinero(t.palet);
  $("res-envio").textContent = dinero(t.envio);
  $("res-iva").textContent = dinero(t.iva);
  $("res-desc").textContent = dinero(t.descuento);
  $("res-aj").textContent = dinero(t.ajuste);
  $("res-total").textContent = dinero(t.total);
  $("res-total-grande").textContent = dinero(t.total);
  $("palet-aviso").textContent = estado.palet?.advertencia || "";

  const medio = $("medio-pago").selectedOptions[0]?.text ?? "";
  $("res-medio").textContent = `${medio} · ${ETIQUETA_IVA[$("iva-modo").value]}`;
}

// Usar cuando cambian las piezas: recalcula el palet y después repinta.
export async function actualizarTotales() {
  await refrescarPalet();
  pintarTotales();
}

export function iniciarResumen() {
  cargarTarifasEnvio($("env-tarifa"));

  // Al elegir tarifa, se copia el monto al campo editable.
  $("env-tarifa").addEventListener("change", () => {
    $("env-monto").value = $("env-tarifa").value;
    pintarTotales();
  });

  // Estos cambios no afectan al palet, así que solo repintan.
  [
    "env-monto",
    "desc-valor",
    "desc-tipo",
    "aj-valor",
    "aj-tipo",
    "iva-modo",
    "medio-pago",
  ].forEach((id) => {
    $(id).addEventListener("input", pintarTotales);
    $(id).addEventListener("change", pintarTotales);
  });

  // La casilla de palet sí cambia el cálculo en el servidor.
  $("palet-manual").addEventListener("change", actualizarTotales);

  $("env-monto").value = $("env-tarifa").value;
  pintarTotales();
}