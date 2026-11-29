/* ============================================================
   HERMEX — Orquestador principal (escritorio)
   ============================================================ */
   document.addEventListener("DOMContentLoaded", () => {
    try { Theme.apply(); } catch (e) { console.error("[Theme.apply]", e); }
    try { Theme.applyMode(Storage.get().config.mode || "dark"); } catch (e) { console.error("[Theme.applyMode]", e); }
  
    const loginView      = UI.$("#login-view");
    const appView        = UI.$("#app-view");
    const onboardingView = UI.$("#onboarding-view");
  
    const params = new URLSearchParams(location.search);
    const action = params.get("action");
  
    /* ---------- CONEXIÓN ---------- */
    function updateConnectionUI() {
      const status = Sheets.getStatus();
      const pill = UI.$("#sheets-status");
      if (pill) {
        pill.textContent = status.label;
        pill.className = "status-tag " + status.cls;
      }
      const loginPill = UI.$("#login-db-indicator");
      if (loginPill) {
        if (status.key === "online") {
          loginPill.textContent = "Nube: Sheets Activo";
          loginPill.className = "status-tag status-ok";
        } else if (status.key === "offline") {
          loginPill.textContent = "Offline - Local";
          loginPill.className = "status-tag status-err";
        } else {
          loginPill.textContent = "Terminal Local";
          loginPill.className = "status-tag status-local";
        }
      }
      const syncBtn = UI.$("#btn-sync-now");
      if (syncBtn) {
        if (status.key === "online") UI.show(syncBtn);
        else UI.hide(syncBtn);
      }
    }
  
    function refreshAll() {
      try { Settings.render(); }   catch (e) { console.error("[Settings.render]", e); }
      try { Dashboard.render(); }  catch (e) { console.error("[Dashboard.render]", e); }
      try { renderInventory(); }   catch (e) { console.error("[renderInventory]", e); }
      try { renderMovements(); }   catch (e) { console.error("[renderMovements]", e); }
      updateConnectionUI();
    }
  
    /* ---------- VISTAS ---------- */
    function showApp() {
      UI.hide(loginView);
      UI.hide(onboardingView);
      UI.show(appView);
      const cur = Auth.current();
      UI.$("#current-user").textContent = cur?.user || "";
      try { Settings.applyCompanyBranding(); } catch (e) { console.error("[Branding]", e); }
      refreshAll();
    }
  
    function showLogin() {
      UI.hide(onboardingView);
      UI.hide(appView);
      UI.show(loginView);
      try { Settings.applyCompanyBranding(); } catch (e) { console.error("[Branding]", e); }
      updateConnectionUI();
    }
  
    function showOnboarding() {
      UI.hide(loginView);
      UI.hide(appView);
      Onboarding.init();
    }
  
    /* ---------- ARRANQUE ---------- */
    if (!Onboarding.isInstalled()) {
      showOnboarding();
    } else if (Auth.isLoggedIn()) {
      showApp();
    } else {
      showLogin();
    }
  
    if (action && Auth.isLoggedIn()) {
      setTimeout(() => {
        const navBtn = document.querySelector(`#main-nav .nav-item[data-module="movements"]`);
        if (navBtn) navBtn.click();
      }, 400);
    }
  
    window.addEventListener("hermex:installed", () => {
      try {
        Theme.apply();
        Theme.applyMode(Storage.get().config.mode || "dark");
        Settings.applyCompanyBranding();
      } catch (e) { console.error(e); }
      showLogin();
    });
  
    /* ---------- LOGIN ---------- */
    UI.$("#toggle-login-pass").addEventListener("click", () => {
      const inp = UI.$("#login-pass");
      inp.type = inp.type === "password" ? "text" : "password";
    });
  
    UI.$("#login-form").addEventListener("submit", e => {
      e.preventDefault();
      const u = UI.$("#login-user").value.trim();
      const p = UI.$("#login-pass").value;
      if (Auth.login(u, p)) {
        UI.$("#login-error").textContent = "";
        UI.$("#login-pass").value = "";
        showApp();
      } else {
        UI.$("#login-error").textContent = "Credenciales incorrectas.";
      }
    });
  
    /* ---------- LOGOUT ---------- */
    function doLogout() {
      Auth.logout();
      showLogin();
    }
    UI.$("#logout-btn").addEventListener("click", doLogout);
    UI.$("#btn-logout-top").addEventListener("click", doLogout);
  
    /* ---------- TEMA ---------- */
    UI.$("#btn-toggle-theme").addEventListener("click", () => {
      const mode = Theme.toggleMode();
      UI.toast(mode === "light" ? "Modo claro activado" : "Modo oscuro activado");
    });
  
    /* ---------- NAVEGACIÓN ---------- */
    const moduleMeta = {
      dashboard: ["Resumen", "Estado general de existencias y métricas clave"],
      inventory: ["Catálogo", "Administración de productos, códigos y alertas de stock"],
      movements: ["Movimientos", "Historial de entradas y salidas de almacén"],
      settings:  ["Configuración", "Ajustes del negocio, apariencia y base de datos"]
    };
  
    UI.$$("#main-nav .nav-item").forEach(btn => {
      btn.addEventListener("click", () => {
        UI.$$("#main-nav .nav-item").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        const mod = btn.dataset.module;
        UI.$$(".module").forEach(m => UI.hide(m));
        UI.show(UI.$("#module-" + mod));
        UI.$("#module-title").textContent = moduleMeta[mod][0];
        UI.$("#module-subtitle").textContent = moduleMeta[mod][1];
        refreshAll();
      });
    });
  
    /* ---------- PESTAÑAS SETTINGS ---------- */
    UI.$$("#settings-tabs .tab-btn").forEach(tab => {
      tab.addEventListener("click", () => {
        UI.$$("#settings-tabs .tab-btn").forEach(t => t.classList.remove("active"));
        tab.classList.add("active");
        UI.$$(".tab-pane").forEach(p => UI.hide(p));
        UI.show(UI.$("#" + tab.dataset.tab));
      });
    });
  
    /* ---------- MODAL PRODUCTO ---------- */
    const prodModal   = UI.$("#modal-product");
    const skuInput    = UI.$("#prod-sku");
    const modeScanBtn = UI.$("#mode-scan-btn");
    const modeAutoBtn = UI.$("#mode-auto-btn");
    const scannerHint = UI.$("#scanner-status-hint");
  
    function setCodeMode(mode) {
      if (mode === "auto") {
        modeAutoBtn.classList.add("active");
        modeScanBtn.classList.remove("active");
        skuInput.value = "HMX-" + Math.floor(100000 + Math.random() * 900000);
        scannerHint.textContent = "Código interno generado automáticamente por HERMEX.";
      } else {
        modeScanBtn.classList.add("active");
        modeAutoBtn.classList.remove("active");
        skuInput.focus();
        scannerHint.textContent = "Modo lector activo: apunta el escáner y dispara.";
      }
    }
  
    modeScanBtn.addEventListener("click", () => setCodeMode("scan"));
    modeAutoBtn.addEventListener("click", () => setCodeMode("auto"));
    UI.$("#btn-focus-scanner").addEventListener("click", () => {
      setCodeMode("scan");
      skuInput.select();
      UI.toast("Listo para escanear código");
    });
  
    skuInput.addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (skuInput.value.trim()) {
          UI.$("#prod-name").focus();
          UI.toast("Código capturado");
        }
      }
    });
  
    function openProductModal(prod = null) {
      Settings.applyCompanyBranding();
      UI.$("#modal-product-title").textContent = prod ? "Editar Ítem" : "Nuevo Ítem";
      UI.$("#prod-id").value = prod?.id || "";
      skuInput.value = prod?.sku || "";
      UI.$("#prod-name").value = prod?.name || "";
      if (prod?.category) UI.$("#prod-category").value = prod.category;
      UI.$("#prod-stock").value = prod?.stock ?? 0;
      UI.$("#prod-min").value = prod?.minStock ?? 5;
      UI.$("#prod-price").value = prod?.price ?? 0;
      modeScanBtn.classList.add("active");
      modeAutoBtn.classList.remove("active");
      UI.show(prodModal);
      setTimeout(() => skuInput.focus(), 50);
    }
  
    UI.$("#btn-new-product").addEventListener("click", () => openProductModal());
    UI.$("#btn-cancel-product").addEventListener("click", () => UI.hide(prodModal));
    UI.$("#btn-cancel-product-2").addEventListener("click", () => UI.hide(prodModal));
  
    UI.$("#form-product").addEventListener("submit", e => {
      e.preventDefault();
      const id = UI.$("#prod-id").value;
      const payload = {
        sku: skuInput.value,
        name: UI.$("#prod-name").value,
        category: UI.$("#prod-category").value,
        stock: Number(UI.$("#prod-stock").value),
        minStock: Number(UI.$("#prod-min").value),
        price: Number(UI.$("#prod-price").value)
      };
      if (id) Inventory.update(id, payload);
      else Inventory.create(payload);
      UI.hide(prodModal);
      refreshAll();
      UI.toast(id ? "Ítem actualizado" : "Ítem registrado");
      Sheets.pushAll();
    });
  
    /* ---------- RENDER INVENTARIO ---------- */
    function renderInventory() {
      const products = Inventory.all();
      const q = (UI.$("#search-product").value || "").toLowerCase();
      const catFilter = UI.$("#filter-category").value;
  
      const cats = Settings.getCategories();
      const catSelect = UI.$("#filter-category");
      const prevCat = catSelect.value;
      catSelect.innerHTML = `<option value="">Todas las categorías</option>` +
        cats.map(c => `<option value="${UI.escapeHtml(c)}">${UI.escapeHtml(c)}</option>`).join("");
      catSelect.value = prevCat;
  
      const filtered = products.filter(p => {
        const matchText = !q || p.name.toLowerCase().includes(q) ||
                          p.sku.toLowerCase().includes(q) ||
                          p.category.toLowerCase().includes(q);
        const matchCat = !catFilter || p.category === catFilter;
        return matchText && matchCat;
      });
  
      const tbody = UI.$("#products-table tbody");
      if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="7" class="hint">No hay ítems que coincidan con la búsqueda.</td></tr>`;
        return;
      }
  
      tbody.innerHTML = filtered.map(p => `
        <tr>
          <td class="sku-code">${UI.escapeHtml(p.sku)}</td>
          <td><strong>${UI.escapeHtml(p.name)}</strong></td>
          <td>${UI.escapeHtml(p.category || "General")}</td>
          <td class="${p.stock <= p.minStock ? 'stock-low' : ''}">${p.stock}</td>
          <td>${p.minStock}</td>
          <td>${UI.fmtMoney(p.price)}</td>
          <td>
            <div class="action-cell">
              <button class="action-btn btn-edit" data-edit="${p.id}" title="Editar">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                Editar
              </button>
              <button class="action-btn btn-delete" data-del="${p.id}" title="Eliminar">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
                Eliminar
              </button>
            </div>
          </td>
        </tr>
      `).join("");
  
      tbody.querySelectorAll("[data-edit]").forEach(btn => {
        btn.addEventListener("click", () => {
          openProductModal(products.find(x => x.id === btn.dataset.edit));
        });
      });
      tbody.querySelectorAll("[data-del]").forEach(btn => {
        btn.addEventListener("click", () => {
          if (confirm("¿Eliminar este ítem del catálogo?")) {
            Inventory.remove(btn.dataset.del);
            refreshAll();
            UI.toast("Ítem eliminado");
            Sheets.pushAll();
          }
        });
      });
    }
  
    UI.$("#search-product").addEventListener("input", renderInventory);
    UI.$("#search-product").addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        const code = UI.$("#search-product").value.trim().toLowerCase();
        if (!code) return;
        const found = Inventory.all().find(p => p.sku.toLowerCase() === code);
        if (found) {
          UI.$("#search-product").value = found.name;
          renderInventory();
          UI.toast(`Producto detectado: ${found.name}`);
        } else {
          UI.toast("Código no encontrado", true);
        }
      }
    });
    UI.$("#filter-category").addEventListener("change", renderInventory);
  
    /* ---------- MODAL MOVIMIENTOS ---------- */
    const movModal      = UI.$("#modal-movement");
    const movScanInput  = UI.$("#mov-scan-code");
    const movSearchInput= UI.$("#mov-product-search");
    const movHiddenId   = UI.$("#mov-product-id");
    const movDropdown   = UI.$("#mov-autocomplete-list");
  
    function selectProductForMovement(prod) {
      movHiddenId.value = prod.id;
      movSearchInput.value = `${prod.sku} — ${prod.name} (Stock: ${prod.stock})`;
      movScanInput.value = prod.sku;
      UI.hide(movDropdown);
    }
  
    function renderAutocomplete(query = "") {
      const products = Inventory.all();
      const q = query.toLowerCase().trim();
      const matches = products.filter(p =>
        !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)
      );
      if (!matches.length) {
        movDropdown.innerHTML = `<div class="ac-item"><span class="hint">Sin coincidencias</span></div>`;
      } else {
        movDropdown.innerHTML = matches.slice(0, 15).map(p => `
          <div class="ac-item" data-pick-id="${p.id}">
            <div>
              <span class="sku-code">${UI.escapeHtml(p.sku)}</span>
              <strong>${UI.escapeHtml(p.name)}</strong>
            </div>
            <span class="badge-flat">Stock: ${p.stock}</span>
          </div>
        `).join("");
        movDropdown.querySelectorAll("[data-pick-id]").forEach(el => {
          el.addEventListener("click", () => {
            const found = products.find(x => x.id === el.dataset.pickId);
            if (found) selectProductForMovement(found);
          });
        });
      }
      UI.show(movDropdown);
    }
  
    movSearchInput.addEventListener("focus", () => renderAutocomplete(movSearchInput.value));
    movSearchInput.addEventListener("input", () => {
      movHiddenId.value = "";
      renderAutocomplete(movSearchInput.value);
    });
  
    movScanInput.addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        const code = movScanInput.value.trim().toLowerCase();
        if (!code) return;
        const found = Inventory.all().find(p => p.sku.toLowerCase() === code);
        if (found) {
          selectProductForMovement(found);
          UI.$("#mov-qty").focus();
          UI.toast(`Producto: ${found.name}`);
        } else {
          UI.toast("Código no encontrado", true);
        }
      }
    });
  
    document.addEventListener("click", e => {
      if (!e.target.closest(".autocomplete-wrap")) UI.hide(movDropdown);
    });
  
    UI.$("#btn-open-mov-modal").addEventListener("click", () => {
      movScanInput.value = "";
      movSearchInput.value = "";
      movHiddenId.value = "";
      UI.$("#mov-qty").value = 1;
      UI.$("#mov-note").value = "";
      UI.hide(movDropdown);
      UI.show(movModal);
      setTimeout(() => movScanInput.focus(), 50);
    });
  
    UI.$("#btn-close-mov-modal").addEventListener("click", () => UI.hide(movModal));
    UI.$("#btn-cancel-mov-modal").addEventListener("click", () => UI.hide(movModal));
  
    UI.$("#form-movement").addEventListener("submit", e => {
      e.preventDefault();
      try {
        const productId = movHiddenId.value;
        if (!productId) return UI.toast("Selecciona un producto válido de la lista", true);
        Inventory.registerMovement({
          type: UI.$("#mov-type").value,
          productId,
          qty: UI.$("#mov-qty").value,
          note: UI.$("#mov-note").value
        });
        UI.hide(movModal);
        refreshAll();
        UI.toast("Operación registrada correctamente");
        Sheets.pushAll();
      } catch (err) {
        UI.toast(err.message, true);
      }
    });
  
    /* ---------- RENDER MOVIMIENTOS ---------- */
    function renderMovements() {
      const q = (UI.$("#search-movements")?.value || "").toLowerCase();
      const movs = Inventory.movements().filter(m =>
        !q ||
        m.productName.toLowerCase().includes(q) ||
        m.sku.toLowerCase().includes(q) ||
        (m.note || "").toLowerCase().includes(q)
      );
      UI.$("#mov-count-badge").textContent = `${movs.length} registros`;
      const list = UI.$("#movements-list");
      if (!movs.length) {
        list.innerHTML = `<p class="hint">No hay movimientos registrados.</p>`;
        return;
      }
      list.innerHTML = movs.slice(0, 60).map(m => `
        <div class="flat-row">
          <div>
            <strong>${UI.escapeHtml(m.productName)}</strong>
            <span class="sku-code">[${UI.escapeHtml(m.sku)}]</span>
            ${m.note ? `<div class="hint">${UI.escapeHtml(m.note)}</div>` : ""}
          </div>
          <div class="text-right">
            <span class="${m.type === 'in' ? 'badge-in' : 'badge-out'}">
              ${m.type === 'in' ? 'ENTRADA +' : 'SALIDA −'}${m.qty}
            </span>
            <div class="hint">${UI.fmtDate(m.date)}</div>
          </div>
        </div>
      `).join("");
    }
  
    UI.$("#search-movements").addEventListener("input", renderMovements);
  
    /* ---------- CONFIGURACIÓN ---------- */
    UI.$("#btn-save-company").addEventListener("click", () => {
      Settings.saveCompany();
      renderInventory();
    });
  
    UI.$("#btn-add-category").addEventListener("click", () => {
      Settings.addCategory();
      renderInventory();
    });
    UI.$("#new-category-input").addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        Settings.addCategory();
        renderInventory();
      }
    });
  
    UI.$("#btn-apply-theme").addEventListener("click", () => Settings.applyTheme());
    UI.$("#btn-reset-theme").addEventListener("click", () => Settings.resetTheme());
  
    UI.$("#cfg-logo-file").addEventListener("change", e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = ev => {
        Settings.saveLogo(ev.target.result);
        Settings.applyCompanyBranding();
        UI.toast("Logo actualizado");
      };
      reader.readAsDataURL(file);
    });
    UI.$("#btn-remove-logo").addEventListener("click", () => {
      Settings.saveLogo("");
      Settings.applyCompanyBranding();
      UI.toast("Logo eliminado");
    });
  
    /* ---------- SHEETS: EDITAR ---------- */
    const modalConfirmPass = UI.$("#modal-confirm-pass");
    const modalEditSheets  = UI.$("#modal-edit-sheets");
  
    UI.$("#btn-edit-sheets").addEventListener("click", () => {
      UI.$("#confirm-pass-input").value = "";
      UI.$("#confirm-pass-error").textContent = "";
      UI.show(modalConfirmPass);
      setTimeout(() => UI.$("#confirm-pass-input").focus(), 50);
    });
    UI.$("#btn-close-confirm-pass").addEventListener("click", () => UI.hide(modalConfirmPass));
    UI.$("#btn-cancel-confirm-pass").addEventListener("click", () => UI.hide(modalConfirmPass));
  
    UI.$("#form-confirm-pass").addEventListener("submit", e => {
      e.preventDefault();
      const pass = UI.$("#confirm-pass-input").value;
      if (!Auth.verifyPassword(pass)) {
        UI.$("#confirm-pass-error").textContent = "Contraseña incorrecta";
        return;
      }
      UI.hide(modalConfirmPass);
      const cfg = Storage.get().config.sheets || {};
      UI.$("#edit-sheets-url").value = cfg.url || "";
      UI.$("#edit-sheets-token").value = cfg.token || "";
      UI.show(modalEditSheets);
    });
  
    UI.$("#btn-close-edit-sheets").addEventListener("click", () => UI.hide(modalEditSheets));
    UI.$("#btn-cancel-edit-sheets").addEventListener("click", () => UI.hide(modalEditSheets));
  
    UI.$("#form-edit-sheets").addEventListener("submit", async e => {
      e.preventDefault();
      const url = UI.$("#edit-sheets-url").value.trim();
      const token = UI.$("#edit-sheets-token").value.trim();
      if (!url) return UI.toast("URL vacía", true);
  
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "ping", token })
        });
        const data = await res.json();
        if (!data.ok) throw new Error(data.error || "Respuesta inválida");
      } catch (err) {
        return UI.toast("No se pudo conectar: " + err.message, true);
      }
  
      Settings.saveSheets(url, token);
      UI.hide(modalEditSheets);
      UI.$("#cfg-sheets-url").value = url;
      UI.$("#cfg-sheets-token").value = token;
      updateConnectionUI();
      UI.toast("Conexión actualizada correctamente");
    });
  
    UI.$("#btn-test-sheets").addEventListener("click", () => {
      Settings.testSheets().then(updateConnectionUI);
    });
    UI.$("#btn-pull-sheets").addEventListener("click", async () => {
      try {
        await Sheets.pullAll();
        refreshAll();
        UI.toast("Datos descargados de Google Sheets");
      } catch (e) {
        UI.toast(e.message, true);
      }
    });
    UI.$("#btn-sync-now").addEventListener("click", async () => {
      await Sheets.pushAll();
      UI.toast("Sincronización enviada");
    });
  
    UI.$("#btn-save-creds").addEventListener("click", () => Settings.saveCredentials());
  
    UI.$("#btn-export").addEventListener("click", () => Settings.exportData());
    UI.$("#btn-import").addEventListener("click", () => UI.$("#file-import").click());
    UI.$("#file-import").addEventListener("change", e => {
      if (e.target.files[0]) Settings.importData(e.target.files[0]);
    });
  
    /* ---------- VISTA ---------- */
    UI.$("#btn-goto-mobile")?.addEventListener("click", () => UI.forceView("mobile"));
    UI.$("#btn-reset-view")?.addEventListener("click", () => {
      UI.forceView(null);
      UI.toast("Auto-detección restablecida");
    });
  
    /* ---------- CONECTAR OTRO SISTEMA ---------- */
    const modalSwitch = UI.$("#modal-switch-system");
    const switchUrl   = UI.$("#switch-url");
    const switchToken = UI.$("#switch-token");
    const switchStatus= UI.$("#switch-status");
    const btnConfirmSwitch = UI.$("#btn-confirm-switch");
  
    function openSwitchModal() {
      if (!modalSwitch) return;
      switchUrl.value = "";
      switchToken.value = "";
      switchStatus.textContent = "";
      switchStatus.className = "ob-status";
      btnConfirmSwitch.disabled = true;
      UI.show(modalSwitch);
      setTimeout(() => switchUrl.focus(), 60);
    }
  
    function closeSwitchModal() {
      UI.hide(modalSwitch);
    }
  
    async function testSwitchConnection() {
      const url = switchUrl.value.trim();
      const token = switchToken.value.trim();
      if (!url) {
        switchStatus.className = "ob-status err";
        switchStatus.textContent = "Ingresa la URL del Web App";
        btnConfirmSwitch.disabled = true;
        return;
      }
      switchStatus.className = "ob-status loading";
      switchStatus.textContent = "Verificando conexión...";
      btnConfirmSwitch.disabled = true;
  
      const res = await Sheets.ping(url, token);
  
      if (res.ok) {
        switchStatus.className = "ob-status ok";
        switchStatus.textContent = "✓ Conexión exitosa";
        btnConfirmSwitch.disabled = false;
      } else {
        switchStatus.className = "ob-status err";
        switchStatus.textContent = "✗ " + (res.error || "No se pudo conectar");
        btnConfirmSwitch.disabled = true;
      }
    }
  
    async function connectNewSheet() {
      const url = switchUrl.value.trim();
      const token = switchToken.value.trim();
      if (!url) {
        switchStatus.className = "ob-status err";
        switchStatus.textContent = "URL vacía";
        return;
      }
      switchStatus.className = "ob-status loading";
      switchStatus.textContent = "Conectando...";
      btnConfirmSwitch.disabled = true;
  
      const res = await Auth.connectSheet(url, token);
  
      if (!res.ok) {
        switchStatus.className = "ob-status err";
        switchStatus.textContent = "✗ " + res.error;
        btnConfirmSwitch.disabled = false;
        return;
      }
  
      switchStatus.className = "ob-status ok";
      switchStatus.textContent = "✓ Conectado. Inicia sesión con el usuario del nuevo sistema.";
  
      setTimeout(() => {
        closeSwitchModal();
        showLogin();
        UI.toast("Nuevo Sheet conectado. Inicia sesión.");
      }, 900);
    }
  
    UI.$("#btn-switch-system")?.addEventListener("click", openSwitchModal);
    UI.$("#btn-close-switch")?.addEventListener("click", closeSwitchModal);
    UI.$("#btn-cancel-switch")?.addEventListener("click", closeSwitchModal);
    UI.$("#btn-test-switch")?.addEventListener("click", testSwitchConnection);
    UI.$("#form-switch-system")?.addEventListener("submit", (e) => {
      e.preventDefault();
      connectNewSheet();
    });
  
    /* ---------- RED ---------- */
    window.addEventListener("online", updateConnectionUI);
    window.addEventListener("offline", updateConnectionUI);
  });