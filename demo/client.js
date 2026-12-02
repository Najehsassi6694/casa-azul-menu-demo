// DÉMO EN LIGNE — relie la page à la base de démo (demo/worker.js) au lieu d'un serveur Supabase.
// Expose window.CASA_DEMO.fetch, utilisé par supabase-js (option global.fetch) dans app.js et equipe.js.
(() => {
  const base = document.currentScript.src.replace(/client\.js(\?.*)?$/, '');
  const pending = new Map();
  let seq = 0;
  let port;
  try {
    const w = new SharedWorker(base + 'worker.js?v=mx67v43k', { type: 'module', name: 'casa-azul-demo-mx67v43k' });
    port = w.port; port.start();
  } catch {
    port = new Worker(base + 'worker.js?v=mx67v43k', { type: 'module', name: 'memory' }); // une base par onglet
  }
  port.onmessage = (e) => {
    const m = e.data || {};
    if (m.type === 'reset-done') { try { localStorage.clear(); } catch { /* ignoré */ } location.reload(); return; }
    const p = pending.get(m.id); if (!p) return;
    pending.delete(m.id);
    if (m.error) p.reject(new TypeError(m.error)); else p.resolve(m.res);
  };
  const call = (msg) => new Promise((resolve, reject) => { const id = ++seq; pending.set(id, { resolve, reject }); port.postMessage({ ...msg, id }); });
  window.CASA_DEMO = {
    async fetch(input, init) {
      const req = new Request(input, init);
      const body = req.method === 'GET' || req.method === 'HEAD' ? '' : await req.text();
      const r = await call({ type: 'fetch', req: { method: req.method, url: req.url, headers: Object.fromEntries(req.headers), body } });
      return new Response(r.status === 204 || !r.body ? null : r.body, { status: r.status, headers: r.headers });
    },
    ready: () => call({ type: 'ping' }),
    reset: () => call({ type: 'reset' }),
  };
})();
