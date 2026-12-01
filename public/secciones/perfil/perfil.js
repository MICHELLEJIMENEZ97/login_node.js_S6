// este script carga los datos del perfil, maneja el cambio entre vistas,
// guarda los cambios de edicion y el cierre de sesion

// aqui guardamos los datos actuales del usuario, se llenan al cargar la pagina
let datosUsuario = null;

const vistaPerfil = document.getElementById('vista-perfil');
const edicionForm = document.getElementById('edicionForm');
const mensaje = document.getElementById('mensaje');

// convierte una fecha en formato aaaa-mm-dd a formato dd/mm/aaaa para mostrarla
function formatearFecha(fechaIso) {
  const [anio, mes, dia] = fechaIso.split('-');
  return `${dia}/${mes}/${anio}`;
}

// pinta en la vista de solo lectura los datos que llegaron del servidor
function mostrarVistaPerfil(datos) {
  document.getElementById('avatar-grande').textContent = datos.avatar;
  document.getElementById('perfil-nombre-completo').textContent = `${datos.nombres} ${datos.apellidos}`;
  document.getElementById('perfil-usuario').textContent = `usuario: ${datos.username}`;
  document.getElementById('perfil-correo').textContent = `correo: ${datos.correo}`;
  document.getElementById('perfil-fecha-nacimiento').textContent = `fecha de nacimiento: ${formatearFecha(datos.fecha_nacimiento)}`;
}

// llena el formulario de edicion con los datos actuales antes de mostrarlo
function llenarFormularioEdicion(datos) {
  document.getElementById('editarNombres').value = datos.nombres;
  document.getElementById('editarApellidos').value = datos.apellidos;
  document.getElementById('editarFechaNacimiento').value = datos.fecha_nacimiento;
  document.getElementById('editarCorreo').value = datos.correo;

  // marcamos el avatar que ya tiene el usuario
  const radioAvatar = document.querySelector(`#selector-avatar-edicion input[value="${datos.avatar}"]`);
  if (radioAvatar) {
    radioAvatar.checked = true;
  }
}

// pide al backend los datos del usuario con sesion activa
async function cargarPerfil() {
  try {
    const respuesta = await fetch('/perfil');

    // si no hay sesion activa, mandamos al usuario de vuelta al login
    if (respuesta.status === 401) {
      window.location.href = 'index.html';
      return;
    }

    datosUsuario = await respuesta.json();
    mostrarVistaPerfil(datosUsuario);
  } catch (error) {
    console.error('error al cargar el perfil:', error);
    mensaje.textContent = 'no se pudo cargar el perfil';
  }
}

// cambia de la vista de solo lectura al formulario de edicion
function mostrarEdicion() {
  llenarFormularioEdicion(datosUsuario);
  vistaPerfil.hidden = true;
  edicionForm.hidden = false;
}

// cancela la edicion y vuelve a la vista de solo lectura sin guardar nada
function cancelarEdicion() {
  edicionForm.hidden = true;
  vistaPerfil.hidden = false;
}

// envia los cambios del formulario de edicion al backend
async function guardarCambios(event) {
  // evitamos que el formulario recargue la pagina
  event.preventDefault();

  const avatarSeleccionado = document.querySelector('#selector-avatar-edicion input[name="avatar"]:checked');

  const datosActualizados = {
    nombres: document.getElementById('editarNombres').value,
    apellidos: document.getElementById('editarApellidos').value,
    fecha_nacimiento: document.getElementById('editarFechaNacimiento').value,
    correo: document.getElementById('editarCorreo').value,
    avatar: avatarSeleccionado ? avatarSeleccionado.value : datosUsuario.avatar
  };

  try {
    const respuesta = await fetch('/perfil', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datosActualizados)
    });

    const resultado = await respuesta.json();

    if (respuesta.status === 200) {
      // guardamos los datos nuevos y actualizamos la vista de lectura
      datosUsuario = resultado;
      mostrarVistaPerfil(datosUsuario);
      cancelarEdicion();
      mensaje.textContent = 'datos actualizados correctamente';
    } else {
      mensaje.textContent = resultado.mensaje;
    }
  } catch (error) {
    mensaje.textContent = 'No se pudo conectar con el servidor';
    console.error('error al actualizar el perfil:', error);
  }
}

// avisamos al backend que cierre la sesion y regresamos al login
async function cerrarSesion() {
  try {
    await fetch('/logout', { method: 'POST' });
  } catch (error) {
    console.error('error al cerrar la sesion:', error);
  }

  window.location.href = 'index.html';
}

// al cargar la pagina, pedimos el perfil y conectamos los botones con sus funciones
document.addEventListener('DOMContentLoaded', () => {
  cargarPerfil();
  document.getElementById('btnEditar').addEventListener('click', mostrarEdicion);
  document.getElementById('btnCancelar').addEventListener('click', cancelarEdicion);
  edicionForm.addEventListener('submit', guardarCambios);
  document.getElementById('btnCerrarSesion').addEventListener('click', cerrarSesion);
});
