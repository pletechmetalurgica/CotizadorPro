import { api } from "./api.js";
import { sesion } from "./sesion.js";

const $ = (id) => document.getElementById(id);
const dinero = (n) => "$" + Math.round(Number(n) || 0).toLocaleString("es-AR");
const fecha = (f) =>
  f ? new Date(f).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" }) : "";
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );

const ESTADOS = ["pendiente", "en_proceso", "terminado", "vendido", "anulado"];
const PAGOS = { sin_pago: "Sin pago", "seña": "Seña", pago_completo: "Pago completo" };
const MEDIOS = {
  imprimir: "Impreso",
  pdf: "PDF descargado",
  whatsapp: "Enviado por WhatsApp",
  otro: "Enviado por otro medio",
};

const TXT_PRODUCCION = { pendiente: "Pendiente", en_proceso: "En proceso", terminado: "Terminado", anulado: "Anulado" };
const TXT_PAGO = { sin_pago: "Sin pago", "seña": "Seña", pago_completo: "Pago completo" };
const TXT_TIPO = { creado: "Creado", editado: "Editado", estado: "Estado", pago: "Pago", envio: "Envío", nota: "Nota" };
const TXT_IVA = { general_21: "21%", reducido_10_5: "10,5%", sin_iva: "Sin IVA" };
const TXT_MATERIAL = {
  aluminio: "Aluminio", galvanizado: "Chapa Galvanizada", inoxidable: "Acero Inoxidable",
  laminado: "Chapa Laminada", semilla: "Chapa Semilla de Melón",
};
const TXT_SERVICIO = {
  corte: "Corte láser", corte_plegado: "Corte y plegado",
  plegado: "Solo plegado", corte_lineal: "Corte lineal (sin diseño)",
};
const TXT_PINTURA = { ninguna: "Sin pintura", antioxido: "Aerosol o rodillo", electrostatica: "Electrostática" };
const TXT_CUENTA = {
  supervielle: "Supervielle Santander",
  cooperativa_penaloza: "Cooperativa La Peñaloza (Banco Provincia)",
  aginco: "Aginco",
};

let modal = null;

export function iniciarHistorial() {
  const boton = $("btn-historial");
  boton.disabled = false;
  boton.addEventListener("click", () => abrir());
}

// texto opcional: si viene, se usa como búsqueda inicial (ej: teléfono del cliente)
export function abrir(texto = "") {
  if (modal) modal.remove();
  modal = document.createElement("div");
  modal.style.cssText =
    "position:fixed;inset:0;background:#0f172acc;z-index:9999;display:flex;" +
    "align-items:flex-start;justify-content:center;padding:16px;overflow:auto;";
  modal.innerHTML = `
    <div style="background:#fff;border-radius:10px;padding:16px;width:100%;max-width:820px;margin-top:20px;color:#0f172a">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <h3 style="margin:0">Mis presupuestos</h3>
        <button type="button" id="hist-cerrar" style="padding:8px 12px;border:0;background:#64748b;color:#fff;border-radius:6px;cursor:pointer">Cerrar</button>
      </div>
      <div style="display:flex;gap:6px;margin:12px 0">
        <input id="hist-buscar" placeholder="Número, cliente, CUIT o teléfono"
               style="flex:1;height:36px;padding:6px;border:1px solid #cbd5e1;border-radius:6px">
        <button type="button" id="hist-buscar-btn" style="padding:0 14px;border:0;background:#087cf0;color:#fff;border-radius:6px;font-weight:bold;cursor:pointer">Buscar</button>
      </div>
      <div id="hist-lista"></div>
      <div id="hist-detalle"></div>
    </div>`;
  document.body.appendChild(modal);

  $("hist-buscar").value = texto;
  $("hist-cerrar").addEventListener("click", () => modal.remove());
  $("hist-buscar-btn").addEventListener("click", buscar);
  $("hist-buscar").addEventListener("keydown", (e) => {
    if (e.key === "Enter") buscar();
  });
  buscar();
}

async function buscar() {
  const lista = $("hist-lista");
  lista.textContent = "Buscando...";
  try {
    const filas = await api.misPresupuestos(sesion.obtener().token, $("hist-buscar").value.trim());
    if (!filas.length) {
      lista.textContent = "No hay presupuestos.";
      return;
    }
    lista.replaceChildren(...filas.map(filaLista));
  } catch (e) {
    lista.textContent = e.message;
  }
}

function filaLista(p) {
  const div = document.createElement("div");

  if (!p.propio) {
    div.style.cssText =
      "border:1px dashed #b91c1c;border-radius:8px;padding:10px;margin-bottom:8px;background:#fef2f2;color:#7f1d1d";
    div.innerHTML = `
      <b>${esc(p.folio_texto)} · v${esc(p.version_actual)}</b><br>
      <small>Cargado por ${esc(p.vendedor)} · ${fecha(p.creado_at)} · Sin acceso a este presupuesto</small>`;
    return div;
  }

  div.style.cssText =
    "border:1px solid #cbd5e1;border-radius:8px;padding:10px;margin-bottom:8px;cursor:pointer";
  div.innerHTML = `
    <b>${esc(p.folio_texto)} · v${esc(p.version_actual)}</b> · ${esc(p.cliente)} · <b>${dinero(p.total)}</b><br>
    <small>${esc(p.telefono || "sin teléfono")} · ${esc(p.estado_flujo)} · ${esc(PAGOS[p.estado_pago] || p.estado_pago)} · ${fecha(p.creado_at)} · ${esc(p.vendedor)}</small>`;
  div.addEventListener("click", () => mostrarDetalle(p));
  return div;
}

function fechaCorta(iso) {
  if (!iso) return "—";
  const [y, m, d] = String(iso).slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

function filaDato(etiqueta, valorHtml) {
  return `<div class="fila" style="display:flex;justify-content:space-between;gap:8px;border-bottom:1px solid #f1f5f9">
    <span>${esc(etiqueta)}</span><b style="text-align:right">${valorHtml}</b></div>`;
}

function bloque(titulo, html) {
  return `<p style="margin:12px 0 4px"><b>${esc(titulo)}</b></p>${html}`;
}

function piezaCard(x) {
  const espesor = x.espesorTexto ||
    (x.espesorMm != null ? `${Number(x.espesorMm).toFixed(2).replace(".", ",")} mm`
      : (x.codigoEspesor ? `Calibre ${x.codigoEspesor}` : ""));
  const manual = Number(x.precioUnit) !== Number(x.precioUnitCalculado);
  const resumen = `${x.descripcion || "Pieza"} · ${espesor} · Cant. ${x.cantidad} · Subtotal ${dinero(x.subtotal)}`;
  return `<div style="border:1px solid #cbd5e1;border-radius:8px;padding:8px;margin-bottom:6px">
    <b>${esc(x.descripcion || "Pieza")}</b>${x.pendiente ? " ⚠" : ""}<br>
    <small>${esc(TXT_MATERIAL[x.material] || x.material)} · ${esc(espesor)} · ${esc(TXT_SERVICIO[x.servicio] || x.servicio)} · ${esc(x.origen === "cliente" ? "material del cliente" : "material Pletech")}</small><br>
    <small>Pintura: ${esc(x.pinturaDetalle || TXT_PINTURA[x.pintura] || "—")} · Medidas: ${esc(x.medidaTexto || "—")}</small><br>
    <small>Cant. ${esc(x.cantidad)} × ${dinero(x.precioUnit)} = <b>${dinero(x.subtotal)}</b>${manual ? ` <span style="color:#b45309">(manual, calculado ${dinero(x.precioUnitCalculado)})</span>` : ""}</small>
    ${x.detalles ? `<br><small>Notas de fabricación: ${esc(x.detalles)}</small>` : ""}
  </div>`;
}

async function mostrarDetalle(p) {
  const d = $("hist-detalle");
  d.textContent = "Cargando...";
  try {
    const det = await api.detalleHistorial(sesion.obtener().token, p.id);
    const pr = det.presupuesto;
    const datos = pr.datos || {};
    const cli = datos.cliente || {};
    const piezas = datos.piezas || [];
    const pagos = det.pagos || [];
    const saldo = Number(pr.saldo) || 0;
    const piezasMonto = (Number(pr.subtotal) || 0) - (Number(pr.palet_importe) || 0);
    const estado = pr.estado_flujo === "vendido" ? "Vendido" : (TXT_PRODUCCION[pr.estado_flujo] || pr.estado_flujo);
    const ultimo = pr.estado_flujo_actualizado_por_nombre
      ? `Último cambio: ${pr.estado_flujo_actualizado_por_nombre} · ${fecha(pr.estado_flujo_actualizado_at)}`
      : "Sin cambios de estado";
    const txt = (v) => esc(v || "—");

    const cabecera = `
      <h4 style="margin:0 0 2px">${esc(pr.folio_texto)} · v${esc(pr.version_actual)}</h4>
      <p style="margin:0 0 8px"><b>${txt(cli.nombre || pr.cliente)}</b> · Vendedor: ${txt(pr.vendedor)}</p>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:10px">
        <div><small>Estado</small><br><b>${esc(estado)}</b></div>
        <div><small>Pago</small><br><b>${esc(TXT_PAGO[pr.estado_pago] || "Sin pago")}</b></div>
        <div style="grid-column:span 2"><small>${esc(ultimo)}</small></div>
      </div>`;

    const clienteHtml =
      filaDato("CUIT", txt(cli.cuit || pr.cuit)) +
      filaDato("Teléfono", txt(cli.telefono || pr.telefono)) +
      filaDato("Email", txt(cli.email)) +
      filaDato("Domicilio", txt(cli.domicilio));

    const condicionesHtml =
      filaDato("Creado", esc(fecha(pr.creado_at))) +
      filaDato("Vence", esc(fechaCorta(datos.vence))) +
      filaDato("Plazo de fabricación", txt(datos.plazo)) +
      filaDato("Medio de pago", txt(pr.medio_pago)) +
      filaDato("Condición de pago", txt(pr.condicion_pago)) +
      filaDato("Cuenta", txt(TXT_CUENTA[datos.cuenta] || datos.cuenta)) +
      filaDato("Envío", txt(datos.env_tarifa)) +
      (datos.observaciones ? filaDato("Observaciones", txt(datos.observaciones)) : "");

    const piezasHtml = piezas.map(piezaCard).join("") || "<div>Sin piezas</div>";

    const totalesHtml =
      filaDato("Piezas", dinero(piezasMonto)) +
      filaDato("Palet", dinero(pr.palet_importe)) +
      filaDato(pr.descuento_tipo === "porcentaje" ? "Bonificación (%)" : "Bonificación", "−" + dinero(pr.descuento)) +
      filaDato(`IVA ${TXT_IVA[pr.iva_modo] || ""}`.trim(), dinero(pr.iva)) +
      filaDato("Envío", dinero(pr.envio)) +
      filaDato("Ajuste", dinero(pr.ajuste)) +
      filaDato("Total", `<b>${dinero(pr.total)}</b>`) +
      filaDato("Pagado", dinero(pr.pagado)) +
      filaDato("Saldo", `<b style="color:${saldo > 0 ? "#b91c1c" : "#15803d"}">${dinero(Math.max(0, saldo))}</b>`);

    const pagosHtml =
      pagos.map((pg) =>
        `<div class="fila">${esc(fecha(pg.fecha))} · ${esc(TXT_PAGO[pg.tipo] || pg.tipo)} · ${dinero(pg.monto)}${pg.medio ? " · " + esc(pg.medio) : ""} · ${esc(pg.vendedor || "")}</div>`
      ).join("") || "<div>Sin pagos registrados</div>";

    const versiones =
      (det.versiones || []).map((v) =>
        `<div class="fila">v${esc(v.version)} · ${dinero(v.total)} · ${esc(fecha(v.fecha))}</div>`
      ).join("") || "<div>Sin versiones</div>";

    const envios =
      (det.envios || []).map((e) =>
        `<div class="fila">${esc(MEDIOS[e.medio] || e.medio)} · v${esc(e.version)} · ${esc(e.vendedor || "")} · ${esc(fecha(e.fecha))}</div>`
      ).join("") || "<div>Todavía no se envió</div>";

    const cambios =
      (det.eventos || []).map((ev) =>
        `<div class="fila" style="display:block;border-bottom:1px solid #e2e8f0">
           <small>${esc(fecha(ev.fecha))} · ${esc(ev.vendedor || "—")} · <b>${esc(TXT_TIPO[ev.tipo] || ev.tipo)}</b></small><br>
           ${esc(ev.detalle || "")}
           ${ev.nota ? `<br><i>Nota: ${esc(ev.nota)}</i>` : ""}
         </div>`
      ).join("") || "<div>Sin cambios registrados</div>";

    const secciones = {
      cliente: { nombre: "Cliente", html: bloque("Datos del cliente", clienteHtml) },
      condiciones: { nombre: "Condiciones", html: bloque("Condiciones", condicionesHtml) },
      piezas: { nombre: "Piezas", html: bloque("Piezas", piezasHtml) },
      totales: { nombre: "Totales y pagos", html: bloque("Totales", totalesHtml) + bloque("Pagos registrados", pagosHtml) },
      registro: { nombre: "Registro", html: bloque("Versiones", versiones) + bloque("Envíos", envios) + bloque("Cambios", cambios) },
    };

    const pestanas = Object.entries(secciones).map(([id, s]) =>
      `<button type="button" class="tab-seccion" data-seccion="${id}" style="padding:6px 10px;border:1px solid #cbd5e1;border-radius:20px;background:#fff;color:#0f172a;font-weight:bold;font-size:12px;cursor:pointer">${esc(s.nombre)}</button>`
    ).join("");

    d.innerHTML = `
      <div style="border-top:2px solid #087cf0;margin-top:12px;padding-top:12px">
        ${cabecera}
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin:12px 0">${pestanas}</div>
        <div id="hist-seccion"></div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:12px">
          <button type="button" data-acc="vendido">✅ Vendido</button>
          <button type="button" data-acc="seña">💵 Pagó seña</button>
          <button type="button" data-acc="pago_completo">💰 Pago completo</button>
          <button type="button" data-acc="terminado">🏁 Terminado</button>
          <button type="button" data-acc="pendiente">⏳ Pendiente</button>
          <button type="button" data-acc="anulado">🚫 Anular</button>
        </div>
        <p id="hist-msg" style="margin:8px 0 0"><small></small></p>
      </div>`;

    const mostrar = (id) => {
      d.querySelectorAll(".tab-seccion").forEach((b) => {
        const activa = b.dataset.seccion === id;
        b.style.background = activa ? "#087cf0" : "#fff";
        b.style.color = activa ? "#fff" : "#0f172a";
        b.style.borderColor = activa ? "#087cf0" : "#cbd5e1";
      });
      d.querySelector("#hist-seccion").innerHTML = secciones[id].html;
    };

    d.querySelectorAll(".tab-seccion").forEach((b) =>
      b.addEventListener("click", () => mostrar(b.dataset.seccion))
    );
    d.querySelectorAll("button[data-acc]").forEach((b) =>
      b.addEventListener("click", () => accion(pr, b.dataset.acc))
    );
    mostrar("cliente");
  } catch (e) {
    d.textContent = e.message;
  }
}

async function accion(p, acc) {
  const nota = prompt("Nota para este cambio (opcional, se guarda en el historial):", "");
  if (nota === null) return;
  const msg = $("hist-msg");
  const token = sesion.obtener().token;
  try {
    if (acc === "seña" || acc === "pago_completo") {
      const monto = Number(prompt(acc === "seña" ? "Monto de la seña:" : "Monto pagado:"));
      if (!(monto > 0)) return;
      const medio = prompt("Medio de pago (ej: transferencia, efectivo):", "transferencia") || "";
      await api.cambiarEstadoPresupuesto(token, p.id, p.estado_flujo, { estado: acc, monto, medio, nota });
    } else if (ESTADOS.includes(acc)) {
      await api.cambiarEstadoPresupuesto(token, p.id, acc, { nota });
    }
    msg.textContent = "Guardado.";
    buscar();
  } catch (e) {
    msg.textContent = e.message;
  }
}
