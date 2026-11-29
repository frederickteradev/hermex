/* ============================================================
   HERMEX — Onboarding (escritorio)
   Pasos: Google Sheets → Empresa → Credenciales
   + Ruta "Ya tengo sistema" (importar desde Sheet existente)
   ============================================================ */
   const Onboarding = (() => {
    const $ = (s) => document.querySelector(s);
    const $$ = (s) => document.querySelectorAll(s);
  
    const KEY = "hermex_installed_v26";
    let currentStep = 1;
    let sheetsVerified = false;
    let chosenPath = null; // 'new' | 'existing'
  
    /* ---------- ESTADO ---------- */
    function isInstalled() {
      const db = Storage.get();
      return db.installed === true || localStorage.getItem(KEY) === "1";
    }
  
    function markInstalled() {
      localStorage.setItem(KEY, "1");
      const db = Storage.get();
      Storage.update({ installed: true });
    }
  
    /* ---------- NAVEGACIÓN PASOS ---------- */
    function goToStep(step) {
      currentStep = step;
  
      $$(".ob-step").forEach((el) => {
        const n = Number(el.dataset.step);
        el.classList.toggle("active", n === step);
        el.classList.toggle("done", n < step);
      });
  
      $$(".ob-pane").forEach((p) => {
        const n = Number(p.dataset.pane);
        if (n === step) UI.show(p);
        else UI.hide(p);
      });
    }
  
    /* ---------- MEDIDOR DE CONTRASEÑA ---------- */
    function checkStrength() {
      const pass  = $("#ob-pass")?.value || "";
      const pass2 = $("#ob-pass2")?.value || "";
      const r = Auth.validatePassword(pass);
      const match = pass && pass === pass2;
  
      const fill = $("#ob-strength-fill");
      const score = [r.len, r.num, r.let, r.spec, match].filter(Boolean).length;
  
      if (fill) {
        fill.style.width = (score / 5) * 100 + "%";
        fill.style.backgroundColor =
          score <= 2 ? "var(--danger)" :
          score <= 4 ? "#f5a623" :
          "var(--success)";
      }
  
      $$("#ob-rules li").forEach((li) => {
        const key = li.dataset.rule;
        const ok = key === "match" ? !!match : !!r[key];
        li.classList.toggle("ok", ok);
      });
  
      const finishBtn = $("#ob-finish");
      if (finishBtn) {
        finishBtn.disabled = !(Auth.isPasswordValid(pass) && match && pass2);
      }
    }
  
    /* ---------- TEST CONEXIÓN SHEETS ---------- */
    async function testSheetsConnection() {
      const url   = $("#ob-sheets-url")?.value.trim();
      const token = $("#ob-sheets-token")?.value.trim();
      const status = $("#ob-sheets-status");
      const nextBtn = $("#ob-next-1");
  
      if (!url) {
        if (status) {
          status.className = "ob-status err";
          status.textContent = "Ingresa la URL del Web App";
        }
        return;
      }
  
      if (status) {
        status.className = "ob-status loading";
        status.textContent = "Verificando conexión...";
      }
      if (nextBtn) nextBtn.disabled = true;
  
      const res = await Sheets.ping(url, token);
  
      if (res.ok) {
        sheetsVerified = true;
        if (status) {
          status.className = "ob-status ok";
          status.textContent = "✓ Conexión exitosa";
        }
        if (nextBtn) nextBtn.disabled = false;
      } else {
        sheetsVerified = false;
        if (status) {
          status.className = "ob-status err";
          status.textContent = "✗ " + (res.error || "Error de conexión");
        }
        if (nextBtn) nextBtn.disabled = true;
      }
    }
  
    /* ---------- FINALIZAR (crear sistema nuevo) ---------- */
    async function finish() {
      const company = $("#ob-company")?.value.trim();
      const preset  = $("#ob-preset")?.value || "general";
      const user    = $("#ob-user")?.value.trim() || "admin";
      const pass    = $("#ob-pass")?.value || "";
      const pass2   = $("#ob-pass2")?.value || "";
      const url     = $("#ob-sheets-url")?.value.trim() || "";
      const token   = $("#ob-sheets-token")?.value.trim() || "";
  
      if (!company) return UI.toast("Nombre de la empresa vacío", true);
      if (!Auth.isPasswordValid(pass)) return UI.toast("Contraseña débil", true);
      if (pass !== pass2) return UI.toast("Las contraseñas no coinciden", true);
  
      const loading = $("#ob-loading");
      const loadingText = $("#ob-loading-text");
      if (loading) UI.show(loading);
      if (loadingText) loadingText.textContent = "Creando sistema...";
  
      // Preset de categorías
      const presetCfg = (window.HERMEX && HERMEX.presets && HERMEX.presets[preset]) || null;
      const categories = presetCfg?.categories || ["General"];
  
      // Guardar
      const db = Storage.get();
      Storage.update({
        installed: true,
        config: {
          ...db.config,
          company,
          preset,
          categories,
          sheets: { url, token }
        },
        credentials: { user, pass, isDefault: false }
      });
  
      markInstalled();
  
      if (loadingText) loadingText.textContent = "¡Todo listo!";
      const success = $("#ob-success");
      if (success) {
        UI.hide(loading);
        UI.show(success);
      }
  
      setTimeout(() => {
        window.dispatchEvent(new Event("hermex:installed"));
      }, 1200);
    }
  
    /* ---------- 🆕 CONECTAR SISTEMA EXISTENTE ---------- */
    async function connectExisting(url, token) {
      const status = $("#ob-exist-status");
  
      if (!url) {
        if (status) {
          status.className = "ob-status err";
          status.textContent = "Ingresa la URL del Web App";
        }
        return;
      }
  
      if (status) {
        status.className = "ob-status loading";
        status.textContent = "Verificando conexión...";
      }
  
      const ping = await Sheets.ping(url, token);
      if (!ping.ok) {
        if (status) {
          status.className = "ob-status err";
          status.textContent = "✗ " + (ping.error || "No se pudo conectar");
        }
        return;
      }
  
      if (status) {
        status.className = "ob-status loading";
        status.textContent = "Descargando datos...";
      }
  
      const remote = await Sheets.pull(url, token);
      if (!remote) {
        if (status) {
          status.className = "ob-status err";
          status.textContent = "✗ No se pudieron descargar los datos";
        }
        return;
      }
  
      const db = Storage.get();
      const cfg = {
        ...db.config,
        ...(remote.config || {}),
        sheets: { url, token }
      };
  
      Storage.update({
        installed: true,
        config: cfg,
        credentials: remote.credentials || db.credentials,
        categories: remote.categories || db.categories,
        products: remote.products || [],
        movements: remote.movements || []
      });
  
      markInstalled();
  
      if (status) {
        status.className = "ob-status ok";
        status.textContent = "✓ ¡Conectado!";
      }
  
      setTimeout(() => {
        window.dispatchEvent(new Event("hermex:installed"));
      }, 800);
    }
  
    /* ---------- MOSTRAR RUTAS ---------- */
    function showPathChooser() {
      const modal = $("#modal-path-chooser");
      if (modal) UI.show(modal);
    }
  
    function startNewPath() {
      chosenPath = "new";
      UI.hide($("#modal-path-chooser"));
      goToStep(1);
    }
  
    function startExistingPath() {
      chosenPath = "existing";
      UI.hide($("#modal-path-chooser"));
      const pane = $("#ob-existing");
      if (pane) {
        $$(".ob-pane").forEach((p) => UI.hide(p));
        UI.show(pane);
        $$(".ob-step").forEach((el) => el.classList.remove("active", "done"));
      }
    }
  
    /* ---------- INIT ---------- */
    function init() {
      const view = $("#onboarding-view");
      if (view) UI.show(view);
  
      // Mostrar chooser de ruta
      showPathChooser();
  
      // Pasos
      $("#ob-next-1")?.addEventListener("click", () => goToStep(2));
      $("#ob-back-2")?.addEventListener("click", () => goToStep(1));
      $("#ob-next-2")?.addEventListener("click", () => goToStep(3));
      $("#ob-back-3")?.addEventListener("click", () => goToStep(2));
  
      // Test Sheets
      $("#ob-test-sheets")?.addEventListener("click", testSheetsConnection);
  
      // Password
      $("#ob-pass")?.addEventListener("input", checkStrength);
      $("#ob-pass2")?.addEventListener("input", checkStrength);
  
      // Finish
      $("#ob-finish")?.addEventListener("click", finish);
  
      // Chooser
      $("#ob-choose-new")?.addEventListener("click", startNewPath);
      $("#ob-choose-existing")?.addEventListener("click", startExistingPath);
  
      // Existing path
      $("#ob-exist-connect")?.addEventListener("click", () => {
        const url = $("#ob-exist-url")?.value.trim();
        const token = $("#ob-exist-token")?.value.trim();
        connectExisting(url, token);
      });
    }
  
    return {
      init,
      isInstalled,
      markInstalled,
      goToStep,
      testSheetsConnection,
      finish,
      connectExisting
    };
  })();