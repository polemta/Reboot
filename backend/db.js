require('dotenv').config();
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USUARIO,
  password: process.env.DB_SENHA,
  database: process.env.DB_NOME,
  waitForConnections: true,
  connectionLimit: 10
});

module.exports = pool;
