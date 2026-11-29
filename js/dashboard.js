/* ============================================================
   HERMEX — Dashboard / Resumen
   ============================================================ */
   const Dashboard = (() => {
    function renderCategoryChart(products) {
      const box = UI.$("#chart-categories");
      if (!products.length) {
        box.innerHTML = `<p class="hint">Registra productos para visualizar la distribución por categoría.</p>`;
        return;
      }
  
      const totals = {};
      let maxVal = 0;
      products.forEach(p => {
        const cat = p.category || "General";
        totals[cat] = (totals[cat] || 0) + (Number(p.stock) || 0);
        if (totals[cat] > maxVal) maxVal = totals[cat];
      });
  
      const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 5);
      box.innerHTML = sorted.map(([cat, qty], idx) => {
        const pct = maxVal > 0 ? Math.round((qty / maxVal) * 100) : 0;
        return `
          <div class="bar-row">
            <div class="bar-meta">
              <span>${UI.escapeHtml(cat)}</span>
              <span>${qty} uds</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill ${idx === 0 ? 'accent' : ''}" style="width: ${pct}%"></div>
            </div>
          </div>
        `;
      }).join("");
    }
  
    function renderMovementsChart(movements) {
      const box = UI.$("#chart-movements");
      const totalIn = movements.filter(m => m.type === "in").reduce((s, m) => s + Number(m.qty || 0), 0);
      const totalOut = movements.filter(m => m.type === "out").reduce((s, m) => s + Number(m.qty || 0), 0);
      const maxVal = Math.max(totalIn, totalOut, 1);
  
      if (totalIn === 0 && totalOut === 0) {
        box.innerHTML = `<p class="hint">Registra entradas o salidas para comparar el flujo operativo.</p>`;
        return;
      }
  
      const inPct = Math.round((totalIn / maxVal) * 100);
      const outPct = Math.round((totalOut / maxVal) * 100);
  
      box.innerHTML = `
        <div class="bar-row">
          <div class="bar-meta">
            <span>Entradas Totales (Ingresos)</span>
            <span class="badge-in">+${totalIn} uds</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill accent" style="width: ${inPct}%"></div>
          </div>
        </div>
        <div class="bar-row">
          <div class="bar-meta">
            <span>Salidas Totales (Despachos / Ventas)</span>
            <span class="badge-out">−${totalOut} uds</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill danger" style="width: ${outPct}%"></div>
          </div>
        </div>
      `;
    }
  
    function render() {
      const { products, movements } = Storage.get();
      const totalUnits = products.reduce((acc, p) => acc + (Number(p.stock) || 0), 0);
      const lowStock = products.filter(p => Number(p.stock) <= Number(p.minStock)).length;
      const totalValue = products.reduce((acc, p) => acc + (Number(p.stock) || 0) * (Number(p.price) || 0), 0);
  
      UI.$("#stat-products").textContent = products.length;
      UI.$("#stat-stock").textContent = totalUnits;
      UI.$("#stat-low").textContent = lowStock;
      UI.$("#stat-value").textContent = UI.fmtMoney(totalValue);
  
      renderCategoryChart(products);
      renderMovementsChart(movements);
  
      const container = UI.$("#recent-movements");
      const recent = movements.slice(0, 6);
      if (!recent.length) {
        container.innerHTML = `<p class="hint">No hay operaciones registradas todavía.</p>`;
        return;
      }
  
      container.innerHTML = recent.map(m => `
        <div class="flat-row">
          <div>
            <strong>${UI.escapeHtml(m.productName)}</strong>
            <span class="sku-code">[${UI.escapeHtml(m.sku)}]</span>
            ${m.note ? `<div class="hint">${UI.escapeHtml(m.note)}</div>` : ""}
          </div>
          <div class="text-right">
            <div class="${m.type === 'in' ? 'badge-in' : 'badge-out'}">${m.type === 'in' ? '+' : '−'}${m.qty} uds</div>
            <small class="hint">${UI.fmtDate(m.date)}</small>
          </div>
        </div>
      `).join("");
    }
  
    return { render };
  })();