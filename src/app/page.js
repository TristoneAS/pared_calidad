"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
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
      const columns = Array.from(
        new Set(
          result.flatMap((row) =>
            row && typeof row === "object" ? Object.keys(row) : [],
          ),
        ),
      );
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
                  const isMatched = Boolean(dmcCode && verifiedSet.has(dmcCode));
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
                        <span className={styles.statusTagMatched}>✓ Existe</span>
                      ) : (
                        <span className={styles.statusTagPending}>Pendiente</span>
                      ))}
                  </div>
                  <div className={styles.mobileCardMeta}>
                    {otherCols.map((col) => {
                      const val = row?.[col];
                      return (
                        <div key={col} className={styles.mobileMetaItem}>
                          <span className={styles.mobileMetaLabel}>{col}</span>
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

    const scalarEntries = entries.filter(([, value]) => !Array.isArray(value));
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
          <div key={key}>
            <div className={styles.kvKey} style={{ marginBottom: "8px" }}>
              {key} ({arr.length})
            </div>
            {renderResultContent(arr, verifiedSet)}
          </div>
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
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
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
      setUserSaveMsg(`Usuario ${empFound.emp_nombre} (${empFound.emp_id}) agregado.`);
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
      const res = await fetch(`/api/usuarios?emp_id=${encodeURIComponent(empId)}`, {
        method: "DELETE",
      });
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

    const trimmed = decodeSerial(zdmcValue);
    if (!trimmed) {
      setZdmcError("Ingresa o escanea un serial para consultar.");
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
        : payload?.savedCount ?? 0;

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

  const handleVerifyQr = async (e) => {
    e.preventDefault();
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
      {!sessionUser && (
        <div className={styles.floatingThemeToggle}>
          <button
            type="button"
            className={styles.themeToggleBtn}
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Cambiar a fondo claro" : "Cambiar a fondo oscuro"
            }
          >
            {theme === "dark" ? "☀ Claro" : "☾ Oscuro"}
          </button>
        </div>
      )}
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
            <h1 className={styles.title}>Pared de Calidad</h1>
          </div>

          <div className={styles.modeSwitch} role="tablist" aria-label="Tipo de ingreso">
            <button
              type="button"
              role="tab"
              aria-selected={loginMode === "operador"}
              className={`${styles.modeBtn} ${loginMode === "operador" ? styles.modeBtnActive : ""}`}
              onClick={() => {
                setLoginMode("operador");
                setAuthError("");
              }}
            >
              Operador (emp_id)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={loginMode === "admin"}
              className={`${styles.modeBtn} ${loginMode === "admin" ? styles.modeBtnActive : ""}`}
              onClick={() => {
                setLoginMode("admin");
                setAuthError("");
              }}
            >
              Administrador
            </button>
          </div>

          <form className={styles.form} onSubmit={handleLogin}>
            {loginMode === "operador" ? (
              <div className={styles.fieldGroup}>
                <label className={styles.label} htmlFor="emp_id_login">
                  Número de empleado (emp_id)
                </label>
                <div className={styles.inputWrap}>
                  <span className={styles.inputIcon} aria-hidden="true">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  </span>
                  <input
                    ref={empIdLoginRef}
                    id="emp_id_login"
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    className={styles.input}
                    placeholder="Escanea o ingresa tu emp_id"
                    value={empIdLogin}
                    onChange={(e) => setEmpIdLogin(e.target.value.replace(/\D/g, ""))}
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
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                      </svg>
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
                      <svg
                        width="18"
                        height="18"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                      </svg>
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
                        showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                      }
                    >
                      {showPassword ? (
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                          <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                          <line x1="1" y1="1" x2="23" y2="23" />
                        </svg>
                      ) : (
                        <svg
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                          <circle cx="12" cy="12" r="3" />
                        </svg>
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

            <div className={styles.userSection}>
              <button
                type="button"
                className={styles.themeToggleBtn}
                onClick={toggleTheme}
                aria-label={
                  theme === "dark"
                    ? "Cambiar a fondo claro"
                    : "Cambiar a fondo oscuro"
                }
              >
                {theme === "dark" ? "☀ Claro" : "☾ Oscuro"}
              </button>
              <span className={styles.userChip}>{sessionUser.username}</span>
              <button
                type="button"
                className={styles.logoutBtn}
                onClick={handleLogout}
              >
                Cerrar sesión
              </button>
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
              <div className={styles.scanHeader}>
                <div className={styles.scanIconBadge} aria-hidden="true">
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                    <circle cx="8.5" cy="7" r="4" />
                    <line x1="20" y1="8" x2="20" y2="14" />
                    <line x1="23" y1="11" x2="17" y2="11" />
                  </svg>
                </div>
                <div>
                  <h2 className={styles.scanTitle}>Gestión de Usuarios</h2>
                  <p className={styles.scanDesc}>
                    Busca por emp_id en la tabla empleados y agrégalos para permitir su ingreso.
                  </p>
                </div>
              </div>

              <form className={styles.zdmcForm} onSubmit={handleSearchEmpleado}>
                <input
                  type="text"
                  className={styles.zdmcInput}
                  placeholder="Ingresa el emp_id del empleado..."
                  value={empSearchId}
                  onChange={(e) => setEmpSearchId(e.target.value)}
                  disabled={empSearchLoading}
                />
                <button
                  type="submit"
                  className={styles.zdmcBtn}
                  disabled={empSearchLoading}
                >
                  {empSearchLoading ? "Buscando..." : "Buscar"}
                </button>
              </form>

              {empSearchError && (
                <div className={styles.errorBox} style={{ marginTop: "14px" }}>
                  {empSearchError}
                </div>
              )}

              {userSaveMsg && (
                <div className={styles.qrFeedbackSuccess} style={{ marginTop: "14px" }}>
                  {userSaveMsg}
                </div>
              )}

              {empFound && (
                <div className={styles.employeePreview}>
                  <div>
                    <div className={styles.employeePreviewName}>
                      {empFound.emp_nombre}
                    </div>
                    <div className={styles.employeePreviewId}>
                      emp_id: {empFound.emp_id}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={styles.qrVerifyBtn}
                    onClick={handleAddUsuario}
                  >
                    Agregar usuario
                  </button>
                </div>
              )}

              <div className={styles.usersList}>
                <div className={styles.kvKey}>
                  Usuarios registrados ({usersList.length})
                </div>
                {usersLoading ? (
                  <p className={styles.subtitle}>Cargando usuarios...</p>
                ) : usersList.length === 0 ? (
                  <p className={styles.subtitle}>No hay usuarios registrados todavía.</p>
                ) : (
                  usersList.map((u) => (
                    <div key={u.emp_id} className={styles.userRow}>
                      <div className={styles.userRowInfo}>
                        <span className={styles.userRowName}>{u.emp_nombre}</span>
                        <span className={styles.userRowId}>emp_id: {u.emp_id}</span>
                      </div>
                      <button
                        type="button"
                        className={styles.deleteUserBtn}
                        onClick={() => handleDeleteUsuario(u.emp_id)}
                      >
                        Eliminar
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
                <svg
                  width="26"
                  height="26"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M3 7V5a2 2 0 0 1 2-2h2" />
                  <path d="M17 3h2a2 2 0 0 1 2 2v2" />
                  <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
                  <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                </svg>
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
            <div className={styles.modalHeader}>
              <div>
                <h3 id="zdmc-modal-title" className={styles.modalTitle}>
                  Resultados Consulta ZDMC
                </h3>
                {lastQuery && (
                  <span className={styles.modalQueryBadge}>
                    Serial: {lastQuery}
                  </span>
                )}
              </div>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setModalOpen(false)}
                aria-label="Cerrar modal"
              >
                ×
              </button>
            </div>

            <div className={styles.modalBody}>
              <div className={styles.qrVerifyBox}>
                <div className={styles.qrStatusBar}>
                  <span className={styles.dbBadge}>
                    {dbError
                      ? `Aviso BD: ${dbError}`
                      : savedCount > 0
                        ? `Guardado en pared_calidad.zdmc_registros (${savedCount} registros)`
                        : "Base de datos: pared_calidad"}
                  </span>
                  <span className={styles.progressBadge}>
                    Verificados: {verifiedCodes.length} /{" "}
                    {Array.isArray(modalData?.data)
                      ? modalData.data.length
                      : savedCount}
                  </span>
                </div>

                <form className={styles.qrVerifyForm} onSubmit={handleVerifyQr}>
                  <input
                    ref={qrInputRef}
                    type="text"
                    className={styles.qrVerifyInput}
                    placeholder="Escanea el QR para validar contra DMC_CODE..."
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

              <details className={styles.rawDetails}>
                <summary>Ver respuesta JSON completa</summary>
                <pre className={styles.rawPre}>
                  {typeof modalData === "string"
                    ? modalData
                    : JSON.stringify(modalData, null, 2)}
                </pre>
              </details>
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
              <svg
                width="72"
                height="72"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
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
