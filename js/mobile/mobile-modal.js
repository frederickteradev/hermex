/* ============================================================
   HERMEX MOBILE — Modales + Toast
   ============================================================ */
   const MobileModal = (() => {
    const $ = (sel) => document.querySelector(sel);
  
    let toastTimer = null;
  
    function show(id) {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.remove('hidden');
      document.body.style.overflow = 'hidden';
    }
  
    function hide(id) {
      const el = document.getElementById(id);
      if (!el) return;
      el.classList.add('hidden');
      document.body.style.overflow = '';
    }
  
    function hideAll() {
      document.querySelectorAll('.m-modal').forEach((m) => m.classList.add('hidden'));
      document.body.style.overflow = '';
    }
  
    function bindClose(modalId, closeIds = []) {
      const modal = document.getElementById(modalId);
      if (!modal) return;
  
      // Cerrar al tocar fondo
      const bg = modal.querySelector('.m-modal-bg');
      if (bg) bg.addEventListener('click', () => hide(modalId));
  
      // Cerrar con botones
      closeIds.forEach((id) => {
        const btn = document.getElementById(id);
        if (btn) btn.addEventListener('click', () => hide(modalId));
      });
    }
  
    function toast(msg, isError = false, duration = 2600) {
      const el = $('#m-toast');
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
  
    function confirm(text, onYes, onNo) {
      // Usa confirm nativo, simple y confiable en móvil
      if (window.confirm(text)) {
        if (onYes) onYes();
      } else {
        if (onNo) onNo();
      }
    }
  
    return {
      show,
      hide,
      hideAll,
      bindClose,
      toast,
      confirm
    };
  })();