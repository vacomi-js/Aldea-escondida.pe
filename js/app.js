/* ==========================================================================
   1. IMPORTACIONES Y CONTROL DE ACCESO (SEGURIDAD)
   ======================================================================= */
import { supabaseClient } from "./supabaseClient.js";

// Verificación inmediata de sesión antes de renderizar cualquier elemento
const { data, error } = await supabaseClient.auth.getSession();

if (error) {
  console.error("Error al verificar sesión:", error);
  window.location.href = "login.html";
}

const session = data?.session;

if (!session) {
  window.location.href = "login.html";
}

/* ========================================================================
   2. VARIABLES GLOBALES Y ELEMENTOS DEL DOM
====================================================================== */
let listaContactos = []; // Memoria caché local de los contactos procesados
let idContactoEnEdicion = null; // Almacena el ID único de Supabase al editar

// --- Contenedores Principales y Modales ---
const cuerpoTabla = document.getElementById("cuerpo-tabla");
const contadorContactos = document.getElementById("contador-contactos");
const modalFormulario = document.getElementById("modal-formulario");
const modalDetalles = document.getElementById("modal-detalles");
const formularioHTML = document.querySelector(".formulario");
const tituloFormulario = document.querySelector(".formulario__titulo");

// --- Botones de Control y Enlaces de Eventos ---
const btnNuevoContacto = document.getElementById("btn-nuevoContacto");
const btnLogout = document.getElementById("btn-logout");
const btnEditarPerfil = document.querySelector(".btn-editar-perfil");
const btnSubmitFormulario = document.querySelector(
  '.formulario__acciones button[type="submit"]',
);

// --- Elementos del Buscador ---
const btnBuscar = document.getElementById("btn-buscar");
const inputBusqueda = document.getElementById("input-busqueda");
const selectBusqueda = document.getElementById("select-tipo-busqueda");
const btnLimpiarBusqueda = document.getElementById("btn-limpiar-busqueda");
const mensajeSinResultados = document.getElementById("mensaje-sin-resultados");

// --- Botones para cerrar Ventanas Emergentes ---
const btnCerrarFormularioX = document.querySelector(
  ".formulario__cabecera .btn-cerrar",
);
const btnCancelarFormulario = document.querySelector(
  ".formulario__acciones .btn-cancelar",
);
const btnCerrarPerfilX = document.querySelector(
  ".tarjeta-perfil__cabecera .btn-cerrar",
);
const btnCerrarPerfilTexto = document.querySelector(".btn-cerrar-perfil");

/* ==========================================================================
   3. INICIALIZACIÓN DE LA APLICACIÓN
   ========================================================================== */
async function obtenerContactos() {
  const { data, error } = await supabaseClient
    .from("app1_contactos")
    .select("*");

  if (error) {
    console.error("Error al descargar contactos:", error);
    return;
  }

  // Mapeo inicial para enriquecer el objeto con datos calculados
  let listaProcesada = data.map((contacto) => {
    if (contacto.fecha_nacimiento) {
      return {
        ...contacto,
        edadCalculada: calcularEdad(contacto.fecha_nacimiento),
        datosZodiaco: calcularSignoZodiacal(contacto.fecha_nacimiento),
        diasParaCumple: calcularDiasFaltantes(contacto.fecha_nacimiento),
      };
    }
    return { ...contacto, diasParaCumple: null };
  });

  // Ordenamiento por cercanía de cumpleaños (Cumpleañeros de HOY van primero, sin fecha al final)
  listaProcesada.sort((a, b) => {
    if (a.diasParaCumple !== null && b.diasParaCumple !== null) {
      return a.diasParaCumple - b.diasParaCumple;
    }
    if (a.diasParaCumple === null) return 1;
    if (b.diasParaCumple === null) return -1;
    return 0;
  });

  listaContactos = listaProcesada;
  dibujarTabla();
}

// Arranca la descarga una vez validadas las credenciales
obtenerContactos();

/* ==========================================================================
   4. FUNCIONES DE MANIPULACIÓN DEL DOM (ACCIONES VISUALES)
   ========================================================================== */
function dibujarTabla(lista = listaContactos) {
  cuerpoTabla.innerHTML = "";

  lista.forEach((contacto) => {
    // Localiza el índice exacto en la caché usando la clave primaria de la BD
    const indiceReal = listaContactos.findIndex((c) => c.id === contacto.id);

    let idSvg = "#icon-other";
    let claseColor = "other";

    if (contacto.sexo === "femenino") {
      idSvg = "#icon-female";
      claseColor = "female";
    } else if (contacto.sexo === "masculino") {
      idSvg = "#icon-male";
      claseColor = "male";
    }

    const textoEstado =
      contacto.telefono && contacto.fecha_nacimiento
        ? "Completo"
        : "Incompleto";
    const fila = document.createElement("tr");

    const tdNombres = document.createElement("td");
    const strongNombres = document.createElement("strong");
    strongNombres.textContent = contacto.nombres || "";
    tdNombres.appendChild(strongNombres);
    fila.appendChild(tdNombres);

    const tdApellidos = document.createElement("td");
    tdApellidos.textContent = contacto.apellidos || "";
    fila.appendChild(tdApellidos);

    const tdEdad = document.createElement("td");
    tdEdad.textContent = contacto.edadCalculada
      ? `${contacto.edadCalculada} años`
      : "-";
    fila.appendChild(tdEdad);

    const tdSexo = document.createElement("td");
    tdSexo.classList.add("centro");
    tdSexo.title = contacto.sexo || "";
    const svgSexo = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "svg",
    );
    svgSexo.setAttribute("class", `icon-svg ${claseColor}`);
    const useSexo = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "use",
    );
    useSexo.setAttribute("href", `img/icons.svg${idSvg}`);
    svgSexo.appendChild(useSexo);
    tdSexo.appendChild(svgSexo);
    fila.appendChild(tdSexo);

    const tdEstado = document.createElement("td");
    tdEstado.textContent = textoEstado;
    fila.appendChild(tdEstado);

    const tdAcciones = document.createElement("td");
    tdAcciones.classList.add("centro");
    const botonInfo = document.createElement("button");
    botonInfo.className = "btn-info";
    botonInfo.dataset.id = indiceReal;
    botonInfo.textContent = "Más información";
    tdAcciones.appendChild(botonInfo);
    fila.appendChild(tdAcciones);

    cuerpoTabla.appendChild(fila);
  });

  contadorContactos.textContent = `Resultados: ${lista.length}`;

  // Mostrar u ocultar mensaje si no hay coincidencias al buscar
  if (lista.length === 0 && inputBusqueda.value.trim() !== "") {
    mensajeSinResultados.classList.remove("oculto");
  } else {
    mensajeSinResultados.classList.add("oculto");
  }
}

function ocultarModales() {
  document.body.classList.remove("modal-abierto");
  idContactoEnEdicion = null;
  modalFormulario.style.display = "none";
  modalDetalles.style.display = "none";
  formularioHTML.reset();
}

function abrirModalRegistro() {
  ocultarModales();
  document.body.classList.add("modal-abierto");
  tituloFormulario.textContent = "Registrar Nuevo Contacto";
  btnSubmitFormulario.textContent = "Registrar";
  modalFormulario.style.display = "flex";
}

function abrirModalPerfil() {
  ocultarModales();
  document.body.classList.add("modal-abierto");
  modalDetalles.style.display = "flex";
}

function cargarDatosPerfil(indice) {
  const contacto = listaContactos[indice];

  document.getElementById("detalle-nombre-completo").textContent =
    `${contacto.nombres} ${contacto.apellidos}`;

  // Configuración del Avatar Dinámico
  const avatarCirculo = document.querySelector(".avatar-circulo");
  const avatarIcono = document.querySelector(".icon-svg-grande use");
  avatarCirculo.classList.remove("female", "male", "other");

  if (contacto.sexo === "femenino") {
    avatarCirculo.classList.add("female");
    avatarIcono.setAttribute("href", "img/icons.svg#icon-female");
  } else if (contacto.sexo === "masculino") {
    avatarCirculo.classList.add("male");
    avatarIcono.setAttribute("href", "img/icons.svg#icon-male");
  } else {
    avatarCirculo.classList.add("other");
    avatarIcono.setAttribute("href", "img/icons.svg#icon-other");
  }

  // Estados vacíos (DNI y Teléfono)
  const textoDni = document.getElementById("detalle-dni");
  const alertaDni = document.getElementById("alerta-dni");
  if (contacto.dni) {
    textoDni.textContent = contacto.dni;
    textoDni.classList.remove("oculto");
    alertaDni.classList.add("oculto");
  } else {
    textoDni.classList.add("oculto");
    alertaDni.classList.remove("oculto");
  }

  const textoTel = document.getElementById("detalle-telefono");
  const alertaTel = document.getElementById("alerta-telefono");
  if (contacto.telefono) {
    textoTel.textContent = contacto.telefono;
    textoTel.classList.remove("oculto");
    alertaTel.classList.add("oculto");
  } else {
    textoTel.classList.add("oculto");
    alertaTel.classList.remove("oculto");
  }

  // Textos Directos con Alertas de Estilo
  const elEstudios = document.getElementById("detalle-estudios");
  elEstudios.textContent = contacto.estudios || "No hay información";
  elEstudios.style.color = contacto.estudios
    ? "var(--color-texto)"
    : "var(--color-femenino)";

  const elProcedencia = document.getElementById("detalle-procedencia");
  elProcedencia.textContent = contacto.procedencia || "No hay información";
  elProcedencia.style.color = contacto.procedencia
    ? "var(--color-texto)"
    : "var(--color-femenino)";

  document.getElementById("detalle-notas").textContent =
    contacto.observaciones || "No hay notas registradas.";

  // Auditoría Automática
  const fechaUpdate = contacto.editado_en
    ? new Date(contacto.editado_en).toLocaleDateString("es-ES")
    : "Sin ediciones";
  document.querySelector(".texto-auditoria").textContent =
    `Última edición: ${fechaUpdate}`;

  // Secciones de Fecha de Nacimiento
  const infoNacimiento = document.querySelector(".info-nacimiento");
  const alertaNacimiento = document.getElementById("alerta-nacimiento");

  if (contacto.fecha_nacimiento) {
    infoNacimiento.classList.remove("oculto");
    alertaNacimiento.classList.add("oculto");

    const partesFecha = contacto.fecha_nacimiento.split("-");
    document.querySelector(".nacimiento-fecha").textContent =
      `${partesFecha[2]}/${partesFecha[1]}/${partesFecha[0]}`;
    document.querySelector(".nacimiento-edad").textContent =
      `${contacto.edadCalculada} años`;

    const nacimientoSigno = document.querySelector(".nacimiento-signo");
    nacimientoSigno.textContent = "";
    const signoSvg = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "svg",
    );
    signoSvg.setAttribute("class", "icon-svg-small");
    const signoUse = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "use",
    );
    signoUse.setAttribute(
      "href",
      `img/icons.svg${contacto.datosZodiaco.icono}`,
    );
    signoSvg.appendChild(signoUse);
    nacimientoSigno.appendChild(signoSvg);
    nacimientoSigno.append(" ", contacto.datosZodiaco.nombre);

    const nacimientoCountdown = document.querySelector(".nacimiento-countdown");
    nacimientoCountdown.textContent = "";
    const countdownSvg = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "svg",
    );
    countdownSvg.setAttribute("class", "icon-svg-small");
    const countdownUse = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "use",
    );
    countdownUse.setAttribute("href", "img/icons.svg#icon-cake");
    countdownSvg.appendChild(countdownUse);
    nacimientoCountdown.appendChild(countdownSvg);
    nacimientoCountdown.append(` Faltan ${contacto.diasParaCumple} días`);
  } else {
    infoNacimiento.classList.add("oculto");
    alertaNacimiento.classList.remove("oculto");
  }

  btnEditarPerfil.setAttribute("data-id", indice);
  abrirModalPerfil();
}

function abrirModalEditar(indice) {
  ocultarModales();
  document.body.classList.add("modal-abierto");
  const contacto = listaContactos[indice];

  tituloFormulario.textContent = "Editar Contacto";
  btnSubmitFormulario.textContent = "Actualizar Cambios";

  document.getElementById("nombres").value = contacto.nombres || "";
  document.getElementById("apellidos").value = contacto.apellidos || "";
  document.getElementById("sexo").value = contacto.sexo || "";
  document.getElementById("fecha-nacimiento").value =
    contacto.fecha_nacimiento || "";
  document.getElementById("dni").value = contacto.dni || "";
  document.getElementById("telefono").value = contacto.telefono || "";
  document.getElementById("estudios").value = contacto.estudios || "";
  document.getElementById("procedencia").value = contacto.procedencia || "";
  document.getElementById("observaciones").value = contacto.observaciones || "";

  idContactoEnEdicion = contacto.id;
  modalFormulario.style.display = "flex";
}

/* ==========================================================================
   5. FUNCIONES DE PROCESAMIENTO DE DATOS (CÁLCULOS LÓGICOS)
   ========================================================================== */
function calcularEdad(fechaNacimientoISO) {
  if (!fechaNacimientoISO) return null;
  const nacimiento = new Date(fechaNacimientoISO + "T00:00:00");
  const hoy = new Date();
  let edad = hoy.getFullYear() - nacimiento.getFullYear();
  const diferenciaMeses = hoy.getMonth() - nacimiento.getMonth();

  if (
    diferenciaMeses < 0 ||
    (diferenciaMeses === 0 && hoy.getDate() < nacimiento.getDate())
  ) {
    edad--;
  }
  return edad;
}

function calcularSignoZodiacal(fechaNacimientoISO) {
  if (!fechaNacimientoISO) return { nombre: "", icono: "" };
  const fecha = new Date(fechaNacimientoISO + "T00:00:00");
  const dia = fecha.getDate();
  const mes = fecha.getMonth() + 1;

  const zodiaco = [
    { nombre: "Capricornio", limite: 19, icono: "#icon-capricornio" },
    { nombre: "Acuario", limite: 18, icono: "#icon-acuario" },
    { nombre: "Piscis", limite: 20, icono: "#icon-piscis" },
    { nombre: "Aries", limite: 19, icono: "#icon-aries" },
    { nombre: "Tauro", limite: 20, icono: "#icon-tauro" },
    { nombre: "Géminis", limite: 20, icono: "#icon-geminis" },
    { nombre: "Cáncer", limite: 22, icono: "#icon-cancer" },
    { nombre: "Leo", limite: 22, icono: "#icon-leo" },
    { nombre: "Virgo", limite: 22, icono: "#icon-virgo" },
    { nombre: "Libra", limite: 22, icono: "#icon-libra" },
    { nombre: "Escorpio", limite: 21, icono: "#icon-escorpio" },
    { nombre: "Sagitario", limite: 21, icono: "#icon-sagitario" },
    { nombre: "Capricornio", limite: 31, icono: "#icon-capricornio" },
  ];

  let indiceMes = mes - 1;
  if (dia > zodiaco[indiceMes].limite) indiceMes++;
  return zodiaco[indiceMes];
}

function calcularDiasFaltantes(fechaNacimientoISO) {
  if (!fechaNacimientoISO) return null;
  const nacimiento = new Date(fechaNacimientoISO + "T00:00:00");
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  let proximoCumple = new Date(
    hoy.getFullYear(),
    nacimiento.getMonth(),
    nacimiento.getDate(),
  );

  if (proximoCumple.getTime() === hoy.getTime()) return 0;
  if (proximoCumple < hoy) proximoCumple.setFullYear(hoy.getFullYear() + 1);

  const diferenciaMilisegundos = proximoCumple - hoy;
  const milisegundosEnUnDia = 1000 * 60 * 60 * 24;
  return Math.ceil(diferenciaMilisegundos / milisegundosEnUnDia);
}

/* ==========================================================================
   6. CONTROLADORES DE EVENTOS (DISPARADORES)
   ========================================================================== */
btnNuevoContacto.addEventListener("click", abrirModalRegistro);

cuerpoTabla.addEventListener("click", (evento) => {
  if (evento.target.classList.contains("btn-info")) {
    const indiceContacto = evento.target.getAttribute("data-id");
    cargarDatosPerfil(indiceContacto);
  }
});

btnCerrarFormularioX.addEventListener("click", (e) => {
  e.preventDefault();
  ocultarModales();
});
btnCancelarFormulario.addEventListener("click", (e) => {
  e.preventDefault();
  ocultarModales();
});
btnCerrarPerfilX.addEventListener("click", ocultarModales);
btnCerrarPerfilTexto.addEventListener("click", ocultarModales);

// --- Eventos del Buscador ---
// btnBuscar.addEventListener("click", () => {
//   const criterio = selectBusqueda.value;
//   const termino = inputBusqueda.value.toLowerCase().trim();

//   if (termino === "") {
//     dibujarTabla(listaContactos);
//     return;
//   }

//   const resultadosFiltrados = listaContactos.filter((contacto) => {
//     const datoAComparar = contacto[criterio]
//       ? contacto[criterio].toLowerCase()
//       : "";
//     return datoAComparar.includes(termino);
//   });
//   dibujarTabla(resultadosFiltrados);
// });
// --- Eventos del Buscador ---
function ejecutarBusqueda() {
  const criterio = selectBusqueda.value;
  const termino = inputBusqueda.value.toLowerCase().trim();

  if (termino === "") {
    dibujarTabla(listaContactos);
    return;
  }

  const resultadosFiltrados = listaContactos.filter((contacto) => {
    const datoAComparar = contacto[criterio]
      ? contacto[criterio].toLowerCase()
      : "";
    return datoAComparar.includes(termino);
  });

  dibujarTabla(resultadosFiltrados);
}

btnBuscar.addEventListener("click", ejecutarBusqueda);

// Permite buscar también al presionar Enter en el teclado
inputBusqueda.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    ejecutarBusqueda();
  }
});

// Comentando la siguiente linea de comando.
// inputBusqueda.addEventListener("input", () => {
//   if (inputBusqueda.value.trim() === "") dibujarTabla(listaContactos);
// });

// Muestra/oculta la "X" según haya texto y restaura la tabla si se vacía
inputBusqueda.addEventListener("input", () => {
  if (inputBusqueda.value.trim() === "") {
    btnLimpiarBusqueda.classList.add("oculto");
    dibujarTabla(listaContactos);
  } else {
    btnLimpiarBusqueda.classList.remove("oculto");
  }
});

// Acción del botón "X" para limpiar todo de golpe
btnLimpiarBusqueda.addEventListener("click", () => {
  inputBusqueda.value = "";
  btnLimpiarBusqueda.classList.add("oculto");
  dibujarTabla(listaContactos); // Esto también ocultará el mensaje rojo automáticamente
  inputBusqueda.focus();
});

// --- Eventos de Gestión de Datos y Auth ---
btnEditarPerfil.addEventListener("click", (evento) => {
  const indice = evento.target.getAttribute("data-id");
  abrirModalEditar(indice);
});

if (btnLogout) {
  btnLogout.addEventListener("click", async () => {
    const { error } = await supabaseClient.auth.signOut();
    if (!error) window.location.href = "login.html";
  });
}

formularioHTML.addEventListener("submit", async (evento) => {
  evento.preventDefault();

  // 1. Evita envíos múltiples si el botón ya está procesando
  if (btnSubmitFormulario.disabled) return;

  const datosDelFormulario = new FormData(formularioHTML);
  const nuevoContacto = Object.fromEntries(datosDelFormulario.entries());

  // 2. Validación de fecha lógica (4 dígitos en el año)
  if (nuevoContacto.fecha_nacimiento) {
    const anio = parseInt(nuevoContacto.fecha_nacimiento.split("-")[0], 10);
    if (anio < 1900 || anio > new Date().getFullYear()) {
      alert("Por favor, ingresa un año de nacimiento válido (4 dígitos).");
      return;
    }
  }

  // 3. Bloqueamos el botón mientras Supabase responde
  const textoOriginalBoton = btnSubmitFormulario.textContent;
  btnSubmitFormulario.disabled = true;
  btnSubmitFormulario.textContent = "Guardando...";

  try {
    const contactoParaSQL = {
      nombres: nuevoContacto.nombres.trim(),
      apellidos: nuevoContacto.apellidos.trim(),
      sexo: nuevoContacto.sexo,
      fecha_nacimiento: nuevoContacto.fecha_nacimiento || null,
      dni: nuevoContacto.dni?.trim() || null,
      telefono: nuevoContacto.telefono?.trim() || null,
      estudios: nuevoContacto.estudios?.trim() || null,
      procedencia: nuevoContacto.procedencia?.trim() || null,
      observaciones: nuevoContacto.observaciones?.trim() || null,
    };

    const resultado = idContactoEnEdicion
      ? await supabaseClient
          .from("app1_contactos")
          .update(contactoParaSQL)
          .eq("id", idContactoEnEdicion)
          .select()
      : await supabaseClient.from("app1_contactos").insert([contactoParaSQL]);

    if (resultado.error) {
      console.error("Error de Supabase:", resultado.error);
      alert(
        "Hubo un error. Verifica que los datos sean correctos o que el DNI no esté repetido.",
      );
    } else {
      idContactoEnEdicion = null;
      await obtenerContactos();
      ocultarModales();
    }
  } catch (errorRed) {
    // Se activa si se cae el internet o falla la petición antes de llegar a Supabase
    console.error("Error inesperado de conexión:", errorRed);
    alert(
      "No se pudo conectar con el servidor. Revisa tu conexión a internet.",
    );
  } finally {
    // Se ejecuta SIEMPRE al final: reactiva el botón pase lo que pase
    btnSubmitFormulario.disabled = false;
    btnSubmitFormulario.textContent = textoOriginalBoton;
  }
});
