// funciones de validacion que se usan tanto en el registro como en la edicion del perfil
// se dejan en un archivo aparte para no repetir la misma logica en las dos rutas

// lista de avatares permitidos, el backend y el frontend deben usar la misma lista
const AVATARES_PERMITIDOS = ['🙂', '🐶', '🐱', '🦊', '🐼', '🌟', '🎧'];
const AVATAR_POR_DEFECTO = '🙂';

// revisa que un texto exista y tenga un largo entre un minimo y un maximo
function textoValido(texto, minimo, maximo) {
  return typeof texto === 'string' && texto.trim().length >= minimo && texto.trim().length <= maximo;
}

// revisa que el correo tenga un formato basico de correo electronico
function correoValido(correo) {
  const patron = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return typeof correo === 'string' && patron.test(correo.trim());
}

// revisa que la fecha sea una fecha real y que no sea una fecha futura
function fechaNacimientoValida(fecha) {
  if (typeof fecha !== 'string' || fecha.trim() === '') return false;

  const fechaIngresada = new Date(fecha);
  if (isNaN(fechaIngresada.getTime())) return false;

  const hoy = new Date();
  return fechaIngresada <= hoy;
}

// revisa que el avatar elegido este dentro de la lista permitida
function avatarValido(avatar) {
  return AVATARES_PERMITIDOS.includes(avatar);
}

// agrupa las validaciones de los datos personales, se usa en el registro y en la edicion
// devuelve un mensaje de error si algo esta mal, o null si todo esta bien
function validarDatosPersonales({ nombres, apellidos, fecha_nacimiento, correo, avatar }) {
  if (!textoValido(nombres, 2, 100)) {
    return 'El nombre debe tener entre 2 y 100 caracteres';
  }

  if (!textoValido(apellidos, 2, 100)) {
    return 'El apellido debe tener entre 2 y 100 caracteres';
  }

  if (!fechaNacimientoValida(fecha_nacimiento)) {
    return 'La fecha de nacimiento no es valida';
  }

  if (!correoValido(correo)) {
    return 'El correo no tiene un formato valido';
  }

  if (!avatarValido(avatar)) {
    return 'El avatar elegido no es valido';
  }

  return null;
}

module.exports = {
  AVATARES_PERMITIDOS,
  AVATAR_POR_DEFECTO,
  validarDatosPersonales
};
