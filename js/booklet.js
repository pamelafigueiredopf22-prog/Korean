/* Exam booklets: a PDF the user attaches from their own device.
 * Stored only in this browser (IndexedDB) and shown with the bundled pdf.js (vendor/pdfjs). Nothing is uploaded. */
(function () {
  'use strict';
  const DB = 'korean-booklets', STORE = 'files', LIB = 'vendor/pdfjs/';

  // --- storage -------------------------------------------------------------
  let dbp = null;
  function db() {
    if (!dbp) dbp = new Promise((res, rej) => {
      if (!window.indexedDB) return rej(new Error('no-idb'));
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  function tx(mode, fn) {
    return db().then(d => new Promise((res, rej) => {
      const t = d.transaction(STORE, mode), st = t.objectStore(STORE);
      const r = fn(st);
      t.oncomplete = () => res(r && r.result);
      t.onerror = t.onabort = () => rej(t.error);
    }));
  }
  const get = id => tx('readonly', st => st.get(id)).catch(() => null);
  const ids = () => tx('readonly', st => st.getAllKeys()).then(k => k || []).catch(() => []);
  const remove = id => tx('readwrite', st => st.delete(id));
  async function save(id, file) {
    const data = await file.arrayBuffer();
    const head = new Uint8Array(data.slice(0, 5));
    if (String.fromCharCode(...head) !== '%PDF-') throw new Error('not-pdf');
    await tx('readwrite', st => st.put({ name: file.name, size: file.size, added: Date.now(), data }, id));
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* optional */ }
  }

  // --- pdf.js loader ------------------------------------------------------------
  let libp = null;
  function lib() {
    if (!libp) libp = new Promise((res, rej) => {
      if (window.pdfjsLib) return res(window.pdfjsLib);
      const s = document.createElement('script');
      s.src = LIB + 'pdf.min.js';
      s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = LIB + 'pdf.worker.min.js'; res(window.pdfjsLib); };
      s.onerror = () => { libp = null; rej(new Error('pdfjs-load')); };
      document.head.appendChild(s);
    });
    return libp;
  }

  // --- viewer panel -----------------------------------------------------------
  let panel = null, current = null; // { id, doc, zoom, observer, url }
  const posKey = id => 'booklet-pos-' + id;
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } } };

  function close() {
    if (!panel) return;
    if (current) {
      store.set(posKey(current.id), String(panel.querySelector('.bk-pages').scrollTop));
      if (current.observer) current.observer.disconnect();
      if (current.doc) current.doc.destroy();
      if (current.url) URL.revokeObjectURL(current.url);
    }
    panel.remove(); panel = null; current = null;
    document.body.classList.remove('booklet-open');
  }

  async function open(id, title) {
    close();
    const rec = await get(id);
    if (!rec) return false;
    panel = document.createElement('aside');
    panel.className = 'booklet';
    panel.setAttribute('aria-label', 'Exam booklet');
    panel.innerHTML = `<div class="bk-bar"><b class="bk-title"></b>
        <button class="bk-btn" data-z="-1" aria-label="Zoom out">−</button><button class="bk-btn" data-z="1" aria-label="Zoom in">+</button>
        <button class="bk-btn bk-close" aria-label="Close booklet">✕</button></div>
      <div class="bk-pages"><p class="bk-msg">Opening the booklet…</p></div>`;
    panel.querySelector('.bk-title').textContent = title || rec.name;
    document.body.appendChild(panel);
    document.body.classList.add('booklet-open');
    current = { id, zoom: 1 };
    const me = current;
    panel.querySelector('.bk-close').onclick = close;
    panel.querySelectorAll('[data-z]').forEach(b => b.onclick = () => zoom(+b.dataset.z));
    const pages = panel.querySelector('.bk-pages');
    try {
      const pdfjs = await lib();
      const doc = await pdfjs.getDocument({ data: new Uint8Array(rec.data.slice(0)), cMapUrl: LIB + 'cmaps/', cMapPacked: true, standardFontDataUrl: LIB + 'standard_fonts/' }).promise;
      if (current !== me) { doc.destroy(); return true; }
      me.doc = doc;
      await layout();
      const pos = +store.get(posKey(id));
      if (pos) pages.scrollTop = pos;
    } catch (err) {
      // fallback: the browser's own PDF viewer
      if (current !== me) return true;
      me.url = URL.createObjectURL(new Blob([rec.data], { type: 'application/pdf' }));
      pages.innerHTML = `<p class="bk-msg">The built-in viewer couldn’t open this file. <a href="${me.url}" target="_blank" rel="noopener">Open the booklet in a new tab</a></p>
        <iframe class="bk-frame" title="Exam booklet" src="${me.url}"></iframe>`;
    }
    return true;
  }

  async function layout() {
    const me = current, doc = me.doc, pages = panel.querySelector('.bk-pages');
    if (me.observer) me.observer.disconnect();
    const first = await doc.getPage(1);
    const vp1 = first.getViewport({ scale: 1 });
    const width = Math.max(200, (pages.clientWidth - 16) * me.zoom);
    pages.innerHTML = '';
    const holders = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const h = document.createElement('div');
      h.className = 'bk-page'; h.dataset.n = n;
      h.style.width = width + 'px'; h.style.height = Math.round(width * vp1.height / vp1.width) + 'px';
      pages.appendChild(h); holders.push(h);
    }
    me.observer = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting && !e.target.dataset.done) { e.target.dataset.done = '1'; draw(me, e.target, width); }
    }), { root: pages, rootMargin: '800px 0px' });
    holders.forEach(h => me.observer.observe(h));
  }

  async function draw(me, holder, width) {
    try {
      const page = await me.doc.getPage(+holder.dataset.n);
      const vp0 = page.getViewport({ scale: 1 });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vp = page.getViewport({ scale: width / vp0.width * dpr });
      const c = document.createElement('canvas');
      c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
      c.style.width = width + 'px'; c.style.height = (vp.height / dpr) + 'px';
      holder.style.height = 'auto';
      await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
      if (current === me) holder.appendChild(c);
    } catch (e) { holder.textContent = 'Page ' + holder.dataset.n + ' couldn’t be shown.'; }
  }

  async function zoom(dir) {
    if (!current || !current.doc) return;
    const pages = panel.querySelector('.bk-pages');
    const ratio = pages.scrollTop / Math.max(1, pages.scrollHeight);
    current.zoom = Math.min(2.5, Math.max(0.6, +(current.zoom + dir * 0.25).toFixed(2)));
    await layout();
    pages.scrollTop = ratio * pages.scrollHeight;
  }

  /** Ask the user for a PDF and store it for this exam. Resolves true when saved. */
  function pick(id) {
    return new Promise(res => {
      const inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'application/pdf,.pdf';
      inp.onchange = async () => {
        const f = inp.files && inp.files[0];
        if (!f) return res(false);
        try { await save(id, f); res(true); }
        catch (e) { alert(e.message === 'not-pdf' ? 'That file isn’t a PDF. Choose the question booklet (PDF).' : 'The booklet couldn’t be saved on this device (storage may be full or blocked in private browsing).'); res(false); }
      };
      inp.click();
    });
  }

  window.Booklet = { save, get, ids, remove, open, close, pick, isOpen: () => !!panel, openId: () => current && current.id };
})();
