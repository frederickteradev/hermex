/* ============================================================
   HERMEX MOBILE — Onboarding
   ============================================================ */
   const MobileOnboarding = (() => {
    const $ = (s) => document.querySelector(s);
    const $$ = (s) => document.querySelectorAll(s);
  
    let currentPane = 'choose';
  
    function showPane(name) {
      currentPane = name;
      $$('.m-ob-pane').forEach((p) => p.classList.add('hidden'));
      const el = document.getElementById('m-ob-' + name);
      if (el) el.classList.remove('hidden');
    }
  
    function checkStrength() {
      const pass = $('#m-ob-pass')?.value || '';
      const pass2 = $('#m-ob-pass2')?.value || '';
      const r = Auth.validatePassword(pass);
      const match = pass && pass === pass2;
  
      const fill = $('#m-strength-fill');
      const score = [r.len, r.num, r.let, r.spec, match].filter(Boolean).length;
  
      if (fill) {
        fill.style.width = (score / 5) * 100 + '%';
        fill.style.backgroundColor =
          score <= 2 ? 'var(--danger)' :
          score <= 4 ? '#f5a623' :
          'var(--success)';
      }
  
      $$('#m-rules li').forEach((li) => {
        const key = li.dataset.rule;
        let ok = false;
        if (key === 'match') ok = !!match;
        else ok = !!r[key];
        li.classList.toggle('ok', ok);
      });
    }
  
    async function createNewSystem() {
      const company = ($('#m-ob-company')?.value || '').trim();
      const preset = $('#m-ob-preset')?.value || 'general';
      const user = ($('#m-ob-user')?.value || 'admin').trim();
      const pass = $('#m-ob-pass')?.value || '';
      const pass2 = $('#m-ob-pass2')?.value || '';
      const url = ($('#m-ob-url')?.value || '').trim();
      const token = ($('#m-ob-token')?.value || '').trim();
  
      if (!company) return MobileModal.toast('Escribe el nombre del negocio', true);
      if (!Auth.isPasswordValid(pass)) return MobileModal.toast('Contraseña débil', true);
      if (pass !== pass2) return MobileModal.toast('Contraseñas no coinciden', true);
  
      const presetCfg = (window.HERMEX && HERMEX.presets && HERMEX.presets[preset]) || HERMEX.presets.general;
  
      const db = Storage.get();
      Storage.update({
        installed: true,
        config: {
          ...db.config,
          company,
          preset,
          sheets: { url, token },
          categories: [...presetCfg.categories]
        },
        credentials: { user, pass }
      });
  
      MobileModal.toast('Sistema creado');
      setTimeout(() => {
        window.dispatchEvent(new Event('hermex:installed'));
      }, 400);
    }
  
    async function connectExisting() {
      const url = ($('#m-ob-exist-url')?.value || '').trim();
      const token = ($('#m-ob-exist-token')?.value || '').trim();
      const status = $('#m-ob-exist-status');
  
      if (!url) return MobileModal.toast('Escribe la URL del Web App', true);
  
      if (status) {
        status.className = 'm-status-box loading';
        status.textContent = 'Verificando conexión...';
      }
  
      const ping = await Sheets.ping(url, token);
      if (!ping.ok) {
        if (status) {
          status.className = 'm-status-box err';
          status.textContent = 'Error: ' + (ping.error || 'No se pudo conectar');
        }
        return;
      }
  
      if (status) {
        status.className = 'm-status-box loading';
        status.textContent = 'Descargando datos...';
      }
  
      const remote = await Sheets.pull(url, token);
      if (!remote) {
        if (status) {
          status.className = 'm-status-box err';
          status.textContent = 'No se pudieron descargar los datos';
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
  
      if (status) {
        status.className = 'm-status-box ok';
        status.textContent = '¡Conectado!';
      }
  
      MobileModal.toast('Sistema conectado');
      setTimeout(() => {
        window.dispatchEvent(new Event('hermex:installed'));
      }, 400);
    }
  
    function init() {
      // Siempre mostrar la pantalla de elegir ruta al iniciar
      showPane('choose');
  
      // Navegación entre pantallas
      $$('[data-ob-path]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const path = btn.dataset.obPath;
          showPane(path === 'new' ? 'new' : 'existing');
        });
      });
  
      $$('[data-ob-back]').forEach((btn) => {
        btn.addEventListener('click', () => showPane('choose'));
      });
  
      // Strength meter
      $('#m-ob-pass')?.addEventListener('input', checkStrength);
      $('#m-ob-pass2')?.addEventListener('input', checkStrength);
  
      // Acciones
      $('#m-ob-create')?.addEventListener('click', createNewSystem);
      $('#m-ob-connect')?.addEventListener('click', connectExisting);
    }
  
    return { init, showPane };
  })();