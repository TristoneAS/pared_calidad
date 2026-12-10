import { NextResponse } from "next/server";
import { getEmpleadosPool, nombreCompletoEmpleado } from "@/lib/db";

export async function GET(_request, context) {
  const params = await context.params;
  const empId = String(params?.emp_id || "").trim();

  if (!empId) {
    return NextResponse.json({ error: "emp_id es requerido." }, { status: 400 });
  }

  try {
    const empleadosPool = getEmpleadosPool();
    const [rows] = await empleadosPool.query(
      "SELECT * FROM del_empleados WHERE emp_id = ? LIMIT 1",
      [empId]
    );

    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json(
        { error: `No se encontró ningún empleado con emp_id ${empId}.` },
        { status: 404 }
      );
    }

    const row = rows[0];
    const emp_nombre = nombreCompletoEmpleado(row) || String(row.emp_nombre || "").trim() || empId;

    return NextResponse.json(
      {
        ok: true,
        empleado: {
          emp_id: String(row.emp_id),
          emp_nombre,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error: "Error al consultar la tabla del_empleados.",
        details: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
