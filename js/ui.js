/* ============================================================
   HERMEX — UI helpers
   ============================================================ */
   const UI = (() => {
    const $  = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  
    function show(el) { if (el) el.classList.remove('hidden'); }
    function hide(el) { if (el) el.classList.add('hidden'); }
  
    function escapeHtml(str) {
      if (str === null || str === undefined) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }
  
    function fmtMoney(n) {
      const v = Number(n) || 0;
      return '$' + v.toFixed(2);
    }
  
    function fmtDate(ts) {
      if (!ts) return '';
      const d = new Date(ts);
      const pad = (x) => String(x).padStart(2, '0');
      return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }
  
    /* ---------- TOAST ---------- */
    let toastTimer = null;
    function toast(msg, isError = false, duration = 2400) {
      const el = $('#toast') || $('#m-toast');
      if (!el) return;
  
      el.textContent = msg;
      el.classList.remove('hidden', 'hide');
      el.classList.toggle('error', !!isError);
  
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        el.classList.add('hide');
        setTimeout(() => el.classList.add('hidden'), 260);
      }, duration);
    }
  
    /* ---------- 🆕 DETECCIÓN MÓVIL ---------- */
    function isMobile() {
      return /Android|iPhone|iPad|iPod|Mobile|Opera Mini/i.test(navigator.userAgent)
        || window.matchMedia('(max-width: 768px)').matches;
    }
  
    /* ---------- 🆕 FORZAR VISTA ---------- */
    function forceView(mode) {
      if (mode === 'mobile') {
        localStorage.setItem('hermex_force_view', 'mobile');
        location.href = 'mobile.html';
      } else if (mode === 'desktop') {
        localStorage.setItem('hermex_force_view', 'desktop');
        location.href = 'index.html';
      } else {
        localStorage.removeItem('hermex_force_view');
      }
    }
  
    /* ---------- 🆕 INSTALACIÓN PWA ---------- */
    let deferredPrompt = null;
    let installBannerEl = null;
  
    function registerInstallPrompt() {
      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredPrompt = e;
        showInstallBanner();
      });
  
      window.addEventListener('appinstalled', () => {
        deferredPrompt = null;
        hideInstallBanner();
        toast('HERMEX instalada');
      });
    }
  
    function showInstallBanner() {
      if (installBannerEl || !deferredPrompt) return;
  
      installBannerEl = document.createElement('div');
      installBannerEl.id = 'pwa-install-banner';
      installBannerEl.innerHTML = `
        <div class="pwa-banner-inner">
          <div class="pwa-banner-text">
            <strong>Instalar HERMEX</strong>
            <span>Acceso rápido desde tu pantalla de inicio</span>
          </div>
          <button id="pwa-install-accept" class="btn btn-accent btn-sm">Instalar</button>
          <button id="pwa-install-dismiss" class="btn btn-outline btn-sm">Ahora no</button>
        </div>
      `;
  
      // Estilos inline para no depender de CSS externo
      installBannerEl.style.cssText = `
        position: fixed; bottom: 1rem; left: 1rem; right: 1rem;
        background: var(--surface, #1e1830); color: var(--text-main, #f4f3f8);
        border: 2px solid var(--c-60, #8e7fe3); border-radius: 10px;
        padding: 0.85rem 1rem; z-index: 9998;
        box-shadow: 0 8px 24px rgba(0,0,0,0.35);
        animation: pwaSlideUp 0.35s ease-out;
      `;
  
      document.body.appendChild(installBannerEl);
  
      // Animación
      const style = document.createElement('style');
      style.textContent = `
        @keyframes pwaSlideUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        #pwa-install-banner .pwa-banner-inner {
          display: flex; align-items: center; gap: 0.75rem; flex-wrap: wrap;
        }
        #pwa-install-banner .pwa-banner-text {
          flex: 1; min-width: 180px; display: flex; flex-direction: column; gap: 2px;
        }
        #pwa-install-banner .pwa-banner-text strong { font-size: 0.92rem; }
        #pwa-install-banner .pwa-banner-text span {
          font-size: 0.75rem; color: var(--text-muted, #a69ec0);
        }
      `;
      document.head.appendChild(style);
  
      $('#pwa-install-accept').addEventListener('click', async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        deferredPrompt = null;
        hideInstallBanner();
        if (outcome !== 'accepted') toast('Instalación cancelada');
      });
  
      $('#pwa-install-dismiss').addEventListener('click', () => {
        hideInstallBanner();
        // Recordar que lo cerró por 7 días
        localStorage.setItem('hermex_pwa_dismissed', String(Date.now()));
      });
    }
  
    function hideInstallBanner() {
      if (installBannerEl) {
        installBannerEl.remove();
        installBannerEl = null;
      }
    }
  
    function installPWA() {
      if (deferredPrompt) {
        deferredPrompt.prompt();
      } else {
        toast('Para instalar, usa el menú del navegador → "Instalar app"', false, 3500);
      }
    }
  
    function maybeShowInstall() {
      // No mostrar si ya fue cerrado hace < 7 días
      const dismissed = Number(localStorage.getItem('hermex_pwa_dismissed') || 0);
      const sevenDays = 7 * 24 * 60 * 60 * 1000;
      if (dismissed && Date.now() - dismissed < sevenDays) return;
  
      // No mostrar si ya está instalada
      if (window.matchMedia('(display-mode: standalone)').matches) return;
  
      registerInstallPrompt();
    }
  
    /* ---------- INIT ---------- */
    document.addEventListener('DOMContentLoaded', () => {
      maybeShowInstall();
    });
  
    return {
      $, $$,
      show, hide,
      escapeHtml,
      fmtMoney,
      fmtDate,
      toast,
      // 🆕
      isMobile,
      forceView,
      installPWA,
      showInstallBanner,
      hideInstallBanner
    };
  })();