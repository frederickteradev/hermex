/* ============================================================
   HERMEX MOBILE — Orquestador principal
   ============================================================ */
   document.addEventListener('DOMContentLoaded', () => {
    const $ = (s) => document.querySelector(s);
    const elSplash    = $('#m-splash');
    const elOnboarding= $('#m-onboarding');
    const elLogin     = $('#m-login');
    const elApp       = $('#m-app');
  
    /* ---------- TEMA ---------- */
    try {
      Theme.apply();
      Theme.applyMode(Storage.get().config.mode || 'dark');
    } catch (e) {
      console.warn('[Mobile] Theme:', e);
    }
  
    /* ---------- CONEXIÓN UI ---------- */
    function updateConnectionUI() {
      const status = Sheets.getStatus();
      const dot = $('#m-conn-dot');
      const label = $('#m-conn-label');
      if (dot && label) {
        dot.classList.toggle('online', status.key === 'online');
        label.textContent = status.key === 'online' ? 'Conectado' : 'Local';
      }
    }
  
    /* ---------- VISTAS ---------- */
    function showOnboarding() {
      elOnboarding?.classList.remove('hidden');
      elLogin?.classList.add('hidden');
      elApp?.classList.add('hidden');
      MobileOnboarding.init();
    }
  
    function showLogin() {
      elOnboarding?.classList.add('hidden');
      elLogin?.classList.remove('hidden');
      elApp?.classList.add('hidden');
      MobileLogin.init(() => showApp());
    }
  
    function showApp() {
      elOnboarding?.classList.add('hidden');
      elLogin?.classList.add('hidden');
      elApp?.classList.remove('hidden');
  
      MobileScreens.refreshAll();
      updateConnectionUI();
    }
  
    /* ---------- ESCÁNER: callbacks ---------- */
    function scanForSearch() {
      MobileScanner.open({
        onResult: (code) => {
          const input = $('#m-search-product');
          if (input) {
            input.value = code;
            MobileScreens.renderInventory();
          }
          MobileNav.setScreen('inventory');
          MobileModal.toast('Código: ' + code);
        }
      });
    }
  
    function scanForProduct() {
      MobileScanner.open({
        onResult: (code) => {
          MobileScreens.setVal('#m-prod-sku', code);
          MobileModal.toast('Código capturado');
          $('#m-prod-name')?.focus();
        }
      });
    }
  
    function scanForMovement() {
      MobileScanner.open({
        onResult: (code) => {
          const products = Inventory.all();
          const found = products.find((p) => p.sku.toLowerCase() === code.toLowerCase());
          if (found) {
            MobileScreens.setVal('#m-mov-product-id', found.id);
            MobileScreens.setVal('#m-mov-product-search', `${found.sku} — ${found.name}`);
            MobileModal.toast('Producto: ' + found.name);
            $('#m-mov-qty')?.focus();
          } else {
            MobileModal.toast('Código no encontrado', true);
          }
        }
      });
    }
  
    function scanFromNavbar() {
      MobileScanner.open({
        onResult: (code) => {
          const products = Inventory.all();
          const found = products.find((p) => p.sku.toLowerCase() === code.toLowerCase());
  
          if (found) {
            // Abrir modal de movimiento con producto preseleccionado
            MobileScreens.openMovementModal();
            MobileScreens.setVal('#m-mov-product-id', found.id);
            MobileScreens.setVal('#m-mov-product-search', `${found.sku} — ${found.name}`);
            MobileModal.toast('Producto: ' + found.name);
          } else {
            // No existe → ofrecer registrarlo
            MobileModal.confirm(
              `Código ${code} no registrado. ¿Registrar producto nuevo?`,
              () => {
                MobileScreens.openProductModal();
                MobileScreens.setVal('#m-prod-sku', code);
              }
            );
          }
        }
      });
    }
  
    /* ---------- NAVBAR ---------- */
    MobileNav.init({ onScan: scanFromNavbar });
  
    // Re-render al cambiar de tab
    MobileNav.onChange((name) => {
      if (name === 'dashboard') MobileScreens.renderDashboard();
      if (name === 'inventory') MobileScreens.renderInventory();
      if (name === 'movements') MobileScreens.renderMovements();
      if (name === 'settings')  MobileScreens.renderSettings();
    });
  
    /* ---------- SCREENS ---------- */
    MobileScreens.init({
      onScanForSearch: scanForSearch,
      onScanForProduct: scanForProduct,
      onScanForMovement: scanForMovement
    });
  
    /* ---------- HEADER: THEME / LOGOUT ---------- */
    $('#m-theme-toggle')?.addEventListener('click', () => {
      const mode = Theme.toggleMode();
      MobileModal.toast(mode === 'light' ? 'Modo claro' : 'Modo oscuro');
    });
  
    $('#m-logout-btn')?.addEventListener('click', () => {
      MobileModal.confirm('¿Cerrar sesión?', () => {
        Auth.logout();
        showLogin();
      });
    });
  
    /* ---------- ONBOARDING / INSTALACIÓN ---------- */
    window.addEventListener('hermex:installed', () => {
      try {
        Theme.apply();
        Theme.applyMode(Storage.get().config.mode || 'dark');
      } catch {}
      showLogin();
    });
  
    /* ---------- SHEETS: editar / probar / pull ---------- */
    $('#m-edit-sheets')?.addEventListener('click', () => {
      const pass = prompt('Contraseña actual para editar la conexión:');
      if (!pass) return;
      if (!Auth.verifyPassword(pass)) return MobileModal.toast('Contraseña incorrecta', true);
  
      const cfg = Storage.get().config.sheets || {};
      const url = prompt('URL del Web App:', cfg.url || '');
      if (url === null) return;
      const token = prompt('Token (opcional):', cfg.token || '');
      if (token === null) return;
  
      Settings.saveSheets(url.trim(), token.trim());
      MobileScreens.renderSettings();
      MobileModal.toast('Conexión actualizada');
    });
  
    $('#m-test-sheets')?.addEventListener('click', async () => {
      const res = await Settings.testSheets();
      updateConnectionUI();
      MobileScreens.renderSettings();
    });
  
    $('#m-pull-sheets')?.addEventListener('click', async () => {
      try {
        await Sheets.pullAll();
        MobileScreens.refreshAll();
        MobileModal.toast('Datos descargados de Sheets');
      } catch (e) {
        MobileModal.toast(e.message, true);
      }
    });
  
    /* ---------- ARRANQUE ---------- */
    setTimeout(() => {
      // Ocultar splash
      elSplash?.classList.add('hide');
      setTimeout(() => elSplash?.classList.add('hidden'), 450);
  
      // Ruta inicial
      if (!Onboarding.isInstalled?.() && !Storage.get().installed) {
        showOnboarding();
      } else if (Auth.isLoggedIn()) {
        showApp();
      } else {
        showLogin();
      }
  
      // Deep links (?action=scan | movements)
      const params = new URLSearchParams(location.search);
      const action = params.get('action');
      if (action === 'scan' && Auth.isLoggedIn()) {
        showApp();
        setTimeout(() => scanFromNavbar(), 500);
      } else if (action === 'movements' && Auth.isLoggedIn()) {
        showApp();
        setTimeout(() => MobileNav.setScreen('movements'), 400);
      }
    }, 900);
  
    /* ---------- RED ---------- */
    window.addEventListener('online', updateConnectionUI);
    window.addEventListener('offline', updateConnectionUI);
  });