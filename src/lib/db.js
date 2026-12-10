import mysql from "mysql2/promise";

const globalForDb = globalThis;

export function getPool() {
  if (!globalForDb.__paredCalidadPool) {
    globalForDb.__paredCalidadPool = mysql.createPool({
      host: process.env.MYSQL_HOST || "localhost",
      user: process.env.MYSQL_USER || "root",
      password: process.env.MYSQL_PASSWORD || "",
      database: process.env.MYSQL_DATABASE_PARED || "pared_calidad",
      connectionLimit: Number(process.env.MYSQL_CONNECTION_LIMIT || 10),
      waitForConnections: true,
    });
  }
  return globalForDb.__paredCalidadPool;
}

export function getEmpleadosPool() {
  if (!globalForDb.__empleadosPool) {
    globalForDb.__empleadosPool = mysql.createPool({
      host: process.env.MYSQL_HOST || "localhost",
      user: process.env.MYSQL_USER || "root",
      password: process.env.MYSQL_PASSWORD || "",
      database: process.env.MYSQL_DATABASE_EMP || "empleados",
      connectionLimit: Number(process.env.MYSQL_CONNECTION_LIMIT || 10),
      waitForConnections: true,
    });
  }
  return globalForDb.__empleadosPool;
}

export function nombreCompletoEmpleado(row) {
  if (!row) return "";
  const empNombre = String(row.emp_nombre ?? "").trim();
  const paterno = String(row.emp_apellido_paterno ?? row.emp_paterno ?? "").trim();
  const materno = String(row.emp_apellido_materno ?? row.emp_materno ?? "").trim();
  return [empNombre, paterno, materno].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
}

let zdmcTableEnsured = false;
let usuariosTableEnsured = false;

export async function ensureZdmcTable() {
  if (zdmcTableEnsured) return;
  const pool = getPool();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS zdmc_registros (
      id INT AUTO_INCREMENT PRIMARY KEY,
      serial VARCHAR(64) NOT NULL,
      plant VARCHAR(32) DEFAULT NULL,
      werks VARCHAR(32) DEFAULT NULL,
      empid VARCHAR(32) DEFAULT NULL,
      dmc_code VARCHAR(128) NOT NULL,
      exivd VARCHAR(64) DEFAULT NULL,
      dmc_date VARCHAR(16) DEFAULT NULL,
      dmc_time VARCHAR(16) DEFAULT NULL,
      escaneado TINYINT(1) NOT NULL DEFAULT 0,
      escaneado_por VARCHAR(100) DEFAULT NULL,
      escaneado_at DATETIME DEFAULT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_serial_dmc (serial, dmc_code)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  zdmcTableEnsured = true;
}

export async function ensureUsuariosTable() {
  if (usuariosTableEnsured) return;
  const pool = getPool();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS usuarios (
      id INT AUTO_INCREMENT PRIMARY KEY,
      emp_id VARCHAR(50) NOT NULL,
      emp_nombre VARCHAR(200) NOT NULL,
      activo TINYINT(1) NOT NULL DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY uniq_emp_id (emp_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
  `);
  usuariosTableEnsured = true;
}
