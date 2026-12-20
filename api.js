// Única capa que habla con Supabase. Si cambia la base, solo se toca este archivo.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";

async function rpc(nombre, parametros = {}) {
  const respuesta = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${nombre}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
    },
    body: JSON.stringify(parametros),
  });

  const texto = await respuesta.text();
  let datos = null;
  try {
    datos = texto ? JSON.parse(texto) : null;
  } catch {
    datos = { message: texto };
  }

  if (!respuesta.ok) {
    throw new Error(datos?.message || `Error ${respuesta.status} en ${nombre}`);
  }
  return datos;
}

export const api = {
  login: (usuario, password) =>
    rpc("login_cotizador", { p_usuario: usuario, p_password: password }),

  logout: (token) =>
    rpc("cerrar_sesion_cotizador", { p_token: token }),

  configuracion: (token) =>
    rpc("obtener_configuracion_cotizador_v56", { p_token: token }),

  // d = { material, variante, espesorMm, alto, ancho, cantidad, servicio, origen, pintura }
  calcularPieza: (token, d) =>
    rpc("calcular_pieza_cotizador", {
      p_token: token,
      p_material: d.material,
      p_variante: d.variante,
      p_espesor_mm: d.espesorMm,
      p_codigo_espesor: d.codigoEspesor,
      p_alto_m: d.alto,
      p_ancho_m: d.ancho,
      p_cantidad: d.cantidad,
      p_servicio: d.servicio,
      p_origen: d.origen,
      p_pintura: d.pintura,
    }),

  // items = [{ alto, ancho, cantidad, peso_unit_kg }]
  calcularPalet: (token, items, manual) =>
    rpc("calcular_palet_cotizador", {
      p_token: token,
      p_items: items,
      p_manual: manual,
    }),

  guardarPresupuesto: (token, datos, id = null) =>
    rpc("guardar_presupuesto_cotizador", { p_token: token, p_datos: datos, p_id: id }),

  esAdmin: (token) => rpc("es_admin_cotizador", { p_token: token }),

  adminVendedores: (token) => rpc("admin_vendedores", { p_token: token }),

  adminSetVendedor: (token, v) =>
    rpc("admin_set_vendedor", {
      p_token: token, p_id: v.id, p_activo: v.activo, p_es_admin: v.esAdmin,
    }),

  adminCambiarPassword: (token, id, nueva) =>
    rpc("admin_cambiar_password", { p_token: token, p_id: id, p_nueva: nueva }),

  adminPrecios: (token) => rpc("admin_precios", { p_token: token }),

  adminGuardarPrecio: (token, d) =>
    rpc("admin_guardar_precio", {
      p_token: token, p_material: d.material, p_variante: d.variante,
      p_servicio: d.servicio, p_origen: d.origen, p_precio_kg: d.precioKg,
      p_pendiente: d.pendiente, p_nota: d.nota ?? null,
    }),

  adminDensidades: (token) => rpc("admin_densidades", { p_token: token }),

  adminGuardarDensidad: (token, id, kgM2, pendiente) =>
    rpc("admin_guardar_densidad", {
      p_token: token, p_id: id, p_kg_m2: kgM2, p_pendiente: pendiente,
    }),

  adminParametros: (token) => rpc("admin_parametros", { p_token: token }),

  adminGuardarParametro: (token, clave, valor, pendiente) =>
    rpc("admin_guardar_parametro", {
      p_token: token, p_clave: clave, p_valor: valor, p_pendiente: pendiente,
    }),

  adminHistorial: (token, f = {}) =>
    rpc("admin_historial", {
      p_token: token, p_desde: f.desde || null, p_hasta: f.hasta || null,
      p_vendedor: f.vendedor || null, p_estado: f.estado || null, p_texto: f.texto || null,
    }),

  adminCambiarEstado: (token, id, estado, pago = {}) =>
    rpc("admin_cambiar_estado", {
      p_token: token,
      p_id: id,
      p_estado: estado,
      p_pago_estado: pago.estado ?? null,
      p_pago_monto: pago.monto ?? null,
      p_pago_medio: pago.medio ?? null,
      p_password: pago.password ?? null,
      p_nota: pago.nota ?? null,
    }),

  adminResumenVentas: (token, f = {}) =>
    rpc("admin_resumen_ventas", {
      p_token: token, p_desde: f.desde || null, p_hasta: f.hasta || null,
    }),

  adminClientes: (token, f = {}) =>
    rpc("admin_clientes", {
      p_token: token,
      p_texto: f.texto || null,
      p_desde: f.desde || null,
      p_hasta: f.hasta || null,
    }),

  listarVendedoresLogin: () => rpc("listar_vendedores_login", {}),

  listarCuentas: (token) => rpc("listar_cuentas_cotizador", { p_token: token }),

  misPresupuestos: (token, buscar = "") =>
    rpc("mis_presupuestos", { p_token: token, p_buscar: buscar }),

  cambiarEstadoPresupuesto: (token, id, estado, pago = {}) =>
    rpc("cambiar_estado_presupuesto", {
      p_token: token, p_id: id, p_estado: estado,
      p_pago_estado: pago.estado ?? null,
      p_pago_monto: pago.monto ?? null,
      p_pago_medio: pago.medio ?? null,
      p_nota: pago.nota ?? null,
    }),

  buscarClienteTelefono: (token, telefono) =>
    rpc("buscar_cliente_telefono", { p_token: token, p_telefono: telefono }),

  registrarEnvio: (token, id, medio) =>
    rpc("registrar_envio", { p_token: token, p_id: id, p_medio: medio }),

  detalleHistorial: (token, id) =>
    rpc("detalle_presupuesto", { p_token: token, p_id: id }),

  adminAuditoria: (token, f = {}) =>
    rpc("admin_auditoria", {
      p_token: token,
      p_desde: f.desde || null,
      p_hasta: f.hasta || null,
      p_vendedor: f.vendedor || null,
      p_tipo: f.tipo || null,
      p_texto: f.texto || null,
    }),

  colaDiseno: (token) => rpc("cola_diseno", { p_token: token }),

  tomarDiseno: (token, id) => rpc("tomar_diseno", { p_token: token, p_id: id }),

  disenoTerminado: (token, id, nota) =>
    rpc("diseno_terminado", { p_token: token, p_id: id, p_nota: nota ?? null }),
};