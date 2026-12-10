import { NextResponse } from "next/server";
import { ensureZdmcTable, getPool } from "@/lib/db";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo de solicitud inválido." }, { status: 400 });
  }

  const serial = String(body?.serial || "").trim();
  const qr = String(body?.qr || "").trim();
  const username = String(body?.username || "").trim() || null;

  if (!serial || !qr) {
    return NextResponse.json(
      { error: "Se requieren los campos serial y qr." },
      { status: 400 }
    );
  }

  try {
    await ensureZdmcTable();
    const pool = getPool();

    const [rows] = await pool.query(
      "SELECT id, dmc_code, escaneado FROM zdmc_registros WHERE serial = ? AND dmc_code = ? LIMIT 1",
      [serial, qr]
    );

    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ ok: true, matched: false }, { status: 200 });
    }

    const row = rows[0];
    const alreadyVerified = Boolean(row.escaneado);

    if (!alreadyVerified) {
      await pool.query(
        "UPDATE zdmc_registros SET escaneado = 1, escaneado_por = ?, escaneado_at = NOW() WHERE id = ?",
        [username, row.id]
      );
    }

    return NextResponse.json(
      {
        ok: true,
        matched: true,
        alreadyVerified,
        dmc_code: row.dmc_code,
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error: "Error al verificar el código QR en la base de datos.",
        details: err instanceof Error ? err.message : String(err),
      },
      { status: 500 }
    );
  }
}
