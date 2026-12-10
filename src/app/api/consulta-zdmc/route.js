import { NextResponse } from "next/server";
import { ensureZdmcTable, getPool } from "@/lib/db";

export async function POST(request) {
  const authServerUrl = (process.env.NEXT_PUBLIC_AUTH_SERVER_URL || "").replace(/\/+$/, "");

  if (!authServerUrl) {
    return NextResponse.json(
      { error: "No está configurada la variable NEXT_PUBLIC_AUTH_SERVER_URL en .env.local." },
      { status: 500 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo de solicitud inválido." }, { status: 400 });
  }

  try {
    const response = await fetch(`${authServerUrl}/consultaZDMC`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const contentType = response.headers.get("content-type") || "";
    const text = await response.text();
    let data = text;
    if (contentType.includes("application/json") && text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }

    if (!response.ok) {
      const message =
        (typeof data === "object" && data !== null && (data.message || data.error || data.detail)) ||
        (typeof data === "string" && data) ||
        `Error del servidor remoto (HTTP ${response.status}).`;
      return NextResponse.json({ error: message, details: data }, { status: response.status });
    }

    let savedCount = 0;
    let verifiedCodes = [];
    let dbError = null;

    const serial = String(data?.serial || body?.serial || "").trim();
    const plant = data?.plant ? String(data.plant) : null;
    const records = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : [];

    if (serial && records.length > 0) {
      try {
        await ensureZdmcTable();
        const pool = getPool();

        const values = records
          .filter((r) => r && r.DMC_CODE)
          .map((r) => [
            serial,
            plant,
            r.WERKS != null ? String(r.WERKS) : null,
            r.EMPID != null ? String(r.EMPID) : null,
            String(r.DMC_CODE).trim(),
            r.EXIVD != null ? String(r.EXIVD) : null,
            r.DMC_DATE != null ? String(r.DMC_DATE) : null,
            r.DMC_TIME != null ? String(r.DMC_TIME) : null,
          ]);

        if (values.length > 0) {
          await pool.query(
            `INSERT INTO zdmc_registros
              (serial, plant, werks, empid, dmc_code, exivd, dmc_date, dmc_time)
             VALUES ?
             ON DUPLICATE KEY UPDATE
              plant = VALUES(plant),
              werks = VALUES(werks),
              empid = VALUES(empid),
              exivd = VALUES(exivd),
              dmc_date = VALUES(dmc_date),
              dmc_time = VALUES(dmc_time)`,
            [values]
          );
          savedCount = values.length;
        }

        const [verifiedRows] = await pool.query(
          "SELECT dmc_code FROM zdmc_registros WHERE serial = ? AND escaneado = 1",
          [serial]
        );
        if (Array.isArray(verifiedRows)) {
          verifiedCodes = verifiedRows.map((row) => row.dmc_code);
        }
      } catch (err) {
        dbError = err instanceof Error ? err.message : String(err);
      }
    }

    return NextResponse.json(
      { ok: true, data, savedCount, verifiedCodes, dbError },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error: `No se pudo conectar con ${authServerUrl}/consultaZDMC.`,
        details: err instanceof Error ? err.message : String(err),
      },
      { status: 502 }
    );
  }
}
