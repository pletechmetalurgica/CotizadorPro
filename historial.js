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

async function mostrarDetalle(p) {
  const d = $("hist-detalle");
  d.textContent = "Cargando...";
  try {
    const det = await api.detalleHistorial(sesion.obtener().token, p.id);
    const pr = det.presupuesto;

    const versiones =
      (det.versiones || []).map((v) =>
        `<div>v${esc(v.version)} · ${dinero(v.total)} · ${esc(fecha(v.fecha))}</div>`
      ).join("") || "<div>Sin versiones</div>";

    const envios =
      (det.envios || []).map((e) =>
        `<div>${esc(MEDIOS[e.medio] || e.medio)} · v${esc(e.version)} · ${esc(e.vendedor || "")} · ${esc(fecha(e.fecha))}</div>`
      ).join("") || "<div>Todavía no se envió</div>";

    d.innerHTML = `
      <div style="border-top:2px solid #087cf0;margin-top:12px;padding-top:12px">
        <h4 style="margin:0 0 6px">${esc(pr.folio_texto)} · v${esc(pr.version_actual)} — ${esc(pr.cliente)}</h4>
        <p style="margin:0 0 6px"><small>Teléfono ${esc(pr.telefono || "—")} · Total ${dinero(pr.total)} · Pagado ${dinero(pr.pago_monto)}</small></p>
        <p style="margin:8px 0 4px"><b>Versiones</b></p>${versiones}
        <p style="margin:8px 0 4px"><b>Envíos</b></p>${envios}
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px">
          <button type="button" data-acc="vendido">✅ Vendido</button>
          <button type="button" data-acc="seña">💵 Pagó seña</button>
          <button type="button" data-acc="pago_completo">💰 Pago completo</button>
          <button type="button" data-acc="terminado">🏁 Terminado</button>
          <button type="button" data-acc="pendiente">⏳ Pendiente</button>
          <button type="button" data-acc="anulado">🚫 Anular</button>
        </div>
        <p id="hist-msg" style="margin:8px 0 0"><small></small></p>
      </div>`;

    d.querySelectorAll("button[data-acc]").forEach((b) =>
      b.addEventListener("click", () => accion(pr, b.dataset.acc))
    );
  } catch (e) {
    d.textContent = e.message;
  }
}

async function accion(p, acc) {
  const msg = $("hist-msg");
  const token = sesion.obtener().token;
  try {
    if (acc === "seña" || acc === "pago_completo") {
      const monto = Number(prompt(acc === "seña" ? "Monto de la seña:" : "Monto pagado:"));
      if (!(monto > 0)) return;
      const medio = prompt("Medio de pago (ej: transferencia, efectivo):", "transferencia") || "";
      await api.cambiarEstadoPresupuesto(token, p.id, p.estado_flujo, { estado: acc, monto, medio });
    } else if (ESTADOS.includes(acc)) {
      await api.cambiarEstadoPresupuesto(token, p.id, acc);
    }
    msg.textContent = "Guardado.";
    buscar();
  } catch (e) {
    msg.textContent = e.message;
  }
}
