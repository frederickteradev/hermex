/* ============================================================
   HERMEX — Settings (empresa, categorías, tema, credenciales)
   ============================================================ */
   const Settings = (() => {
    const $ = (s) => document.querySelector(s);
  
    /* ---------- RENDER ---------- */
    function render() {
      const db = Storage.get();
      const cfg = db.config || {};
  
      if ($("#cfg-company")) $("#cfg-company").value = cfg.company || "";
      if ($("#cfg-preset"))  $("#cfg-preset").value = cfg.preset || "general";
      if ($("#cfg-sheets-url"))   $("#cfg-sheets-url").value = cfg.sheets?.url || "";
      if ($("#cfg-sheets-token")) $("#cfg-sheets-token").value = cfg.sheets?.token || "";
      if ($("#cfg-new-user")) $("#cfg-new-user").value = db.credentials?.user || "admin";
  
      renderCategories();
      renderLogo();
  
      if ($("#cfg-color-primary") && cfg.theme) {
        $("#cfg-color-primary").value = cfg.theme.primary;
        $("#cfg-color-secondary").value = cfg.theme.secondary;
        $("#cfg-color-accent").value = cfg.theme.accent;
        if ($("#hex-primary"))   $("#hex-primary").textContent = cfg.theme.primary;
        if ($("#hex-secondary")) $("#hex-secondary").textContent = cfg.theme.secondary;
        if ($("#hex-accent"))    $("#hex-accent").textContent = cfg.theme.accent;
      }
    }
  
    function renderCategories() {
      const cats = getCategories();
      const wrap = $("#settings-categories-list");
      const badge = $("#cat-count-label");
      if (badge) badge.textContent = `${cats.length} categorías`;
      if (!wrap) return;
  
      wrap.innerHTML = cats.map((c) => `
        <span class="cat-tag">
          ${UI.escapeHtml(c)}
          <button data-remove-cat="${UI.escapeHtml(c)}" title="Quitar">×</button>
        </span>
      `).join("");
  
      wrap.querySelectorAll("[data-remove-cat]").forEach((btn) => {
        btn.addEventListener("click", () => removeCategory(btn.dataset.removeCat));
      });
    }
  
    function renderLogo() {
      const cfg = Storage.get().config;
      const preview = $("#cfg-logo-preview");
      if (!preview) return;
  
      if (cfg.logo) {
        preview.innerHTML = `<img src="${cfg.logo}" alt="logo" />`;
      } else {
        const initial = (cfg.company || "H").trim().charAt(0).toUpperCase();
        preview.textContent = initial || "H";
      }
    }
  
    /* ---------- CATEGORÍAS ---------- */
    function getCategories() {
      const db = Storage.get();
      return db.config?.categories || ["General"];
    }
  
    function addCategory() {
      const input = $("#new-category-input") || $("#m-new-cat");
      if (!input) return;
      const name = input.value.trim();
      if (!name) return;
  
      const db = Storage.get();
      const cats = db.config?.categories || [];
      if (cats.includes(name)) {
        UI.toast("Ya existe esa categoría", true);
        return;
      }
  
      const next = [...cats, name];
      Storage.update({ config: { ...db.config, categories: next } });
      input.value = "";
      renderCategories();
      if (window.MobileScreens) MobileScreens.renderSettings();
      UI.toast("Categoría agregada");
    }
  
    function removeCategory(name) {
      if (!name) return;
      const db = Storage.get();
      const cats = (db.config?.categories || []).filter((c) => c !== name);
      Storage.update({ config: { ...db.config, categories: cats } });
      renderCategories();
      if (window.MobileScreens) MobileScreens.renderSettings();
      UI.toast("Categoría eliminada");
    }
  
    /* ---------- EMPRESA ---------- */
    function saveCompany() {
      const db = Storage.get();
      const company = ($("#cfg-company") || $("#m-cfg-company"))?.value?.trim() || "";
      const preset  = ($("#cfg-preset")  || $("#m-cfg-preset"))?.value || "general";
  
      Storage.update({
        config: { ...db.config, company, preset }
      });
  
      applyCompanyBranding();
      render();
      UI.toast("Perfil guardado");
    }
  
    function saveLogo(dataUrl) {
      const db = Storage.get();
      Storage.update({ config: { ...db.config, logo: dataUrl } });
      renderLogo();
    }
  
    function applyCompanyBranding() {
      const cfg = Storage.get().config;
      const name = cfg.company || "HERMEX";
  
      if ($("#ribbon-company-name")) $("#ribbon-company-name").textContent = name;
      if ($("#login-company-name")) {
        const el = $("#login-company-name");
        el.textContent = cfg.company || "";
        if (cfg.company) UI.show(el);
        else UI.hide(el);
      }
      if ($("#sidebar-logo")) {
        if (cfg.logo) {
          $("#sidebar-logo").innerHTML = `<img src="${cfg.logo}" alt="logo" style="width:100%;height:100%;object-fit:cover;border-radius:inherit;" />`;
        } else {
          $("#sidebar-logo").textContent = (cfg.company || "H").trim().charAt(0).toUpperCase() || "H";
        }
      }
      if ($("#cfg-logo-preview")) renderLogo();
  
      // Rubro
      const presetMeta = (window.HERMEX && HERMEX.presets && HERMEX.presets[cfg.preset]) || null;
      if ($("#ribbon-rubro") && presetMeta) $("#ribbon-rubro").textContent = presetMeta.label || "General";
    }
  
    /* ---------- TEMA (60/30/10) ---------- */
    function applyTheme() {
      const primary   = $("#cfg-color-primary")?.value || "#8e7fe3";
      const secondary = $("#cfg-color-secondary")?.value || "#1e1830";
      const accent    = $("#cfg-color-accent")?.value || "#c6ff24";
  
      const db = Storage.get();
      Storage.update({ config: { ...db.config, theme: { primary, secondary, accent } } });
  
      document.documentElement.style.setProperty("--c-60", primary);
      document.documentElement.style.setProperty("--c-30", secondary);
      document.documentElement.style.setProperty("--c-10", accent);
      document.documentElement.setAttribute("data-theme", "custom");
  
      if ($("#hex-primary"))   $("#hex-primary").textContent = primary;
      if ($("#hex-secondary")) $("#hex-secondary").textContent = secondary;
      if ($("#hex-accent"))    $("#hex-accent").textContent = accent;
  
      UI.toast("Paleta aplicada");
    }
  
    function resetTheme() {
      const db = Storage.get();
      const t = (window.HERMEX && HERMEX.defaultTheme) || {
        primary: "#8e7fe3", secondary: "#1e1830", accent: "#c6ff24"
      };
      Storage.update({ config: { ...db.config, theme: t } });
  
      document.documentElement.style.setProperty("--c-60", t.primary);
      document.documentElement.style.setProperty("--c-30", t.secondary);
      document.documentElement.style.setProperty("--c-10", t.accent);
      document.documentElement.removeAttribute("data-theme");
  
      if ($("#cfg-color-primary"))   $("#cfg-color-primary").value = t.primary;
      if ($("#cfg-color-secondary")) $("#cfg-color-secondary").value = t.secondary;
      if ($("#cfg-color-accent"))    $("#cfg-color-accent").value = t.accent;
      if ($("#hex-primary"))   $("#hex-primary").textContent = t.primary;
      if ($("#hex-secondary")) $("#hex-secondary").textContent = t.secondary;
      if ($("#hex-accent"))    $("#hex-accent").textContent = t.accent;
  
      UI.toast("Tema HERMEX restablecido");
    }
  
    /* ---------- CREDENCIALES ---------- */
    function saveCredentials() {
      const currentPass = $("#cfg-current-pass")?.value || "";
      const newUser     = ($("#cfg-new-user")?.value || "").trim();
      const newPass     = $("#cfg-new-pass")?.value || "";
      const newPass2    = $("#cfg-new-pass2")?.value || "";
  
      if (!Auth.verifyPassword(currentPass)) {
        return UI.toast("Contraseña actual incorrecta", true);
      }
      if (!newUser) return UI.toast("Usuario vacío", true);
  
      if (newPass) {
        if (!Auth.isPasswordValid(newPass)) {
          return UI.toast("Contraseña débil (8+, número, letra, símbolo)", true);
        }
        if (newPass !== newPass2) {
          return UI.toast("Las contraseñas no coinciden", true);
        }
        Auth.updateCredentials(newUser, newPass);
      } else {
        const db = Storage.get();
        Storage.update({
          credentials: { user: newUser, pass: db.credentials.pass, isDefault: false }
        });
      }
  
      $("#cfg-current-pass").value = "";
      $("#cfg-new-pass").value = "";
      $("#cfg-new-pass2").value = "";
      UI.toast("Credenciales actualizadas");
    }
  
    /* ---------- SHEETS ---------- */
    function saveSheets(url, token) {
      const db = Storage.get();
      Storage.update({
        config: { ...db.config, sheets: { url, token } }
      });
      render();
    }
  
    async function testSheets() {
      const db = Storage.get();
      const { url, token } = db.config.sheets || {};
      const resultEl = $("#sheets-test-result");
  
      if (!url) {
        if (resultEl) {
          resultEl.textContent = "Sin configurar";
          resultEl.className = "status-tag status-err";
        }
        UI.toast("Primero configura una URL", true);
        return false;
      }
  
      if (resultEl) {
        resultEl.textContent = "Verificando...";
        resultEl.className = "status-tag";
      }
  
      const res = await Sheets.ping(url, token);
      if (resultEl) {
        resultEl.textContent = res.ok ? "Conectado" : "Error";
        resultEl.className = "status-tag " + (res.ok ? "status-ok" : "status-err");
      }
      UI.toast(res.ok ? "Conexión exitosa" : "Error de conexión", !res.ok);
      return res.ok;
    }
  
    /* ---------- EXPORTAR / IMPORTAR ---------- */
    function exportData() {
      const db = Storage.get();
      const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `hermex-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      UI.toast("Respaldo descargado");
    }
  
    function importData(file) {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target.result);
          if (!data || typeof data !== "object") throw new Error("JSON inválido");
  
          if (confirm("Esto reemplazará todos los datos actuales. ¿Continuar?")) {
            Storage.set(data);
            UI.toast("Datos importados");
            setTimeout(() => location.reload(), 600);
          }
        } catch (err) {
          UI.toast("Archivo inválido: " + err.message, true);
        }
      };
      reader.readAsText(file);
    }
  
    return {
      render,
      renderCategories,
      renderLogo,
      getCategories,
      addCategory,
      removeCategory,
      saveCompany,
      saveLogo,
      applyCompanyBranding,
      applyTheme,
      resetTheme,
      saveCredentials,
      saveSheets,
      testSheets,
      exportData,
      importData
    };
  })();