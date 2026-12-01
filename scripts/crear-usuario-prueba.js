// script para crear un usuario de prueba en la base de datos
// se ejecuta aparte con: node scripts/crear-usuario-prueba.js

const bcrypt = require('bcryptjs');
const pool = require('../db');

async function crearUsuarioPrueba() {
  const username = 'usuario_prueba';
  const password = 'prueba123';

  try {
    // primero revisamos si el usuario ya existe para no duplicarlo
    const [filas] = await pool.query('SELECT * FROM usuarios WHERE username = ?', [username]);

    if (filas.length > 0) {
      console.log('el usuario de prueba ya existe, no se crea de nuevo');
      process.exit(0);
    }

    // generamos el hash de la clave antes de guardarla, nunca se guarda en texto plano
    const hash = await bcrypt.hash(password, 10);

    await pool.query('INSERT INTO usuarios (username, password) VALUES (?, ?)', [username, hash]);

    console.log('usuario de prueba creado correctamente');
    process.exit(0);
  } catch (error) {
    console.error('error creando el usuario de prueba:', error);
    process.exit(1);
  }
}

crearUsuarioPrueba();
