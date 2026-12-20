// Punto de entrada. Solo orquesta: no tiene cálculos ni consultas directas.
import { api } from "./api.js";
import { sesion } from "./sesion.js";
import { estado } from "./estado.js";
import { mostrarLogin } from "./login.js";
import { iniciarPiezas } from "./piezas.js";
import { iniciarResumen } from "./resumen.js";
import { iniciarWhatsapp } from "./whatsapp.js";
import { iniciarImpresion } from "./imprimir.js";
import { iniciarGuardado } from "./guardar.js";
import { iniciarSecciones } from "./secciones.js";
import { iniciarHistorial } from "./historial.js";
import { iniciarAlertaTelefono } from "./alertas.js";
import { iniciarDiseno } from "./diseno.js";

const $ = (id) => document.getElementById(id);

async function iniciarApp(token, nombre) {
  mostrarBarraSesion(nombre, "Cargando costos...");

  try {
    estado.config = await api.configuracion(token);
    estado.cuentas = await api.listarCuentas(token);
  } catch (e) {
    // Si la sesión venció o el token es inválido, volvemos al login.
    sesion.borrar();
    alert(`No se pudo cargar la configuración: ${e.message}`);
    mostrarLogin(iniciarApp);
    return;
  }

  $("vendedor-nombre").value = nombre;
  api.colaDiseno(token)
    .then(() => { $("btn-diseno").hidden = false; })
    .catch((e) => console.error("No se pudo verificar el acceso a la cola de diseño:", e));
  fijarVencimiento();
  $("fecha-entrega").value = fechaDentroDe(14);
  $("cuenta-cobro").replaceChildren(
    ...estado.cuentas.map((c) => new Option(c.titulo, c.clave))
  );
  api.esAdmin(token)
    .then((ok) => { $("btn-admin").hidden = !ok; })
    .catch((e) => console.error("No se pudo verificar el acceso de administrador:", e));
  iniciarPiezas();
  iniciarResumen();
  iniciarWhatsapp();
  iniciarImpresion();
  iniciarHistorial();
  iniciarDiseno();
  iniciarAlertaTelefono();
  iniciarSecciones();
  iniciarGuardado();
  mostrarBarraSesion(nombre, "Costos cargados", token);
}

function mostrarBarraSesion(nombre, mensaje, token = null) {
  let barra = $("estado-sesion");
  if (!barra) {
    barra = document.createElement("div");
    barra.id = "estado-sesion";
    barra.style.cssText =
      "position:fixed;bottom:12px;right:12px;z-index:1000;background:#0f172a;" +
      "color:white;padding:10px 14px;border-radius:8px;font-size:13px;";
    document.body.appendChild(barra);
  }

  barra.replaceChildren();
  const texto = document.createElement("span");
  texto.textContent = `Sesión: ${nombre} · ${mensaje}`;
  barra.appendChild(texto);

  if (token) {
    const salir = document.createElement("button");
    salir.type = "button";
    salir.textContent = "Salir";
    salir.style.marginLeft = "10px";
    salir.addEventListener("click", async () => {
      try {
        await api.logout(token);
      } finally {
        sesion.borrar();
        location.reload();
      }
    });
    barra.appendChild(salir);
  }
}

function fechaDentroDe(dias) {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dia}`;
}

function fijarVencimiento() {
  $("fecha-vto").value = fechaDentroDe(7);
}

document.addEventListener("DOMContentLoaded", () => {
  const activa = sesion.obtener();
  if (activa) {
    iniciarApp(activa.token, activa.nombre);
  } else {
    mostrarLogin(iniciarApp);
  }
});