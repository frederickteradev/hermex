/* ============================================================
   HERMEX — Adaptador Google Sheets (Apps Script Web App)
   Acciones soportadas por el backend:
     - ping
     - sync_pull
     - sync_push
   ============================================================ */
   const Sheets = (() => {
    function getConfig() {
      return Storage.get().config.sheets || { url: "", token: "" };
    }
  
    function isEnabled() {
      return Boolean(getConfig().url?.trim());
    }
  
    async function request(action, payload = {}) {
      const { url, token } = getConfig();
      if (!url) throw new Error("URL de Google Sheets no configurada");
      if (!navigator.onLine) throw new Error("Sin conexión a internet");
  
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action, token, ...payload })
      });
  
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Error en respuesta de Sheets");
      return data;
    }
  
    async function testConnection() {
      return await request("ping");
    }
  
    async function pushAll() {
      if (!isEnabled()) return;
      if (!navigator.onLine) return;
      const db = Storage.get();
      try {
        await request("sync_push", {
          products: db.products,
          movements: db.movements
        });
      } catch (err) {
        console.warn("Sheets push:", err.message);
      }
    }
  
    async function pullAll() {
      const data = await request("sync_pull");
      const db = Storage.get();
      if (Array.isArray(data.products)) db.products = data.products;
      if (Array.isArray(data.movements)) db.movements = data.movements;
      Storage.save(db);
      return db;
    }
  
    /* Estado de conexión para la UI */
    function getStatus() {
      if (!isEnabled()) {
        return { key: "local", label: "BD: Local", cls: "status-local" };
      }
      if (!navigator.onLine) {
        return { key: "offline", label: "BD: Offline (local)", cls: "status-err" };
      }
      return { key: "online", label: "BD: Sheets ✓", cls: "status-ok" };
    }
  
    return { isEnabled, testConnection, pushAll, pullAll, getStatus };
  })();