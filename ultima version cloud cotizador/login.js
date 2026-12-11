import { api } from "./api.js";
import { sesion } from "./sesion.js";

// Lista de vendedores activos. Para agregar uno nuevo: crear_vendedor() en SQL y sumarlo acá.
const VENDEDORES = [
  { usuario: "kevin", nombre: "Kevin" },
  { usuario: "marce", nombre: "Marce" },
  { usuario: "romi",  nombre: "Romi" },
  { usuario: "rodrigo", nombre: "Rodrigo" },
  { usuario: "pablo", nombre: "Pablo" },
  { usuario: "nico",  nombre: "Nico" },
];

export function mostrarLogin(alIngresar) {
  if (document.getElementById("pletech-login")) return;

  const modal = document.createElement("div");
  modal.id = "pletech-login";
  modal.style.cssText =
    "position:fixed;inset:0;z-index:99999;background:#172033dd;" +
    "display:flex;align-items:center;justify-content:center;padding:20px;";

  modal.innerHTML = `
    <div style="background:white;padding:28px;border-radius:12px;width:100%;max-width:360px">
      <h2>Ingreso de vendedor</h2>
      <label for="login-usuario">Usuario</label>
      <select id="login-usuario" style="width:100%;height:auto;padding:12px;margin:8px 0">
        ${VENDEDORES.map((v) => `<option value="${v.usuario}">${v.nombre}</option>`).join("")}
      </select>
      <label for="login-password">Contraseña</label>
      <input id="login-password" type="password" placeholder="Ingresá tu contraseña"
             style="width:100%;box-sizing:border-box;padding:12px;margin:8px 0">
      <button id="login-ingresar" type="button"
              style="width:100%;padding:12px;background:#0284c7;color:white;border:0;border-radius:6px;font-weight:bold">
        INGRESAR
      </button>
      <p id="login-error" style="color:#b91c1c"></p>
    </div>`;

  document.body.appendChild(modal);

  const boton = document.getElementById("login-ingresar");
  const error = document.getElementById("login-error");
  const password = document.getElementById("login-password");

  async function ingresar() {
    const usuario = document.getElementById("login-usuario").value;
    const clave = password.value;

    if (!clave) {
      error.textContent = "Ingresá tu contraseña.";
      return;
    }

    boton.disabled = true;
    boton.textContent = "CONECTANDO...";
    error.textContent = "";

    try {
      const respuesta = await api.login(usuario, clave);
      sesion.guardar(respuesta.token, respuesta.nombre);
      modal.remove();
      await alIngresar(respuesta.token, respuesta.nombre);
    } catch (e) {
      error.textContent = e.message || "No se pudo iniciar sesión.";
      boton.disabled = false;
      boton.textContent = "INGRESAR";
    }
  }

  boton.addEventListener("click", ingresar);
  password.addEventListener("keydown", (e) => {
    if (e.key === "Enter") ingresar();
  });
  password.focus();
}