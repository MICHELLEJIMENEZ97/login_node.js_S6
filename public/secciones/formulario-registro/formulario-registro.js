// este script valida en el navegador y envia el formulario de registro de un usuario nuevo

const AVATAR_POR_DEFECTO = '🙂';

const registroForm = document.getElementById('registroForm');
const mensaje = document.getElementById('mensaje');

// limpia los mensajes de error que quedaron de un intento anterior
function limpiarErrores() {
  document.getElementById('error-fecha_nacimiento').textContent = '';
  document.getElementById('error-correo').textContent = '';
  document.getElementById('error-confirmarPassword').textContent = '';
}

// revisa en el navegador que la contraseña coincida, el correo tenga formato valido
// y la fecha de nacimiento no sea futura, antes de molestar al servidor
function validarEnNavegador(datos) {
  limpiarErrores();
  let esValido = true;

  // la clave y su confirmacion deben ser exactamente iguales
  if (datos.password !== datos.confirmarPassword) {
    document.getElementById('error-confirmarPassword').textContent = 'las contraseñas no coinciden';
    esValido = false;
  }

  // revisamos un formato basico de correo
  const patronCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!patronCorreo.test(datos.correo)) {
    document.getElementById('error-correo').textContent = 'el correo no tiene un formato valido';
    esValido = false;
  }

  // la fecha de nacimiento no puede ser una fecha futura
  const fechaIngresada = new Date(datos.fecha_nacimiento);
  const hoy = new Date();
  if (!datos.fecha_nacimiento || fechaIngresada > hoy) {
    document.getElementById('error-fecha_nacimiento').textContent = 'la fecha no puede ser futura';
    esValido = false;
  }

  return esValido;
}

// escuchamos el envio del formulario
registroForm.addEventListener('submit', async (event) => {
  // evitamos que el formulario recargue la pagina
  event.preventDefault();

  const avatarSeleccionado = document.querySelector('input[name="avatar"]:checked');

  const datos = {
    nombres: document.getElementById('nombres').value,
    apellidos: document.getElementById('apellidos').value,
    fecha_nacimiento: document.getElementById('fecha_nacimiento').value,
    correo: document.getElementById('correo').value,
    username: document.getElementById('username').value,
    password: document.getElementById('password').value,
    confirmarPassword: document.getElementById('confirmarPassword').value,
    avatar: avatarSeleccionado ? avatarSeleccionado.value : AVATAR_POR_DEFECTO
  };

  // si alguna validacion del navegador falla, no enviamos nada al servidor
  if (!validarEnNavegador(datos)) {
    return;
  }

  try {
    // enviamos los datos al backend en formato json
    const respuesta = await fetch('/registro', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    });

    const resultado = await respuesta.json();

    // mostramos el mensaje que manda el servidor, sea de exito o de error
    mensaje.textContent = resultado.mensaje;
  } catch (error) {
    // este catch se activa si no se pudo ni conectar con el servidor
    mensaje.textContent = 'No se pudo conectar con el servidor';
    console.error('error al conectar con el servidor:', error);
  }
});
