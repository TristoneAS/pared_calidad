import { NextResponse } from "next/server";
import {
  ensureUsuariosTable,
  getEmpleadosPool,
  getPool,
  nombreCompletoEmpleado,
} from "@/lib/db";

export async function GET() {
  try {
    await ensureUsuariosTable();
    const pool = getPool();
    const [rows] = await pool.query(
      "SELECT id, emp_id, emp_nombre, activo, created_at FROM usuarios WHERE activo = 1 ORDER BY id DESC"
    );
    return NextResponse.json({ ok: true, usuarios: rows }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      {
        error: "Error al obtener usuarios.",
        details: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo de solicitud inválido." }, { status: 400 });
  }

  const empId = String(body?.emp_id || "").trim();
  if (!empId) {
    return NextResponse.json({ error: "emp_id es requerido." }, { status: 400 });
  }

  try {
    const empleadosPool = getEmpleadosPool();
    const [empRows] = await empleadosPool.query(
      "SELECT * FROM del_empleados WHERE emp_id = ? LIMIT 1",
      [empId]
    );

    if (!Array.isArray(empRows) || empRows.length === 0) {
      return NextResponse.json(
        { error: `No se encontró el empleado ${empId} en la tabla del_empleados.` },
        { status: 404 }
      );
    }

    const row = empRows[0];
    const empNombre = nombreCompletoEmpleado(row) || String(row.emp_nombre || "").trim() || empId;

    await ensureUsuariosTable();
    const pool = getPool();

    await pool.query(
      `INSERT INTO usuarios (emp_id, emp_nombre, activo)
       VALUES (?, ?, 1)
       ON DUPLICATE KEY UPDATE
         emp_nombre = VALUES(emp_nombre),
         activo = 1`,
      [String(row.emp_id), empNombre]
    );

    const [saved] = await pool.query(
      "SELECT id, emp_id, emp_nombre, activo, created_at FROM usuarios WHERE emp_id = ? LIMIT 1",
      [String(row.emp_id)]
    );

    return NextResponse.json(
      { ok: true, usuario: saved[0] || { emp_id: String(row.emp_id), emp_nombre: empNombre } },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error: "Error al guardar el usuario.",
        details: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  const { searchParams } = new URL(request.url);
  const empId = String(searchParams.get("emp_id") || "").trim();

  if (!empId) {
    return NextResponse.json({ error: "emp_id es requerido para eliminar." }, { status: 400 });
  }

  try {
    await ensureUsuariosTable();
    const pool = getPool();
    await pool.query("UPDATE usuarios SET activo = 0 WHERE emp_id = ?", [empId]);
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    return NextResponse.json(
      {
        error: "Error al eliminar el usuario.",
        details: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
