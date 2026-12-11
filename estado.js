// Estado compartido entre módulos. Todo vive en memoria hasta que se guarde el presupuesto.
export const estado = {
  config: null,   // respuesta de obtener_configuracion_cotizador_v56
  piezas: [],     // piezas agregadas al presupuesto actual
  proximoId: 1,
};
