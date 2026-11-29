/* ============================================================
   HERMEX — Lógica de inventario
   ============================================================ */
   const Inventory = (() => {
    const all = () => Storage.get().products;
    const movements = () => Storage.get().movements;
  
    function create(data) {
      const db = Storage.get();
      const item = {
        id: "ITM-" + Date.now().toString(36).toUpperCase(),
        sku: data.sku.trim(),
        name: data.name.trim(),
        category: (data.category || "General").trim(),
        stock: Number(data.stock) || 0,
        minStock: Number(data.minStock) || 0,
        price: Number(data.price) || 0,
        updatedAt: new Date().toISOString()
      };
      db.products.push(item);
      Storage.save(db);
      return item;
    }
  
    function update(id, data) {
      const db = Storage.get();
      const idx = db.products.findIndex(p => p.id === id);
      if (idx === -1) return null;
      db.products[idx] = {
        ...db.products[idx],
        ...data,
        updatedAt: new Date().toISOString()
      };
      Storage.save(db);
      return db.products[idx];
    }
  
    function remove(id) {
      const db = Storage.get();
      db.products = db.products.filter(p => p.id !== id);
      Storage.save(db);
    }
  
    function registerMovement({ type, productId, qty, note }) {
      const db = Storage.get();
      const prod = db.products.find(p => p.id === productId);
      if (!prod) throw new Error("Ítem no encontrado");
  
      const amount = Number(qty);
      if (!amount || amount <= 0) throw new Error("La cantidad debe ser mayor a 0");
      if (type === "out" && prod.stock < amount) {
        throw new Error(`Stock insuficiente (Disponible: ${prod.stock})`);
      }
  
      prod.stock = type === "in" ? prod.stock + amount : prod.stock - amount;
      prod.updatedAt = new Date().toISOString();
  
      const mov = {
        id: "MOV-" + Date.now().toString(36).toUpperCase(),
        type,
        productId: prod.id,
        sku: prod.sku,
        productName: prod.name,
        qty: amount,
        note: (note || "").trim(),
        date: new Date().toISOString()
      };
  
      db.movements.unshift(mov);
      Storage.save(db);
      return mov;
    }
  
    return { all, movements, create, update, remove, registerMovement };
  })();