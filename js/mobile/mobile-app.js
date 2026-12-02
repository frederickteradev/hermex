/* ============================================================
   HERMEX MOBILE — Orquestador principal
   ============================================================ */
   document.addEventListener('DOMContentLoaded', () => {
    const $ = (s) => document.querySelector(s);
    const elSplash     = $('#hermex-splash');
    const elOnboarding = $('#m-onboarding');
    const elLogin      = $('#m-login');
    const elApp        = $('#m-app');
  
    console.log('[Mobile] Arrancando...');
  
    /* ---------- TEMA ---------- */
    try {
      Theme.apply();
      Theme.applyMode(Storage.get().config.mode || 'dark');
    } catch (e) { console.warn('[Mobile] Theme:', e); }
  
    /* ---------- CONEXIÓN UI ---------- */
    function updateConnectionUI() {
      try {
        const status = Sheets.getStatus();
        const dot = $('#m-conn-dot');
        const label = $('#m-conn-label');
        if (dot && label) {
          dot.classList.toggle('online', status.key === 'online');
          label.textContent = status.key === 'online' ? 'Conectado' : 'Local';
        }
      } catch (e) { console.warn('[updateConnectionUI]', e); }
    }
  
    /* ---------- VISTAS ---------- */
    function hideAllViews() {
      if (elOnboarding) elOnboarding.classList.add('hidden');
      if (elLogin) elLogin.classList.add('hidden');
      if (elApp) elApp.classList.add('hidden');
    }
  
    function showOnboarding() {
      console.log('[Mobile] → Onboarding');
      hideAllViews();
      if (elOnboarding) elOnboarding.classList.remove('hidden');
      try {
        MobileOnboarding.init();
      } catch (e) {
        console.error('[MobileOnboarding.init]', e);
      }
    }
  
    function showLogin() {
      console.log('[Mobile] → Login');
      hideAllViews();
      if (elLogin) elLogin.classList.remove('hidden');
      try {
        MobileLogin.init(() => showApp());
      } catch (e) {
        console.error('[MobileLogin.init]', e);
      }
    }
  
    function showApp() {
      console.log('[Mobile] → App');
      hideAllViews();
      if (elApp) elApp.classList.remove('hidden');
      try {
        MobileScreens.refreshAll();
      } catch (e) {
        console.error('[MobileScreens.refreshAll]', e);
      }
      updateConnectionUI();
    }
  
    /* ---------- SPLASH ---------- */
    function hideSplash() {
      if (!elSplash) return;
      elSplash.classList.add('hide');
      setTimeout(() => { elSplash.style.display = 'none'; }, 700);
    }
  
    /* ---------- ESCÁNER CALLBACKS ---------- */
    function scanForSearch() {
      MobileScanner.open({
        onResult: (code) => {
          const input = $('#m-search-product');
          if (input) { input.value = code; MobileScreens.renderInventory(); }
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
            MobileScreens.openMovementModal();
            MobileScreens.setVal('#m-mov-product-id', found.id);
            MobileScreens.setVal('#m-mov-product-search', `${found.sku} — ${found.name}`);
            MobileModal.toast('Producto: ' + found.name);
          } else {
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
    try {
      MobileNav.init({ onScan: scanFromNavbar });
      MobileNav.onChange((name) => {
        if (name === 'dashboard') MobileScreens.renderDashboard();
        if (name === 'inventory') MobileScreens.renderInventory();
        if (name === 'movements') MobileScreens.renderMovements();
        if (name === 'settings')  MobileScreens.renderSettings();
      });
    } catch (e) { console.error('[MobileNav.init]', e); }
  
    /* ---------- SCREENS ---------- */
    try {
      MobileScreens.init({
        onScanForSearch: scanForSearch,
        onScanForProduct: scanForProduct,
        onScanForMovement: scanForMovement
      });
    } catch (e) { console.error('[MobileScreens.init]', e); }
  
    /* ---------- HEADER ---------- */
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
  
    /* ---------- CONECTAR OTRO SISTEMA ---------- */
    const modalSwitch = $('#m-modal-switch');
    const switchUrl   = $('#m-switch-url');
    const switchToken = $('#m-switch-token');
    const switchStatus= $('#m-switch-status');
    const btnConfirmSwitch = $('#m-confirm-switch');
  
    function openSwitchModal() {
      if (!modalSwitch) return;
      switchUrl.value = '';
      switchToken.value = '';
      switchStatus.textContent = '';
      switchStatus.className = 'm-status-box';
      btnConfirmSwitch.disabled = true;
      MobileModal.show('m-modal-switch');
    }
  
    function closeSwitchModal() { MobileModal.hide('m-modal-switch'); }
  
    async function testSwitchConnection() {
      const url = switchUrl.value.trim();
      const token = switchToken.value.trim();
      if (!url) {
        switchStatus.className = 'm-status-box err';
        switchStatus.textContent = 'Ingresa la URL del Web App';
        btnConfirmSwitch.disabled = true;
        return;
      }
      switchStatus.className = 'm-status-box loading';
      switchStatus.textContent = 'Verificando conexión...';
      btnConfirmSwitch.disabled = true;
      const res = await Sheets.ping(url, token);
      if (res.ok) {
        switchStatus.className = 'm-status-box ok';
        switchStatus.textContent = '✓ Conexión exitosa';
        btnConfirmSwitch.disabled = false;
      } else {
        switchStatus.className = 'm-status-box err';
        switchStatus.textContent = '✗ ' + (res.error || 'No se pudo conectar');
        btnConfirmSwitch.disabled = true;
      }
    }
  
    async function connectNewSheet() {
      const url = switchUrl.value.trim();
      const token = switchToken.value.trim();
      if (!url) {
        switchStatus.className = 'm-status-box err';
        switchStatus.textContent = 'URL vacía';
        return;
      }
      switchStatus.className = 'm-status-box loading';
      switchStatus.textContent = 'Conectando...';
      btnConfirmSwitch.disabled = true;
      const res = await Auth.connectSheet(url, token);
      if (!res.ok) {
        switchStatus.className = 'm-status-box err';
        switchStatus.textContent = '✗ ' + res.error;
        btnConfirmSwitch.disabled = false;
        return;
      }
      switchStatus.className = 'm-status-box ok';
      switchStatus.textContent = '✓ Conectado. Inicia sesión con el usuario del nuevo sistema.';
      setTimeout(() => {
        closeSwitchModal();
        showLogin();
        MobileModal.toast('Nuevo Sheet conectado');
      }, 900);
    }
  
    $('#m-btn-switch-system')?.addEventListener('click', openSwitchModal);
    $('#m-close-switch')?.addEventListener('click', closeSwitchModal);
    $('#m-cancel-switch')?.addEventListener('click', closeSwitchModal);
    $('#m-test-switch')?.addEventListener('click', testSwitchConnection);
    $('#m-form-switch')?.addEventListener('submit', (e) => {
      e.preventDefault();
      connectNewSheet();
    });
  
    document.addEventListener('hermex:open-switch', () => openSwitchModal());
  
    /* ---------- EVENTOS ---------- */
    window.addEventListener('hermex:installed', () => {
      try {
        Theme.apply();
        Theme.applyMode(Storage.get().config.mode || 'dark');
      } catch {}
      showLogin();
    });
  
    $('#m-edit-sheets')?.addEventListener('click', openSwitchModal);
  
    $('#m-test-sheets')?.addEventListener('click', async () => {
      await Settings.testSheets();
      updateConnectionUI();
      MobileScreens.renderSettings();
    });
  
    $('#m-pull-sheets')?.addEventListener('click', async () => {
      try {
        await Sheets.pullAll();
        MobileScreens.refreshAll();
        MobileModal.toast('Datos descargados de Sheets');
      } catch (e) { MobileModal.toast(e.message, true); }
    });
  
    /* ============================================================
       ARRANQUE: igual que en PC
       ============================================================ */
    function boot() {
      console.log('[Mobile] boot() iniciado');
  
      let isInstalled = false;
      let isLoggedIn = false;
  
      try {
        const db = Storage.get();
        isInstalled = db.installed === true;
        console.log('[Mobile] Storage OK. installed =', isInstalled);
      } catch (e) {
        console.error('[Mobile] Storage.get() falló:', e);
      }
  
      try {
        isLoggedIn = Auth.isLoggedIn();
        console.log('[Mobile] Auth OK. logged =', isLoggedIn);
      } catch (e) {
        console.error('[Mobile] Auth.isLoggedIn() falló:', e);
      }
  
      // Decidir vista (igual que PC)
      if (!isInstalled) {
        console.log('[Mobile] → No instalado, mostrando ONBOARDING');
        showOnboarding();
      } else if (isLoggedIn) {
        console.log('[Mobile] → Instalado y logueado, mostrando APP');
        showApp();
      } else {
        console.log('[Mobile] → Instalado pero no logueado, mostrando LOGIN');
        showLogin();
      }
  
      // Deep links
      try {
        const params = new URLSearchParams(location.search);
        const action = params.get('action');
        if (action === 'scan' && isLoggedIn) setTimeout(() => scanFromNavbar(), 500);
        else if (action === 'movements' && isLoggedIn) setTimeout(() => MobileNav.setScreen('movements'), 400);
      } catch (e) { console.warn('[Deep links]', e); }
    }
  
    // Ejecutar boot Y DESPUÉS ocultar splash
    try {
      boot();
    } catch (e) {
      console.error('[Mobile] boot() crasheó:', e);
      // Fallback: mostrar onboarding igual
      showOnboarding();
    }
  
    // Ocultar splash después de que la vista se muestre
    setTimeout(hideSplash, 2400);
  
    window.addEventListener('online', updateConnectionUI);
    window.addEventListener('offline', updateConnectionUI);
  });