// Presupuesto imprimible. Replica el formato del cotizador original.
// Se abre en una ventana nueva y se usa el diálogo de impresión del navegador,
// donde se elige "Guardar como PDF".
import { estado } from "./estado.js";
import { calcularTotales, refrescarPalet } from "./resumen.js";
import { EMPRESA } from "./datos_empresa.js";
import { asegurarGuardado } from "./guardar.js";
import { api } from "./api.js";
import { sesion } from "./sesion.js";

const $ = (id) => document.getElementById(id);

const dinero = (n) => "$" + Math.round(Number(n) || 0).toLocaleString("es-AR");
const dineroConSigno = (n) => {
  const v = Math.round(Number(n) || 0);
  return (v < 0 ? "− " : "") + "$" + Math.abs(v).toLocaleString("es-AR");
};
const numero2 = (n) => Number(n).toFixed(2).replace(".", ",");
const kg = (n) => numero2(n) + " kg";
const mm = (n) => numero2(n) + " mm";

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );

const hoyTexto = () => {
  const d = new Date();
  const dd = String(d.getDate()).padStart(2, "0");
  const mm_ = String(d.getMonth() + 1).padStart(2, "0");
  return `${dd}/${mm_}/${d.getFullYear()}`;
};

const fechaTexto = (iso) => {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
};

const PINTURA = {
  ninguna: "Chapa Cruda (Sin Pintura)",
  antioxido: "Antióxido / Soplete",
  electrostatica: "Electrostática Polvo",
};

const SERVICIO = {
  corte: "Corte Láser CNC",
  corte_plegado: "Corte y Plegado CNC",
  plegado: "Solo Plegado CNC",
  corte_lineal: "Corte lineal (sin diseño)",
};

const IVA_TEXTO = {
  general_21: "21%",
  reducido_10_5: "10,5%",
  sin_iva: "Sin IVA",
};

function filaPieza(p) {
  const pintura = p.pinturaDetalle || PINTURA[p.pintura];
  const titulo = `${p.descripcion} — ${p.espesorTexto}`;
  const ivaTexto = IVA_TEXTO[$("iva-modo").value] ?? "21%";

  return `
    <tr>
      <td class="c">${p.cantidad}</td>
      <td>
        <div class="titulo">${esc(titulo)}</div>
        <div class="sub">• Procesamiento: ${esc(SERVICIO[p.servicio])}</div>
        <div class="sub">• PINTURA: ${esc(pintura)}</div>
        <div class="sub">• IVA: ${esc(ivaTexto)}</div>
      </td>
      <td class="r">${esc(p.medidaTexto)}</td>
      <td class="r">${kg(p.calculo.peso_unit_kg * p.cantidad)}</td>
      <td class="r">${dinero(p.precioUnit)}</td>
      <td class="r"><b>${dinero(p.precioUnit * p.cantidad)}</b></td>
    </tr>`;
}

function filaTotal(etiqueta, valor, clase = "") {
  return `<div class="${clase}"><span>${esc(etiqueta)}</span><span>${valor}</span></div>`;
}

function lineasTotales(t, subtotalPiezas, medioTexto) {
  const lineas = [filaTotal("Base Piezas + Embalaje:", dinero(subtotalPiezas))];
  if (t.palet > 0) lineas.push(filaTotal("Palet y embalaje especial:", dinero(t.palet)));

  if (t.descuento > 0) lineas.push(filaTotal("Descuento:", dineroConSigno(-t.descuento)));
  lineas.push(filaTotal("IVA:", dinero(t.iva)));
  if (t.envio > 0) lineas.push(filaTotal("Envío:", dinero(t.envio)));
  if (t.ajuste !== 0) lineas.push(filaTotal("Ajuste:", dineroConSigno(t.ajuste)));

  lineas.push(filaTotal("TOTAL FINAL:", dinero(t.total), "final"));
  lineas.push(filaTotal(medioTexto.toUpperCase(), dinero(t.total), "verde"));

  return lineas.join("");
}

function bloqueBancario(medio) {
  if (medio !== "transferencia") return "";
  const c = (estado.cuentas || []).find((x) => x.clave === $("cuenta-cobro").value);
  if (!c) return "";
  const filas = [
    [c.tipo === "billetera" ? "Billetera" : "Banco", c.banco],
    ["Titular", c.titular],
    ["CUIT", c.cuit],
    ["Cuenta", c.cuenta],
    [c.tipo === "billetera" ? "CVU" : "CBU", c.cbu],
    ["Alias", c.alias],
  ].filter(([, valor]) => valor);
  return filas.map(([k, v]) => `<div>${esc(k)}: ${esc(v)}</div>`).join("");
}

const ESTILOS = `
  @page { size: A4; margin: 12mm; }
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 10px; color: #111; margin: 0; }
  .hoja { width: 100%; }
  .cabecera { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1f6fe5; padding-bottom: 6px; }
  .marca img { height: 42px; background: #05080f; padding: 4px 8px; border-radius: 4px; }
  .tit { text-align: right; }
  .badge { background: #05080f; color: white; font-weight: bold; font-size: 12px; padding: 5px 12px; display: inline-block; }
  .meta { margin-top: 3px; }
  .azul { color: #1f6fe5; }
  .empresa { margin: 8px 0; line-height: 1.5; }
  .cliente { display: flex; justify-content: space-between; border-top: 1px solid #ccc; border-bottom: 1px solid #ccc; padding: 6px 0; margin-bottom: 8px; line-height: 1.5; }
  .cliente .der { text-align: right; }
  table { width: 100%; border-collapse: collapse; }
  thead th { background: #05080f; color: white; padding: 5px; text-align: left; font-size: 9px; }
  tbody td { padding: 6px 5px; border-bottom: 1px solid #ddd; vertical-align: top; }
  .c { text-align: center; }
  .r { text-align: right; white-space: nowrap; }
  .titulo { font-weight: bold; font-size: 10px; }
  .sub { color: #555; font-size: 9px; margin-top: 2px; }
  .pie { display: flex; gap: 10px; margin-top: 10px; }
  .caja { border: 1px solid #ccc; padding: 8px; flex: 1; line-height: 1.5; }
  .plazo { color: #b45309; font-weight: bold; }
  .totales > div { display: flex; justify-content: space-between; padding: 2px 0; }
  .totales .final { font-weight: bold; border-top: 1px solid #111; margin-top: 4px; padding-top: 4px; }
  .totales .verde { color: #15803d; font-weight: bold; }
  .pago { margin-top: 10px; border: 1px solid #1f6fe5; line-height: 1.6; }
  .firmas { display: flex; justify-content: space-between; margin-top: 40px; text-align: center; }
  .firmas > div { width: 42%; }
  .linea { border-top: 1px solid #111; margin-bottom: 4px; }
  .notas { margin-top: 18px; font-size: 9px; color: #444; line-height: 1.5; }
  .firma-empresa { display: block; text-align: right; font-weight: bold; color: #05080f; margin-top: 6px; }
`;

function documentoHTML(d) {
  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Presupuesto ${esc(d.numero)}</title>
  <style>${ESTILOS}</style>
</head>
<body>
  <div class="hoja">
    <div class="cabecera">
      <div class="marca"><img src="${esc(d.logo)}" alt="Pletech" /></div>
      <div class="tit">
        <div class="badge">PRESUPUESTO</div>
        <div class="meta">Número: <b class="azul">${esc(d.numero)}</b></div>
        <div class="meta">Fecha Emisión: ${esc(d.emision)}</div>
        <div class="meta">Vencimiento: ${esc(d.vencimiento)}</div>
        <div class="meta">Vendedor: ${esc(d.vendedor)}</div>
      </div>
    </div>

    <div class="empresa">
      <b>${esc(EMPRESA.razon)}</b> | CUIT: ${esc(EMPRESA.cuit)}<br />
      Fábrica: ${esc(EMPRESA.fabrica)}<br />
      Cel: ${esc(EMPRESA.contacto)} | Email: ${esc(EMPRESA.email)} | Web: ${esc(EMPRESA.web)}
    </div>

    <div class="cliente">
      <div>
        <b>Cliente:</b> ${esc(d.cliente)}<br />
        <b>CUIT/CUIL/DNI:</b> ${esc(d.cuit)}<br />
        <b>Email:</b> ${esc(d.email)}
      </div>
      <div class="der">
        <b>Condición IVA:</b> ${esc(d.condIva)}<br />
        <b>Teléfono:</b> ${esc(d.telefono)}
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th class="c">Cant.</th>
          <th>Detalle del Ítem / Servicio CNC</th>
          <th class="r">Medidas</th>
          <th class="r">Peso Total</th>
          <th class="r">Precio Unit. Neto</th>
          <th class="r">Subtotal Neto</th>
        </tr>
      </thead>
      <tbody>${d.filas}</tbody>
    </table>

    <div class="pie">
      <div class="caja">
        <b>Aclaraciones &amp; Plazo de Fabricación</b><br />
        Observaciones generales: ${esc(d.observaciones)}<br />
        <span class="plazo">Plazo de Entrega Estimado: ${esc(d.plazo)}</span>
      </div>
      <div class="caja totales">${d.totales}</div>
    </div>

    <div class="caja pago">
      <b>Medio de Pago:</b> ${esc(d.medio)} &nbsp;&nbsp; <b>Condición IVA:</b> ${esc(d.ivaTexto)}
      ${d.bancario}
    </div>

    <div class="firmas">
      <div><div class="linea"></div>Firma Vendedor (${esc(d.vendedor)})<br /><small>${esc(EMPRESA.firmaVendedor)}</small></div>
      <div><div class="linea"></div>Firma / Aclaración de quien retira<br /><small>Conformidad de retiro en fábrica</small></div>
    </div>

    <div class="notas">
      • Validez: 3 días hábiles.<br />
      • Fabricación desde pago y planos finales.
      <span class="firma-empresa">${esc(EMPRESA.firmaTaller)}</span>
    </div>
  </div>
</body>
</html>`;
}

export async function imprimirPresupuesto(medio = "imprimir") {
  if (!estado.piezas.length) {
    alert("Agregá al menos una pieza antes de imprimir.");
    return;
  }

  // Se abre la ventana antes de hablar con el servidor, para que el navegador no la bloquee.
  const ventana = window.open("", "_blank");
  if (!ventana) {
    alert("El navegador bloqueó la ventana. Permití ventanas emergentes para este sitio.");
    return;
  }

  let guardado;
  try {
    guardado = await asegurarGuardado();
    if (!guardado) {
      ventana.close();
      return;
    }
    await api.registrarEnvio(sesion.obtener().token, guardado.id, medio);
  } catch (e) {
    ventana.close();
    alert(e.message);
    return;
  }

  await refrescarPalet();
  const t = calcularTotales();
  const subtotalPiezas = estado.piezas.reduce((s, p) => s + p.precioUnit * p.cantidad, 0);
  const medioPago = $("medio-pago").value;
  const medioTexto = $("medio-pago").selectedOptions[0]?.text ?? "";
  const ivaTexto = IVA_TEXTO[$("iva-modo").value] ?? "21%";

  const datos = {
    logo: new URL("img/logo.png", window.location.href).href,
    numero: guardado.numero,
    emision: hoyTexto(),
    vencimiento: fechaTexto($("fecha-vto").value),
    vendedor: $("vendedor-nombre").value,
    cliente: $("cli-nombre").value.trim() || "—",
    cuit: $("cli-cuit").value.trim() || "—",
    email: $("cli-email").value.trim() || "—",
    telefono: $("cli-tel").value.trim() || "—",
    condIva: $("cli-iva").selectedOptions[0]?.text ?? "—",
    filas: estado.piezas.map(filaPieza).join(""),
    observaciones: $("observaciones").value.trim() || "Sin observaciones.",
    plazo: $("plazo").value.trim() || "—",
    totales: lineasTotales(t, subtotalPiezas, medioTexto),
    medio: medioTexto,
    ivaTexto,
    bancario: bloqueBancario(medioPago),
  };

  ventana.document.open();
  ventana.document.write(documentoHTML(datos));
  ventana.document.close();
  setTimeout(() => ventana.print(), 400);
}

export function iniciarImpresion() {
  $("btn-imprimir").disabled = false;
  $("btn-imprimir").addEventListener("click", () => imprimirPresupuesto("imprimir"));
  const descargar = $("btn-descargar");
  if (descargar) {
    descargar.disabled = false;
    descargar.addEventListener("click", () => imprimirPresupuesto("pdf"));
  }
}