/* ============================================================
   HERMEX MOBILE — Render de pantallas
   ============================================================ */
   const MobileScreens = (() => {
    const $  = (s) => document.querySelector(s);
    const $$ = (s) => document.querySelectorAll(s);
  
    let editingId = null;
    let movType = 'in';
  
    /* ---------- DASHBOARD ---------- */
    function renderDashboard() {
      const products = Inventory.all();
      const movements = Inventory.movements();
  
      const totalStock = products.reduce((s, p) => s + (Number(p.stock) || 0), 0);
      const lowCount = products.filter((p) => p.stock <= p.minStock).length;
      const value = products.reduce((s, p) => s + (p.stock * (Number(p.price) || 0)), 0);
  
      setText('#m-stat-products', String(products.length));
      setText('#m-stat-stock', String(totalStock));
      setText('#m-stat-low', String(lowCount));
      setText('#m-stat-value', '$' + value.toFixed(2));
  
      // Actividad reciente
      const recent = [...movements]
        .sort((a, b) => b.date - a.date)
        .slice(0, 6);
  
      const wrap = $('#m-recent-movs');
      if (!wrap) return;
  
      if (!recent.length) {
        wrap.innerHTML = `<div class="m-row"><div class="m-row-info"><div class="m-row-title">Sin movimientos aún</div><div class="m-row-sub">Las operaciones aparecerán aquí</div></div></div>`;
        return;
      }
  
      wrap.innerHTML = recent.map((m) => `
        <div class="m-row">
          <div class="m-row-info">
            <div class="m-row-title">${UI.escapeHtml(m.productName)}</div>
            <div class="m-row-sub">${UI.escapeHtml(m.sku)} · ${UI.fmtDate(m.date)}</div>
          </div>
          <span class="m-row-badge ${m.type === 'in' ? 'in' : 'out'}">
            ${m.type === 'in' ? '+' : '−'}${m.qty}
          </span>
        </div>
      `).join('');
    }
  
    /* ---------- CATÁLOGO ---------- */
    let catFilter = '';
  
    function renderInventory() {
      const products = Inventory.all();
      const cats = Settings.getCategories();
      const q = ($('#m-search-product')?.value || '').toLowerCase().trim();
  
      // Chips
      const chipRow = $('#m-cat-chips');
      if (chipRow) {
        const chips = ['Todas', ...cats];
        chipRow.innerHTML = chips.map((c) => {
          const val = c === 'Todas' ? '' : c;
          const active = (val === '' && catFilter === '') || val === catFilter;
          return `<button class="m-chip ${active ? 'active' : ''}" data-cat="${UI.escapeHtml(val)}">${UI.escapeHtml(c)}</button>`;
        }).join('');
  
        chipRow.querySelectorAll('[data-cat]').forEach((btn) => {
          btn.addEventListener('click', () => {
            catFilter = btn.dataset.cat;
            renderInventory();
          });
        });
      }
  
      const filtered = products.filter((p) => {
        const matchText = !q ||
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.category || '').toLowerCase().includes(q);
        const matchCat = !catFilter || p.category === catFilter;
        return matchText && matchCat;
      });
  
      const list = $('#m-products-list');
      if (!list) return;
  
      if (!filtered.length) {
        list.innerHTML = `<div class="m-row"><div class="m-row-info"><div class="m-row-title">Sin productos</div><div class="m-row-sub">Registra el primero tocando "Registrar ítem"</div></div></div>`;
        return;
      }
  
      list.innerHTML = filtered.map((p) => {
        const low = p.stock <= p.minStock;
        return `
          <div class="m-row" data-edit="${p.id}">
            <div class="m-row-info">
              <div class="m-row-title">${UI.escapeHtml(p.name)}</div>
              <div class="m-row-sub">${UI.escapeHtml(p.sku)} · ${UI.escapeHtml(p.category || 'General')}</div>
            </div>
            <div class="m-row-stock ${low ? 'low' : ''}">${p.stock}</div>
            <button class="m-row-delete" data-del="${p.id}" title="Eliminar">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6l-2 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L5 6"/>
              </svg>
            </button>
          </div>
        `;
      }).join('');
  
      list.querySelectorAll('[data-edit]').forEach((row) => {
        row.addEventListener('click', (e) => {
          if (e.target.closest('[data-del]')) return;
          const id = row.dataset.edit;
          const prod = products.find((x) => x.id === id);
          if (prod) openProductModal(prod);
        });
      });
  
      list.querySelectorAll('[data-del]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = btn.dataset.del;
          MobileModal.confirm('¿Eliminar este producto?', () => {
            Inventory.remove(id);
            renderInventory();
            renderDashboard();
            MobileModal.toast('Producto eliminado');
            Sheets.pushAll();
          });
        });
      });
    }
  
    /* ---------- MOVIMIENTOS ---------- */
    function renderMovements() {
      const q = ($('#m-search-movs')?.value || '').toLowerCase().trim();
      const movs = Inventory.movements()
        .filter((m) => {
          if (!q) return true;
          return (
            (m.productName || '').toLowerCase().includes(q) ||
            (m.sku || '').toLowerCase().includes(q) ||
            (m.note || '').toLowerCase().includes(q)
          );
        })
        .sort((a, b) => b.date - a.date);
  
      const list = $('#m-movs-list');
      if (!list) return;
  
      if (!movs.length) {
        list.innerHTML = `<div class="m-row"><div class="m-row-info"><div class="m-row-title">Sin movimientos</div><div class="m-row-sub">Registra la primera operación</div></div></div>`;
        return;
      }
  
      list.innerHTML = movs.slice(0, 80).map((m) => `
        <div class="m-row">
          <div class="m-row-info">
            <div class="m-row-title">${UI.escapeHtml(m.productName)}</div>
            <div class="m-row-sub">
              ${UI.escapeHtml(m.sku)} · ${UI.fmtDate(m.date)}
              ${m.note ? ` · ${UI.escapeHtml(m.note)}` : ''}
            </div>
          </div>
          <span class="m-row-badge ${m.type === 'in' ? 'in' : 'out'}">
            ${m.type === 'in' ? '+' : '−'}${m.qty}
          </span>
        </div>
      `).join('');
    }
  
    /* ---------- AJUSTES ---------- */
    function renderSettings() {
      const cfg = Storage.get().config;
  
      setVal('#m-cfg-company', cfg.company || '');
      setVal('#m-cfg-preset', cfg.preset || 'general');
      setVal('#m-cfg-url', cfg.sheets?.url || '');
      setVal('#m-cfg-token', cfg.sheets?.token || '');
      setVal('#m-cfg-user', Storage.get().credentials.user || '');
  
      // Estado Sheets
      const status = Sheets.getStatus();
      const pill = $('#m-sheets-status');
      if (pill) {
        pill.textContent = status.label.replace('BD: ', '');
        pill.className = 'm-pill ' + (status.key === 'online' ? 'm-pill-ok' : status.key === 'offline' ? 'm-pill-err' : 'm-pill-local');
      }
  
      // Categorías
      const cats = Settings.getCategories();
      const catsList = $('#m-cats-list');
      if (catsList) {
        catsList.innerHTML = cats.map((c) => `
          <span class="m-cat-tag">
            ${UI.escapeHtml(c)}
            <button data-rmcat="${UI.escapeHtml(c)}" title="Quitar">×</button>
          </span>
        `).join('');
  
        catsList.querySelectorAll('[data-rmcat]').forEach((btn) => {
          btn.addEventListener('click', () => {
            Settings.removeCategory?.(btn.dataset.rmcat) || removeCategoryManual(btn.dataset.rmcat);
          });
        });
      }
    }
  
    function removeCategoryManual(cat) {
      const db = Storage.get();
      const cats = (db.config.categories || []).filter((c) => c !== cat);
      Storage.update({ config: { ...db.config, categories: cats } });
      renderSettings();
      renderInventory();
      MobileModal.toast('Categoría eliminada');
    }
  
    /* ---------- MODAL PRODUCTO ---------- */
    function openProductModal(prod = null) {
      editingId = prod ? prod.id : null;
  
      setText('#m-modal-product-title', prod ? 'Editar ítem' : 'Nuevo ítem');
      setVal('#m-prod-id', prod?.id || '');
      setVal('#m-prod-sku', prod?.sku || '');
      setVal('#m-prod-name', prod?.name || '');
      setVal('#m-prod-stock', prod?.stock ?? 0);
      setVal('#m-prod-min', prod?.minStock ?? 5);
      setVal('#m-prod-price', prod?.price ?? 0);
  
      // Categorías
      const sel = $('#m-prod-category');
      if (sel) {
        const cats = Settings.getCategories();
        sel.innerHTML = cats.map((c) =>
          `<option value="${UI.escapeHtml(c)}">${UI.escapeHtml(c)}</option>`
        ).join('');
        if (prod?.category) sel.value = prod.category;
      }
  
      MobileModal.show('m-modal-product');
    }
  
    async function saveProduct(e) {
      e.preventDefault();
      const sku = ($('#m-prod-sku')?.value || '').trim();
      const name = ($('#m-prod-name')?.value || '').trim();
      if (!sku || !name) return MobileModal.toast('SKU y nombre obligatorios', true);
  
      const payload = {
        sku,
        name,
        category: $('#m-prod-category')?.value || 'General',
        stock: Number($('#m-prod-stock')?.value || 0),
        minStock: Number($('#m-prod-min')?.value || 0),
        price: Number($('#m-prod-price')?.value || 0)
      };
  
      if (editingId) {
        Inventory.update(editingId, payload);
      } else {
        Inventory.create(payload);
      }
  
      MobileModal.hide('m-modal-product');
      renderInventory();
      renderDashboard();
      MobileModal.toast(editingId ? 'Ítem actualizado' : 'Ítem registrado');
      Sheets.pushAll();
    }
  
    /* ---------- MODAL MOVIMIENTO ---------- */
    function openMovementModal() {
      movType = 'in';
      setVal('#m-mov-product-id', '');
      setVal('#m-mov-product-search', '');
      setVal('#m-mov-qty', '1');
      setVal('#m-mov-note', '');
  
      $$('.m-toggle').forEach((b) => {
        b.classList.toggle('active', b.dataset.type === 'in');
      });
  
      hideAutocomplete();
      MobileModal.show('m-modal-movement');
    }
  
    function setMovType(type) {
      movType = type;
      $$('.m-toggle').forEach((b) => {
        b.classList.toggle('active', b.dataset.type === type);
      });
    }
  
    function renderMovAutocomplete(query = '') {
      const wrap = $('#m-mov-autocomplete');
      if (!wrap) return;
  
      const products = Inventory.all();
      const q = query.toLowerCase().trim();
      const matches = products.filter((p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      );
  
      if (!matches.length) {
        wrap.innerHTML = `<div class="m-ac-item"><div class="m-ac-item-info"><div class="m-ac-item-name">Sin coincidencias</div></div></div>`;
      } else {
        wrap.innerHTML = matches.slice(0, 20).map((p) => `
          <div class="m-ac-item" data-pick="${p.id}">
            <div class="m-ac-item-info">
              <div class="m-ac-item-sku">${UI.escapeHtml(p.sku)}</div>
              <div class="m-ac-item-name">${UI.escapeHtml(p.name)}</div>
            </div>
            <div class="m-ac-item-stock">Stock ${p.stock}</div>
          </div>
        `).join('');
  
        wrap.querySelectorAll('[data-pick]').forEach((el) => {
          el.addEventListener('click', () => {
            const prod = matches.find((x) => x.id === el.dataset.pick);
            if (!prod) return;
            setVal('#m-mov-product-id', prod.id);
            setVal('#m-mov-product-search', `${prod.sku} — ${prod.name}`);
            hideAutocomplete();
            $('#m-mov-qty')?.focus();
          });
        });
      }
  
      wrap.classList.remove('hidden');
    }
  
    function hideAutocomplete() {
      $('#m-mov-autocomplete')?.classList.add('hidden');
    }
  
    async function submitMovement(e) {
      e.preventDefault();
      const productId = $('#m-mov-product-id')?.value;
      if (!productId) return MobileModal.toast('Selecciona un producto', true);
  
      const qty = Number($('#m-mov-qty')?.value || 0);
      if (qty <= 0) return MobileModal.toast('Cantidad inválida', true);
  
      try {
        Inventory.registerMovement({
          type: movType,
          productId,
          qty,
          note: $('#m-mov-note')?.value || ''
        });
        MobileModal.hide('m-modal-movement');
        renderInventory();
        renderMovements();
        renderDashboard();
        MobileModal.toast('Operación registrada');
        Sheets.pushAll();
      } catch (err) {
        MobileModal.toast(err.message, true);
      }
    }
  
    /* ---------- UTILIDADES ---------- */
    function setText(sel, txt) {
      const el = $(sel);
      if (el) el.textContent = txt;
    }
    function setVal(sel, val) {
      const el = $(sel);
      if (el) el.value = val;
    }
  
    /* ---------- INIT EVENTOS ---------- */
    function init(handlers = {}) {
      // Catálogo
      $('#m-search-product')?.addEventListener('input', renderInventory);
      $('#m-new-product')?.addEventListener('click', () => openProductModal());
      $('#m-scan-inline')?.addEventListener('click', () => {
        if (handlers.onScanForSearch) handlers.onScanForSearch();
      });
  
      // Modal producto
      $('#m-form-product')?.addEventListener('submit', saveProduct);
      $('#m-close-product')?.addEventListener('click', () => MobileModal.hide('m-modal-product'));
      $('#m-cancel-product')?.addEventListener('click', () => MobileModal.hide('m-modal-product'));
  
      $('#m-prod-scan-btn')?.addEventListener('click', () => {
        if (handlers.onScanForProduct) handlers.onScanForProduct();
      });
  
      $('#m-prod-auto-btn')?.addEventListener('click', () => {
        const code = 'HMX-' + Math.floor(100000 + Math.random() * 900000);
        setVal('#m-prod-sku', code);
        MobileModal.toast('Código generado');
      });
  
      // Movimientos
      $('#m-search-movs')?.addEventListener('input', renderMovements);
      $('#m-new-movement')?.addEventListener('click', openMovementModal);
      $('#m-close-movement')?.addEventListener('click', () => MobileModal.hide('m-modal-movement'));
      $('#m-cancel-movement')?.addEventListener('click', () => MobileModal.hide('m-modal-movement'));
      $('#m-form-movement')?.addEventListener('submit', submitMovement);
  
      $$('.m-toggle').forEach((btn) => {
        btn.addEventListener('click', () => setMovType(btn.dataset.type));
      });
  
      // Autocomplete movimiento
      const movSearch = $('#m-mov-product-search');
      movSearch?.addEventListener('focus', () => renderMovAutocomplete(movSearch.value));
      movSearch?.addEventListener('input', () => {
        setVal('#m-mov-product-id', '');
        renderMovAutocomplete(movSearch.value);
      });
  
      document.addEventListener('click', (e) => {
        if (!e.target.closest('#m-mov-product-search') &&
            !e.target.closest('#m-mov-autocomplete') &&
            !e.target.closest('#m-mov-scan-btn')) {
          hideAutocomplete();
        }
      });
  
      $('#m-mov-scan-btn')?.addEventListener('click', () => {
        if (handlers.onScanForMovement) handlers.onScanForMovement();
      });
  
      // Settings
      $('#m-save-company')?.addEventListener('click', () => {
        Settings.saveCompany();
        renderSettings();
      });
  
      $('#m-add-cat')?.addEventListener('click', () => {
        Settings.addCategory();
        renderSettings();
        renderInventory();
      });
  
      $('#m-new-cat')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          Settings.addCategory();
          renderSettings();
          renderInventory();
        }
      });
  
      $('#m-save-creds')?.addEventListener('click', () => {
        const user = ($('#m-cfg-user')?.value || '').trim();
        const currentPass = $('#m-cfg-pass-now')?.value || '';
        const newPass = $('#m-cfg-pass-new')?.value || '';
  
        const auth = Storage.get().credentials;
        if (currentPass !== auth.pass) return MobileModal.toast('Contraseña actual incorrecta', true);
  
        if (newPass) {
          if (!Auth.isPasswordValid(newPass)) return MobileModal.toast('Contraseña débil', true);
          Auth.updateCredentials(user || auth.user, newPass);
        } else {
          Storage.update({ credentials: { user: user || auth.user, pass: auth.pass } });
        }
        MobileModal.toast('Credenciales actualizadas');
      });
  
      $('#m-export')?.addEventListener('click', () => Settings.exportData());
      $('#m-import')?.addEventListener('click', () => $('#m-file-import')?.click());
      $('#m-file-import')?.addEventListener('change', (e) => {
        if (e.target.files?.[0]) Settings.importData(e.target.files[0]);
      });
  
      $('#m-go-desktop')?.addEventListener('click', () => {
        localStorage.setItem('hermex_force_view', 'desktop');
        location.href = 'index.html';
      });
    }
  
    /* ---------- RENDER TODO ---------- */
    function refreshAll() {
      renderDashboard();
      renderInventory();
      renderMovements();
      renderSettings();
    }
  
    return {
      init,
      refreshAll,
      renderDashboard,
      renderInventory,
      renderMovements,
      renderSettings,
      openProductModal,
      openMovementModal,
      setVal,
      setText,
      setMovType
    };
  })();