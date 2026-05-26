// const { data, error } = await supabase.auth.signInWithPassword({
//   email: usuario,
//   password: contraseña,
// });
// if (!error) {
//   // redirigir a index.html
// }

import { supabaseClient } from "./supabaseClient.js";

const formLogin = document.getElementById("form-login");

formLogin.addEventListener("submit", async (evento) => {
  evento.preventDefault(); // Evita que la página se recargue

  const datosFormulario = new FormData(formLogin);
  const email = datosFormulario.get("usuario");
  const password = datosFormulario.get("password");

  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: email,
      password: password,
    });

    if (error) {
      console.error("Error de autenticación:", error.message);
      alert("Usuario o contraseña incorrectos. Por favor, intenta de nuevo.");
      return;
    }

    // Si todo sale bien, guardamos sesión y redirigimos
    if (data.session) {
      window.location.href = "index.html";
    }
  } catch (err) {
    console.error("Error inesperado en el sistema:", err);
    alert("Hubo un problema de conexión. Inténtalo más tarde.");
  }
});
