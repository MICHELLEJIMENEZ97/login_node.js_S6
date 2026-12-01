// archivo de conexion a la base de datos
// aqui se configura el pool de conexiones hacia mysql usando mysql2 con promesas

const mysql = require('mysql2/promise');

// creamos un pool en lugar de una conexion unica, asi se pueden atender varias
// peticiones al mismo tiempo sin bloquear el servidor
const pool = mysql.createPool({
  host: 'localhost',    // mysql de xampp corre en la maquina local
  port: 3306,            // puerto por defecto de mysql
  user: 'root',          // usuario por defecto de xampp
  password: '',          // xampp no trae clave configurada
  database: 'login_db'   // base de datos que ya existe y no se debe modificar
});

// exportamos el pool para que server.js y los scripts puedan usarlo
module.exports = pool;
