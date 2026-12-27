/*!
 * ============================================================================
 * STILL MOVING (SLMV) — Pro Cart UX + 3D Unlimited Products Engine v2
 * ============================================================================
 * Drop-in upgrade for index.html (zero edits to existing store logic):
 *   1. Luxury SVG shopping bag icon in header + golden bounce counter
 *   2. Clean "أضف إلى السلة" + bag icon on all CTA buttons (no price clutter)
 *   3. Silent Add-to-Cart (increments bag; click bag to open checkout)
 *   4. Live Google Sheets products loader (fixed API scope!) + automatic
 *      480 GSM flat & on-model mannequin synthesis for EVERY added product
 * ============================================================================
 */
(() => {
  'use strict';

  const SLMV_API_URL = 'https://script.google.com/macros/s/AKfycbw6IOPcWAHhQm1XLmEJGhYX0gsCDOjlqTPm9MpAixcG_1x6BnnA0g8I03or6RjzdpGP2g/exec';

  /* Safe getters for top-level bindings declared in index.html */
  const getState     = () => (typeof state     !== 'undefined' ? state     : null);
  const getColorways = () => (typeof COLORWAYS !== 'undefined' ? COLORWAYS : null);
  const getDropItems = () => (typeof DROP_ITEMS!== 'undefined' ? DROP_ITEMS: null);
  const getIMG       = () => (typeof IMG       !== 'undefined' ? IMG       : null);
  const getI18N      = () => (typeof I18N      !== 'undefined' ? I18N      : null);
  const getApiUrl    = () => (typeof SLMV_API  !== 'undefined' && SLMV_API ? SLMV_API : SLMV_API_URL);

  let _slmvOutSet = null;
  let _lastSyncAt = 0;

  /* ---------- 1. LUXURY SVG ICONS ---------- */
  const BAG_HEADER_SVG = `
    <svg class="slmv-bag-svg" width="19" height="19" viewBox="0 0 24 24" fill="none"
         stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M6 8.5h12l1.1 11.2a2 2 0 0 1-2 2.3H6.9a2 2 0 0 1-2-2.3L6 8.5Z"/>
      <path d="M9 8.5V6.6a3 3 0 0 1 6 0v1.9"/>
      <circle cx="9.25" cy="12" r="0.65" fill="currentColor" stroke="none"/>
      <circle cx="14.75" cy="12" r="0.65" fill="currentColor" stroke="none"/>
    </svg>`;

  const BAG_ADD_SVG = `
    <svg class="slmv-add-svg" width="16" height="16" viewBox="0 0 24 24" fill="none"
         stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M6 8.5h12l1 11a2 2 0 0 1-2 2.2H7a2 2 0 0 1-2-2.2l1-11Z"/>
      <path d="M9 8.5V6.7a3 3 0 0 1 6 0v1.8"/>
      <path d="M12 12.2v4.6M9.7 14.5h4.6"/>
    </svg>`;

  /* ---------- 2. SCOPED LUXURY CSS ---------- */
  const style = document.createElement('style');
  style.id = 'slmv-pro-upgrade-css';
  style.textContent = `
    .slmv-sr-only {
      position: absolute !important;
      width: 1px !important;
      height: 1px !important;
      padding: 0 !important;
      margin: -1px !important;
      overflow: hidden !important;
      clip: rect(0, 0, 0, 0) !important;
      white-space: nowrap !important;
      border: 0 !important;
    }

    /* Header Luxury Bag Button */
    .bag-trigger {
      position: relative;
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 7px !important;
      padding: 8px 13px !important;
      border-radius: 999px !important;
      background: #FFFFFF !important;
      color: #070709 !important;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255,255,255,0.9);
      transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), background 0.2s ease, box-shadow 0.22s ease !important;
    }
    .bag-trigger:hover {
      background: #F4EFE4 !important;
      transform: translateY(-1px);
      box-shadow: 0 10px 24px rgba(232, 200, 122, 0.22);
    }
    .bag-trigger:active { transform: scale(0.96); }
    .bag-trigger .slmv-bag-ico {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      line-height: 0;
    }
    .bag-trigger .bag-badge {
      min-width: 21px;
      height: 21px;
      padding: 0 6px;
      font-weight: 800;
      transition: transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), background 0.25s ease;
    }
    @keyframes slmvBagPop {
      0%   { transform: scale(1); }
      35%  { transform: scale(1.16); box-shadow: 0 0 0 6px rgba(232, 200, 122, 0.38); }
      68%  { transform: scale(0.96); }
      100% { transform: scale(1); }
    }
    .bag-trigger.slmv-pop {
      animation: slmvBagPop 0.55s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .bag-trigger.slmv-pop .bag-badge {
      background: #D4AF37 !important;
      color: #070709 !important;
      transform: scale(1.18);
    }

    /* Unified Add-to-Cart Button Layout */
    .slmv-add-btn {
      display: inline-flex !important;
      align-items: center !important;
      justify-content: center !important;
      gap: 7px !important;
      font-weight: 800 !important;
      letter-spacing: 0.01em;
    }
    .slmv-add-btn .slmv-add-svg {
      flex-shrink: 0;
      transition: transform 0.2s ease;
    }
    .slmv-add-btn:hover .slmv-add-svg {
      transform: translateY(-1px) scale(1.06);
    }

    /* Scalable 10+ Colorways Grid in Showroom & Collection */
    #colorway-grid {
      display: grid !important;
      grid-template-columns: repeat(auto-fill, minmax(128px, 1fr)) !important;
      gap: 8px !important;
      max-height: 268px;
      overflow-y: auto;
      padding-inline-end: 2px;
      scrollbar-width: thin;
      scrollbar-color: rgba(255,255,255,0.22) transparent;
    }
    #colorway-grid .swatch-btn {
      min-height: 40px;
      padding: 8px 10px !important;
    }
    .slmv-ink-dot {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 16px;
      height: 16px;
      border-radius: 50%;
      border: 1.5px solid rgba(255,255,255,0.34);
      flex-shrink: 0;
    }
    .slmv-ink-dot i {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      box-shadow: 0 0 0 1px rgba(0,0,0,0.35);
    }

    #collection-grid.drop-grid {
      display: grid !important;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)) !important;
      gap: 20px !important;
    }
    #collection-grid .drop-card {
      transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.28s ease, box-shadow 0.28s ease;
    }
    #collection-grid .drop-card:hover {
      transform: translateY(-4px);
      border-color: rgba(232, 200, 122, 0.36) !important;
      box-shadow: 0 20px 44px rgba(0, 0, 0, 0.48);
    }
    #collection-grid .drop-card .drop-visual img {
      transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
    }
    #collection-grid .drop-card:hover .drop-visual img {
      transform: scale(1.03);
    }
    .slmv-new-pill {
      position: absolute;
      bottom: 10px;
      left: 10px;
      z-index: 6;
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 800;
      letter-spacing: 0.08em;
      background: rgba(212, 175, 55, 0.22);
      color: #F3E3C3;
      border: 1px solid rgba(212, 175, 55, 0.48);
      backdrop-filter: blur(8px);
    }
  `;
  document.head.appendChild(style);

  /* ---------- 3. LOCALIZED LABELS ---------- */
  const LABELS = {
    ar: {
      add: 'أضف إلى السلة',
      added: (name, sz) => `✓ تمت إضافة ${name} (${sz}) إلى السلة — اضغط على السلة لإتمام الطلب`,
      bagAria: 'فتح سلة المشتريات',
      colorsMeta: (n) => `${n} ألوان متوفرة • 480 GSM`
    },
    fr: {
      add: 'Ajouter au panier',
      added: (name, sz) => `✓ ${name} (${sz}) ajouté — cliquez sur le panier pour commander`,
      bagAria: 'Ouvrir le panier',
      colorsMeta: (n) => `${n} couleurs disponibles • 480 GSM`
    },
    en: {
      add: 'Add to bag',
      added: (name, sz) => `✓ Added ${name} (${sz}) — click the bag to checkout`,
      bagAria: 'Open shopping bag',
      colorsMeta: (n) => `${n} colorways available • 480 GSM`
    }
  };
  const L = () => {
    const st = getState();
    return LABELS[(st && st.lang) || 'ar'] || LABELS.ar;
  };

  /* ---------- 4. HEADER BAG ICON & CLEAN ADD BUTTONS ---------- */
  function upgradeHeaderBag() {
    const btn = document.querySelector('.bag-trigger');
    if (!btn) return;
    btn.setAttribute('aria-label', L().bagAria);
    btn.setAttribute('title', L().bagAria);

    const textSpan = btn.querySelector('[data-i18n="bag_btn"]');
    if (textSpan) textSpan.classList.add('slmv-sr-only');

    if (!btn.querySelector('.slmv-bag-ico')) {
      const ico = document.createElement('span');
      ico.className = 'slmv-bag-ico';
      ico.innerHTML = BAG_HEADER_SVG;
      const badge = btn.querySelector('#bag-count-badge');
      if (badge) btn.insertBefore(ico, badge);
      else btn.prepend(ico);
    }
  }

  function styleSingleAddButton(btn, keepDataI18n) {
    if (!btn) return;
    btn.classList.add('slmv-add-btn');
    const txt = L().add;
    if (keepDataI18n) {
      btn.innerHTML = `${BAG_ADD_SVG}<span data-i18n="${keepDataI18n}">${txt}</span>`;
    } else {
      btn.innerHTML = `${BAG_ADD_SVG}<span>${txt}</span>`;
    }
  }

  function upgradeAllAddButtons() {
    upgradeHeaderBag();

    const studioSpan = document.querySelector('[data-i18n="btn_add_bag"]');
    if (studioSpan) {
      const btn = studioSpan.closest('button');
      if (btn) styleSingleAddButton(btn, 'btn_add_bag');
    }

    const fitSpan = document.querySelector('[data-i18n="fit_apply"]');
    if (fitSpan) {
      const btn = fitSpan.closest('button');
      if (btn) {
        btn.classList.add('slmv-add-btn');
        const dict = getI18N();
        const st = getState();
        const currentTxt = (dict && st && dict[st.lang] && dict[st.lang].fit_apply) || L().add;
        btn.innerHTML = `${BAG_ADD_SVG}<span data-i18n="fit_apply">${currentTxt}</span>`;
      }
    }

    document.querySelectorAll('#collection-grid .drop-card button.btn-primary').forEach(btn => {
      styleSingleAddButton(btn, null);
    });

    const quickBtn = document.querySelector('#x-quick button.btn-primary');
    if (quickBtn) {
      styleSingleAddButton(quickBtn, null);
    }

    const colors = getColorways();
    if (Array.isArray(colors)) {
      const btns = document.querySelectorAll('#colorway-grid .swatch-btn');
      btns.forEach((b, idx) => {
        const c = colors[idx];
        if (!c) return;
        const dot = b.querySelector('.swatch-dot, .slmv-ink-dot');
        if (dot) {
          dot.className = 'slmv-ink-dot';
          dot.style.background = c.hex;
          dot.innerHTML = `<i style="background:${c.ink || '#FFFFFF'}"></i>`;
        }
      });
    }

    const drops = getDropItems();
    if (Array.isArray(drops)) {
      document.querySelectorAll('#collection-grid .drop-card').forEach((card, idx) => {
        const item = drops[idx];
        if (item && item.isNew && !card.querySelector('.slmv-new-pill')) {
          const vis = card.querySelector('.drop-visual');
          if (vis) {
            const b = document.createElement('span');
            b.className = 'slmv-new-pill';
            b.textContent = 'NEW DROP';
            vis.appendChild(b);
          }
        }
      });
    }

    if (_slmvOutSet) applyExtraStockLocks(_slmvOutSet);
  }

  function pulseBagIcon() {
    const btn = document.querySelector('.bag-trigger');
    if (!btn) return;
    btn.classList.remove('slmv-pop');
    void btn.offsetWidth;
    btn.classList.add('slmv-pop');
    setTimeout(() => btn.classList.remove('slmv-pop'), 600);
  }

  /* ---------- 5. SILENT ADD-TO-CART (NO AUTO CHECKOUT DRAWER) ---------- */
  function hookCartBehavior() {
    if (typeof window.addToBag !== 'function' || typeof window.toggleBag !== 'function') return;
    if (window.addToBag.__slmvWrapped) return;

    const origToggle = window.toggleBag;
    const origAdd = window.addToBag;
    let suppressOpen = false;

    window.toggleBag = function(open) {
      if (suppressOpen && open === true) return;
      return origToggle.apply(this, arguments);
    };

    const wrappedAdd = function(colorId, printId, size) {
      const st = getState();
      const prevQty = (st && Array.isArray(st.bag))
        ? st.bag.reduce((s, i) => s + (i.qty || 1), 0)
        : 0;

      suppressOpen = true;
      let res;
      try {
        res = origAdd.apply(this, arguments);
      } finally {
        suppressOpen = false;
      }

      const nextQty = (st && Array.isArray(st.bag))
        ? st.bag.reduce((s, i) => s + (i.qty || 1), 0)
        : 0;

      if (nextQty > prevQty) {
        pulseBagIcon();
        const colors = getColorways();
        const cObj = Array.isArray(colors) ? colors.find(c => c.id === colorId) : null;
        if (typeof window.showToast === 'function' && cObj) {
          window.showToast(L().added(cObj.name, size));
        }
      }
      return res;
    };
    wrappedAdd.__slmvWrapped = true;
    window.addToBag = wrappedAdd;
  }

  /* ---------- 6. HOOK EXISTING RENDERERS ---------- */
  function hookRenderers() {
    const wrapAfter = (fnName, afterFn) => {
      const orig = window[fnName];
      if (typeof orig !== 'function' || orig.__slmvAfter) return;
      const wrapped = function() {
        const r = orig.apply(this, arguments);
        try { afterFn(); } catch (e) {}
        return r;
      };
      wrapped.__slmvAfter = true;
      window[fnName] = wrapped;
    };

    wrapAfter('renderCollectionRack', upgradeAllAddButtons);
    wrapAfter('renderConfigurator', upgradeAllAddButtons);
    wrapAfter('setLanguage', upgradeAllAddButtons);
    wrapAfter('setCurrency', upgradeAllAddButtons);
  }

  /* ---------- 7. REAL-TIME 480 GSM PIXEL RECOLOR ENGINE (FLAT + MANNEQUIN) ---------- */
  function hexToRgb(hex) {
    const h = String(hex || '#181920').replace('#', '').trim();
    const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h.padEnd(6, '0');
    return [
      parseInt(full.slice(0, 2), 16) || 24,
      parseInt(full.slice(2, 4), 16) || 25,
      parseInt(full.slice(4, 6), 16) || 32
    ];
  }

  function shiftHex(hex, delta) {
    const [r, g, b] = hexToRgb(hex);
    const clamp = v => Math.max(0, Math.min(255, Math.round(v)));
    const toH = v => clamp(v).toString(16).padStart(2, '0');
    return '#' + toH(r + delta) + toH(g + delta) + toH(b + delta);
  }

  function loadImageEl(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  function getImagePixels(img) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth || img.width;
    c.height = img.naturalHeight || img.height;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    return { width: c.width, height: c.height, data: ctx.getImageData(0, 0, c.width, c.height).data };
  }

  let _baseCachePromise = null;
  function getBaseTemplates() {
    if (_baseCachePromise) return _baseCachePromise;
    const imgs = getIMG();
    if (!imgs || !imgs.flat_bone || !imgs.flat_rose) {
      return Promise.resolve(null);
    }
    _baseCachePromise = Promise.all([
      loadImageEl(imgs.flat_bone),
      loadImageEl(imgs.flat_rose),
      loadImageEl(imgs.model_bone),
      loadImageEl(imgs.model_rose),
      loadImageEl(imgs.model_obsidian)
    ]).then(([fb, fr, mb, mr, mo]) => ({
      fb: getImagePixels(fb),
      fr: getImagePixels(fr),
      mb: getImagePixels(mb),
      mr: getImagePixels(mr),
      mo: getImagePixels(mo)
    })).catch(() => null);
    return _baseCachePromise;
  }

  function renderStudioFlat(tpl, fabHex, inkHex) {
    const { width, height, data: fb } = tpl.fb;
    const fr = tpl.fr.data;
    const [tr, tg, tb] = hexToRgb(fabHex);
    const [pr, pg, pb] = hexToRgb(inkHex);
    const tLum = (0.299 * tr + 0.587 * tg + 0.114 * tb) / 255;
    const gamma = 1.08 - 0.18 * tLum;

    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const ctx = c.getContext('2d');
    const outImg = ctx.createImageData(width, height);
    const out = outImg.data;

    for (let i = 0; i < fb.length; i += 4) {
      const a = fb[i + 3];
      if (a === 0) { out[i + 3] = 0; continue; }

      const fbr = fb[i], fbg = fb[i + 1], fbb = fb[i + 2];
      const dgb = Math.max(0, (fbg - fr[i + 1]) + (fbb - fr[i + 2])) * 0.5;
      let p = (dgb - 18) / 115;
      if (p < 0) p = 0; else if (p > 1) p = 1;

      const n = (0.15 * fbr + 0.65 * fbg + 0.20 * fbb) / 169;
      const nClip = n < 0 ? 0 : (n > 1.35 ? 1.35 : n);
      const shade = Math.pow(nClip, gamma);
      const spec = Math.max(0, n - 1.02) * 28 * (1 - tLum * 0.55);

      let r = Math.min(255, tr * shade + spec);
      let g = Math.min(255, tg * shade + spec);
      let b = Math.min(255, tb * shade + spec);

      if (p > 0.001) {
        const pl = (0.299 * fbr + 0.587 * fbg + 0.114 * fbb) / 235;
        let pshade = 0.76 + 0.28 * pl;
        if (pshade < 0.55) pshade = 0.55; else if (pshade > 1.08) pshade = 1.08;
        const ip = 1 - p;
        r = r * ip + Math.min(255, pr * pshade) * p;
        g = g * ip + Math.min(255, pg * pshade) * p;
        b = b * ip + Math.min(255, pb * pshade) * p;
      }

      out[i] = r;
      out[i + 1] = g;
      out[i + 2] = b;
      out[i + 3] = a;
    }

    ctx.putImageData(outImg, 0, 0);
    return c.toDataURL('image/webp', 0.90);
  }

  function renderStudioModel(tpl, fabHex, inkHex) {
    const { width, height, data: mb } = tpl.mb;
    const mr = tpl.mr.data;
    const mo = tpl.mo.data;
    const [tr, tg, tb] = hexToRgb(fabHex);
    const [pr, pg, pb] = hexToRgb(inkHex);
    const tLum = (0.299 * tr + 0.587 * tg + 0.114 * tb) / 255;
    const gamma = 1.06 - 0.16 * tLum;

    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    const ctx = c.getContext('2d');
    const outImg = ctx.createImageData(width, height);
    const out = outImg.data;

    for (let y = 0; y < height; y++) {
      let yGate = 1;
      if (y < 155 || y > 720) yGate = 0;
      else if (y < 165) yGate = (y - 155) / 10;
      else if (y > 710) yGate = (720 - y) / 10;

      const rowOff = y * width * 4;
      for (let x = 0; x < width; x++) {
        const i = rowOff + x * 4;
        const a = mo[i + 3];
        if (a === 0) { out[i + 3] = 0; continue; }

        if (yGate === 0) {
          out[i] = mo[i];
          out[i + 1] = mo[i + 1];
          out[i + 2] = mo[i + 2];
          out[i + 3] = a;
          continue;
        }

        const mbr = mb[i], mbg = mb[i + 1], mbb = mb[i + 2];
        const mor = mo[i], mog = mo[i + 1], mob = mo[i + 2];

        const dr = mbr - mor, dg = mbg - mog, db = mbb - mob;
        const dist = Math.sqrt(dr * dr + dg * dg + db * db);
        let m = ((dist - 16) / 48) * yGate;
        if (m < 0) m = 0; else if (m > 1) m = 1;

        const dgb = Math.max(0, (mbg - mr[i + 1]) + (mbb - mr[i + 2])) * 0.5;
        let p = ((dgb - 18) / 110) * yGate;
        if (p < 0) p = 0; else if (p > 1) p = 1;

        let r = mor, g = mog, b = mob;
        if (m > 0.001) {
          const n = (0.15 * mbr + 0.65 * mbg + 0.20 * mbb) / 141;
          const nClip = n < 0 ? 0 : (n > 1.38 ? 1.38 : n);
          const shade = Math.pow(nClip, gamma);
          const spec = Math.max(0, n - 1.04) * 24 * (1 - tLum * 0.55);
          const frC = Math.min(255, tr * shade + spec);
          const fgC = Math.min(255, tg * shade + spec);
          const fbC = Math.min(255, tb * shade + spec);
          const im = 1 - m;
          r = mor * im + frC * m;
          g = mog * im + fgC * m;
          b = mob * im + fbC * m;
        }

        if (p > 0.001) {
          const pl = (0.299 * mbr + 0.587 * mbg + 0.114 * mbb) / 220;
          let pshade = 0.75 + 0.28 * pl;
          if (pshade < 0.55) pshade = 0.55; else if (pshade > 1.08) pshade = 1.08;
          const ip = 1 - p;
          r = r * ip + Math.min(255, pr * pshade) * p;
          g = g * ip + Math.min(255, pg * pshade) * p;
          b = b * ip + Math.min(255, pb * pshade) * p;
        }

        out[i] = r;
        out[i + 1] = g;
        out[i + 2] = b;
        out[i + 3] = a;
      }
    }

    ctx.putImageData(outImg, 0, 0);
    return c.toDataURL('image/webp', 0.88);
  }

  /* ---------- 8. LIVE CUSTOM PRODUCTS SYNC FROM GOOGLE SHEETS ---------- */
  async function syncCustomProducts(force) {
    const now = Date.now();
    if (!force && now - _lastSyncAt < 12000) return;
    _lastSyncAt = now;

    const api = getApiUrl();
    const colors = getColorways();
    const drops = getDropItems();
    const imgs = getIMG();
    const st = getState();
    if (!api || !Array.isArray(colors) || !Array.isArray(drops) || !imgs) return;

    try {
      const resp = await fetch(api, {
        method: 'POST',
        body: JSON.stringify({ action: 'products' })
      });
      const data = await resp.json();
      if (!data || !data.ok || !Array.isArray(data.products) || !data.products.length) return;

      /* Load real 480 GSM templates whenever any product needs flat OR auto-mannequin synthesis */
      const needsStudioTpl = data.products.some(p => p.mode !== 'upload' || !p.flatImg || !p.modelImg);
      const tpl = needsStudioTpl ? await getBaseTemplates() : null;

      let addedAny = false;
      for (const p of data.products) {
        if (!p.id || !p.name) continue;
        if (colors.some(c => c.id === p.id)) continue;

        const fabHex = p.hex || '#181920';
        const inkHex = p.ink || '#FFFFFF';

        let flatSrc = '';
        let modelSrc = '';

        if (p.mode === 'upload' && p.flatImg) {
          flatSrc = p.flatImg;
          /* If admin uploaded a model photo, use it; otherwise auto-generate the real 480 GSM mannequin wearing it! */
          modelSrc = p.modelImg
            ? p.modelImg
            : (tpl ? renderStudioModel(tpl, fabHex, inkHex) : p.flatImg);
        } else if (tpl) {
          flatSrc = renderStudioFlat(tpl, fabHex, inkHex);
          modelSrc = renderStudioModel(tpl, fabHex, inkHex);
        } else {
          flatSrc = imgs.flat_obsidian;
          modelSrc = imgs.model_obsidian;
        }

        imgs['flat_' + p.id] = flatSrc;
        imgs['model_' + p.id] = modelSrc;

        colors.push({
          id: p.id,
          name: p.name,
          hex: fabHex,
          hi: shiftHex(fabHex, 34),
          lo: shiftHex(fabHex, -28),
          ink: inkHex,
          isNew: true
        });

        drops.push({
          id: p.id,
          title: `SLMV EDITION — ${p.name}`,
          printId: 'full',
          defaultSide: 'front',
          isNew: true
        });

        if (st) {
          if (st.cardSide) st.cardSide[p.id] = 'flat';
          if (st.cardSize) st.cardSize[p.id] = 'L';
        }
        addedAny = true;
      }

      if (addedAny) {
        const metaEl = document.querySelector('[data-i18n="drop_meta"]');
        if (metaEl) metaEl.textContent = L().colorsMeta(colors.length);

        if (typeof window.renderConfigurator === 'function') window.renderConfigurator();
        if (typeof window.renderCollectionRack === 'function') window.renderCollectionRack();
        upgradeAllAddButtons();

        try {
          const stResp = await fetch(api, { method: 'POST', body: JSON.stringify({ action: 'stock' }) });
          const stData = await stResp.json();
          if (stData && stData.ok && Array.isArray(stData.out)) {
            _slmvOutSet = new Set(stData.out);
            applyExtraStockLocks(_slmvOutSet);
          }
        } catch (e) {}
      }
    } catch (err) {
      // Fail silently — original 4 colorways stay live untouched
    }
  }

  function applyExtraStockLocks(outSet) {
    const colors = getColorways();
    const drops = getDropItems();
    const st = getState();
    if (!outSet || !outSet.size || !Array.isArray(colors)) return;

    const cObj = st ? colors.find(c => c.id === st.colorId) : null;
    if (cObj) {
      document.querySelectorAll('#size-grid .opt-btn').forEach(btn => {
        const sz = btn.textContent.trim();
        const isOut = outSet.has(`${cObj.name}|${sz}`);
        btn.style.opacity = isOut ? '0.35' : '';
        btn.style.textDecoration = isOut ? 'line-through' : '';
        btn.disabled = isOut;
      });
    }

    if (Array.isArray(drops)) {
      document.querySelectorAll('#collection-grid .drop-card').forEach((card, idx) => {
        const item = drops[idx];
        if (!item) return;
        const col = colors.find(c => c.id === item.id);
        if (!col) return;
        card.querySelectorAll('.grid-4 .opt-btn').forEach(btn => {
          const sz = btn.textContent.trim();
          const isOut = outSet.has(`${col.name}|${sz}`);
          btn.style.opacity = isOut ? '0.35' : '';
          btn.style.textDecoration = isOut ? 'line-through' : '';
          btn.disabled = isOut;
        });
      });
    }
  }

  /* ---------- 9. BOOTSTRAP ---------- */
  function init() {
    hookCartBehavior();
    hookRenderers();
    upgradeAllAddButtons();
    syncCustomProducts(true);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') syncCustomProducts(false);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
