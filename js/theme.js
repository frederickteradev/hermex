/* ============================================================
   HERMEX — Gestión de tema (colores + modo claro/oscuro)
   ============================================================ */
   const Theme = (() => {
    const ICON_SUN = `<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>`;
    const ICON_MOON = `<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>`;
  
    function apply(colors) {
      const t = colors || Storage.get().config.theme || HERMEX.defaultTheme;
      const root = document.documentElement;
      root.style.setProperty("--c-60", t.primary);
      root.style.setProperty("--c-30", t.secondary);
      root.style.setProperty("--c-10", t.accent);
    }
  
    function applyMode(mode) {
      const m = mode || Storage.get().config.mode || "dark";
      document.documentElement.setAttribute("data-mode", m);
      const icon = document.getElementById("icon-theme");
      if (icon) icon.innerHTML = m === "light" ? ICON_MOON : ICON_SUN;
    }
  
    function toggleMode() {
      const db = Storage.get();
      const next = (db.config.mode === "light") ? "dark" : "light";
      db.config.mode = next;
      Storage.save(db);
      applyMode(next);
      return next;
    }
  
    function reset() {
      const db = Storage.get();
      db.config.theme = { ...HERMEX.defaultTheme };
      Storage.save(db);
      apply(db.config.theme);
    }
  
    return { apply, applyMode, toggleMode, reset };
  })();