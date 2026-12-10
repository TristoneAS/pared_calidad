import { NextResponse } from "next/server";
import { ensureUsuariosTable, getPool } from "@/lib/db";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo de solicitud inválido." }, { status: 400 });
  }

  const mode = body?.mode === "operador" ? "operador" : "admin";

  // Ingreso como Operador (por emp_id registrado en pared_calidad.usuarios)
  if (mode === "operador") {
    const empId = String(body?.emp_id || "").trim();
    if (!empId) {
      return NextResponse.json({ error: "Ingresa tu número de empleado (emp_id)." }, { status: 400 });
    }

    try {
      await ensureUsuariosTable();
      const pool = getPool();
      const [rows] = await pool.query(
        "SELECT id, emp_id, emp_nombre FROM usuarios WHERE emp_id = ? AND activo = 1 LIMIT 1",
        [empId]
      );

      if (!Array.isArray(rows) || rows.length === 0) {
        return NextResponse.json(
          { error: "Usuario no registrado o inactivo. Solicita alta a un administrador." },
          { status: 401 }
        );
      }

      const user = rows[0];
      return NextResponse.json(
        {
          ok: true,
          role: "operador",
          data: {
            emp_id: user.emp_id,
            emp_nombre: user.emp_nombre,
          },
        },
        { status: 200 }
      );
    } catch (err) {
      return NextResponse.json(
        {
          error: "Error al validar el usuario en la base de datos.",
          details: err instanceof Error ? err.message : String(err),
        },
        { status: 500 }
      );
    }
  }

  // Ingreso como Administrador (LDAP / PARED_CALIDAD/AUTHENTICATE)
  const authServerUrl = (process.env.NEXT_PUBLIC_AUTH_SERVER_URL || "").replace(/\/+$/, "");

  if (!authServerUrl) {
    return NextResponse.json(
      { error: "No está configurada la variable NEXT_PUBLIC_AUTH_SERVER_URL en .env.local." },
      { status: 500 }
    );
  }

  const { username, password } = body || {};
  if (!username || !password) {
    return NextResponse.json({ error: "Ingresa tu usuario y contraseña." }, { status: 400 });
  }

  try {
    const response = await fetch(`${authServerUrl}/PARED_CALIDAD/AUTHENTICATE`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ username, password }),
      cache: "no-store",
    });

    const contentType = response.headers.get("content-type") || "";
    const data = contentType.includes("application/json")
      ? await response.json()
      : await response.text();

    const isUnauthorized =
      !response.ok ||
      (typeof data === "object" &&
        data !== null &&
        (String(data.authorization || "").toLowerCase() === "unauthorized" ||
          data.authenticated === false ||
          data.success === false ||
          data.ok === false ||
          Boolean(data.error)));

    if (isUnauthorized) {
      const desc =
        typeof data === "object" && data !== null
          ? data.error_description || data.message || data.error
          : typeof data === "string"
          ? data
          : "";

      const friendlyMessage = String(desc).includes("data 52e")
        ? "Usuario o contraseña incorrectos."
        : desc || "No autorizado. Verifica tus credenciales.";

      return NextResponse.json({ error: friendlyMessage, details: data }, { status: 401 });
    }

    const roles = Array.isArray(data?.roles) ? data.roles : [];
    const isAdmin = roles.some(
      (r) => String(r).trim().toLowerCase() === "pared_calidad_admin"
    );

    return NextResponse.json(
      { ok: true, role: isAdmin ? "admin" : "usuario", roles, data },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error: `No se pudo conectar con el servidor de autenticación (${authServerUrl}).`,
        details: err instanceof Error ? err.message : String(err),
      },
      { status: 502 }
    );
  }
}
