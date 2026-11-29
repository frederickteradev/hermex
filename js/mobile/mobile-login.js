/* ============================================================
   HERMEX MOBILE — Login
   ============================================================ */
   const MobileLogin = (() => {
    const $ = (s) => document.querySelector(s);
  
    function applyBranding() {
      const cfg = Storage.get().config;
      const companyEl = $('#m-login-company');
      if (companyEl) {
        companyEl.textContent = cfg.company ? cfg.company.toUpperCase() : '';
      }
  
      const dbPill = $('#m-login-db');
      if (dbPill) {
        const status = Sheets.getStatus();
        dbPill.textContent = status.label.replace('BD: ', '');
        dbPill.className = 'm-pill ' +
          (status.key === 'online' ? 'm-pill-ok' :
           status.key === 'offline' ? 'm-pill-err' :
           'm-pill-local');
      }
    }
  
    function init(onSuccess) {
      applyBranding();
  
      // Evitar listeners duplicados
      const form = $('#m-login-form');
      if (form && form._hermexBound) {
        // Ya estaba inicializado, solo actualizamos el callback
        form._hermexOnSuccess = onSuccess;
        return;
      }
  
      $('#m-toggle-pass')?.addEventListener('click', () => {
        const inp = $('#m-login-pass');
        if (!inp) return;
        inp.type = inp.type === 'password' ? 'text' : 'password';
      });
  
      if (form) {
        form._hermexBound = true;
        form._hermexOnSuccess = onSuccess;
  
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const user = ($('#m-login-user')?.value || '').trim();
          const pass = $('#m-login-pass')?.value || '';
          const err = $('#m-login-error');
  
          if (Auth.login(user, pass)) {
            if (err) err.textContent = '';
            const passInp = $('#m-login-pass');
            if (passInp) passInp.value = '';
            if (typeof form._hermexOnSuccess === 'function') form._hermexOnSuccess();
          } else {
            if (err) err.textContent = 'Credenciales incorrectas';
            if (navigator.vibrate) {
              try { navigator.vibrate([40, 60, 40]); } catch {}
            }
          }
        });
      }
    }
  
    return { init, applyBranding };
  })();