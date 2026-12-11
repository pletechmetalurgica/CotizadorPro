const $ = (id) => document.getElementById(id);

export function mostrarSeccion(nombre) {
  document.querySelectorAll(".seccion").forEach((s) => {
    s.classList.toggle("activa", s.dataset.seccion === nombre);
  });
  document.querySelectorAll(".nav-item").forEach((b) => {
    b.classList.toggle("activa", b.dataset.ir === nombre);
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
}

export function iniciarSecciones() {
  document.querySelectorAll("[data-ir]").forEach((el) => {
    el.addEventListener("click", () => mostrarSeccion(el.dataset.ir));
  });
  $("env-tarifa").addEventListener("change", sincronizarEnvio);
  sincronizarEnvio();
  mostrarSeccion("cliente");
}

// Retiro en fábrica no tiene costo de envío.
function sincronizarEnvio() {
  const retiro = /retiro/i.test($("env-tarifa").selectedOptions[0]?.text ?? "");
  $("env-monto").disabled = retiro;
  if (retiro) $("env-monto").value = 0;
}
