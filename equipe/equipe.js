/* Casa Azul — écran Salle & cuisine : commandes des tables en direct, bon de commande, ruptures, QR des tables. */
(() => {
  const CFG = window.CASA_CONFIG || {};
  const D = window.CASA;
  const SLUG = CFG.restaurantSlug || 'casa-azul';
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const euro = (n) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n);
  const hhmm = (d) => new Date(d).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
  const ago = (d) => { const m = Math.max(0, Math.round((Date.now() - new Date(d)) / 60000)); return m < 1 ? 'à l’instant' : `il y a ${m} min`; };
  const pref = {
    get(k, d) { try { const v = localStorage.getItem('casa-staff:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('casa-staff:' + k, JSON.stringify(v)); } catch { /* ignoré */ } },
  };

  if (!window.supabase || !CFG.supabaseUrl) { $('#root').innerHTML = '<p class="card">Serveur non configuré : renseignez config.js.</p>'; return; }
  const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
    auth: { storageKey: 'casa-azul-staff' },
    ...(window.CASA_DEMO ? { global: { fetch: window.CASA_DEMO.fetch } } : {}), // démo en ligne : base dans le navigateur
  });

  const S = {
    rest: null, perms: [], tab: 'orders', orders: [], seen: new Set(), first: true, unavailable: [], tables: [],
    sound: pref.get('sound', true), autoPrint: pref.get('autoPrint', false), timer: null,
  };
  const can = (p) => S.perms.includes(p);

  let toastTimer;
  function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2200); }
  const ERR = { FORBIDDEN: 'Action non autorisée pour ce compte.', NOT_AUTHENTICATED: 'Session expirée : reconnectez-vous.', 'Invalid login credentials': 'E-mail ou mot de passe incorrect.' };
  const errMsg = (e) => { const m = String(e?.message || e); return Object.entries(ERR).find(([k]) => m.includes(k))?.[1] || 'Erreur : ' + m; };
  async function rpc(fn, args) { const { data, error } = await sb.rpc(fn, args); if (error) throw error; return data; }

  /* ---------- Son de nouvelle commande ---------- */
  let audio;
  function beep() {
    if (!S.sound) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.22, 0.44].forEach((t, i) => {
        const o = audio.createOscillator(), g = audio.createGain();
        o.frequency.value = [880, 1175, 1568][i]; o.type = 'sine';
        g.gain.setValueAtTime(0.0001, audio.currentTime + t);
        g.gain.exponentialRampToValueAtTime(0.35, audio.currentTime + t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + t + 0.2);
        o.connect(g).connect(audio.destination); o.start(audio.currentTime + t); o.stop(audio.currentTime + t + 0.22);
      });
    } catch { /* audio indisponible */ }
  }

  /* ---------- Connexion ---------- */
  function viewLogin(msg = '') {
    $('#top-controls').innerHTML = '';
    $('#root').innerHTML = `
      <form class="card login" id="login">
        <h2 class="h-hand">Connexion équipe</h2>
        ${msg ? `<p class="allerg" style="background:var(--brand-soft);color:var(--ink);border-color:var(--brand)">${esc(msg)}</p>` : ''}
        <label class="field"><span>E-mail</span><input class="input" name="email" type="email" autocomplete="username" required></label>
        <label class="field"><span>Mot de passe</span><input class="input" name="password" type="password" autocomplete="current-password" required></label>
        <button class="btn primary block">Se connecter</button>
        <p class="small muted">Compte employé Casa Azul (le même que pour l’espace fidélité).</p>
      </form>`;
    $('#login').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const { error } = await sb.auth.signInWithPassword({ email: fd.get('email'), password: fd.get('password') });
      if (error) return viewLogin(errMsg(error));
      boot();
    });
  }

  async function boot() {
    const { data } = await sb.auth.getSession();
    if (!data.session && CFG.demoStaff) {
      // Démo en ligne : connexion automatique au compte équipe fictif
      $('#root').innerHTML = '<p class="muted">Préparation de la démo (base de données dans votre navigateur)…</p>';
      const { error } = await sb.auth.signInWithPassword(CFG.demoStaff);
      if (error) return viewLogin(errMsg(error));
      return boot();
    }
    if (!data.session) return viewLogin();
    try {
      const list = await rpc('my_staff_restaurants', {});
      const r = (list || []).find((x) => x.slug === SLUG);
      if (!r) { await sb.auth.signOut(); return viewLogin('Ce compte ne fait pas partie de l’équipe Casa Azul.'); }
      S.rest = r.restaurant_id; S.perms = r.permissions || [];
      renderTop(); render(); refresh(); clearInterval(S.timer); S.timer = setInterval(refresh, 4000);
      try { await navigator.wakeLock?.request('screen'); } catch { /* écran qui reste allumé : facultatif */ }
    } catch (e) { viewLogin(errMsg(e)); }
  }

  function renderTop() {
    $('#top-controls').innerHTML = `
      <label class="tog"><input type="checkbox" id="snd" ${S.sound ? 'checked' : ''}> 🔔 Son</label>
      <label class="tog"><input type="checkbox" id="aprint" ${S.autoPrint ? 'checked' : ''}> 🖨 Impression auto</label>
      <button class="ghost" id="logout">Déconnexion</button>`;
  }

  /* ---------- Données ---------- */
  async function refresh() {
    if (S.tab !== 'orders') return;
    try {
      const list = await rpc('staff_table_orders', { p_restaurant: S.rest, p_hours: 8 });
      const fresh = list.filter((o) => !S.seen.has(o.id));
      list.forEach((o) => S.seen.add(o.id));
      S.orders = list;
      if (!S.first && fresh.length) {
        beep(); toast(`Nouvelle commande — table ${fresh.map((o) => o.table).join(', ')}`);
        if (S.autoPrint) for (const o of fresh) if (o.status === 'new' && !o.printed_at) await printOrder(o);
      }
      S.first = false;
      renderOrders(fresh.map((o) => o.id));
    } catch (e) {
      if (String(e?.message).includes('JWT') || String(e?.message).includes('NOT_AUTHENTICATED')) { clearInterval(S.timer); viewLogin('Session expirée : reconnectez-vous.'); }
    }
  }

  /* ---------- Vues ---------- */
  function render() {
    const tabs = [['orders', 'Commandes'], ['stock', 'Ruptures'], ...(can('manage_settings') ? [['tables', 'Tables & QR codes']] : [])];
    $('#root').innerHTML = `
      <div class="tabs">${tabs.map(([k, l]) => `<button class="chip ${S.tab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>
      <div id="pane"></div>`;
    if (S.tab === 'orders') renderOrders();
    if (S.tab === 'stock') loadStock();
    if (S.tab === 'tables') loadTables();
  }

  const catPrefix = (c) => (c === 'tacos' ? 'Tacos ' : c === 'quesadillas' ? 'Quesadilla ' : '');
  function orderCard(o, flash) {
    const next = o.status === 'new' ? ['preparing', 'En préparation →'] : o.status === 'preparing' ? ['served', 'Servie ✓'] : null;
    return `
      <article class="ord ${o.status === 'new' ? 'new' : ''} ${flash ? 'flash' : ''}">
        <div class="ord-head">
          <span class="ord-table">Table ${o.table}</span>
          <span class="ord-meta"><b>${hhmm(o.created_at)}</b><br>${ago(o.created_at)} · ${esc(o.code)}</span>
        </div>
        <ul>${o.items.map((it) => `<li><b>${it.qty} × ${esc(catPrefix(it.category) + it.name)}</b>
          ${(it.options || []).map((x) => `<small>• ${esc(x)}</small>`).join('')}
          ${it.note ? `<small class="note">✎ ${esc(it.note)}</small>` : ''}</li>`).join('')}</ul>
        ${o.allergies ? `<div class="allerg">⚠ Allergies : ${esc(o.allergies)}</div>` : ''}
        <div class="small muted" style="margin-bottom:8px">${euro(o.total)}${o.price_tbc ? ' + prix à confirmer' : ''}${o.lang === 'en' ? ' · client anglophone' : ''}</div>
        <div class="ord-actions">
          <button class="btn" data-print="${o.id}">🖨 Bon cuisine</button>
          ${next ? `<button class="btn primary" data-status="${next[0]}" data-id="${o.id}">${next[1]}</button>` : ''}
          ${o.status === 'served' ? `<button class="btn" data-status="preparing" data-id="${o.id}">↩ Rouvrir</button>` : ''}
          ${['new', 'preparing'].includes(o.status) ? `<button class="link" data-status="cancelled" data-id="${o.id}">Annuler</button>` : ''}
        </div>
        ${o.printed_at ? `<div class="printed">Bon imprimé à ${hhmm(o.printed_at)}</div>` : ''}
      </article>`;
  }
  function renderOrders(flashIds = []) {
    const pane = $('#pane'); if (!pane || S.tab !== 'orders') return;
    const by = (st) => S.orders.filter((o) => o.status === st);
    const served = S.orders.filter((o) => ['served', 'cancelled'].includes(o.status)).reverse().slice(0, 12);
    const col = (title, list, empty) => `<section class="col"><h2>${title}<span class="n">${list.length}</span></h2>
      ${list.length ? list.map((o) => orderCard(o, flashIds.includes(o.id))).join('') : `<div class="empty-col">${empty}</div>`}</section>`;
    pane.innerHTML = `<div class="board">
      ${col('Nouvelles', by('new'), 'Aucune nouvelle commande')}
      ${col('En préparation', by('preparing'), 'Rien en préparation')}
      ${col('Servies / annulées', served, 'Les commandes servies apparaissent ici')}
    </div>`;
  }

  async function loadStock() {
    try { S.unavailable = await rpc('menu_unavailable', { p_slug: SLUG }) || []; } catch (e) { toast(errMsg(e)); }
    const pane = $('#pane'); if (!pane) return;
    pane.innerHTML = `<p class="muted">Un plat « épuisé » est grisé sur la carte des clients et ne peut plus être commandé.</p>
      ${D.categories.map((c) => `<h2 class="h-hand" style="font-size:22px;margin-top:20px">${c.fr}</h2>
        <div class="items-grid">${D.items.filter((i) => i.cat === c.id).map((i) => {
          const off = S.unavailable.includes(i.id);
          return `<div class="item-row ${off ? 'off' : ''}"><span><b>${esc(i.fr.name)}</b>${off ? '<br><span class="small">Épuisé</span>' : ''}</span>
            <button class="btn ${off ? 'primary' : ''}" data-avail="${i.id}" data-on="${off}">${off ? 'Remettre en vente' : 'Épuisé'}</button></div>`;
        }).join('')}</div>`).join('')}`;
  }

  const tableUrl = (t) => {
    // Adresse de l'app client (dossier parent de /equipe/), sauf si publicUrl est renseignée
    const base = CFG.publicUrl || new URL('../', location.href).href;
    return `${base}${base.includes('?') ? '&' : '?'}t=${t.number}&k=${encodeURIComponent(t.key)}#carte`;
  };
  async function qrCard(t) {
    const svg = await QRCode.toString(tableUrl(t), { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#121110', light: '#ffffff' } });
    return `<div class="qr-card"><span class="logo"><img src="../assets/logo-blanc.png" alt="Casa Azul"></span>
      <div class="tn">Table ${t.number}</div>${svg}<p>Scannez pour commander</p><span class="small">Scan to order</span></div>`;
  }
  async function loadTables() {
    try { S.tables = await rpc('admin_list_tables', { p_restaurant: S.rest }); } catch (e) { toast(errMsg(e)); }
    const active = S.tables.filter((t) => t.active);
    const pane = $('#pane'); if (!pane) return;
    pane.innerHTML = `
      <form class="card row" id="tcount" style="align-items:flex-end;margin-bottom:16px">
        <label class="field" style="margin:0;flex:1 1 200px"><span>Nombre de tables dans la salle</span>
          <input class="input" name="n" type="number" min="0" max="200" value="${active.length}" required></label>
        <button class="btn primary">Enregistrer</button>
        <button class="btn" type="button" id="print-qr" ${active.length ? '' : 'disabled'}>🖨 Imprimer les QR codes</button>
      </form>
      <p class="small muted">Chaque QR code contient une clé secrète propre à la table. « Nouveau QR » invalide l’ancien (à faire si un QR a été photographié et détourné), puis réimprimez celui de la table.</p>
      <div class="qr-grid">${(await Promise.all(active.map(async (t) => `<div>${await qrCard(t)}
        <div style="text-align:center"><button class="link" data-rotate="${t.number}">Nouveau QR</button> ·
        <a class="link" href="${esc(tableUrl(t))}" target="_blank" rel="noopener">tester</a></div></div>`))).join('')}</div>`;
  }

  /* ---------- Impression ---------- */
  function setPage(css) { let st = $('#page-style'); if (!st) { st = document.createElement('style'); st.id = 'page-style'; document.head.append(st); } st.textContent = `@media print { @page { ${css} } }`; }
  async function printOrder(o) {
    const area = $('#print-area');
    area.className = 'bon';
    area.innerHTML = `
      <div class="c"><b>CASA AZUL</b> · bon cuisine</div>
      <h1>TABLE ${o.table}</h1>
      <div class="c">${hhmm(o.created_at)} · ${esc(o.code)}</div><hr>
      ${o.items.map((it) => `<div class="l"><span>${it.qty} ×</span><span>${esc(catPrefix(it.category) + it.name)}</span></div>
        ${(it.options || []).map((x) => `<div class="o">- ${esc(x)}</div>`).join('')}
        ${it.note ? `<div class="o"><b>! ${esc(it.note)}</b></div>` : ''}`).join('')}
      ${o.allergies ? `<div class="al">ALLERGIES : ${esc(o.allergies)}</div>` : ''}
      <hr><div class="c small">${o.items.reduce((n, it) => n + it.qty, 0)} article(s)</div>`;
    setPage('size: 80mm auto; margin: 3mm;');
    window.print();
    try { await rpc('staff_mark_order_printed', { p_order: o.id }); o.printed_at = o.printed_at || new Date().toISOString(); renderOrders(); } catch { /* non bloquant */ }
  }
  async function printQr() {
    const area = $('#print-area');
    area.className = 'qr-sheet';
    area.innerHTML = (await Promise.all(S.tables.filter((t) => t.active).map(qrCard))).join('');
    setPage('size: A4; margin: 10mm;');
    window.print();
  }

  /* ---------- Événements ---------- */
  document.addEventListener('change', (e) => {
    if (e.target.id === 'snd') { S.sound = e.target.checked; pref.set('sound', S.sound); if (S.sound) beep(); }
    if (e.target.id === 'aprint') { S.autoPrint = e.target.checked; pref.set('autoPrint', S.autoPrint); }
  });
  document.addEventListener('submit', async (e) => {
    if (e.target.id !== 'tcount') return;
    e.preventDefault();
    const n = parseInt(new FormData(e.target).get('n'), 10);
    try { S.tables = await rpc('admin_set_table_count', { p_restaurant: S.rest, p_count: n }); toast(`${n} table(s) enregistrée(s)`); loadTables(); } catch (err) { toast(errMsg(err)); }
  });
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (b.id === 'logout') { clearInterval(S.timer); await sb.auth.signOut(); S.seen.clear(); S.first = true; return viewLogin(); }
    if (b.id === 'print-qr') return printQr();
    if (d.tab) { S.tab = d.tab; render(); if (d.tab === 'orders') refresh(); return; }
    if (d.print) { const o = S.orders.find((x) => x.id === d.print); if (o) printOrder(o); return; }
    if (d.status) {
      if (d.status === 'cancelled' && !confirm('Annuler cette commande ? Le client verra « annulée ».')) return;
      try {
        const o = await rpc('staff_set_order_status', { p_order: d.id, p_status: d.status });
        S.orders = S.orders.map((x) => (x.id === o.id ? o : x)); renderOrders();
        if (d.status === 'preparing' && S.autoPrint && !o.printed_at) printOrder(o);
      } catch (err) { toast(errMsg(err)); }
      return;
    }
    if (d.avail) {
      try { await rpc('staff_set_item_available', { p_restaurant: S.rest, p_item: d.avail, p_available: d.on === 'true' }); loadStock(); } catch (err) { toast(errMsg(err)); }
      return;
    }
    if (d.rotate) {
      if (!confirm(`Créer un nouveau QR pour la table ${d.rotate} ? L’ancien QR imprimé ne fonctionnera plus.`)) return;
      try { S.tables = await rpc('admin_rotate_table_key', { p_restaurant: S.rest, p_number: Number(d.rotate) }); loadTables(); toast('Nouveau QR créé : pensez à le réimprimer.'); } catch (err) { toast(errMsg(err)); }
    }
  });
  setInterval(() => { if (S.tab === 'orders') renderOrders(); }, 30000); // met à jour « il y a X min »

  /* ---------- PWA : installation sur la tablette + fonctionnement hors ligne ---------- */
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); installEvt = e;
    if (!$('#install-btn')) {
      const b = document.createElement('button');
      b.id = 'install-btn'; b.className = 'ghost'; b.textContent = '📲 Installer sur cet appareil';
      b.addEventListener('click', async () => { installEvt?.prompt(); await installEvt?.userChoice.catch(() => {}); installEvt = null; b.remove(); });
      $('.staff-top').insertBefore(b, $('#top-controls'));
    }
  });
  window.addEventListener('appinstalled', () => { $('#install-btn')?.remove(); toast('App « Casa Équipe » installée'); });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});

  boot();
})();
