/* ============================================================
   HERMEX — Storage (localStorage)
   ============================================================ */
   const Storage = (() => {
    const KEY = "hermex_core_db_v26";
  
    const DEFAULT_DB = {
      installed: false,
      config: {
        company: "",
        preset: "general",
        logo: null,
        mode: "dark",
        categories: ["General", "Mercancía", "Insumos", "Accesorios"],
        sheets: { url: "", token: "" },
        theme: { primary: "#8e7fe3", secondary: "#1e1830", accent: "#c6ff24" }
      },
      credentials: { user: "", pass: "", isDefault: false },
      products: [],
      movements: []
    };
  
    function deepMerge(base, patch) {
      if (!patch || typeof patch !== "object") return base;
      const out = Array.isArray(base) ? [...base] : { ...base };
      Object.keys(patch).forEach((k) => {
        const v = patch[k];
        if (v && typeof v === "object" && !Array.isArray(v) && typeof base?.[k] === "object") {
          out[k] = deepMerge(base[k], v);
        } else {
          out[k] = v;
        }
      });
      return out;
    }
  
    function get() {
      try {
        const raw = localStorage.getItem(KEY);
        if (!raw) return JSON.parse(JSON.stringify(DEFAULT_DB));
        const parsed = JSON.parse(raw);
        return deepMerge(DEFAULT_DB, parsed);
      } catch (e) {
        console.error("[Storage.get]", e);
        return JSON.parse(JSON.stringify(DEFAULT_DB));
      }
    }
  
    function set(db) {
      try {
        localStorage.setItem(KEY, JSON.stringify(db));
      } catch (e) {
        console.error("[Storage.set]", e);
      }
    }
  
    function update(patch) {
      const db = get();
      const next = deepMerge(db, patch);
      set(next);
      return next;
    }
  
    function clear() {
      localStorage.removeItem(KEY);
    }
  
    return { get, set, update, clear, KEY, DEFAULT_DB };
  })();