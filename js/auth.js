/* ============================================================
   HERMEX — Autenticación
   ============================================================ */
   const Auth = (() => {
    const SESSION_KEY = "hermex_core_session_v26";
  
    function isForbidden(user, pass) {
      const u = (user || "").trim().toLowerCase();
      const p = (pass || "").trim();
      return (u === "admin" && p === "admin") || (u === "" && p === "");
    }
  
    /* ---------- LOGIN NORMAL ---------- */
    function login(user, pass) {
      if (isForbidden(user, pass)) return false;
  
      const { credentials } = Storage.get();
      if (!credentials || !credentials.user) return false;
  
      if (user === credentials.user && pass === credentials.pass) {
        localStorage.setItem(SESSION_KEY, JSON.stringify({ user, loginAt: Date.now() }));
        return true;
      }
      return false;
    }
  
    /* ---------- CONECTAR NUEVO SHEET ---------- */
    async function connectSheet(url, token) {
      if (!url) return { ok: false, error: "Falta la URL del Sheet" };
  
      const ping = await Sheets.ping(url, token);
      if (!ping.ok) return { ok: false, error: ping.error || "No se pudo conectar al Sheet" };
  
      const remote = await Sheets.pull(url, token);
      if (!remote) return { ok: false, error: "No se pudieron descargar los datos del Sheet" };
  
      const db = Storage.get();
      const next = {
        ...db,
        installed: true,
        config: {
          ...db.config,
          ...(remote.config || {}),
          sheets: { url, token }
        },
        products: remote.products || [],
        movements: remote.movements || [],
        credentials: remote.credentials && remote.credentials.user
          ? { user: remote.credentials.user, pass: remote.credentials.pass, isDefault: false }
          : { user: "", pass: "", isDefault: false }
      };
  
      if (!next.config.categories || !next.config.categories.length) {
        next.config.categories = db.config.categories || ["General"];
      }
  
      Storage.set(next);
      logout();
  
      return { ok: true, db: next };
    }
  
    /* ---------- LOGOUT ---------- */
    function logout() {
      localStorage.removeItem(SESSION_KEY);
    }
  
    function current() {
      try {
        return JSON.parse(localStorage.getItem(SESSION_KEY));
      } catch {
        return null;
      }
    }
  
    function isLoggedIn() {
      return Boolean(current()?.user);
    }
  
    function updateCredentials(user, pass) {
      Storage.update({
        credentials: { user, pass, isDefault: false }
      });
    }
  
    function verifyPassword(pass) {
      const c = Storage.get().credentials;
      return !!c && c.pass === pass;
    }
  
    function validatePassword(pass) {
      return {
        len:  (pass || "").length >= 8,
        num:  /[0-9]/.test(pass || ""),
        let:  /[a-zA-Z]/.test(pass || ""),
        spec: /[^a-zA-Z0-9]/.test(pass || "")
      };
    }
  
    function isPasswordValid(pass) {
      const r = validatePassword(pass);
      return r.len && r.num && r.let && r.spec;
    }
  
    return {
      login,
      connectSheet,
      logout,
      current,
      isLoggedIn,
      updateCredentials,
      verifyPassword,
      validatePassword,
      isPasswordValid
    };
  })();