// este script revisa el estado de la conexion con la base de datos al cargar la pagina

// apenas carga la pagina, pedimos el estado al backend
async function verificarConexion() {
  const texto = document.getElementById('estado-conexion-texto');

  try {
    const respuesta = await fetch('/verificar-conexion');
    const datos = await respuesta.json();

    if (respuesta.status === 200) {
      texto.textContent = `conectado  ${datos.usuariosRegistrados}`;
    } else {
      texto.textContent = 'sin conexion con la base de datos';
    }
  } catch (error) {
    texto.textContent = 'no se pudo verificar la conexion';
    console.error('error al verificar la conexion:', error);
  }
}

// ejecutamos la verificacion al cargar la pagina
document.addEventListener('DOMContentLoaded', verificarConexion);
