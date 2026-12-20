import { api } from "./api.js";
import { sesion } from "./sesion.js";

const $ = (id) => document.getElementById(id);
const sesionActual = sesion.obtener();
const token = sesionActual?.token;

let precios = [];
let densidades = [];
let parametros = [];
let vendedores = [];
let historialRows = [];
let ventasRows = [];

const servicios = {
  corte: "Corte láser",
  corte_plegado: "Corte y plegado",
  plegado: "Solo plegado",
  corte_lineal: "Corte lineal (sin diseño)",
};

const materiales = {
  aluminio: "Aluminio",
  galvanizado: "Chapa Galvanizada",
  inoxidable: "Acero Inoxidable",
  laminado: "Chapa Laminada",
  semilla: "Chapa Semilla de Melón",
};

const origenes = {
  pletech: "Pletech",
  cliente: "Cliente",
};

function esc(texto) {
  return String(texto ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function dato(objeto, ...claves) {
  for (const clave of claves) {
    if (objeto?.[clave] != null) return objeto[clave];
  }
  return "";
}

function dinero(n) {
  return "$" + Math.round(Number(n) || 0).toLocaleString("es-AR");
}

function fechaEsAr(valor) {
  if (!valor) return "";
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? valor : fecha.toLocaleDateString("es-AR");
}

function tabla(encabezados, filas) {
  return `<div class="table-wrap"><table><thead><tr>${encabezados
    .map((texto) => `<th>${esc(texto)}</th>`)
    .join("")}</tr></thead><tbody>${filas}</tbody></table></div>`;
}

function mostrarError(error) {
  alert(error.message);
}

async function cargarPrecios() {
  try {
    precios = await api.adminPrecios(token);

    const grupos = new Map();
    precios.forEach((fila, i) => {
      const clave = `${fila.material}|${fila.variante}`;
      if (!grupos.has(clave)) {
        grupos.set(clave, { material: fila.material, variante: fila.variante, filas: [] });
      }
      grupos.get(clave).filas.push({ fila, i });
    });

    const bloques = [...grupos.values()].map((grupo) => {
      const nombreMaterial = materiales[grupo.material] || grupo.material;
      const sufijo = grupo.variante && grupo.variante !== "unica" ? ` · ${grupo.variante}` : "";

      const filas = grupo.filas.map(({ fila, i }) => `
        <tr>
          <td>${esc(servicios[fila.servicio] || fila.servicio)}</td>
          <td>${esc(origenes[fila.origen] || fila.origen)}</td>
          <td><input type="number" step="any" data-campo="precioKg" value="${esc(dato(fila, "precioKg", "precio_kg"))}" /></td>
          <td><input type="checkbox" data-campo="pendiente" ${fila.pendiente ? "checked" : ""} /></td>
          <td><input type="text" data-campo="nota" value="${esc(fila.nota)}" /></td>
          <td><button class="save" type="button" data-action="guardar-precio" data-index="${i}">Guardar</button><span class="status" data-status></span></td>
        </tr>`).join("");

      return `
        <details class="grupo-precios">
          <summary>${esc(nombreMaterial + sufijo)} <span class="cantidad">(${grupo.filas.length} precios)</span></summary>
          ${tabla(["Servicio", "Origen", "Precio $/kg", "Pendiente", "Nota", "Guardar"], filas)}
        </details>`;
    }).join("");

    $("contenido-precios").innerHTML = bloques;
  } catch (e) {
    mostrarError(e);
  }
}

async function cargarPesos() {
  try {
    densidades = await api.adminDensidades(token);

    const grupos = new Map();
    densidades.forEach((fila, i) => {
      if (!grupos.has(fila.material)) grupos.set(fila.material, []);
      grupos.get(fila.material).push({ fila, i });
    });

    const bloques = [...grupos.entries()].map(([material, lista]) => {
      const nombre = materiales[material] || material;

      const filas = lista.map(({ fila, i }) => {
        const espesor = fila.espesorMm != null
          ? `${Number(fila.espesorMm).toFixed(2).replace(".", ",")} mm`
          : fila.codigo;
        return `
          <tr>
            <td>${esc(fila.calibre ? `Calibre ${fila.calibre}` : "—")}</td>
            <td>${esc(espesor)}</td>
            <td><input type="number" step="any" data-campo="kgM2" value="${esc(dato(fila, "kgM2", "kg_m2"))}" /></td>
            <td><input type="checkbox" data-campo="pendiente" ${fila.pendiente ? "checked" : ""} /></td>
            <td><button class="save" type="button" data-action="guardar-peso" data-index="${i}">Guardar</button><span class="status" data-status></span></td>
          </tr>`;
      }).join("");

      return `
        <details class="grupo-precios">
          <summary>${esc(nombre)} <span class="cantidad">(${lista.length} espesores)</span></summary>
          ${tabla(["Calibre", "Espesor", "kg/m²", "Pendiente", "Guardar"], filas)}
        </details>`;
    }).join("");

    $("contenido-pesos").innerHTML = bloques;
  } catch (e) {
    mostrarError(e);
  }
}

async function cargarParametros() {
  try {
    parametros = await api.adminParametros(token);
    const filas = parametros.map((fila, i) => `
      <tr>
        <td>${esc(fila.clave)}</td>
        <td><input type="text" data-campo="valor" value="${esc(fila.valor)}" /></td>
        <td>${esc(fila.unidad)}</td>
        <td>${esc(fila.descripcion)}</td>
        <td><input type="checkbox" data-campo="pendiente" ${fila.pendiente ? "checked" : ""} /></td>
        <td><button class="save" type="button" data-action="guardar-parametro" data-index="${i}">Guardar</button><span class="status" data-status></span></td>
      </tr>`).join("");
    $("contenido-parametros").innerHTML =
      '<p class="notice">Cambiar estos valores afecta a todos los presupuestos nuevos.</p>' +
      tabla(["Clave", "Valor", "Unidad", "Descripción", "Pendiente", "Guardar"], filas);
  } catch (e) {
    mostrarError(e);
  }
}

async function cargarVendedores() {
  try {
    vendedores = await api.adminVendedores(token);
    actualizarFiltroVendedores();
    const filas = vendedores.map((fila, i) => `
      <tr>
        <td>${esc(fila.nombre)}</td>
        <td>${esc(fila.usuario)}</td>
        <td>${esc(fila.prefijo)}</td>
        <td><input type="checkbox" data-campo="esAdmin" ${fila.esAdmin ? "checked" : ""} /></td>
        <td><input type="checkbox" data-campo="activo" ${fila.activo ? "checked" : ""} /></td>
        <td><button class="save" type="button" data-action="guardar-vendedor" data-index="${i}">Guardar</button><span class="status" data-status></span></td>
        <td><button class="primary" type="button" data-action="cambiar-password" data-index="${i}">Cambiar</button></td>
      </tr>`).join("");
    $("contenido-vendedores").innerHTML = tabla(
      ["Nombre", "Usuario", "Prefijo", "Admin", "Activo", "Guardar", "Contraseña"],
      filas
    );
  } catch (e) {
    mostrarError(e);
  }
}

function actualizarFiltroVendedores() {
  $("f-vendedor").replaceChildren(
    new Option("Todos", ""),
    ...vendedores.map((vendedor) => new Option(vendedor.nombre, vendedor.nombre))
  );
  $("aud-vendedor").replaceChildren(
    new Option("Todos", ""),
    ...vendedores.map((v) => new Option(v.nombre, v.nombre))
  );
}

async function cargarOpcionesVendedores() {
  try {
    vendedores = await api.adminVendedores(token);
    actualizarFiltroVendedores();
  } catch (e) {
    mostrarError(e);
  }
}

function piezaHtml(pieza) {
  const cantidad = Number(pieza.cantidad) || 0;
  const precio = Number(pieza.precioUnit) || 0;
  const calculado = Number(pieza.precioUnitCalculado);
  const manual = precio !== calculado;
  const medida = `${dato(pieza, "altoIngresado")} × ${dato(pieza, "anchoIngresado")} ${esc(pieza.unidad)}`;
  return `<li>${esc(pieza.descripcion)} — ${esc(pieza.material)} — ${medida} — ${esc(cantidad)} u. — ${dinero(precio)} c/u — ${dinero(precio * cantidad)}${manual ? ' <span class="manual">manual</span>' : ""}</li>`;
}

function opcionesEstado(estado) {
  const opciones = [
    ["pendiente", "pendiente"],
    ["en_proceso", "en proceso"],
    ["terminado", "terminado"],
    ["vendido", "vendido"],
    ["seña", "Pagó seña"],
    ["pago_completo", "Pago completo"],
    ["anulado", "anulado"],
  ];
  return opciones
    .map(([valor, texto]) => `<option value="${valor}" ${estado === valor ? "selected" : ""}>${texto}</option>`)
    .join("");
}

function filasHistorial(rows, lista) {
  return rows.map((fila, i) => {
    const cliente = dato(fila, "clienteNombre", "cliente_nombre") ||
      dato(fila.datos?.cliente, "nombre") || dato(fila, "cliente");
    const cuit = dato(fila, "clienteCuit", "cliente_cuit") ||
      dato(fila.datos?.cliente, "cuit");
    const vendedor = dato(fila, "vendedorNombre", "vendedor_nombre", "vendedor");
    const piezas = fila.datos?.piezas || [];
    const detalle = `<details><summary>Ver (${esc(piezas.length)})</summary><ul class="pieces">${piezas.map(piezaHtml).join("")}</ul></details>`;
    const id = dato(fila, "id");
    const estado = dato(fila, "estadoFlujo", "estado_flujo");
    return `<tr>
      <td>${esc(dato(fila, "folioTexto", "folio_texto", "folio"))}</td>
      <td>${esc(fila.creado_at ? new Date(fila.creado_at).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" }) : "")}</td>
      <td>${esc(cliente)}</td>
      <td>${esc(cuit)}</td>
      <td>${esc(dato(fila, "telefono") || "—")}</td>
      <td>${esc(vendedor)}</td>
      <td>${esc(dinero(dato(fila, "total")))}</td>
      <td style="color:${Number(dato(fila, "pagado")) > 0 ? "#15803d" : "#64748b"}"><b>${dinero(dato(fila, "pagado"))}</b></td>
      <td style="color:${Number(dato(fila, "saldo")) > 0 ? "#b91c1c" : "#15803d"}"><b>${dinero(Math.max(0, Number(dato(fila, "saldo"))))}</b></td>
      <td><select data-action="cambiar-estado" data-lista="${lista}" data-index="${i}" data-id="${esc(id)}">${opcionesEstado(estado)}</select></td>
      <td>${detalle}</td>
    </tr>`;
  }).join("");
}

function filtrosHistorial() {
  return {
    desde: $("hist-desde").value,
    hasta: $("hist-hasta").value,
    vendedor: $("f-vendedor").value,
    estado: $("hist-estado").value,
    texto: $("f-texto").value.trim(),
  };
}

function renderHistorial() {
  const filas = filasHistorial(historialRows, "historial");
  $("contenido-historial").innerHTML =
    '<button class="export" id="hist-exportar" type="button">Exportar CSV</button>' +
    tabla(["Folio", "Fecha", "Cliente", "CUIT", "Teléfono", "Vendedor", "Total", "Pagado", "Saldo", "Estado", "Detalle"], filas);
}

async function buscarHistorial() {
  try {
    historialRows = await api.adminHistorial(token, filtrosHistorial());
    renderHistorial();
  } catch (e) {
    mostrarError(e);
  }
}

async function cargarVentas() {
  const filtros = {
    desde: $("ventas-desde").value,
    hasta: $("ventas-hasta").value,
  };
  let resumen;
  try {
    resumen = await api.adminResumenVentas(token, filtros);
  } catch (e) {
    mostrarError(e);
    return;
  }

  try {
    ventasRows = await api.adminHistorial(token, { ...filtros, estado: "vendido" });
  } catch (e) {
    mostrarError(e);
    return;
  }

  const filasResumen = resumen.map((fila) => `
    <tr>
      <td>${esc(fila.vendedor)}</td>
      <td>${esc(fila.presupuestos)}</td>
      <td>${esc(fila.ventas)}</td>
      <td>${esc(dinero(fila.presupuestado))}</td>
      <td>${esc(dinero(fila.vendido))}</td>
    </tr>`).join("");
  $("contenido-ventas").innerHTML =
    '<h3>Resumen por vendedor</h3>' +
    tabla(["Vendedor", "Presupuestos", "Ventas", "Presupuestado", "Vendido"], filasResumen) +
    '<h3>Presupuestos vendidos</h3>' +
    tabla(["Folio", "Fecha", "Cliente", "CUIT", "Vendedor", "Total", "Pagado", "Saldo", "Estado", "Detalle"], filasHistorial(ventasRows, "ventas"));
}

async function cargarClientes() {
  const filtros = {
    texto: $("cli-texto").value.trim(),
    desde: $("cli-desde").value,
    hasta: $("cli-hasta").value,
  };
  try {
    const clientes = await api.adminClientes(token, filtros);
    const filas = clientes.map((fila) => `
      <tr>
        <td>${esc(fila.cliente || "Sin nombre")}</td>
        <td>${esc(fila.folios)}</td>
        <td>${esc(fila.cuit)}</td>
        <td>${esc(fila.telefono)}</td>
        <td>${esc(fila.email)}</td>
        <td>${esc(fila.presupuestos)}</td>
        <td>${esc(fila.ventas)}</td>
        <td>${esc(dinero(fila.totalVendido))}</td>
        <td>${esc(fila.vendedores)}</td>
        <td>${esc(fechaEsAr(fila.ultimaActividad))}</td>
      </tr>`).join("");
    $("contenido-clientes").innerHTML = tabla(
      ["Cliente", "Presupuestos (N°)", "CUIT", "Teléfono", "Email", "Cant.", "Ventas", "Total vendido", "Vendedores", "Última actividad"],
      filas
    );
  } catch (e) {
    mostrarError(e);
  }
}

const TIPOS_AUDITORIA = {
  creado: "Creado", editado: "Editado", estado: "Cambio de estado",
  pago: "Pago", envio: "Envío", nota: "Nota",
};

async function cargarAuditoria() {
  const f = {
    desde: $("aud-desde").value,
    hasta: $("aud-hasta").value,
    vendedor: $("aud-vendedor").value,
    tipo: $("aud-tipo").value,
    texto: $("aud-texto").value.trim(),
  };
  try {
    const filas = await api.adminAuditoria(token, f);
    const cuerpo = filas.map((fila) => `
      <tr>
        <td>${esc(fechaHora(fila.creado_at))}</td>
        <td>${esc(fila.folio_texto)}</td>
        <td>${esc(fila.cliente || "—")}</td>
        <td>${esc(fila.vendedor || "—")}</td>
        <td>${esc(TIPOS_AUDITORIA[fila.tipo] || fila.tipo)}</td>
        <td>${esc(fila.detalle || "")}</td>
        <td>${esc(fila.nota || "")}</td>
      </tr>`).join("");
    $("contenido-auditoria").innerHTML = tabla(
      ["Fecha y hora", "Folio", "Cliente", "Vendedor", "Acción", "Detalle", "Nota"],
      cuerpo
    );
  } catch (e) {
    mostrarError(e);
  }
}

function fechaHora(valor) {
  if (!valor) return "";
  return new Date(valor).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" });
}

function exportarHistorial() {
  const columnas = ["Folio", "Fecha", "Cliente", "CUIT", "Vendedor", "Total", "Estado"];
  const filas = historialRows.map((fila) => [
    dato(fila, "folioTexto", "folio_texto", "folio"),
    fechaEsAr(dato(fila, "fecha", "creadoEn", "created_at")),
    dato(fila, "clienteNombre", "cliente_nombre") || dato(fila.datos?.cliente, "nombre") || dato(fila, "cliente"),
    dato(fila, "clienteCuit", "cliente_cuit") || dato(fila.datos?.cliente, "cuit"),
    dato(fila, "vendedorNombre", "vendedor_nombre", "vendedor"),
    dinero(dato(fila, "total")),
    dato(fila, "estado"),
  ]);
  const csv = [columnas, ...filas]
    .map((fila) => fila.map((celda) => `"${String(celda ?? "").replaceAll('"', '""')}"`).join(";"))
    .join("\r\n");
  const fecha = new Date();
  const nombre = `historial_${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, "0")}-${String(fecha.getDate()).padStart(2, "0")}.csv`;
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  enlace.download = nombre;
  enlace.click();
  URL.revokeObjectURL(enlace.href);
}

async function manejarAccion(evento) {
  const objetivo = evento.target.closest("[data-action]");
  if (!objetivo) return;
  const indice = Number(objetivo.dataset.index);
  const filaHtml = objetivo.closest("tr");
  const estadoTexto = filaHtml.querySelector("[data-status]");

  try {
    if (objetivo.dataset.action === "guardar-precio") {
      const fila = precios[indice];
      await api.adminGuardarPrecio(token, {
        material: fila.material,
        variante: fila.variante,
        servicio: fila.servicio,
        origen: fila.origen,
        precioKg: Number(filaHtml.querySelector('[data-campo="precioKg"]').value),
        pendiente: filaHtml.querySelector('[data-campo="pendiente"]').checked,
        nota: filaHtml.querySelector('[data-campo="nota"]').value,
      });
      estadoTexto.textContent = "Guardado";
    } else if (objetivo.dataset.action === "guardar-peso") {
      const fila = densidades[indice];
      await api.adminGuardarDensidad(
        token,
        fila.id,
        Number(filaHtml.querySelector('[data-campo="kgM2"]').value),
        filaHtml.querySelector('[data-campo="pendiente"]').checked
      );
      estadoTexto.textContent = "Guardado";
    } else if (objetivo.dataset.action === "guardar-parametro") {
      const fila = parametros[indice];
      await api.adminGuardarParametro(
        token,
        fila.clave,
        filaHtml.querySelector('[data-campo="valor"]').value,
        filaHtml.querySelector('[data-campo="pendiente"]').checked
      );
      estadoTexto.textContent = "Guardado";
    } else if (objetivo.dataset.action === "guardar-vendedor") {
      const fila = vendedores[indice];
      await api.adminSetVendedor(token, {
        id: fila.id,
        activo: filaHtml.querySelector('[data-campo="activo"]').checked,
        esAdmin: filaHtml.querySelector('[data-campo="esAdmin"]').checked,
      });
      estadoTexto.textContent = "Guardado";
    } else if (objetivo.dataset.action === "cambiar-password") {
      const nueva = prompt("Ingresá la nueva contraseña (mínimo 8 caracteres).");
      if (nueva === null) return;
      if (nueva.length < 8) {
        alert("La contraseña debe tener al menos 8 caracteres.");
        return;
      }
      await api.adminCambiarPassword(token, vendedores[indice].id, nueva);
      alert("Contraseña actualizada.");
    } else if (objetivo.dataset.action === "cambiar-estado") {
      const rows = objetivo.dataset.lista === "ventas" ? ventasRows : historialRows;
      const fila = rows[indice];
      const anterior = fila.estado_flujo;
      const estadoNuevo = objetivo.value;

      const clave = prompt("Confirmá con tu contraseña de admin:");
      if (!clave) {
        objetivo.value = anterior;
        return;
      }

      const nota = prompt("Nota para este cambio (opcional, la ve el admin en Auditoría):", "");
      if (nota === null) {
        objetivo.value = anterior;
        return;
      }
      const pago = { password: clave, nota };
      let estadoFinal = estadoNuevo;

      if (estadoNuevo === "seña" || estadoNuevo === "pago_completo") {
        const monto = Number(prompt(estadoNuevo === "seña" ? "Monto de la seña:" : "Monto pagado:"));
        if (!(monto > 0)) {
          objetivo.value = anterior;
          return;
        }
        pago.estado = estadoNuevo;
        pago.monto = monto;
        pago.medio = prompt("Medio de pago (ej: transferencia, efectivo):", "transferencia") || "";
        estadoFinal = "vendido";
      }

      await api.adminCambiarEstado(token, fila.id, estadoFinal, pago);
      fila.estado_flujo = estadoFinal;
    }
  } catch (e) {
    mostrarError(e);
  }
}

function activarTabs() {
  const cargar = {
    precios: cargarPrecios,
    pesos: cargarPesos,
    parametros: cargarParametros,
    vendedores: cargarVendedores,
    historial: async () => {
      await cargarOpcionesVendedores();
      await buscarHistorial();
    },
    ventas: cargarVentas,
    clientes: cargarClientes,
    auditoria: cargarAuditoria,
  };

  document.querySelectorAll("[data-tab]").forEach((boton) => {
    boton.addEventListener("click", () => {
      document.querySelectorAll("[data-tab]").forEach((item) =>
        item.classList.toggle("active", item === boton)
      );
      document.querySelectorAll(".panel").forEach((panel) =>
        panel.classList.toggle("active", panel.id === boton.dataset.tab)
      );
      cargar[boton.dataset.tab]();
    });
  });
  $("hist-buscar").addEventListener("click", buscarHistorial);
  $("ventas-actualizar").addEventListener("click", cargarVentas);
  $("cli-buscar").addEventListener("click", cargarClientes);
  $("aud-buscar").addEventListener("click", cargarAuditoria);
  $("cli-texto").addEventListener("keydown", (e) => {
    if (e.key === "Enter") cargarClientes();
  });
  document.body.addEventListener("click", (evento) => {
    if (evento.target.closest("#hist-exportar")) exportarHistorial();
    else manejarAccion(evento);
  });
  document.body.addEventListener("change", (evento) => {
    if (evento.target.matches('[data-action="cambiar-estado"]')) manejarAccion(evento);
  });
}

async function iniciar() {
  if (!token) {
    alert("Solo administradores.");
    location.href = "index.html";
    return;
  }
  try {
    const admin = await api.esAdmin(token);
    if (!admin) {
      alert("Solo administradores.");
      location.href = "index.html";
      return;
    }
  } catch {
    alert("Solo administradores.");
    location.href = "index.html";
    return;
  }
  activarTabs();
  await cargarOpcionesVendedores();
  await cargarPrecios();
}

iniciar();
