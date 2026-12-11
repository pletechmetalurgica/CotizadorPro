// Guarda solo el token y el nombre visible del vendedor en este navegador.
// Claves nuevas: el sistema anterior usaba pletech_sb_token y pletech_sb_seller.
const CLAVE_TOKEN = "pletech_cot_v2_token";
const CLAVE_NOMBRE = "pletech_cot_v2_nombre";

export const sesion = {
  obtener() {
    const token = localStorage.getItem(CLAVE_TOKEN);
    if (!token) return null;
    return { token, nombre: localStorage.getItem(CLAVE_NOMBRE) || "" };
  },

  guardar(token, nombre) {
    localStorage.setItem(CLAVE_TOKEN, token);
    localStorage.setItem(CLAVE_NOMBRE, nombre);
  },

  borrar() {
    localStorage.removeItem(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_NOMBRE);
  },
};