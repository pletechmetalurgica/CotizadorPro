// Formulario de pieza, tabla de piezas y acciones (editar, duplicar, eliminar).
// El precio se calcula siempre en Supabase (calcular_pieza_cotizador).
import { api } from "./api.js";
import { sesion } from "./sesion.js";
import { estado } from "./estado.js";
import { actualizarTotales } from "./resumen.js";

const $ = (id) => document.getElementById(id);
const dinero = (n) => "$" + Math.round(Number(n) || 0).toLocaleString("es-AR");

const ETIQUETA_PINTURA = {
  ninguna: "Chapa Cruda (Sin Pintura)",
  antioxido: "Aerosol o rodillo",
  electrostatica: "Electrostática Polvo",
};

const ETIQUETA_SERVICIO = {
  corte: "Corte Láser CNC",
  corte_plegado: "Corte y Plegado CNC",
  plegado: "Solo Plegado CNC",
  corte_lineal: "Corte lineal (sin diseño)",
};

export function iniciarPiezas() {
  const { materiales } = estado.config;

  $("p-material").replaceChildren(
    ...materiales.map((m) => new Option(m.nombre, m.codigo))
  );
  $("p-material").addEventListener("change", () => {
    cargarVariantes();
    cargarEspesores();
  });
  cargarVariantes();
  cargarEspesores();

  $("btn-agregar").addEventListener("click", agregarPieza);
  $("btn-limpiar").addEventListener("click", limpiarPiezas);

  renderizarPiezas();
}

function cargarVariantes() {
  const material = $("p-material").value;
  const variantes = estado.config.variantes.filter((v) => v.material === material);
  $("p-variante").replaceChildren(
    ...variantes.map((v) => new Option(v.nombre, v.variante))
  );
}

function etiquetaEspesor(e) {
  const mm = e.espesorMm != null
    ? `${Number(e.espesorMm).toFixed(2).replace(".", ",")} mm`
    : e.codigo;
  const texto = e.calibre ? `Calibre ${e.calibre} — ${mm}` : mm;
  return e.pendiente ? `${texto} ⚠` : texto;
}

function claveEspesor(e) {
  return e.espesorMm != null ? `mm:${e.espesorMm}` : `cod:${e.codigo}`;
}

function cargarEspesores() {
  const material = $("p-material").value;
  const espesores = estado.config.espesores.filter((e) => e.material === material);
  $("p-calibre").replaceChildren(
    ...espesores.map((e) => new Option(etiquetaEspesor(e), claveEspesor(e)))
  );
}

function leerEspesor() {
  const material = $("p-material").value;
  const clave = $("p-calibre").value;
  const espesor = estado.config.espesores.find(
    (e) => e.material === material && claveEspesor(e) === clave
  );
  if (!espesor) throw new Error("Seleccioná un espesor válido.");
  return {
    espesorMm: espesor.espesorMm != null ? Number(espesor.espesorMm) : null,
    codigoEspesor: espesor.codigo ?? null,
    espesorTexto: etiquetaEspesor(espesor).replace(" ⚠", ""),
  };
}

// Lee el formulario y separa lo que va al servidor de lo que solo es visual.
function leerFormulario() {
  const unidad = $("p-unidad").value;
  const factor = unidad === "mm" ? 1000 : 100;
  const altoIngresado = Number($("p-alto").value);
  const anchoIngresado = Number($("p-ancho").value);
  const alto = altoIngresado / factor;
  const ancho = anchoIngresado / factor;
  const cantidad = Math.max(1, parseInt($("p-cant").value, 10) || 1);
  const espesor = leerEspesor();

  if (!(alto > 0) || !(ancho > 0)) {
    throw new Error("Completá alto y ancho.");
  }

  const materialNombre = $("p-material").selectedOptions[0]?.text ?? "";

  return {
    descripcion: $("p-desc").value.trim() || materialNombre,
    materialNombre,
    material: $("p-material").value,
    variante: $("p-variante").value || "unica",
    ...espesor,
    alto,
    ancho,
    cantidad,
    servicio: $("p-servicio").value,
    origen: $("p-origen").value,
    pintura: $("p-pintura").value,
    pinturaDetalle: $("p-pintura-detalle").value.trim(),
    detalles: $("p-detalles").value.trim(),
    unidad,
    altoIngresado,
    anchoIngresado,
    medidaTexto: `${altoIngresado} × ${anchoIngresado} ${unidad}`,
  };
}

async function agregarPieza() {
  const boton = $("btn-agregar");
  boton.disabled = true;

  try {
    const datos = leerFormulario();
    const token = sesion.obtener().token;
    const calculo = await api.calcularPieza(token, datos);

    estado.piezas.push({
      id: estado.proximoId++,
      ...datos,
      calculo,
      precioUnit: calculo.precio_unit_calculado,
      manual: false,
      estadoProd: "pendiente",
    });

    renderizarPiezas();
    actualizarTotales();
  } catch (e) {
    alert(e.message);
  } finally {
    boton.disabled = false;
  }
}

// Vuelve la pieza al formulario para corregirla. La quita de la lista.
function editarPieza(pieza) {
  $("p-desc").value = pieza.descripcion;
  $("p-unidad").value = pieza.unidad || "cm";
  $("p-alto").value = pieza.altoIngresado;
  $("p-ancho").value = pieza.anchoIngresado;
  $("p-cant").value = pieza.cantidad;
  $("p-material").value = pieza.material;
  cargarVariantes();
  cargarEspesores();
  $("p-variante").value = pieza.variante;
  $("p-origen").value = pieza.origen;
  $("p-calibre").value = pieza.espesorMm != null
    ? `mm:${pieza.espesorMm}`
    : `cod:${pieza.codigoEspesor}`;
  $("p-servicio").value = pieza.servicio;
  $("p-pintura").value = pieza.pintura;
  $("p-pintura-detalle").value = pieza.pinturaDetalle;
  $("p-detalles").value = pieza.detalles;

  eliminarPieza(pieza.id);
}

function duplicarPieza(pieza) {
  estado.piezas.push({ ...pieza, id: estado.proximoId++ });
  renderizarPiezas();
  actualizarTotales();
}

function eliminarPieza(id) {
  estado.piezas = estado.piezas.filter((p) => p.id !== id);
  renderizarPiezas();
  actualizarTotales();
}

function limpiarPiezas() {
  if (!estado.piezas.length) return;
  if (!confirm("¿Borrar todas las piezas del presupuesto?")) return;
  estado.piezas = [];
  estado.presupuestoId = null;
  estado.folio = null;
  renderizarPiezas();
  actualizarTotales();
}

function celda(fila, contenido = "") {
  const td = fila.insertCell();
  if (contenido instanceof Node) td.appendChild(contenido);
  else td.textContent = contenido;
  return td;
}

function renderizarPiezas() {
  const tbody = $("cot-tabla-body");
  tbody.replaceChildren();

  if (!estado.piezas.length) {
    const fila = tbody.insertRow();
    const td = fila.insertCell();
    td.colSpan = 7;
    td.textContent = "No hay piezas cargadas.";
    return;
  }

  estado.piezas.forEach((p) => {
    const fila = tbody.insertRow();

    // Descripción
    const desc = document.createElement("div");
    const titulo = document.createElement("strong");
    titulo.textContent = p.descripcion + (p.calculo.pendiente ? " ⚠" : "");
    const detalle = document.createElement("small");
    detalle.textContent =
      `• Servicio: ${ETIQUETA_SERVICIO[p.servicio]} | ` +
      `Pintura: ${p.pinturaDetalle || ETIQUETA_PINTURA[p.pintura]} | ` +
      `Origen: ${p.origen === "cliente" ? "Cliente" : "Pletech"}`;
    desc.append(titulo, document.createElement("br"), detalle);
    if (p.calculo.pendiente) {
      const aviso = document.createElement("small");
      aviso.style.color = "#b45309";
      aviso.textContent = " Precio con valor a confirmar";
      desc.appendChild(aviso);
    }
    celda(fila, desc);

    celda(fila, p.materialNombre);
    celda(fila, p.medidaTexto);
    celda(fila, p.pinturaDetalle || ETIQUETA_PINTURA[p.pintura]);
    celda(fila, String(p.cantidad));

    // Subtotal + precio unitario editable
    const subtotal = document.createElement("div");
    const textoSubtotal = document.createElement("strong");
    textoSubtotal.textContent = dinero(p.precioUnit * p.cantidad);

    const bloque = document.createElement("div");
    const etiqueta = document.createElement("small");
    etiqueta.textContent = "PRECIO UNITARIO";
    const input = document.createElement("input");
    input.type = "number";
    input.value = String(p.precioUnit);
    input.addEventListener("change", () => {
      p.precioUnit = Number(input.value) || 0;
      p.manual = true;
      textoSubtotal.textContent = dinero(p.precioUnit * p.cantidad);
      actualizarTotales();
    });
    const calculado = document.createElement("small");
    calculado.textContent = `Calculado: ${dinero(p.calculo.precio_unit_calculado)}`;
    bloque.append(etiqueta, input, calculado);

    subtotal.append(textoSubtotal, bloque);
    celda(fila, subtotal);

    // Acciones
    const acciones = document.createElement("div");
    const estadoSel = document.createElement("select");
    ["pendiente", "en_proceso", "terminado"].forEach((v) =>
      estadoSel.add(new Option(v.replace("_", " "), v))
    );
    estadoSel.value = p.estadoProd;
    estadoSel.addEventListener("change", () => (p.estadoProd = estadoSel.value));

    const botones = [
      ["✏️", "Editar", () => editarPieza(p)],
      ["📑", "Duplicar", () => duplicarPieza(p)],
      ["❌", "Eliminar", () => eliminarPieza(p.id)],
    ].map(([icono, titulo, accion]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.title = titulo;
      b.textContent = icono;
      b.addEventListener("click", accion);
      return b;
    });

    acciones.append(estadoSel, ...botones);
    celda(fila, acciones);
  });
}
