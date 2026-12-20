import { api } from "./api.js";
import { sesion } from "./sesion.js";

const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
const fecha = (f) =>
  f ? new Date(f).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" }) : "";

let temporizador = null;

export function iniciarDiseno() {
  const boton = $("btn-diseno");
  if (!boton) return;
  boton.hidden = false;
  boton.addEventListener("click", abrir);
}

function abrir() {
  let modal = document.getElementById("modal-diseno");
  if (modal) modal.remove();
  modal = document.createElement("div");
  modal.id = "modal-diseno";
  modal.style.cssText =
    "position:fixed;inset:0;background:#0f172acc;z-index:9999;display:flex;" +
    "align-items:flex-start;justify-content:center;padding:16px;overflow:auto;";
  modal.innerHTML = `
    <div style="background:#fff;border-radius:10px;padding:16px;width:100%;max-width:820px;margin-top:20px;color:#0f172a">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <h3 style="margin:0">Cola de diseño</h3>
        <button type="button" id="dis-cerrar" style="padding:8px 12px;border:0;background:#64748b;color:#fff;border-radius:6px;cursor:pointer">Cerrar</button>
      </div>
      <div id="dis-lista" style="margin-top:12px">Cargando...</div>
    </div>`;
  document.body.appendChild(modal);
  $("dis-cerrar").addEventListener("click", () => modal.remove());
  cargar();
  clearInterval(temporizador);
  temporizador = setInterval(cargar, 30000);
}

async function cargar() {
  const lista = $("dis-lista");
  if (!lista) return;
  try {
    const filas = await api.colaDiseno(sesion.obtener().token);
    if (!filas.length) {
      lista.textContent = "No hay trabajos esperando diseño.";
      return;
    }
    lista.replaceChildren(...filas.map(tarjeta));
  } catch (e) {
    lista.textContent = e.message;
  }
}

function tarjeta(t) {
  const div = document.createElement("div");
  div.style.cssText = "border:1px solid #cbd5e1;border-radius:8px;padding:12px;margin-bottom:10px";

  const piezas = (t.piezas || []).map((x) =>
    `<li>${esc(x.descripcion || "Pieza")} · ${esc(x.material)} · ${esc(x.espesorTexto || "")} · ${esc(x.medidaTexto || "")} · ${esc(x.servicio)} · Cant. ${esc(x.cantidad)}${x.detalles ? " · " + esc(x.detalles) : ""}</li>`
  ).join("");

  div.innerHTML = `
    <b>${esc(t.folio)}</b> · ${esc(t.cliente)}<br>
    <small>Creado ${esc(fecha(t.creado))}${t.vence ? " · Vence " + esc(t.vence) : ""}${t.tomadoPor ? " · Tomado por " + esc(t.tomadoPor) : ""}</small>
    <ul style="margin:8px 0;padding-left:18px">${piezas}</ul>
    ${t.observaciones ? `<small>Observaciones: ${esc(t.observaciones)}</small><br>` : ""}
    <div style="display:flex;gap:6px;margin-top:8px"></div>`;

  const acciones = div.querySelector("div:last-child");
  if (t.estado === "lista_diseno") {
    acciones.append(boton("Tomar para diseñar", "#087cf0", async () => {
      try {
        await api.tomarDiseno(sesion.obtener().token, t.id);
        cargar();
      } catch (e) {
        alert(e.message);
      }
    }));
  } else if (t.miTurno) {
    acciones.append(boton("Diseño terminado", "#22c55e", async () => {
      const nota = prompt("Nota del diseño (opcional):", "");
      if (nota === null) return;
      try {
        await api.disenoTerminado(sesion.obtener().token, t.id, nota);
        cargar();
      } catch (e) {
        alert(e.message);
      }
    }));
  }
  return div;
}

function boton(texto, color, accion) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = texto;
  b.style.cssText = `padding:8px 12px;border:0;border-radius:6px;background:${color};color:#fff;font-weight:bold;cursor:pointer`;
  b.addEventListener("click", accion);
  return b;
}
