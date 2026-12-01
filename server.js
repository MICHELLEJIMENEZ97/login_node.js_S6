// servidor principal del proyecto de login
// aqui se levanta express, se definen las rutas y se conecta todo con la base de datos

// cargamos las variables de entorno definidas en el archivo .env
require('dotenv').config();

const express = require('express');
const session = require('express-session');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const path = require('path');
const pool = require('./db');
const { AVATAR_POR_DEFECTO, validarDatosPersonales } = require('./validaciones');

const app = express();
const PUERTO = 3000;

// si no existe la clave de sesion en el .env, avisamos y no arrancamos el servidor
if (!process.env.SESSION_SECRET) {
  console.error('falta la variable SESSION_SECRET en el archivo .env');
  process.exit(1);
}

// middleware para que express entienda el body en formato json
app.use(express.json());

// configuramos las sesiones para poder recordar quien inicio sesion
app.use(session({
  secret: process.env.SESSION_SECRET, // clave usada para firmar la cookie de sesion, viene del .env
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,       // la cookie no se puede leer desde el js del navegador
    maxAge: 1000 * 60 * 60 // la sesion dura 1 hora
  }
}));

// servimos toda la carpeta public como archivos estaticos (html, css, js del frontend)
app.use(express.static(path.join(__dirname, 'public')));

// limite de intentos de inicio de sesion: maximo 5 intentos cada 15 minutos por ip
const limitadorLogin = rateLimit({
  windowMs: 15 * 60 * 1000, // ventana de 15 minutos
  limit: 5, // maximo 5 intentos por ip dentro de la ventana
  standardHeaders: true,
  legacyHeaders: false,
  message: { mensaje: 'Demasiados intentos. Espera 15 minutos e intenta de nuevo' }
});

// ruta para iniciar sesion
// recibe username y password, busca el usuario y compara la clave con el hash guardado
app.post('/login', limitadorLogin, async (req, res) => {
  const { username, password } = req.body;

  try {
    // consulta parametrizada para evitar inyeccion sql
    const [filas] = await pool.query('SELECT * FROM usuarios WHERE username = ?', [username]);

    // si no encontramos ningun usuario con ese nombre, respondemos como credenciales invalidas
    if (filas.length === 0) {
      return res.status(401).json({ mensaje: 'Usuario o contraseña incorrectos' });
    }

    const usuario = filas[0];

    // comparamos la clave enviada con el hash guardado en la base de datos
    const coincide = await bcrypt.compare(password, usuario.password);

    if (coincide) {
      // guardamos en la sesion los datos minimos del usuario, nunca la clave
      req.session.usuario = { id: usuario.id, username: usuario.username };
      return res.status(200).json({ mensaje: 'Inicio de sesión exitoso' });
    } else {
      return res.status(401).json({ mensaje: 'Usuario o contraseña incorrectos' });
    }
  } catch (error) {
    // cualquier error inesperado del servidor (ejemplo: la base de datos no responde)
    console.error('error en /login:', error);
    return res.status(500).json({ mensaje: 'Error en el servidor' });
  }
});

// ruta para registrar un usuario nuevo
// valida todos los datos personales, revisa que el usuario y el correo no existan y guarda la clave con hash
app.post('/registro', async (req, res) => {
  const { username, password, nombres, apellidos, fecha_nacimiento, correo } = req.body;
  // si no mandan avatar, usamos el avatar por defecto
  const avatar = req.body.avatar || AVATAR_POR_DEFECTO;

  // revisamos que lleguen todos los campos obligatorios (el avatar no es obligatorio)
  if (!username || !password || !nombres || !apellidos || !fecha_nacimiento || !correo) {
    return res.status(400).json({ mensaje: 'Debes completar todos los campos obligatorios' });
  }

  // la clave debe tener al menos 6 caracteres
  if (password.length < 6) {
    return res.status(400).json({ mensaje: 'La contraseña debe tener al menos 6 caracteres' });
  }

  // validamos nombres, apellidos, fecha de nacimiento, correo y avatar
  const errorDatos = validarDatosPersonales({ nombres, apellidos, fecha_nacimiento, correo, avatar });
  if (errorDatos) {
    return res.status(400).json({ mensaje: errorDatos });
  }

  try {
    // revisamos que el nombre de usuario no este ya registrado
    const [usuariosConMismoNombre] = await pool.query('SELECT id FROM usuarios WHERE username = ?', [username]);
    if (usuariosConMismoNombre.length > 0) {
      return res.status(409).json({ mensaje: 'Ese usuario ya existe' });
    }

    // revisamos que el correo no este ya registrado por otra cuenta
    const [usuariosConMismoCorreo] = await pool.query('SELECT id FROM usuarios WHERE correo = ?', [correo]);
    if (usuariosConMismoCorreo.length > 0) {
      return res.status(409).json({ mensaje: 'Ese correo ya esta registrado' });
    }

    // generamos el hash antes de guardar la clave, nunca se guarda en texto plano
    const hash = await bcrypt.hash(password, 10);

    await pool.query(
      'INSERT INTO usuarios (username, password, nombres, apellidos, fecha_nacimiento, correo, avatar) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [username, hash, nombres, apellidos, fecha_nacimiento, correo, avatar]
    );

    return res.status(201).json({ mensaje: 'Usuario creado correctamente' });
  } catch (error) {
    console.error('error en /registro:', error);
    return res.status(500).json({ mensaje: 'Error en el servidor' });
  }
});

// ruta para ver los datos del usuario con sesion activa, sin exponer la clave
app.get('/perfil', async (req, res) => {
  // si no hay un usuario guardado en la sesion, no hay sesion activa
  if (!req.session.usuario) {
    return res.status(401).json({ mensaje: 'No has iniciado sesión' });
  }

  try {
    // usamos date_format para que la fecha salga como texto aaaa-mm-dd, sin problemas de zona horaria
    const [filas] = await pool.query(
      `SELECT id, username, nombres, apellidos, DATE_FORMAT(fecha_nacimiento, '%Y-%m-%d') AS fecha_nacimiento, correo, avatar
       FROM usuarios WHERE id = ?`,
      [req.session.usuario.id]
    );

    if (filas.length === 0) {
      return res.status(401).json({ mensaje: 'No has iniciado sesión' });
    }

    return res.status(200).json(filas[0]);
  } catch (error) {
    console.error('error en /perfil:', error);
    return res.status(500).json({ mensaje: 'Error en el servidor' });
  }
});

// ruta para editar los datos personales del usuario con sesion activa
// el usuario y la clave no se tocan aqui, solo los datos personales
app.put('/perfil', async (req, res) => {
  if (!req.session.usuario) {
    return res.status(401).json({ mensaje: 'No has iniciado sesión' });
  }

  const { nombres, apellidos, fecha_nacimiento, correo } = req.body;
  const avatar = req.body.avatar || AVATAR_POR_DEFECTO;
  const idUsuario = req.session.usuario.id;

  // revisamos que lleguen todos los campos obligatorios
  if (!nombres || !apellidos || !fecha_nacimiento || !correo) {
    return res.status(400).json({ mensaje: 'Debes completar todos los campos obligatorios' });
  }

  // aplicamos las mismas validaciones que en el registro
  const errorDatos = validarDatosPersonales({ nombres, apellidos, fecha_nacimiento, correo, avatar });
  if (errorDatos) {
    return res.status(400).json({ mensaje: errorDatos });
  }

  try {
    // revisamos que el correo no lo este usando otro usuario distinto a este
    const [usuariosConMismoCorreo] = await pool.query(
      'SELECT id FROM usuarios WHERE correo = ? AND id <> ?',
      [correo, idUsuario]
    );

    if (usuariosConMismoCorreo.length > 0) {
      return res.status(409).json({ mensaje: 'Ese correo ya esta registrado' });
    }

    // actualizamos solo los datos personales, el username y la clave quedan intactos
    await pool.query(
      'UPDATE usuarios SET nombres = ?, apellidos = ?, fecha_nacimiento = ?, correo = ?, avatar = ? WHERE id = ?',
      [nombres, apellidos, fecha_nacimiento, correo, avatar, idUsuario]
    );

    // devolvemos los datos ya actualizados para que el frontend pinte la vista de una vez
    return res.status(200).json({
      id: idUsuario,
      username: req.session.usuario.username,
      nombres,
      apellidos,
      fecha_nacimiento,
      correo,
      avatar
    });
  } catch (error) {
    console.error('error en /perfil (actualizar):', error);
    return res.status(500).json({ mensaje: 'Error en el servidor' });
  }
});

// ruta para cerrar sesion, destruye los datos guardados en la sesion
app.post('/logout', (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      console.error('error en /logout:', error);
      return res.status(500).json({ mensaje: 'Error en el servidor' });
    }
    return res.status(200).json({ mensaje: 'Sesión cerrada' });
  });
});

// ruta para verificar el estado de la conexion con la base de datos
// tambien devuelve cuantos usuarios hay registrados, sin mostrar las claves
app.get('/verificar-conexion', async (req, res) => {
  try {
    const [filas] = await pool.query('SELECT COUNT(*) AS total FROM usuarios');

    return res.status(200).json({
      estado: 'conectado',
      usuariosRegistrados: filas[0].total
    });
  } catch (error) {
    console.error('error en /verificar-conexion:', error);
    return res.status(500).json({
      estado: 'desconectado',
      mensaje: 'no se pudo conectar con la base de datos'
    });
  }
});

// arrancamos el servidor en el puerto definido
app.listen(PUERTO, () => {
  console.log(`servidor corriendo en http://localhost:${PUERTO}`);
});
