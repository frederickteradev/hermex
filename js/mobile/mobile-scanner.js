/* ============================================================
   HERMEX MOBILE — Escáner de código de barras
   Usa BarcodeDetector nativo o ZXing como fallback
   ============================================================ */
   const MobileScanner = (() => {
    let stream = null;
    let detector = null;
    let rafId = null;
    let active = false;
    let onResultCb = null;
    let torchOn = false;
    let trackRef = null;
    let zxingReader = null;
    let useZXing = false;
  
    const $ = (sel) => document.querySelector(sel);
    const elVideo  = () => $('#m-scanner-video');
    const elRoot   = () => $('#m-scanner');
    const elClose  = () => $('#m-scanner-close');
    const elFlash  = () => $('#m-scanner-flash');
  
    function supportsBarcodeDetector() {
      return typeof window !== 'undefined' && 'BarcodeDetector' in window;
    }
  
    async function initDetector() {
      if (supportsBarcodeDetector()) {
        try {
          const formats = await window.BarcodeDetector.getSupportedFormats();
          const wanted = [
            'ean_13', 'ean_8', 'upc_a', 'upc_e',
            'code_128', 'code_39', 'code_93',
            'qr_code', 'itf', 'codabar'
          ].filter((f) => formats.includes(f));
  
          detector = new window.BarcodeDetector({
            formats: wanted.length ? wanted : formats
          });
          useZXing = false;
          return;
        } catch (e) {
          console.warn('[Scanner] BarcodeDetector falló:', e);
        }
      }
  
      // Fallback ZXing
      if (window.ZXing) {
        useZXing = true;
        detector = null;
        return;
      }
  
      throw new Error('Este navegador no soporta escaneo de códigos.');
    }
  
    async function startZXingLoop() {
      const video = elVideo();
      if (!video) return;
  
      const hints = new Map();
      const formats = [
        window.ZXing.BarcodeFormat.EAN_13,
        window.ZXing.BarcodeFormat.EAN_8,
        window.ZXing.BarcodeFormat.UPC_A,
        window.ZXing.BarcodeFormat.UPC_E,
        window.ZXing.BarcodeFormat.CODE_128,
        window.ZXing.BarcodeFormat.CODE_39,
        window.ZXing.BarcodeFormat.QR_CODE,
        window.ZXing.BarcodeFormat.ITF
      ];
      hints.set(window.ZXing.DecodeHintType.POSSIBLE_FORMATS, formats);
  
      zxingReader = new window.ZXing.BrowserMultiFormatReader(hints, {
        delayBetweenScanAttempts: 250
      });
  
      try {
        await zxingReader.decodeFromVideoElement(video, (result, err) => {
          if (result && active) {
            handleDetected(result.getText());
          }
        });
      } catch (e) {
        console.warn('[ZXing] loop error', e);
      }
    }
  
    function stopZXingLoop() {
      if (zxingReader) {
        try {
          zxingReader.reset();
        } catch {}
        zxingReader = null;
      }
    }
  
    async function startLoop() {
      const video = elVideo();
      if (!video) return;
  
      if (useZXing) {
        await startZXingLoop();
        return;
      }
  
      const tick = async () => {
        if (!active) return;
        try {
          if (video.readyState === video.HAVE_ENOUGH_DATA) {
            const codes = await detector.detect(video);
            if (codes && codes.length > 0) {
              const raw = codes[0].rawValue || '';
              if (raw) {
                handleDetected(raw);
                return; // detenemos el loop al detectar
              }
            }
          }
        } catch (e) {
          // ignorar errores de frame
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }
  
    function handleDetected(code) {
      if (!active) return;
      active = false;
  
      // Vibración
      if (navigator.vibrate) {
        try { navigator.vibrate(60); } catch {}
      }
  
      const cb = onResultCb;
      onResultCb = null;
  
      // Detener y cerrar
      stopAll().then(() => {
        if (typeof cb === 'function') cb(code.trim());
      });
    }
  
    async function stopAll() {
      active = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      stopZXingLoop();
  
      if (trackRef) {
        try { trackRef.stop(); } catch {}
        trackRef = null;
      }
  
      if (stream) {
        try {
          stream.getTracks().forEach((t) => t.stop());
        } catch {}
        stream = null;
      }
  
      const video = elVideo();
      if (video) {
        try { video.srcObject = null; } catch {}
      }
    }
  
    async function open(opts = {}) {
      const root = elRoot();
      if (!root) return;
  
      onResultCb = opts.onResult || null;
      active = true;
      torchOn = false;
      root.classList.remove('hidden');
  
      // Cerrar handlers
      const close = () => cancel();
  
      if (elClose()) elClose().onclick = close;
      if (elFlash()) {
        elFlash().onclick = async () => {
          if (!trackRef) return;
          try {
            const caps = trackRef.getCapabilities ? trackRef.getCapabilities() : {};
            if (caps.torch) {
              torchOn = !torchOn;
              await trackRef.applyConstraints({
                advanced: [{ torch: torchOn }]
              });
              elFlash().style.color = torchOn ? 'var(--c-10)' : '#fff';
            }
          } catch (e) {
            console.warn('[Scanner] torch no soportado', e);
          }
        };
      }
  
      // Detector
      try {
        await initDetector();
      } catch (e) {
        UI.toast(e.message, true);
        cancel();
        return;
      }
  
      // Cámara
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        });
      } catch (e) {
        UI.toast('No se pudo acceder a la cámara', true);
        cancel();
        return;
      }
  
      const video = elVideo();
      if (video) {
        video.srcObject = stream;
        video.setAttribute('playsinline', 'true');
        video.muted = true;
        try { await video.play(); } catch {}
      }
  
      trackRef = stream.getVideoTracks()[0] || null;
  
      await startLoop();
    }
  
    function cancel() {
      onResultCb = null;
      stopAll().finally(() => {
        const root = elRoot();
        if (root) root.classList.add('hidden');
      });
    }
  
    return {
      open,
      cancel,
      isActive: () => active
    };
  })();