// este script maneja el envio del formulario de inicio de sesion

// buscamos el formulario y la caja de mensaje, ya deben existir en el dom cuando esto corre
const loginForm = document.getElementById('loginForm');
const mensaje = document.getElementById('mensaje');

// escuchamos el evento submit del formulario
loginForm.addEventListener('submit', async (event) => {
  // evitamos que el formulario recargue la pagina
  event.preventDefault();

  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;

  try {
    // enviamos los datos al backend en formato json
    const respuesta = await fetch('/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });

    // si el servidor responde 200, el login fue exitoso y vamos directo al perfil
    if (respuesta.status === 200) {
      window.location.href = 'perfil.html';
    } else {
      // mostramos el mensaje real que envia el servidor (credenciales invalidas, demasiados intentos, etc)
      const datos = await respuesta.json();
      mensaje.textContent = datos.mensaje || 'Inicio de sesión fallido. Verifica tus credenciales.';
    }
  } catch (error) {
    // este catch se activa si no se pudo ni conectar con el servidor
    mensaje.textContent = 'No se pudo conectar con el servidor';
    console.error('error al conectar con el servidor:', error);
  }
});
