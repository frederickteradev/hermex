/* ============================================================
   HERMEX MOBILE — Navbar + cambio de pantallas
   ============================================================ */
   const MobileNav = (() => {
    const $  = (s) => document.querySelector(s);
    const $$ = (s) => document.querySelectorAll(s);
  
    let current = 'dashboard';
    const listeners = new Set();
  
    const SCREENS = ['dashboard', 'inventory', 'movements', 'settings'];
  
    function setScreen(name) {
      if (!SCREENS.includes(name)) return;
      current = name;
  
      // Pantallas
      SCREENS.forEach((s) => {
        const el = document.getElementById('m-screen-' + s);
        if (!el) return;
        if (s === name) {
          el.classList.remove('hidden');
          el.classList.add('active');
          el.style.animation = 'none';
          // reiniciar animación
          void el.offsetWidth;
          el.style.animation = '';
        } else {
          el.classList.add('hidden');
          el.classList.remove('active');
        }
      });
  
      // Nav items
      $$('.m-nav-item').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.nav === name);
      });
  
      // Scroll arriba
      const main = document.getElementById('m-main');
      if (main) main.scrollTop = 0;
  
      // Haptic
      if (navigator.vibrate) {
        try { navigator.vibrate(10); } catch {}
      }
  
      // Notificar
      listeners.forEach((fn) => {
        try { fn(name); } catch (e) { console.warn(e); }
      });
    }
  
    function onChange(fn) {
      if (typeof fn === 'function') listeners.add(fn);
    }
  
    function init(handlers = {}) {
      $$('.m-nav-item').forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = btn.dataset.nav;
          if (!target) return;
          setScreen(target);
        });
      });
  
      const scanBtn = document.getElementById('m-nav-scan');
      if (scanBtn) {
        scanBtn.addEventListener('click', () => {
          if (handlers.onScan) handlers.onScan();
        });
      }
    }
  
    function getCurrent() {
      return current;
    }
  
    return {
      init,
      setScreen,
      getCurrent,
      onChange,
      SCREENS
    };
  })();