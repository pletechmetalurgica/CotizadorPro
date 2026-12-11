// Datos fijos que aparecen en el presupuesto impreso. Editar acá si cambian.
export const EMPRESA = {
  razon: "DAKEU S.R.L.",
  cuit: "30-71840302-9",
  fabrica: "Felipe Pastre 2135, Hurlingham, BA",
  contacto: "+54 9 11 5103 8525",
  email: "ventas@pletech.com.ar",
  web: "www.pletech.com.ar",
  firmaTaller: "DAKEU S.R.L. / PLETECH METALÚRGICA",
  firmaVendedor: "Pletech Metalúrgica",
};

// Clave = texto exacto del select "Cuenta para recibir la transferencia".
// "COMPLETAR" hay que reemplazarlo con los datos reales de la cooperativa.
export const CUENTAS = {
  "Supervielle Santander": {
    banco: "Supervielle",
    cuenta: "CCS ARS044-4435303-1",
    cbu: "0270044120044353030013",
  },
  "Cooperativa Cuenta DNI": {
    banco: "Cooperativa",
    cuenta: "COMPLETAR",
    cbu: "COMPLETAR",
  },
};