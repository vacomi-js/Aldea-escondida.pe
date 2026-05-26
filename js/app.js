/* ==========================================================================
   1. IMPORTACIONES Y CONTROL DE ACCESO (SEGURIDAD)
   ========================================================================== */
import { supabaseClient } from "./supabaseClient.js";

// Verificación inmediata de sesión antes de renderizar cualquier elemento
const {
  data: { session },
} = await supabaseClient.auth.getSession();

if (!session) {
  window.location.href = "login.html";
}

/* ==========================================================================
   2. VARIABLES GLOBALES Y ELEMENTOS DEL DOM
   ========================================================================== */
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

    fila.innerHTML = `
      <td><strong>${contacto.nombres}</strong></td>
      <td>${contacto.apellidos}</td>
      <td>${contacto.edadCalculada ? contacto.edadCalculada + " años" : "-"}</td>
      <td class="centro" title="${contacto.sexo}">
        <svg class="icon-svg ${claseColor}">
          <use href="img/icons.svg${idSvg}"></use>
        </svg>
      </td>
      <td>${textoEstado}</td>
      <td class="centro">
        <button class="btn-info" data-id="${indiceReal}">Más información</button>
      </td>
    `;
    cuerpoTabla.appendChild(fila);
  });

  contadorContactos.textContent = `Resultados: ${lista.length}`;
}

function ocultarModales() {
  idContactoEnEdicion = null;
  modalFormulario.style.display = "none";
  modalDetalles.style.display = "none";
  formularioHTML.reset();
}

function abrirModalRegistro() {
  ocultarModales();
  tituloFormulario.textContent = "Registrar Nuevo Contacto";
  btnSubmitFormulario.textContent = "Registrar";
  modalFormulario.style.display = "flex";
}

function abrirModalPerfil() {
  ocultarModales();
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
    document.querySelector(".nacimiento-signo").innerHTML = `
      <svg class="icon-svg-small"><use href="img/icons.svg${contacto.datosZodiaco.icono}"></use></svg>
      ${contacto.datosZodiaco.nombre}
    `;
    document.querySelector(".nacimiento-countdown").innerHTML = `
      <svg class="icon-svg-small"><use href="img/icons.svg#icon-cake"></use></svg>
      Faltan ${contacto.diasParaCumple} días
    `;
  } else {
    infoNacimiento.classList.add("oculto");
    alertaNacimiento.classList.remove("oculto");
  }

  btnEditarPerfil.setAttribute("data-id", indice);
  abrirModalPerfil();
}

function abrirModalEditar(indice) {
  ocultarModales();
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
btnBuscar.addEventListener("click", () => {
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
});

inputBusqueda.addEventListener("input", () => {
  if (inputBusqueda.value.trim() === "") dibujarTabla(listaContactos);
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
  const datosDelFormulario = new FormData(formularioHTML);
  const nuevoContacto = Object.fromEntries(datosDelFormulario.entries());

  const contactoParaSQL = {
    nombres: nuevoContacto.nombres,
    apellidos: nuevoContacto.apellidos,
    sexo: nuevoContacto.sexo,
    fecha_nacimiento: nuevoContacto.fecha_nacimiento || null,
    dni: nuevoContacto.dni || null,
    telefono: nuevoContacto.telefono || null,
    estudios: nuevoContacto.estudios || null,
    procedencia: nuevoContacto.procedencia || null,
    observaciones: nuevoContacto.observaciones || null,
  };

  let resultado = idContactoEnEdicion
    ? await supabaseClient
        .from("app1_contactos")
        .update(contactoParaSQL)
        .eq("id", idContactoEnEdicion)
        .select()
    : await supabaseClient.from("app1_contactos").insert([contactoParaSQL]);

  if (resultado.error) {
    console.error("Error en operación:", resultado.error);
    alert(
      "Hubo un error. Verifica que los datos sean correctos o que el DNI no esté repetido.",
    );
  } else {
    idContactoEnEdicion = null;
    await obtenerContactos();
    ocultarModales();
  }
});
