import { api } from "./api.js";
import { sesion } from "./sesion.js";
import { abrir as abrirHistorial } from "./historial.js";

const $ = (id) => document.getElementById(id);
let temporizador = null;

export function iniciarAlertaTelefono() {
  const input = $("cli-tel");

  const caja = document.createElement("div");
  caja.id = "alerta-telefono";
  caja.style.cssText =
    "display:none;margin-top:6px;padding:10px;border-radius:8px;background:#fef2f2;" +
    "border:1px solid #b91c1c;color:#7f1d1d;font-size:12px;";
  input.closest(".cot-field").after(caja);

  input.addEventListener("input", () => {
    clearTimeout(temporizador);
    temporizador = setTimeout(revisar, 600);
  });
  input.addEventListener("change", revisar);
  input.addEventListener("blur", revisar);
}

async function revisar() {
  const caja = $("alerta-telefono");
  const telefono = $("cli-tel").value;

  if (telefono.replace(/\D/g, "").length < 8) {
    caja.style.display = "none";
    return;
  }

  try {
    const r = await api.buscarClienteTelefono(sesion.obtener().token, telefono);
    if (!r.existe) {
      caja.style.display = "none";
      return;
    }

    const ultima = r.ultima ? new Date(r.ultima).toLocaleDateString("es-AR") : "";
    const quien = r.propio ? "Cargado por vos" : `Cargado por ${r.vendedores}`;

    const titulo = document.createElement("b");
    titulo.textContent = "⚠ Este teléfono ya está en el sistema";

    const detalle = document.createElement("div");
    detalle.textContent =
      `${r.cliente || ""} · ${r.cantidad} presupuesto(s) · ${quien} · última vez ${ultima}`;

    caja.replaceChildren(titulo, detalle);

    if (r.puedeVer) {
      const boton = document.createElement("button");
      boton.type = "button";
      boton.textContent = "Ver historial de este cliente";
      boton.style.cssText =
        "margin-top:6px;padding:6px 10px;border:0;border-radius:6px;background:#087cf0;color:#fff;font-weight:bold;cursor:pointer";
      boton.addEventListener("click", () =>
        abrirHistorial(telefono.replace(/\D/g, "").slice(-10))
      );
      caja.append(boton);
    } else {
      const aviso = document.createElement("div");
      aviso.textContent = "No tenés acceso al detalle de este cliente.";
      caja.append(aviso);
    }

    caja.style.display = "block";
  } catch (e) {
    console.error("No se pudo verificar el teléfono del cliente:", e);
    caja.style.display = "none";
  }
}
