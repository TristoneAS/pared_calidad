"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import LightModeIcon from "@mui/icons-material/LightMode";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import BadgeIcon from "@mui/icons-material/Badge";
import AdminPanelSettingsIcon from "@mui/icons-material/AdminPanelSettings";
import PersonIcon from "@mui/icons-material/Person";
import LockIcon from "@mui/icons-material/Lock";
import VisibilityIcon from "@mui/icons-material/Visibility";
import VisibilityOffIcon from "@mui/icons-material/VisibilityOff";
import QrCodeScannerIcon from "@mui/icons-material/QrCodeScanner";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import CheckIcon from "@mui/icons-material/Check";
import LogoutIcon from "@mui/icons-material/Logout";
import SearchIcon from "@mui/icons-material/Search";
import DeleteIcon from "@mui/icons-material/Delete";
import styles from "./page.module.css";

function playScanSound(type) {
  if (typeof window === "undefined") return;
  try {
    if (type === "success" && typeof window.soundOk === "function") {
      window.soundOk();
      if (navigator.vibrate) navigator.vibrate(80);
    } else if (type === "error" && typeof window.soundWrong === "function") {
      window.soundWrong();
      if (navigator.vibrate) navigator.vibrate([120, 60, 180]);
    }
  } catch (error) {
    console.warn("Error playing sound:", error);
  }
}

function decodeSerial(raw) {
  const cleaned = String(raw || "")
    .trim()
    .replace(/^(?:1[sS]|[sS])/, "");
  if (!cleaned) return "";

  const last6 = cleaned.slice(-6);
  const decoded = parseInt(last6, 36);
  if (Number.isNaN(decoded)) return "";

  return String(decoded);
}

function QrPatternSvg() {
  return (
    <svg
      className={styles.qrSvg}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
    >
      {/* Marcador superior izquierdo */}
      <rect
        x="6"
        y="6"
        width="24"
        height="24"
        rx="3"
        stroke="currentColor"
        strokeWidth="4"
      />
      <rect x="13" y="13" width="10" height="10" rx="1.5" fill="currentColor" />
      {/* Marcador superior derecho */}
      <rect
        x="70"
        y="6"
        width="24"
        height="24"
        rx="3"
        stroke="currentColor"
        strokeWidth="4"
      />
      <rect x="77" y="13" width="10" height="10" rx="1.5" fill="currentColor" />
      {/* Marcador inferior izquierdo */}
      <rect
        x="6"
        y="70"
        width="24"
        height="24"
        rx="3"
        stroke="currentColor"
        strokeWidth="4"
      />
      <rect x="13" y="77" width="10" height="10" rx="1.5" fill="currentColor" />
      {/* Módulos QR decorativos */}
      <rect x="38" y="8" width="6" height="6" fill="currentColor" />
      <rect x="50" y="8" width="6" height="6" fill="currentColor" />
      <rect x="44" y="16" width="6" height="6" fill="currentColor" />
      <rect x="56" y="20" width="6" height="6" fill="currentColor" />
      <rect x="38" y="28" width="6" height="6" fill="currentColor" />
      <rect x="10" y="40" width="6" height="6" fill="currentColor" />
      <rect x="22" y="46" width="6" height="6" fill="currentColor" />
      <rect x="36" y="42" width="10" height="10" rx="2" fill="currentColor" />
      <rect x="52" y="40" width="6" height="6" fill="currentColor" />
      <rect x="64" y="44" width="6" height="6" fill="currentColor" />
      <rect x="78" y="40" width="8" height="6" fill="currentColor" />
      <rect x="14" y="56" width="8" height="6" fill="currentColor" />
      <rect x="38" y="58" width="6" height="6" fill="currentColor" />
      <rect x="50" y="54" width="8" height="8" rx="1.5" fill="currentColor" />
      <rect x="66" y="58" width="6" height="6" fill="currentColor" />
      <rect x="82" y="54" width="6" height="10" fill="currentColor" />
      <rect x="40" y="72" width="6" height="6" fill="currentColor" />
      <rect x="52" y="70" width="6" height="6" fill="currentColor" />
      <rect x="64" y="72" width="10" height="10" rx="2" fill="currentColor" />
      <rect x="82" y="72" width="8" height="6" fill="currentColor" />
      <rect x="44" y="84" width="10" height="6" fill="currentColor" />
      <rect x="78" y="84" width="12" height="6" fill="currentColor" />
    </svg>
  );
}

function renderResultContent(result, verifiedSet = new Set()) {
  if (result === null || result === undefined) {
    return (
      <p className={styles.kvValue}>Sin datos devueltos por el servidor.</p>
    );
  }

  if (Array.isArray(result)) {
    if (result.length === 0) {
      return (
        <p className={styles.kvValue}>La consulta no devolvió registros.</p>
      );
    }
    const firstObj = result.find(
      (item) => item && typeof item === "object" && !Array.isArray(item),
    );
    if (firstObj) {
      const HIDDEN_TABLE_COLS = new Set([
        "WERKS",
        "EMPID",
        "EXIVD",
        "DMC_DATE",
        "DMC_TIME",
      ]);
      const allColumns = Array.from(
        new Set(
          result.flatMap((row) =>
            row && typeof row === "object" ? Object.keys(row) : [],
          ),
        ),
      );
      const columns = allColumns.filter((col) => !HIDDEN_TABLE_COLS.has(col));
      const hasDmcCode = columns.includes("DMC_CODE");
      return (
        <>
          <div className={styles.tableWrap}>
            <table className={styles.resultTable}>
              <thead>
                <tr>
                  {hasDmcCode && <th>Estado</th>}
                  {columns.map((col) => (
                    <th key={col}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {result.map((row, idx) => {
                  const dmcCode =
                    row?.DMC_CODE != null ? String(row.DMC_CODE).trim() : "";
                  const isMatched = Boolean(
                    dmcCode && verifiedSet.has(dmcCode),
                  );
                  return (
                    <tr
                      key={idx}
                      className={isMatched ? styles.rowMatched : undefined}
                    >
                      {hasDmcCode && (
                        <td>
                          {isMatched ? (
                            <span className={styles.statusTagMatched}>
                              ✓ Existe
                            </span>
                          ) : (
                            <span className={styles.statusTagPending}>
                              Pendiente
                            </span>
                          )}
                        </td>
                      )}
                      {columns.map((col) => {
                        const val = row?.[col];
                        return (
                          <td key={col}>
                            {val === null || val === undefined
                              ? "—"
                              : typeof val === "object"
                                ? JSON.stringify(val)
                                : String(val)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className={styles.mobileCardList}>
            {result.map((row, idx) => {
              const dmcCode =
                row?.DMC_CODE != null ? String(row.DMC_CODE).trim() : "";
              const isMatched = Boolean(dmcCode && verifiedSet.has(dmcCode));
              const otherCols = columns.filter((col) => col !== "DMC_CODE");
              return (
                <div
                  key={idx}
                  className={`${styles.mobileDmcCard} ${isMatched ? styles.mobileCardMatched : ""}`}
                >
                  <div className={styles.mobileCardTop}>
                    <span className={styles.mobileDmcCode}>
                      {hasDmcCode ? dmcCode || "—" : `Registro #${idx + 1}`}
                    </span>
                    {hasDmcCode &&
                      (isMatched ? (
                        <span className={styles.statusTagMatched}>
                          ✓ Existe
                        </span>
                      ) : (
                        <span className={styles.statusTagPending}>
                          Pendiente
                        </span>
                      ))}
                  </div>
                  {otherCols.length > 0 && (
                    <div className={styles.mobileCardMeta}>
                      {otherCols.map((col) => {
                        const val = row?.[col];
                        return (
                          <div key={col} className={styles.mobileMetaItem}>
                            <span className={styles.mobileMetaLabel}>
                              {col}
                            </span>
                            <span className={styles.mobileMetaVal}>
                              {val === null || val === undefined
                                ? "—"
                                : typeof val === "object"
                                  ? JSON.stringify(val)
                                  : String(val)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      );
    }
    return (
      <div className={styles.kvGrid}>
        {result.map((item, idx) => (
          <div key={idx} className={styles.kvItem}>
            <div className={styles.kvKey}>Elemento {idx + 1}</div>
            <div className={styles.kvValue}>{String(item)}</div>
          </div>
        ))}
      </div>
    );
  }

  if (typeof result === "object") {
    const entries = Object.entries(result);
    if (entries.length === 0) {
      return <p className={styles.kvValue}>Objeto vacío.</p>;
    }

    const HIDDEN_SUMMARY_KEYS = new Set(["transaction", "table", "plant"]);
    const scalarEntries = entries.filter(
      ([key, value]) =>
        !Array.isArray(value) && !HIDDEN_SUMMARY_KEYS.has(key.toLowerCase()),
    );
    const arrayEntries = entries.filter(([, value]) => Array.isArray(value));

    return (
      <>
        {scalarEntries.length > 0 && (
          <div className={styles.kvGrid}>
            {scalarEntries.map(([key, value]) => (
              <div key={key} className={styles.kvItem}>
                <div className={styles.kvKey}>{key}</div>
                <div className={styles.kvValue}>
                  {value === null || value === undefined
                    ? "—"
                    : typeof value === "object"
                      ? JSON.stringify(value)
                      : String(value)}
                </div>
              </div>
            ))}
          </div>
        )}

        {arrayEntries.map(([key, arr]) => (
          <details key={key} className={styles.dmcAccordion}>
            <summary className={styles.dmcAccordionSummary}>
              <span>Ver códigos DMC ({arr.length})</span>
            </summary>
            <div className={styles.dmcAccordionContent}>
              {renderResultContent(arr, verifiedSet)}
            </div>
          </details>
        ))}
      </>
    );
  }

  return <p className={styles.kvValue}>{String(result)}</p>;
}

export default function Home() {
  const [theme, setTheme] = useState("dark");
  const [loginMode, setLoginMode] = useState("operador");
  const [empIdLogin, setEmpIdLogin] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [sessionUser, setSessionUser] = useState(null);

  const [adminTab, setAdminTab] = useState("zdmc");
  const [empSearchId, setEmpSearchId] = useState("");
  const [empSearchLoading, setEmpSearchLoading] = useState(false);
  const [empFound, setEmpFound] = useState(null);
  const [empSearchError, setEmpSearchError] = useState("");
  const [usersList, setUsersList] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSaveMsg, setUserSaveMsg] = useState("");

  const [zdmcValue, setZdmcValue] = useState("");
  const [zdmcLoading, setZdmcLoading] = useState(false);
  const [zdmcError, setZdmcError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [modalData, setModalData] = useState(null);
  const [lastQuery, setLastQuery] = useState("");
  const [savedCount, setSavedCount] = useState(0);
  const [dbError, setDbError] = useState("");
  const [verifiedCodes, setVerifiedCodes] = useState([]);
  const [qrInput, setQrInput] = useState("");
  const [qrChecking, setQrChecking] = useState(false);
  const [qrFeedback, setQrFeedback] = useState(null);
  const [boxCompleteInfo, setBoxCompleteInfo] = useState(null);

  const empIdLoginRef = useRef(null);
  const zdmcInputRef = useRef(null);
  const qrInputRef = useRef(null);

  useEffect(() => {
    if (!sessionUser && loginMode === "operador") {
      const id = setTimeout(() => {
        empIdLoginRef.current?.focus();
      }, 30);
      return () => clearTimeout(id);
    }
  }, [sessionUser, loginMode]);

  useEffect(() => {
    if (
      sessionUser &&
      !modalOpen &&
      !boxCompleteInfo &&
      !zdmcLoading &&
      (sessionUser.role !== "admin" || adminTab === "zdmc")
    ) {
      const id = setTimeout(() => {
        zdmcInputRef.current?.focus();
      }, 30);
      return () => clearTimeout(id);
    }
  }, [sessionUser, modalOpen, boxCompleteInfo, zdmcLoading, adminTab]);

  useEffect(() => {
    if (modalOpen && !qrChecking) {
      const id = setTimeout(() => {
        qrInputRef.current?.focus();
      }, 30);
      return () => clearTimeout(id);
    }
  }, [modalOpen, qrChecking]);

  useEffect(() => {
    if (!boxCompleteInfo?.openModalAfter) return;
    const id = setTimeout(() => {
      setBoxCompleteInfo(null);
      setModalOpen(true);
    }, 2000);
    return () => clearTimeout(id);
  }, [boxCompleteInfo]);

  useEffect(() => {
    if (!modalOpen) return;

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setModalOpen(false);
        return;
      }
      if (
        e.key === "F5" ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "r")
      ) {
        e.preventDefault();
      }
    };

    const handleBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [modalOpen]);

  const loadUsuarios = async () => {
    setUsersLoading(true);
    try {
      const res = await fetch("/api/usuarios");
      const payload = await res.json();
      if (res.ok && Array.isArray(payload?.usuarios)) {
        setUsersList(payload.usuarios);
      }
    } catch {
      // Ignorar
    } finally {
      setUsersLoading(false);
    }
  };

  const handleSearchEmpleado = async (e) => {
    e.preventDefault();
    setEmpSearchError("");
    setUserSaveMsg("");
    setEmpFound(null);

    const id = empSearchId.trim();
    if (!id) {
      setEmpSearchError("Ingresa un emp_id para buscar.");
      return;
    }

    setEmpSearchLoading(true);
    try {
      const res = await fetch(`/api/empleados/${encodeURIComponent(id)}`);
      const payload = await res.json();
      if (!res.ok) {
        setEmpSearchError(payload?.error || "Empleado no encontrado.");
        return;
      }
      setEmpFound(payload.empleado);
    } catch (err) {
      setEmpSearchError(
        `Error al buscar empleado: ${err instanceof Error ? err.message : "Error de red"}`,
      );
    } finally {
      setEmpSearchLoading(false);
    }
  };

  const handleAddUsuario = async () => {
    if (!empFound?.emp_id) return;
    setEmpSearchError("");
    setUserSaveMsg("");
    try {
      const res = await fetch("/api/usuarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emp_id: empFound.emp_id }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setEmpSearchError(payload?.error || "No se pudo agregar el usuario.");
        return;
      }
      setUserSaveMsg(
        `Usuario ${empFound.emp_nombre} (${empFound.emp_id}) agregado.`,
      );
      setEmpFound(null);
      setEmpSearchId("");
      loadUsuarios();
    } catch (err) {
      setEmpSearchError(
        `Error al guardar usuario: ${err instanceof Error ? err.message : "Error de red"}`,
      );
    }
  };

  const handleDeleteUsuario = async (empId) => {
    try {
      const res = await fetch(
        `/api/usuarios?emp_id=${encodeURIComponent(empId)}`,
        {
          method: "DELETE",
        },
      );
      if (res.ok) {
        setUsersList((prev) => prev.filter((u) => u.emp_id !== empId));
      }
    } catch {
      // Ignorar
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError("");

    if (loginMode === "operador") {
      if (!empIdLogin.trim()) {
        setAuthError("Ingresa tu número de empleado (emp_id).");
        return;
      }
    } else if (!username.trim() || !password) {
      setAuthError("Ingresa tu usuario y contraseña.");
      return;
    }

    setAuthLoading(true);
    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          loginMode === "operador"
            ? { mode: "operador", emp_id: empIdLogin.trim() }
            : { mode: "admin", username: username.trim(), password },
        ),
      });

      const payload = await response.json();

      if (!response.ok) {
        setAuthError(
          payload?.error || "Credenciales inválidas o error de autenticación.",
        );
        if (loginMode === "operador") {
          setEmpIdLogin("");
          setTimeout(() => {
            empIdLoginRef.current?.focus();
          }, 30);
        }
        return;
      }

      const role = payload?.role || "operador";
      const displayName =
        role === "operador"
          ? `${payload?.data?.emp_nombre || empIdLogin.trim()} (${payload?.data?.emp_id || empIdLogin.trim()})`
          : username.trim();

      setSessionUser({
        username: displayName,
        role,
        emp_id: payload?.data?.emp_id || null,
        data: payload?.data ?? payload,
      });
      setAdminTab("zdmc");
      if (role === "admin") {
        loadUsuarios();
      }
      setPassword("");
      setEmpIdLogin("");
    } catch (err) {
      setAuthError(
        `No se pudo completar la autenticación. ${err instanceof Error ? err.message : ""}`,
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    setSessionUser(null);
    setZdmcValue("");
    setZdmcError("");
    setModalOpen(false);
    setModalData(null);
    try {
      sessionStorage.removeItem("pared_calidad_user");
    } catch {
      // Ignorar
    }
  };

  const handleConsultaZDMC = async (e) => {
    e.preventDefault();
    setZdmcError("");

    const raw = zdmcValue.trim();
    if (!raw) {
      setZdmcError("Ingresa o escanea un serial para consultar.");
      return;
    }

    if (!/^(?:1[sS]|[sS])/.test(raw)) {
      playScanSound("error");
      setZdmcError("Ese no es un serial válido");
      setZdmcValue("");
      return;
    }

    const trimmed = decodeSerial(raw);
    if (!trimmed) {
      playScanSound("error");
      setZdmcError("Ese no es un serial válido.");
      setZdmcValue("");
      return;
    }

    setZdmcLoading(true);
    try {
      const response = await fetch("/api/consulta-zdmc", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          serial: trimmed,
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        setZdmcError(
          payload?.error || `Error del servidor (HTTP ${response.status}).`,
        );
        return;
      }

      const resultData = payload?.data ?? payload;
      const verified = Array.isArray(payload?.verifiedCodes)
        ? payload.verifiedCodes
        : [];
      const totalRecords = Array.isArray(resultData?.data)
        ? resultData.data.length
        : (payload?.savedCount ?? 0);

      setLastQuery(trimmed);
      setModalData(resultData);
      setSavedCount(payload?.savedCount ?? 0);
      setDbError(payload?.dbError || "");
      setVerifiedCodes(verified);
      setQrInput("");
      setQrFeedback(null);
      setZdmcValue("");

      if (totalRecords > 0 && verified.length >= totalRecords) {
        playScanSound("success");
        setModalOpen(false);
        setBoxCompleteInfo({
          serial: trimmed,
          total: totalRecords,
          openModalAfter: true,
        });
      } else {
        setModalOpen(true);
      }
    } catch (err) {
      setZdmcError(
        `Error al consultar /consultaZDMC: ${err instanceof Error ? err.message : "Error de red"}`,
      );
    } finally {
      setZdmcLoading(false);
    }
  };

  const totalModalRecords = Array.isArray(modalData?.data)
    ? modalData.data.length
    : savedCount;
  const isBoxComplete =
    totalModalRecords > 0 && verifiedCodes.length >= totalModalRecords;

  const handleVerifyQr = async (e) => {
    e.preventDefault();
    if (isBoxComplete) return;
    const scanned = qrInput.trim();
    if (!scanned) return;

    setQrChecking(true);
    setQrFeedback(null);

    try {
      const response = await fetch("/api/verificar-qr", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          serial: lastQuery,
          qr: scanned,
          username: sessionUser?.username || "",
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        playScanSound("error");
        setQrFeedback({
          type: "error",
          text: payload?.error || "No se pudo verificar el QR.",
        });
        return;
      }

      if (payload.matched) {
        playScanSound("success");
        const nextVerified = verifiedCodes.includes(payload.dmc_code)
          ? verifiedCodes
          : [...verifiedCodes, payload.dmc_code];
        setVerifiedCodes(nextVerified);

        const totalRecords = Array.isArray(modalData?.data)
          ? modalData.data.length
          : savedCount;

        if (totalRecords > 0 && nextVerified.length >= totalRecords) {
          setModalOpen(false);
          setBoxCompleteInfo({ serial: lastQuery, total: totalRecords });
        } else {
          setQrFeedback({
            type: "success",
            text: payload.alreadyVerified
              ? `✓ El código ${payload.dmc_code} existe y ya había sido verificado.`
              : `✓ Coincidencia encontrada y guardada: ${payload.dmc_code}`,
          });
        }
      } else {
        playScanSound("error");
        setQrFeedback({
          type: "error",
          text: `✗ El QR "${scanned}" no coincide con ningún DMC_CODE de este serial.`,
        });
      }
    } catch (err) {
      playScanSound("error");
      setQrFeedback({
        type: "error",
        text: `Error al verificar QR: ${err instanceof Error ? err.message : "Error de red"}`,
      });
    } finally {
      setQrChecking(false);
      setQrInput("");
      if (qrInputRef.current) {
        qrInputRef.current.focus();
      }
    }
  };

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      try {
        localStorage.setItem("pared_calidad_theme", next);
      } catch {
        // Ignorar
      }
      return next;
    });
  };

  const logoSrc =
    theme === "light" ? "/tristone_logo_head2.png" : "/tristone_logo_head.png";

  return (
    <div className={styles.wrapper} data-theme={theme}>
      <div className={styles.floatingThemeToggle}>
        {!sessionUser ? (
          <>
            <button
              type="button"
              className={`${styles.themeToggleBtn} ${loginMode === "operador" ? styles.iconBtnActive : ""}`}
              onClick={() => {
                setLoginMode("operador");
                setAuthError("");
              }}
              title="Ingreso Empleado (emp_id)"
              aria-label="Ingreso Empleado"
            >
              <BadgeIcon fontSize="small" />
            </button>
            <button
              type="button"
              className={`${styles.themeToggleBtn} ${loginMode === "admin" ? styles.iconBtnActive : ""}`}
              onClick={() => {
                setLoginMode("admin");
                setAuthError("");
              }}
              title="Ingreso Administrador"
              aria-label="Ingreso Administrador"
            >
              <AdminPanelSettingsIcon fontSize="small" />
            </button>
          </>
        ) : (
          <span className={styles.userChip}>{sessionUser.username}</span>
        )}
        <button
          type="button"
          className={styles.themeToggleBtn}
          onClick={toggleTheme}
          title={
            theme === "dark"
              ? "Cambiar a fondo claro"
              : "Cambiar a fondo oscuro"
          }
          aria-label={
            theme === "dark"
              ? "Cambiar a fondo claro"
              : "Cambiar a fondo oscuro"
          }
        >
          {theme === "dark" ? (
            <LightModeIcon fontSize="small" />
          ) : (
            <DarkModeIcon fontSize="small" />
          )}
        </button>
        {sessionUser && (
          <button
            type="button"
            className={styles.themeToggleBtn}
            onClick={handleLogout}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
          >
            <LogoutIcon fontSize="small" />
          </button>
        )}
      </div>
      {/* Adornos de fondo: cuadrícula y escáneres lectores QR */}
      <div className={styles.bgDecor} aria-hidden="true">
        <div className={styles.gridOverlay} />

        <div className={styles.scannerFrameLeft}>
          <span className={`${styles.corner} ${styles.cornerTL}`} />
          <span className={`${styles.corner} ${styles.cornerTR}`} />
          <span className={`${styles.corner} ${styles.cornerBL}`} />
          <span className={`${styles.corner} ${styles.cornerBR}`} />
          <QrPatternSvg />
          <div className={styles.scanLine} />
        </div>

        <div className={styles.scannerFrameRight}>
          <span className={`${styles.corner} ${styles.cornerTL}`} />
          <span className={`${styles.corner} ${styles.cornerTR}`} />
          <span className={`${styles.corner} ${styles.cornerBL}`} />
          <span className={`${styles.corner} ${styles.cornerBR}`} />
          <QrPatternSvg />
          <div className={`${styles.scanLine} ${styles.scanLineGold}`} />
        </div>
      </div>

      {!sessionUser ? (
        <main className={styles.loginCard}>
          <div className={styles.brandHeader}>
            <div className={styles.logoBox}>
              <Image
                src={logoSrc}
                alt="Logo Tristone"
                fill
                sizes="190px"
                style={{ objectFit: "contain" }}
                priority
              />
            </div>
            <span className={styles.badge}>
              <span className={styles.pulseDot} />
              Sistema QR · Calidad
            </span>
            <h1 className={styles.title}>
              {loginMode === "admin" ? "Administrador" : "Pared de Calidad"}
            </h1>
          </div>

          <form className={styles.form} onSubmit={handleLogin}>
            {loginMode === "operador" ? (
              <div className={styles.fieldGroup}>
                <div className={styles.inputWrap}>
                  <span className={styles.inputIcon} aria-hidden="true">
                    <BadgeIcon fontSize="small" />
                  </span>
                  <input
                    ref={empIdLoginRef}
                    id="emp_id_login"
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    className={styles.input}
                    placeholder="Ingresa tu numero de empleado"
                    value={empIdLogin}
                    onChange={(e) =>
                      setEmpIdLogin(e.target.value.replace(/\D/g, ""))
                    }
                    autoFocus
                    required
                  />
                </div>
              </div>
            ) : (
              <>
                <div className={styles.fieldGroup}>
                  <label className={styles.label} htmlFor="username">
                    Usuario
                  </label>
                  <div className={styles.inputWrap}>
                    <span className={styles.inputIcon} aria-hidden="true">
                      <PersonIcon fontSize="small" />
                    </span>
                    <input
                      id="username"
                      type="text"
                      className={styles.input}
                      placeholder="Ingresa tu usuario"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      autoComplete="username"
                      autoFocus
                      required
                    />
                  </div>
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.label} htmlFor="password">
                    Contraseña
                  </label>
                  <div className={styles.inputWrap}>
                    <span className={styles.inputIcon} aria-hidden="true">
                      <LockIcon fontSize="small" />
                    </span>
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      className={styles.input}
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="current-password"
                      required
                    />
                    <button
                      type="button"
                      className={styles.togglePassBtn}
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword
                          ? "Ocultar contraseña"
                          : "Mostrar contraseña"
                      }
                    >
                      {showPassword ? (
                        <VisibilityOffIcon fontSize="small" />
                      ) : (
                        <VisibilityIcon fontSize="small" />
                      )}
                    </button>
                  </div>
                </div>
              </>
            )}

            {authError && <div className={styles.errorBox}>{authError}</div>}

            <button
              type="submit"
              className={styles.submitBtn}
              disabled={authLoading}
            >
              {authLoading ? (
                <>
                  <span className={styles.spinner} />
                  Autenticando...
                </>
              ) : (
                "Iniciar Sesión"
              )}
            </button>
          </form>

          <p className={styles.footerNote}>
            Tristone Flowtech · Control de Pared de Calidad
          </p>
        </main>
      ) : (
        <main className={styles.dashboard}>
          <header className={styles.topBar}>
            <div className={styles.topBarBrand}>
              <Image
                src={logoSrc}
                alt="Logo Tristone"
                width={86}
                height={50}
                style={{ objectFit: "contain" }}
                priority
              />
              <div>
                <div className={styles.topBarTitle}>Pared de Calidad</div>
                <div className={styles.topBarSub}>Módulo de Consulta ZDMC</div>
              </div>
            </div>
          </header>

          {sessionUser.role === "admin" && (
            <nav className={styles.adminNav} aria-label="Menú de administrador">
              <button
                type="button"
                className={`${styles.navBtn} ${adminTab === "zdmc" ? styles.navBtnActive : ""}`}
                onClick={() => setAdminTab("zdmc")}
              >
                Consulta ZDMC
              </button>
              <button
                type="button"
                className={`${styles.navBtn} ${adminTab === "usuarios" ? styles.navBtnActive : ""}`}
                onClick={() => {
                  setAdminTab("usuarios");
                  loadUsuarios();
                }}
              >
                Usuarios
              </button>
            </nav>
          )}

          {sessionUser.role === "admin" && adminTab === "usuarios" ? (
            <section className={styles.scanCard}>
              <div className={styles.compactHeader}>
                <div className={styles.compactIconBadge} aria-hidden="true">
                  <PersonAddIcon fontSize="small" />
                </div>
                <h2 className={styles.compactTitle}>Usuarios</h2>
                <span className={styles.countPill}>{usersList.length}</span>
              </div>

              <form
                className={styles.inlineSearchForm}
                onSubmit={handleSearchEmpleado}
              >
                <input
                  type="tel"
                  inputMode="numeric"
                  className={styles.inlineSearchInput}
                  placeholder="# Empleado (emp_id)"
                  value={empSearchId}
                  onChange={(e) =>
                    setEmpSearchId(e.target.value.replace(/\D/g, ""))
                  }
                  disabled={empSearchLoading}
                />
                <button
                  type="submit"
                  className={styles.inlineIconBtn}
                  disabled={empSearchLoading}
                  title="Buscar empleado"
                  aria-label="Buscar empleado"
                >
                  {empSearchLoading ? (
                    <span className={styles.spinner} />
                  ) : (
                    <SearchIcon fontSize="small" />
                  )}
                </button>
              </form>

              {empSearchError && (
                <div className={styles.errorBox} style={{ marginTop: "10px" }}>
                  {empSearchError}
                </div>
              )}

              {userSaveMsg && (
                <div
                  className={styles.qrFeedbackSuccess}
                  style={{ marginTop: "10px" }}
                >
                  {userSaveMsg}
                </div>
              )}

              {empFound && (
                <div className={styles.employeePreview}>
                  <div className={styles.userRowInfo}>
                    <div className={styles.employeePreviewName}>
                      {empFound.emp_nombre}
                    </div>
                    <div className={styles.employeePreviewId}>
                      #{empFound.emp_id}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={styles.addIconBtn}
                    onClick={handleAddUsuario}
                    title="Agregar usuario"
                    aria-label="Agregar usuario"
                  >
                    <PersonAddIcon fontSize="small" />
                  </button>
                </div>
              )}

              <div className={styles.usersList}>
                {usersLoading ? (
                  <p className={styles.subtitle}>Cargando...</p>
                ) : usersList.length === 0 ? (
                  <p className={styles.subtitle}>Sin usuarios registrados.</p>
                ) : (
                  usersList.map((u) => (
                    <div key={u.emp_id} className={styles.userRow}>
                      <div className={styles.userRowInfo}>
                        <span className={styles.userRowName}>
                          {u.emp_nombre}
                        </span>
                        <span className={styles.userRowId}>#{u.emp_id}</span>
                      </div>
                      <button
                        type="button"
                        className={styles.deleteIconBtn}
                        onClick={() => handleDeleteUsuario(u.emp_id)}
                        title="Eliminar usuario"
                        aria-label={`Eliminar a ${u.emp_nombre}`}
                      >
                        <DeleteIcon fontSize="small" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          ) : (
            <section className={styles.scanCard}>
              <div className={styles.scanHeader}>
                <div className={styles.scanIconBadge} aria-hidden="true">
                  <QrCodeScannerIcon />
                </div>
                <div>
                  <h2 className={styles.scanTitle}>Consulta ZDMC</h2>
                  <p className={styles.scanDesc}>
                    Escanea el serial o ingresa el dato manualmente y presiona
                    Enter.
                  </p>
                </div>
              </div>

              <form className={styles.zdmcForm} onSubmit={handleConsultaZDMC}>
                <input
                  ref={zdmcInputRef}
                  type="text"
                  inputMode="none"
                  className={styles.zdmcInput}
                  placeholder="Escanea o escribe el serial ZDMC..."
                  value={zdmcValue}
                  onChange={(e) => setZdmcValue(e.target.value)}
                  disabled={zdmcLoading}
                  autoFocus
                />
                <button
                  type="submit"
                  className={styles.zdmcBtn}
                  disabled={zdmcLoading}
                >
                  {zdmcLoading ? (
                    <>
                      <span className={styles.spinner} />
                      Consultando...
                    </>
                  ) : (
                    "Consultar"
                  )}
                </button>
              </form>

              {zdmcError && (
                <div className={styles.errorBox} style={{ marginTop: "16px" }}>
                  {zdmcError}
                </div>
              )}
            </section>
          )}
        </main>
      )}

      {/* Modal de resultados ZDMC */}
      {modalOpen && (
        <div
          className={styles.modalOverlay}
          role="dialog"
          aria-modal="true"
          aria-labelledby="zdmc-modal-title"
          onClick={() => setModalOpen(false)}
        >
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalBody}>
              <div className={styles.qrVerifyBox}>
                <div className={styles.qrStatusBar}>
                  {dbError ? (
                    <span className={styles.dbBadge}>Aviso BD: {dbError}</span>
                  ) : (
                    <span />
                  )}
                  <span className={styles.progressBadge}>
                    Verificados: {verifiedCodes.length} /{" "}
                    {Array.isArray(modalData?.data)
                      ? modalData.data.length
                      : savedCount}
                  </span>
                </div>

                {isBoxComplete ? (
                  <div className={styles.qrFeedbackSuccess}>
                    ✓ Caja completa — no se permiten más escaneos.
                  </div>
                ) : (
                  <form className={styles.qrVerifyForm} onSubmit={handleVerifyQr}>
                    <input
                      ref={qrInputRef}
                      type="text"
                      inputMode="none"
                      className={styles.qrVerifyInput}
                      placeholder="Escanea el QR para validar"
                      value={qrInput}
                      onChange={(e) => setQrInput(e.target.value)}
                      disabled={qrChecking}
                    />
                    <button
                      type="submit"
                      className={styles.qrVerifyBtn}
                      disabled={qrChecking}
                    >
                      {qrChecking ? "Verificando..." : "Verificar QR"}
                    </button>
                  </form>
                )}

                {qrFeedback && (
                  <div
                    className={
                      qrFeedback.type === "success"
                        ? styles.qrFeedbackSuccess
                        : styles.qrFeedbackError
                    }
                  >
                    {qrFeedback.text}
                  </div>
                )}
              </div>

              {renderResultContent(modalData, new Set(verifiedCodes))}
            </div>

            <div className={styles.modalFooter}>
              <button
                type="button"
                className={styles.modalClosePrimary}
                onClick={() => setModalOpen(false)}
              >
                Cerrar y seguir escaneando
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Pantalla completa: Caja Completa */}
      {boxCompleteInfo && (
        <div
          className={styles.boxCompleteOverlay}
          role="alertdialog"
          aria-modal="true"
          onClick={() => {
            const shouldOpen = Boolean(boxCompleteInfo.openModalAfter);
            setBoxCompleteInfo(null);
            if (shouldOpen) setModalOpen(true);
          }}
        >
          <div className={styles.boxCompleteContent}>
            <div className={styles.boxCompleteIcon} aria-hidden="true">
              <CheckIcon sx={{ fontSize: 72 }} />
            </div>
            <h2 className={styles.boxCompleteTitle}>CAJA COMPLETA</h2>
            <p className={styles.boxCompleteSub}>
              Serial: {boxCompleteInfo.serial} · {boxCompleteInfo.total} /{" "}
              {boxCompleteInfo.total} verificados
            </p>
            <button
              type="button"
              className={styles.boxCompleteBtn}
              onClick={(e) => {
                e.stopPropagation();
                const shouldOpen = Boolean(boxCompleteInfo.openModalAfter);
                setBoxCompleteInfo(null);
                if (shouldOpen) setModalOpen(true);
              }}
              autoFocus
            >
              Continuar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
