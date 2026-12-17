import { api } from "./api.js";
import { sesion } from "./sesion.js";
import { estado } from "./estado.js";

const $ = (id) => document.getElementById(id);

function construirDatos() {
  return {
    cliente: {
      nombre: $("cli-nombre").value.trim(),
      cuit: $("cli-cuit").value.trim(),
      telefono: $("cli-tel").value.trim(),
      email: $("cli-email").value.trim(),
      domicilio: $("cli-domicilio").value.trim(),
    },
    piezas: estado.piezas.map((p) => ({
      descripcion: p.descripcion,
      material: p.material,
      variante: p.variante,
      espesorMm: p.espesorMm,
      codigoEspesor: p.codigoEspesor,
      alto: p.alto,
      ancho: p.ancho,
      cantidad: p.cantidad,
      servicio: p.servicio,
      origen: p.origen,
      pintura: p.pintura,
      pinturaDetalle: p.pinturaDetalle,
      detalles: p.detalles,
      unidad: p.unidad,
      medidaTexto: p.medidaTexto,
      precioUnitManual: p.manual ? p.precioUnit : null,
    })),
    medio_pago: $("medio-pago").selectedOptions[0]?.text ?? "",
    cond_pago: $("cond-pago").selectedOptions[0]?.text ?? "",
    cuenta: $("cuenta-cobro").value,
    iva_modo: $("iva-modo").value,
    desc_tipo: $("desc-tipo").value,
    desc_valor: Number($("desc-valor").value) || 0,
    aj_tipo: $("aj-tipo").value,
    aj_valor: Number($("aj-valor").value) || 0,
    env_tarifa: $("env-tarifa").selectedOptions[0]?.text ?? "",
    env_monto: Number($("env-monto").value) || 0,
    palet_manual: $("palet-manual").checked,
    vence: $("fecha-vto").value || null,
    plazo: $("plazo").value.trim(),
    observaciones: $("observaciones").value.trim(),
  };
}

export async function asegurarGuardado() {
  if (!estado.piezas.length) {
    alert("Agregá al menos una pieza antes de guardar.");
    return null;
  }
  if (!$("cli-nombre").value.trim()) {
    alert("Completá el nombre o razón social del cliente.");
    return null;
  }
  if ($("cli-tel").value.replace(/\D/g, "").length < 8) {
    alert("Cargá el teléfono del cliente (al menos 8 números). Es obligatorio para guardar, imprimir y enviar.");
    $("cli-tel").focus();
    return null;
  }

  const r = await api.guardarPresupuesto(
    sesion.obtener().token,
    construirDatos(),
    estado.presupuestoId ?? null
  );
  estado.presupuestoId = r.id;
  estado.folio = r.folio_texto;
  return r;
}

async function guardarPresupuesto() {
  const boton = $("btn-guardar");
  boton.disabled = true;
  try {
    const r = await asegurarGuardado();
    if (r) {
      alert(
        `Presupuesto ${r.numero} guardado. Total: $${Math.round(r.total).toLocaleString("es-AR")}`
      );
    }
  } catch (e) {
    alert(e.message);
  } finally {
    boton.disabled = false;
  }
}

export function iniciarGuardado() {
  const boton = $("btn-guardar");
  boton.disabled = false;
  boton.addEventListener("click", guardarPresupuesto);
}
