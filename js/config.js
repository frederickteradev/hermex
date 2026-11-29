/* ============================================================
   HERMEX — Configuración global
   ============================================================ */
   const HERMEX = {
    version: "2.6.0",
    storageKey: "hermex_core_db_v26",
    sessionKey: "hermex_core_session_v26",
    defaultTheme: {
      primary: "#8e7fe3",   // 60%
      secondary: "#1e1830", // 30%
      accent: "#c6ff24"     // 10%
    },
    presets: {
      general: {
        label: "Ventas / General",
        skuLabel: "SKU / Código",
        categories: ["General", "Mercancía", "Insumos", "Accesorios"]
      },
      abasto: {
        label: "Abasto / Víveres",
        skuLabel: "Cód. Barras",
        categories: ["Víveres", "Bebidas", "Charcutería", "Limpieza", "Panadería"]
      },
      fibra: {
        label: "Fibra Óptica / ISP",
        skuLabel: "Serial / MAC",
        categories: ["ONT / Routers", "Bobinas Fibra", "Conectores APC/UPC", "Cajas NAP", "Herrajes"]
      },
      tecnologia: {
        label: "Tecnología / Hardware",
        skuLabel: "N° Parte / Serial",
        categories: ["Computación", "Periféricos", "Redes", "Componentes", "Servicio Técnico"]
      }
    }
  };