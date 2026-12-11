// Envío por WhatsApp mediante enlace wa.me. No envía solo: el vendedor aprieta enviar.
// No adjunta el PDF y no guarda la conversación.
import { estado } from "./estado.js";

const $ = (id) => document.getElementById(id);

// Convierte un teléfono argentino al formato internacional sin signos.
// Ejemplos: "11 5103 8525" → "5491151038525", "+54 9 11 5103-8525" → "5491151038525"
export function normalizarTelefonoAR(texto) {
  let d = String(texto || "").replace(/\D/g, "");
  if (!d) return "";

  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("54")) d = d.slice(2);
  d = d.replace(/^0+/, "");

  // Los celulares argentinos llevan un 9 después del código de país.
  if (!d.startsWith("9")) d = "9" + d;

  return "54" + d;
}

const dinero = (n) => "$" + Math.round(Number(n) || 0).toLocaleString("es-AR");

// 1.25 → "1,25mm"
const espesor = (mm) =>
  mm == null ? "" : `${Number(mm).toFixed(2).replace(".", ",")}mm`;

const PINTURA_CORTA = {
  ninguna: "cruda",
  antioxido: "antióxido",
  electrostatica: "electrostática",
};

// Formato: descripción - espesor - material - pintura - medidas - precio
function lineaPieza(p) {
  const partes = [
    p.descripcion.toLowerCase(),
    p.espesorTexto,
    p.materialNombre.toLowerCase(),
    (p.pinturaDetalle || PINTURA_CORTA[p.pintura]).toLowerCase(),
    p.medidaTexto,
    dinero(p.precioUnit * p.cantidad) + (p.cantidad > 1 ? ` (${p.cantidad} uds.)` : ""),
  ].filter(Boolean);

  return "• " + partes.join(" - ");
}

function armarMensaje() {
  const nombre = $("cli-nombre").value.trim();
  const total = $("res-total-grande").textContent;
  const vendedor = $("vendedor-nombre").value.trim();

  const detalle = estado.piezas.map(lineaPieza).join("\n");

  return [
    "Te paso el detalle de tu presupuesto:",
    "",
    detalle,
    "",
    `Total: ${total}`,
    "",
    "Cualquier consulta, quedo a disposición.",
  ].join("\n");
}

function enviarPorWhatsapp() {
  if (!estado.piezas.length) {
    alert("Agregá al menos una pieza antes de enviar.");
    return;
  }

  const telefono = normalizarTelefonoAR($("cli-tel").value);
  if (!telefono) {
    alert("Cargá el teléfono del cliente.");
    return;
  }

  const url = `https://wa.me/${telefono}?text=${encodeURIComponent(armarMensaje())}`;
  window.open(url, "_blank", "noopener");
}

export function iniciarWhatsapp() {
  const boton = $("btn-whatsapp");
  boton.disabled = false;
  boton.addEventListener("click", enviarPorWhatsapp);
}