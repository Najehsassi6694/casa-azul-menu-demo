/* Casa Azul — application carte & sélection de plats (vanilla JS, sans build). */
(() => {
  const D = window.CASA;
  // Capacitor injecte window.Capacitor dans l'app mobile ; les plugins natifs sont exposés via Capacitor.Plugins
  const NATIVE = !!window.Capacitor?.isNativePlatform?.();
  const Plugins = (NATIVE && window.Capacitor.Plugins) || {};
  const haptic = () => { Plugins.Haptics?.impact?.({ style: 'LIGHT' }).catch(() => {}); };
  // Serveur de commandes (Supabase) — facultatif : sans lui, l'app reste une carte + ticket à montrer
  const CFG = window.CASA_CONFIG || {};
  const sb = window.supabase && CFG.supabaseUrl
    ? window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      ...(window.CASA_DEMO ? { global: { fetch: window.CASA_DEMO.fetch } } : {}), // démo en ligne : base dans le navigateur
    })
    : null;
  const SLUG = CFG.restaurantSlug || 'casa-azul';
  const TABLE_TTL = 6 * 3600e3; // un scan de QR reste valable 6 h sur le téléphone
  const R = D.restaurant;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Textes ---------- */
  const T = {
    fr: {
      tab_home: 'Accueil', tab_menu: 'La carte', tab_order: 'Ma commande', tab_info: 'Infos',
      open_now: 'Ouvert', closes: 'jusqu’à', closed: 'Fermé', opens: 'ouvre', today: 'aujourd’hui', tomorrow: 'demain',
      hero_tag: 'Street food mexicaine', hero_sub: 'Fait maison, produits locaux · Fontainebleau',
      see_menu: 'Voir la carte', book: 'Réserver',
      promo_title: 'Menu Expérience', promo_desc: 'Deux paires de tacos ou une quesadilla + une salade au choix.', compose: 'Composer mon menu',
      install_title: 'Installez l’app Casa Azul', install_text: 'Sur votre écran d’accueil, en plein écran, et la carte reste consultable même sans réseau.',
      install_btn: 'Installer l’app', installed: 'App installée sur votre écran d’accueil',
      ios_title: 'Ajouter à l’écran d’accueil', ios_1: 'Touchez le bouton Partager', ios_2: 'Choisissez « Sur l’écran d’accueil »', ios_3: 'Touchez « Ajouter » : l’icône Casa Azul apparaît avec vos apps.',
      ios_safari: 'Sur iPhone, ouvrez cette page dans Safari pour l’installer.', close: 'Fermer',
      about_title: 'La Casa', about: 'Une cuisine de rue mexicaine travaillée avec les techniques françaises : tout est préparé à la minute, avec des produits locaux. Le nom rend hommage à la « maison bleue » de Frida Kahlo.',
      f1: 'Tacos & quesadillas', f1d: 'Tortillas de maïs sans gluten, servies en paire.',
      f2: 'Produits locaux', f2d: 'Viande de la boucherie Viand’Art, légumes de Normandie Primeurs livrés chaque matin.',
      f3: 'Plusieurs salles', f3d: 'Bistrot sur rue avec bar, cave voûtée en pierre et terrasse.',
      veg_only: 'Végétarien', spicy: 'Relevé', veg: 'Végé', per_pair: 'la paire', market_price: 'Prix du moment',
      add: 'Ajouter', added: 'Ajouté à votre commande', no_result: 'Aucun plat ne correspond à ce filtre.',
      allergens: 'La liste des allergènes est disponible sur demande auprès de notre équipe. Notre carte évolue avec les saisons : la disponibilité de certains plats peut varier.',
      // feuilles d’options
      cheesy: 'Option Cheesy crust', choose: 'Choisir', add_to_order: 'Ajouter à ma commande', cancel: 'Annuler',
      menu_choice: 'Votre formule', menu_tacos: 'Deux paires de tacos', menu_quesa: 'Une quesadilla',
      taco_1: 'Première paire de tacos', taco_2: 'Deuxième paire de tacos', quesa_choice: 'Votre quesadilla', salad_choice: 'Votre salade',
      menu_note: 'Les suppléments éventuels sont confirmés par notre équipe.',
      // commande
      order_title: 'Ma commande', empty_cart: 'Votre commande est vide.', empty_hint: 'Parcourez la carte et ajoutez vos plats préférés.',
      remove: 'Retirer', note: 'Précision (cuisson, sans oignon…)', total: 'Total estimé', price_tbc: '+ prix à confirmer',
      where: 'Comment souhaitez-vous manger ?', on_site: 'Sur place', takeaway: 'À emporter',
      table: 'Numéro de table', name: 'Votre prénom', time: 'Heure de retrait souhaitée', allergies: 'Allergies ou régime particulier',
      validate: 'Valider ma sélection', clear: 'Vider la commande',
      ticket_title: 'Votre sélection', show_staff: 'Présentez cet écran à notre équipe : elle valide votre commande avec vous.',
      takeaway_call: 'Pour une commande à emporter, appelez-nous pour la confirmer :', call: 'Appeler',
      share: 'Partager', copied: 'Commande copiée', new_order: 'Nouvelle commande', edit: 'Modifier',
      order_code: 'Commande', items_word: 'plat(s)',
      // infos
      hours: 'Horaires', contact: 'Nous trouver', address: 'Adresse', phone: 'Téléphone', email: 'E-mail', directions: 'Itinéraire',
      follow: 'Suivez-nous', website: 'Site officiel', closed_day: 'Fermé',
      days: ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'],
      disclaimer: 'Informations issues de la carte et du site officiel de Casa Azul. En cas de doute (jours fériés, vacances), appelez le restaurant.',
      // commande à table
      table_ok: 'Table {n} — vous pouvez commander depuis votre téléphone', table_bad: 'Ce QR code n’est plus valide : demandez à notre équipe.',
      your_table: 'Votre table', send_kitchen: 'Envoyer la commande en cuisine', sending: 'Envoi…',
      scan_hint: 'Pour commander directement depuis votre table, scannez le QR code posé sur la table.',
      sold_out: 'Épuisé', sold_out_now: '« {x} » vient d’être épuisé : il a été retiré de votre commande.',
      err_network: 'Connexion impossible. Vérifiez le réseau ou appelez un serveur.', err_rate: 'Trop de commandes envoyées depuis cette table. Appelez un serveur.',
      err_generic: 'La commande n’a pas pu être envoyée. Appelez un serveur.',
      sent_title: 'Commande envoyée !', sent_text: 'Votre commande est arrivée en cuisine. Le paiement se fait à la fin du repas.',
      st_new: 'Reçue', st_preparing: 'En préparation', st_served: 'Servie', st_cancelled: 'Annulée — un serveur va passer vous voir',
      add_more: 'Commander autre chose',
    },
    en: {
      tab_home: 'Home', tab_menu: 'Menu', tab_order: 'My order', tab_info: 'Info',
      open_now: 'Open', closes: 'until', closed: 'Closed', opens: 'opens', today: 'today', tomorrow: 'tomorrow',
      hero_tag: 'Mexican street food', hero_sub: 'Homemade, local produce · Fontainebleau',
      see_menu: 'See the menu', book: 'Book a table',
      promo_title: 'Experience menu', promo_desc: 'Two pairs of tacos or one quesadilla + a salad of your choice.', compose: 'Build my menu',
      install_title: 'Install the Casa Azul app', install_text: 'On your home screen, full screen, and the menu still works without a connection.',
      install_btn: 'Install the app', installed: 'App installed on your home screen',
      ios_title: 'Add to Home Screen', ios_1: 'Tap the Share button', ios_2: 'Choose “Add to Home Screen”', ios_3: 'Tap “Add”: the Casa Azul icon appears with your apps.',
      ios_safari: 'On iPhone, open this page in Safari to install it.', close: 'Close',
      about_title: 'La Casa', about: 'Mexican street food made with French techniques: everything is cooked to order with local produce. The name pays tribute to Frida Kahlo’s “blue house”.',
      f1: 'Tacos & quesadillas', f1d: 'Gluten-free corn tortillas, served as a pair.',
      f2: 'Local produce', f2d: 'Meat from the Viand’Art butcher, vegetables from Normandie Primeurs delivered every morning.',
      f3: 'Several rooms', f3d: 'Street-side bistro with a bar, vaulted stone cellar and a terrace.',
      veg_only: 'Vegetarian', spicy: 'Spicy', veg: 'Veggie', per_pair: 'per pair', market_price: 'Market price',
      add: 'Add', added: 'Added to your order', no_result: 'No dish matches this filter.',
      allergens: 'Our allergen guide is available upon request. Our menu changes with the seasons, so some dishes may not always be available.',
      cheesy: 'Cheesy crust option', choose: 'Choose', add_to_order: 'Add to my order', cancel: 'Cancel',
      menu_choice: 'Your set', menu_tacos: 'Two pairs of tacos', menu_quesa: 'One quesadilla',
      taco_1: 'First pair of tacos', taco_2: 'Second pair of tacos', quesa_choice: 'Your quesadilla', salad_choice: 'Your salad',
      menu_note: 'Any supplements will be confirmed by our team.',
      order_title: 'My order', empty_cart: 'Your order is empty.', empty_hint: 'Browse the menu and add your favourite dishes.',
      remove: 'Remove', note: 'Note (no onion, etc.)', total: 'Estimated total', price_tbc: '+ price to be confirmed',
      where: 'How would you like to eat?', on_site: 'Eat in', takeaway: 'Takeaway',
      table: 'Table number', name: 'Your first name', time: 'Pick-up time', allergies: 'Allergies or dietary needs',
      validate: 'Confirm my selection', clear: 'Clear order',
      ticket_title: 'Your selection', show_staff: 'Show this screen to our team: they will confirm your order with you.',
      takeaway_call: 'For a takeaway order, please call us to confirm it:', call: 'Call',
      share: 'Share', copied: 'Order copied', new_order: 'New order', edit: 'Edit',
      order_code: 'Order', items_word: 'item(s)',
      hours: 'Opening hours', contact: 'Find us', address: 'Address', phone: 'Phone', email: 'Email', directions: 'Directions',
      follow: 'Follow us', website: 'Official website', closed_day: 'Closed',
      days: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      disclaimer: 'Information taken from Casa Azul’s menu and official website. If in doubt (bank holidays, vacations), call the restaurant.',
      table_ok: 'Table {n} — you can order from your phone', table_bad: 'This QR code is no longer valid: please ask our team.',
      your_table: 'Your table', send_kitchen: 'Send my order to the kitchen', sending: 'Sending…',
      scan_hint: 'To order straight from your table, scan the QR code on the table.',
      sold_out: 'Sold out', sold_out_now: '“{x}” just sold out and was removed from your order.',
      err_network: 'Connection failed. Check your network or call a waiter.', err_rate: 'Too many orders sent from this table. Please call a waiter.',
      err_generic: 'Your order could not be sent. Please call a waiter.',
      sent_title: 'Order sent!', sent_text: 'Your order has reached the kitchen. You pay at the end of the meal.',
      st_new: 'Received', st_preparing: 'Being prepared', st_served: 'Served', st_cancelled: 'Cancelled — a waiter will come to see you',
      add_more: 'Order something else',
    },
  };

  /* ---------- État (persisté localement si possible) ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('casa-azul:' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('casa-azul:' + k, JSON.stringify(v)); } catch { /* stockage indisponible */ } },
  };
  const S = {
    lang: store.get('lang', (navigator.language || 'fr').startsWith('fr') ? 'fr' : 'en'),
    cart: store.get('cart', []),
    form: store.get('form', { mode: 'place', table: '', name: '', time: '', allergies: '' }),
    ticket: store.get('ticket', null),
    table: store.get('table', null),   // { number, key, at } — issu du QR code scanné
    unavailable: [],                   // plats en rupture (renvoyés par le serveur)
    sending: false,
    veg: false,
  };
  if (S.table && Date.now() - S.table.at > TABLE_TTL) S.table = null;
  const hasTable = () => !!(sb && S.table);
  const save = () => { store.set('lang', S.lang); store.set('cart', S.cart); store.set('form', S.form); store.set('ticket', S.ticket); store.set('table', S.table); };
  const t = (k) => T[S.lang][k] ?? T.fr[k] ?? k;
  const byId = Object.fromEntries(D.items.map((i) => [i.id, i]));
  const L = (item) => item[S.lang] || item.fr;
  const catName = (c) => c[S.lang] || c.fr;
  const euro = (n) => new Intl.NumberFormat(S.lang === 'fr' ? 'fr-FR' : 'en-GB', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);

  /* ---------- Horaires (heure de Paris) ---------- */
  const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
  function parisNow() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).map((x) => [x.type, x.value]));
    return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), min: +p.hour * 60 + +p.minute };
  }
  function openStatus() {
    const { day, min } = parisNow();
    for (const slot of R.hours[day]) {
      const [a, b] = slot.split('-').map(toMin);
      if (min >= a && min < b) return { open: true, text: `${t('open_now')} · ${t('closes')} ${hm(slot.split('-')[1])}` };
    }
    for (let i = 0; i < 7; i++) {
      const d = (day + i) % 7;
      const next = R.hours[d].map((s) => s.split('-')[0]).find((s) => i > 0 || toMin(s) > min);
      if (next) {
        const when = i === 0 ? t('today') : i === 1 ? t('tomorrow') : t('days')[d].toLowerCase();
        return { open: false, text: `${t('closed')} · ${t('opens')} ${when} ${hm(next)}` };
      }
    }
    return { open: false, text: t('closed') };
  }
  const hm = (s) => (S.lang === 'fr' ? s.replace(':', 'h') : s);
  const fmtSlots = (slots) => slots.length
    ? slots.map((s) => `<span style="white-space:nowrap">${s.split('-').map(hm).join(' – ')}</span>`).join('<br>')
    : t('closed_day');

  /* ---------- Panier ---------- */
  function unitPrice(line) {
    const item = byId[line.id];
    if (item.kind === 'menu') return item.price + (line.opts?.cheesy ? D.CHEESY_CRUST : 0);
    if (item.price == null) return null;
    return item.price + (line.opts?.cheesy ? D.CHEESY_CRUST : 0);
  }
  function lineLabel(line) {
    const item = byId[line.id];
    const cat = D.categories.find((c) => c.id === item.cat);
    const prefix = item.cat === 'tacos' ? (S.lang === 'fr' ? 'Tacos · ' : 'Tacos · ') : item.cat === 'quesadillas' ? 'Quesadilla · ' : '';
    return prefix + L(item).name + (cat && item.cat === 'tacos' ? ` (${t('per_pair')})` : '');
  }
  function lineOptions(line) {
    const o = line.opts || {};
    const out = [];
    if (o.menu) {
      if (o.menu.mode === 'tacos') out.push(...o.menu.tacos.map((id) => 'Tacos · ' + L(byId[id]).name));
      else out.push('Quesadilla · ' + L(byId[o.menu.quesa]).name);
      out.push((S.lang === 'fr' ? 'Salade · ' : 'Salad · ') + L(byId[o.menu.salad]).name);
    }
    if (o.cheesy) out.push(`Cheesy crust (+${euro(D.CHEESY_CRUST)})`);
    if (line.note) out.push('« ' + line.note + ' »');
    return out;
  }
  const lineKey = (id, opts) => id + '|' + JSON.stringify(opts || {});
  function addToCart(id, opts) {
    const key = lineKey(id, opts);
    const existing = S.cart.find((l) => l.key === key && !l.note);
    if (existing) existing.qty++;
    else S.cart.push({ key, id, opts: opts || {}, qty: 1, note: '' });
    save(); updateBadge(); toast(t('added')); haptic();
    if (location.hash.slice(1) === 'carte') renderMenuQuantities();
  }
  const cartCount = () => S.cart.reduce((n, l) => n + l.qty, 0);
  function cartTotal() {
    let sum = 0, tbc = false;
    for (const l of S.cart) { const u = unitPrice(l); if (u == null) tbc = true; else sum += u * l.qty; }
    return { sum, tbc };
  }
  const qtyInCart = (id) => S.cart.filter((l) => l.id === id).reduce((n, l) => n + l.qty, 0);

  /* ---------- UI utilitaires ---------- */
  let toastTimer;
  function toast(msg) {
    const el = $('#toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
  }
  function updateBadge() {
    const n = cartCount(); const b = $('#cart-count');
    b.hidden = n === 0; b.textContent = n;
  }
  function updateChrome() {
    document.documentElement.lang = S.lang;
    $('#lang').textContent = S.lang === 'fr' ? 'EN' : 'FR';
    $('#lang').setAttribute('aria-label', S.lang === 'fr' ? 'Switch to English' : 'Passer en français');
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
    const st = openStatus(); const pill = $('#status-pill');
    pill.textContent = st.text; pill.classList.toggle('closed', !st.open);
    updateBadge();
  }
  const icon = {
    pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"/></svg>',
    phone: '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
    mail: '<svg viewBox="0 0 24 24"><path d="M3 6h18v12H3zM3 7l9 6 9-6"/></svg>',
    insta: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/></svg>',
    fb: '<svg viewBox="0 0 24 24"><path d="M15 3h-2a4 4 0 0 0-4 4v3H7v4h2v7h4v-7h3l1-4h-4V7a1 1 0 0 1 1-1h2z"/></svg>',
    globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
  };

  /* ---------- Vues ---------- */
  function viewHome() {
    return `
      <section class="hero">
        <div class="hero-inner">
          <div class="hero-logo"><img src="assets/logo-blanc.png" alt="Casa Azul" width="92" height="92"></div>
          <div class="hero-tag">${t('hero_tag')}<small>${t('hero_sub')}</small></div>
        </div>
      </section>
      <div class="section row">
        <a class="btn primary" href="#carte">${t('see_menu')}</a>
        <a class="btn" href="${R.phoneHref}">${icon.phone.replace('<svg', '<svg width="20" height="20" style="fill:none;stroke:currentColor;stroke-width:2"')} ${t('book')}</a>
      </div>
      <div class="section promo">
        <div><h2 class="h-hand" style="margin:0;border-color:#FFFFFF">${t('promo_title')}</h2><p>${t('promo_desc')}</p></div>
        <div class="price">${euro(byId['menu-experience'].price)}</div>
        <button class="btn dark" data-compose>${t('compose')}</button>
      </div>
      ${installCard()}
      <section class="section">
        <h2 class="h-hand">${t('about_title')}</h2>
        <p>${t('about')}</p>
        <div class="features">
          <div class="feature"><b>${t('f1')}</b><span class="small muted">${t('f1d')}</span></div>
          <div class="feature"><b>${t('f2')}</b><span class="small muted">${t('f2d')}</span></div>
          <div class="feature"><b>${t('f3')}</b><span class="small muted">${t('f3d')}</span></div>
        </div>
      </section>`;
  }

  function dishCard(item) {
    const l = L(item);
    const tags = (item.tags || []).map((tg) => `<span class="tag">${tg === 'veg' ? t('veg') : '🌶 ' + t('spicy')}</span>`).join('');
    const price = item.price == null ? `<span class="small muted">${t('market_price')}</span>` : euro(item.price);
    const q = qtyInCart(item.id);
    const needsSheet = item.kind === 'menu' || item.cheesy;
    if (S.unavailable.includes(item.id)) {
      return `
      <article class="dish soldout" data-id="${item.id}">
        <div class="dish-name">${esc(l.name)}</div><div class="dish-price">${price}</div>
        <p class="dish-desc">${esc(l.desc)}</p>
        <div class="dish-foot">${tags}<span class="soldout-tag">${t('sold_out')}</span></div>
      </article>`;
    }
    return `
      <article class="dish${item.kind === 'menu' ? ' featured' : ''}" data-id="${item.id}">
        <div class="dish-name">${esc(l.name)}</div>
        <div class="dish-price">${price}${item.cat === 'tacos' ? `<div class="small muted" style="font-family:var(--sans);font-size:12px;text-align:right">${t('per_pair')}</div>` : ''}</div>
        <p class="dish-desc">${esc(l.desc)}</p>
        <div class="dish-foot">${tags}
          <button class="add" data-add="${item.id}" aria-label="${t('add')} ${esc(l.name)}">${needsSheet ? t('choose') : '+ ' + t('add')}${q ? ` <span class="qty">${q}</span>` : ''}</button>
        </div>
      </article>`;
  }

  function viewMenu() {
    const cats = D.categories.map((c) => {
      const items = D.items.filter((i) => i.cat === c.id && (!S.veg || (i.tags || []).includes('veg')));
      if (!items.length) return '';
      return `<section class="section cat" id="cat-${c.id}">
          <h2 class="h-hand">${catName(c)}</h2>
          ${c.note ? `<p class="cat-note small muted">${c.note[S.lang]}</p>` : ''}
          <div class="dishes">${items.map(dishCard).join('')}</div>
        </section>`;
    }).join('');
    return `
      <div class="menu-head">
        <div class="chips" role="tablist">${D.categories.map((c) => `<button class="chip" data-jump="${c.id}">${catName(c)}</button>`).join('')}</div>
        <div class="filters"><label><input type="checkbox" id="veg" ${S.veg ? 'checked' : ''}> ${t('veg_only')}</label></div>
      </div>
      ${cats || `<p class="empty muted">${t('no_result')}</p>`}
      <p class="allergen">${t('allergens')}</p>`;
  }

  function viewOrder() {
    if (!S.cart.length) {
      return `<section class="section"><h1 class="h-hand">${t('order_title')}</h1>
        <div class="card empty"><p><b>${t('empty_cart')}</b></p><p class="muted">${t('empty_hint')}</p>
        <a class="btn primary" href="#carte">${t('see_menu')}</a></div></section>`;
    }
    const { sum, tbc } = cartTotal();
    const f = S.form;
    return `
      <section class="section"><h1 class="h-hand">${t('order_title')}</h1>
        <div class="card">
          ${S.cart.map((l, i) => {
            const u = unitPrice(l);
            return `<div class="line">
              <b>${esc(lineLabel(l))}</b>
              <b>${u == null ? `<span class="small muted">${t('market_price')}</span>` : euro(u * l.qty)}</b>
              ${lineOptions(l).length ? `<ul class="line-opts">${lineOptions(l).map((o) => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}
              <div class="line-ctrl">
                <div class="stepper"><button data-dec="${i}" aria-label="−">−</button><span>${l.qty}</span><button data-inc="${i}" aria-label="+">+</button></div>
                <button class="link" data-note="${i}">${l.note ? '✎ ' : '+ '}${t('note').split(' (')[0]}</button>
                <button class="link" data-rm="${i}" style="margin-left:auto">${t('remove')}</button>
              </div>
            </div>`;
          }).join('')}
          <div class="total"><span>${t('total')}</span><span><span class="amount">${euro(sum)}</span>${tbc ? `<br><span class="small muted">${t('price_tbc')}</span>` : ''}</span></div>
        </div>
      </section>
      ${hasTable() ? `
      <section class="section">
        <div class="table-banner"><span>${t('your_table')}</span><b>${S.table.number}</b></div>
        <label class="field"><span>${t('allergies')}</span><textarea class="input" data-f="allergies" rows="2" maxlength="200">${esc(f.allergies)}</textarea></label>
        <button class="btn primary block" data-send ${S.sending ? 'disabled' : ''}>${S.sending ? t('sending') : t('send_kitchen')}</button>
        <p style="text-align:center"><button class="link" data-clear>${t('clear')}</button></p>
      </section>` : `
      <section class="section">
        ${sb ? `<p class="scan-hint">📱 ${t('scan_hint')}</p>` : ''}
        <p class="h-hand" style="font-size:22px">${t('where')}</p>
        <div class="seg"><button data-mode="place" class="${f.mode === 'place' ? 'on' : ''}">${t('on_site')}</button><button data-mode="emporter" class="${f.mode === 'emporter' ? 'on' : ''}">${t('takeaway')}</button></div>
        ${f.mode === 'place'
          ? `<label class="field"><span>${t('table')}</span><input class="input" data-f="table" inputmode="numeric" maxlength="4" value="${esc(f.table)}"></label>`
          : `<label class="field"><span>${t('name')}</span><input class="input" data-f="name" maxlength="40" autocomplete="given-name" value="${esc(f.name)}"></label>
             <label class="field"><span>${t('time')}</span><input class="input" data-f="time" type="time" value="${esc(f.time)}"></label>`}
        <label class="field"><span>${t('allergies')}</span><textarea class="input" data-f="allergies" rows="2" maxlength="200">${esc(f.allergies)}</textarea></label>
        <button class="btn primary block" data-validate>${t('validate')}</button>
        <p style="text-align:center"><button class="link" data-clear>${t('clear')}</button></p>
      </section>`}`;
  }

  function ticketText(tk) {
    const lines = tk.lines.map((l) => `${l.qty} × ${lineLabel(l)}${lineOptions(l).length ? '\n    ' + lineOptions(l).join('\n    ') : ''}`);
    const where = tk.form.mode === 'place' ? `${t('on_site')}${tk.form.table ? ' · Table ' + tk.form.table : ''}` : `${t('takeaway')}${tk.form.name ? ' · ' + tk.form.name : ''}${tk.form.time ? ' · ' + tk.form.time : ''}`;
    return `Casa Azul — ${t('order_code')} ${tk.code}\n${where}\n\n${lines.join('\n')}\n\n${t('total')} : ${euro(tk.sum)}${tk.tbc ? ' ' + t('price_tbc') : ''}${tk.form.allergies ? `\n${t('allergies')} : ${tk.form.allergies}` : ''}`;
  }

  function viewTicket() {
    const tk = S.ticket;
    if (!tk) { location.hash = 'commande'; return ''; }
    const f = tk.form;
    if (tk.sent) return viewSent(tk);
    return `
      <section class="section">
        <h1 class="h-hand">${t('ticket_title')}</h1>
        <div class="ticket">
          <div class="small" style="font-weight:700">${t('order_code')}</div>
          <div class="code">${tk.code}</div>
          <div style="margin-top:8px;font-weight:700">${f.mode === 'place' ? `${t('on_site')}${f.table ? ' · Table ' + esc(f.table) : ''}` : `${t('takeaway')}${f.name ? ' · ' + esc(f.name) : ''}${f.time ? ' · ' + esc(f.time) : ''}`}</div>
          <ul>${tk.lines.map((l) => { const u = unitPrice(l); return `<li><span><b>${l.qty} × ${esc(lineLabel(l))}</b>${lineOptions(l).map((o) => `<small>${esc(o)}</small>`).join('')}</span><span>${u == null ? '—' : euro(u * l.qty)}</span></li>`; }).join('')}</ul>
          ${f.allergies ? `<p style="margin:0 0 10px"><b>${t('allergies')} :</b> ${esc(f.allergies)}</p>` : ''}
          <div style="display:flex;justify-content:space-between;align-items:baseline;font-weight:700"><span>${t('total')}</span><span style="font-family:var(--hand);font-size:30px;font-weight:400">${euro(tk.sum)}</span></div>
          ${tk.tbc ? `<div class="small" style="text-align:right">${t('price_tbc')}</div>` : ''}
        </div>
        <p class="card" style="margin-top:18px"><b>${t('show_staff')}</b>
        ${f.mode === 'emporter' ? `<br><br>${t('takeaway_call')} <a href="${R.phoneHref}"><b>${R.phone}</b></a>` : ''}</p>
        <div class="row no-print">
          ${f.mode === 'emporter' ? `<a class="btn dark" href="${R.phoneHref}">${t('call')}</a>` : ''}
          <button class="btn" data-share>${t('share')}</button>
          <button class="btn" data-edit>${t('edit')}</button>
        </div>
        <p style="text-align:center" class="no-print"><button class="link" data-new>${t('new_order')}</button></p>
      </section>`;
  }

  // Commande envoyée en cuisine : suivi en direct du statut
  function viewSent(tk) {
    const steps = ['new', 'preparing', 'served'];
    const cur = tk.status || 'new';
    const idx = steps.indexOf(cur);
    return `
      <section class="section">
        <h1 class="h-hand">${t('sent_title')}</h1>
        <div class="ticket">
          <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:10px">
            <div><div class="small" style="font-weight:700">${t('order_code')}</div><div class="code">${esc(tk.code)}</div></div>
            <div style="text-align:right"><div class="small" style="font-weight:700">${t('your_table')}</div><div class="code">${tk.sent.table}</div></div>
          </div>
          ${cur === 'cancelled' ? `<p class="status-cancel">${t('st_cancelled')}</p>` : `
          <ol class="progress">${steps.map((s, i) => `<li class="${i < idx ? 'done' : i === idx ? 'now' : ''}">${t('st_' + s)}</li>`).join('')}</ol>`}
          <ul>${tk.items.map((it) => `<li><span><b>${it.qty} × ${esc(itemLabel(it))}</b>${(it.options || []).map((o) => `<small>${esc(o)}</small>`).join('')}${it.note ? `<small>« ${esc(it.note)} »</small>` : ''}</span><span>${it.unit_price == null ? '—' : euro(it.unit_price * it.qty)}</span></li>`).join('')}</ul>
          ${tk.allergies ? `<p style="margin:0 0 10px"><b>${t('allergies')} :</b> ${esc(tk.allergies)}</p>` : ''}
          <div style="display:flex;justify-content:space-between;align-items:baseline;font-weight:700"><span>${t('total')}</span><span style="font-family:var(--hand);font-size:30px;font-weight:400">${euro(tk.sum)}</span></div>
          ${tk.tbc ? `<div class="small" style="text-align:right">${t('price_tbc')}</div>` : ''}
        </div>
        <p class="card" style="margin-top:18px">${t('sent_text')}</p>
        <div class="row no-print">
          <button class="btn primary" data-new>${t('add_more')}</button>
        </div>
      </section>`;
  }
  // Libellé d'une ligne renvoyée par le serveur (noms en français, catégorie en préfixe)
  function itemLabel(it) {
    const local = byId[it.id];
    const name = local ? L(local).name : it.name;
    return (it.category === 'tacos' ? 'Tacos · ' : it.category === 'quesadillas' ? 'Quesadilla · ' : '') + name;
  }

  /* ---------- Installation de la PWA ---------- */
  let installEvt = null; // événement « beforeinstallprompt » (Chrome, Edge, Samsung Internet…)
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isIOSSafari = () => isIOS() && !/crios|fxios|edgios|opios/i.test(navigator.userAgent);
  const canInstall = () => !NATIVE && !isStandalone() && (installEvt || isIOS());
  function installCard() {
    if (!canInstall()) return '';
    return `<section class="section install-card">
        <img src="assets/icon-192.png" alt="" width="56" height="56">
        <div><b>${t('install_title')}</b><p class="small muted">${t('install_text')}</p></div>
        <button class="btn primary" data-install>${t('install_btn')}</button>
      </section>`;
  }
  async function installApp() {
    if (installEvt) {
      installEvt.prompt();
      const { outcome } = await installEvt.userChoice.catch(() => ({}));
      installEvt = null;
      if (outcome === 'accepted') toast(t('installed'));
      render();
      return;
    }
    // iPhone / iPad : pas d'installation automatique, on explique les 3 gestes
    const share = '<svg viewBox="0 0 24 24" width="22" height="22" style="vertical-align:-5px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="M12 3v12M8 7l4-4 4 4M5 12v8h14v-8"/></svg>';
    $('#sheet-root').innerHTML = `<div class="backdrop"><div class="sheet" role="dialog" aria-modal="true">
      <h2 class="h-hand">${t('ios_title')}</h2>
      ${isIOSSafari() ? `<ol class="ios-steps">
        <li>${t('ios_1')} ${share}</li><li>${t('ios_2')} <b>＋</b></li><li>${t('ios_3')}</li></ol>`
        : `<p>${t('ios_safari')}</p>`}
      <button class="btn primary block" data-close-sheet>${t('close')}</button></div></div>`;
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); installEvt = e;
    if ((location.hash.slice(1) || 'accueil') === 'accueil') render();
  });
  window.addEventListener('appinstalled', () => { installEvt = null; toast(t('installed')); render(); });

  /* ---------- Serveur : table, ruptures, envoi, suivi ---------- */
  const errCode = (e) => String(e?.message || e?.details || e || '');
  async function rpc(fn, args) {
    const { data, error } = await sb.rpc(fn, args);
    if (error) throw error;
    return data;
  }
  async function initBackend() {
    if (!sb) return;
    const params = new URLSearchParams(location.search);
    const tn = parseInt(params.get('t'), 10), key = params.get('k');
    if (tn && key) {
      history.replaceState(null, '', location.pathname + (location.hash || '#carte'));
      try {
        const info = await rpc('table_info', { p_slug: SLUG, p_table: tn, p_key: key });
        S.table = { number: info.table, key, at: Date.now() };
        S.form = { ...S.form, mode: 'place', table: String(info.table) };
        S.unavailable = info.unavailable || [];
        save(); render(); toast(t('table_ok').replace('{n}', info.table));
        return;
      } catch (e) {
        S.table = null; save(); render(); toast(errCode(e).includes('INVALID_TABLE') ? t('table_bad') : t('err_network'));
      }
    }
    try { S.unavailable = await rpc('menu_unavailable', { p_slug: SLUG }) || []; render(); } catch { /* hors ligne : carte complète */ }
  }
  async function sendOrder() {
    if (!hasTable() || S.sending || !S.cart.length) return;
    S.sending = true; render();
    const order = {
      lang: S.lang, allergies: S.form.allergies || '',
      items: S.cart.map((l) => ({ id: l.id, qty: l.qty, opts: l.opts || {}, note: l.note || '' })),
    };
    try {
      const r = await rpc('place_table_order', { p_slug: SLUG, p_table: S.table.number, p_key: S.table.key, p_order: order });
      S.ticket = { code: r.code, items: r.items, sum: Number(r.total), tbc: r.price_tbc, allergies: S.form.allergies || '',
        status: r.status, sent: { id: r.id, token: r.token, table: r.table }, form: { ...S.form }, lines: [], at: Date.now() };
      S.cart = []; S.form = { ...S.form, allergies: '' };
      haptic(); save(); location.hash = 'ticket';
    } catch (e) {
      const c = errCode(e);
      const out = c.match(/ITEM_UNAVAILABLE:([a-z0-9-]+)/);
      if (out) {
        const id = out[1];
        if (!S.unavailable.includes(id)) S.unavailable.push(id);
        const gone = S.cart.filter((l) => l.id === id || JSON.stringify(l.opts || {}).includes(`"${id}"`));
        S.cart = S.cart.filter((l) => !gone.includes(l));
        toast(t('sold_out_now').replace('{x}', byId[id] ? L(byId[id]).name : id));
      } else if (c.includes('INVALID_TABLE')) { S.table = null; toast(t('table_bad')); }
      else if (c.includes('RATE_LIMITED')) toast(t('err_rate'));
      else if (/fetch|network|Failed/i.test(c)) toast(t('err_network'));
      else toast(t('err_generic'));
    } finally {
      S.sending = false; save(); if (location.hash.slice(1) === 'commande') render();
    }
  }
  // Statut de la commande envoyée (toutes les 8 s tant que le ticket est affiché)
  async function pollStatus() {
    const tk = S.ticket;
    if (!sb || !tk?.sent || ['served', 'cancelled'].includes(tk.status) || location.hash.slice(1) !== 'ticket' || document.hidden) return;
    try {
      const r = await rpc('table_order_status', { p_order: tk.sent.id, p_token: tk.sent.token });
      if (r.status !== tk.status) { tk.status = r.status; save(); render(); haptic(); }
    } catch { /* réessai au prochain tour */ }
  }
  setInterval(pollStatus, 8000);

  function viewInfo() {
    const { day } = parisNow();
    const order = [1, 2, 3, 4, 5, 6, 0];
    return `
      <section class="section">
        <h1 class="h-hand">${t('hours')}</h1>
        <div class="card"><table class="hours"><tbody>
          ${order.map((d) => `<tr class="${d === day ? 'today' : ''}"><td>${t('days')[d]}</td><td>${fmtSlots(R.hours[d])}</td></tr>`).join('')}
        </tbody></table></div>
      </section>
      <section class="section">
        <h2 class="h-hand">${t('contact')}</h2>
        <div class="contact">
          <a href="${R.mapsUrl}" target="_blank" rel="noopener">${icon.pin}<span><b>${t('address')}</b>${R.address}<br><span class="small muted">${t('directions')} →</span></span></a>
          <a href="${R.phoneHref}">${icon.phone}<span><b>${t('phone')}</b>${R.phone}</span></a>
          <a href="mailto:${R.email}">${icon.mail}<span><b>${t('email')}</b>${R.email}</span></a>
        </div>
      </section>
      <section class="section">
        <h2 class="h-hand">${t('follow')}</h2>
        <div class="contact">
          <a href="${R.instagram}" target="_blank" rel="noopener">${icon.insta}<span><b>Instagram</b>${R.instagramHandle}</span></a>
          <a href="${R.facebook}" target="_blank" rel="noopener">${icon.fb}<span><b>Facebook</b>CASA AZUL</span></a>
          <a href="${R.website}" target="_blank" rel="noopener">${icon.globe}<span><b>${t('website')}</b>casa-restaurant.fr</span></a>
        </div>
        <p class="allergen">${t('disclaimer')}</p>
      </section>`;
  }

  /* ---------- Feuilles d’options ---------- */
  function openSheet(html, onSubmit) {
    const root = $('#sheet-root');
    root.innerHTML = `<div class="backdrop"><form class="sheet" role="dialog" aria-modal="true">${html}
      <div class="row" style="margin-top:18px"><button type="button" class="btn" data-close>${t('cancel')}</button><button class="btn primary" type="submit">${t('add_to_order')}</button></div></form></div>`;
    const form = $('form', root);
    const close = () => { root.innerHTML = ''; document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    root.querySelector('.backdrop').addEventListener('click', (e) => { if (e.target.classList.contains('backdrop') || e.target.hasAttribute('data-close')) close(); });
    form.addEventListener('submit', (e) => { e.preventDefault(); onSubmit(new FormData(form)); close(); });
    form.querySelector('input,select,button')?.focus();
    return form;
  }
  const radio = (name, value, label, extra = '', checked = false) =>
    `<label class="opt"><input type="radio" name="${name}" value="${value}" ${checked ? 'checked' : ''} required><span>${esc(label)}</span><span>${extra}</span></label>`;

  function sheetQuesadilla(item) {
    openSheet(`<h2 class="h-hand">Quesadilla · ${esc(L(item).name)}</h2><p class="muted">${esc(L(item).desc)}</p>
      <label class="opt"><input type="checkbox" name="cheesy"><span>${t('cheesy')}</span><span>+${euro(D.CHEESY_CRUST)}</span></label>`,
      (fd) => addToCart(item.id, fd.get('cheesy') ? { cheesy: true } : {}));
  }

  function sheetMenu() {
    const tacos = D.items.filter((i) => i.cat === 'tacos');
    const quesas = D.items.filter((i) => i.cat === 'quesadillas');
    const salads = D.items.filter((i) => i.cat === 'salades');
    const sel = (name, list) => `<select class="input" name="${name}">${list.filter((i) => !S.unavailable.includes(i.id)).map((i) => `<option value="${i.id}">${esc(L(i).name)}</option>`).join('')}</select>`;
    const form = openSheet(`
      <h2 class="h-hand">${t('promo_title')} · ${euro(byId['menu-experience'].price)}</h2>
      <div class="opt-group"><p>${t('menu_choice')}</p>
        ${radio('mode', 'tacos', t('menu_tacos'), '', true)}${radio('mode', 'quesa', t('menu_quesa'))}</div>
      <div class="opt-group" data-part="tacos">
        <label class="field"><span>${t('taco_1')}</span>${sel('taco1', tacos)}</label>
        <label class="field"><span>${t('taco_2')}</span>${sel('taco2', tacos)}</label>
      </div>
      <div class="opt-group" data-part="quesa" hidden>
        <label class="field"><span>${t('quesa_choice')}</span>${sel('quesa', quesas)}</label>
        <label class="opt"><input type="checkbox" name="cheesy"><span>${t('cheesy')}</span><span>+${euro(D.CHEESY_CRUST)}</span></label>
      </div>
      <div class="opt-group"><p>${t('salad_choice')}</p>${salads.filter((s) => !S.unavailable.includes(s.id)).map((s, i) => radio('salad', s.id, L(s).name, '', i === 0)).join('')}</div>
      <p class="small muted">${t('menu_note')}</p>`,
    (fd) => {
      const mode = fd.get('mode');
      const menu = mode === 'tacos'
        ? { mode, tacos: [fd.get('taco1'), fd.get('taco2')], salad: fd.get('salad') }
        : { mode, quesa: fd.get('quesa'), salad: fd.get('salad') };
      addToCart('menu-experience', { menu, ...(mode === 'quesa' && fd.get('cheesy') ? { cheesy: true } : {}) });
    });
    form.addEventListener('change', () => {
      const quesa = form.elements.mode.value === 'quesa';
      form.querySelector('[data-part="tacos"]').hidden = quesa;
      form.querySelector('[data-part="quesa"]').hidden = !quesa;
    });
  }

  function sheetNote(i) {
    const line = S.cart[i];
    const root = $('#sheet-root');
    openSheet(`<h2 class="h-hand">${esc(lineLabel(line))}</h2><label class="field"><span>${t('note')}</span><input class="input" name="note" maxlength="80" value="${esc(line.note)}"></label>`,
      (fd) => { line.note = String(fd.get('note') || '').trim(); save(); render(); });
    $('button[type=submit]', root).textContent = 'OK';
  }

  /* ---------- Rendu & routage ---------- */
  function renderMenuQuantities() {
    document.querySelectorAll('[data-add]').forEach((b) => {
      const item = byId[b.dataset.add]; const q = qtyInCart(item.id);
      b.innerHTML = `${item.kind === 'menu' || item.cheesy ? t('choose') : '+ ' + t('add')}${q ? ` <span class="qty">${q}</span>` : ''}`;
    });
  }
  function render() {
    const route = location.hash.slice(1) || 'accueil';
    const views = { accueil: viewHome, carte: viewMenu, commande: viewOrder, ticket: viewTicket, infos: viewInfo };
    const view = views[route] || viewHome;
    const main = $('#view');
    const keepScroll = main.dataset.route === route;
    const y = window.scrollY;
    main.innerHTML = view();
    main.dataset.route = route;
    document.querySelectorAll('.tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.tab === (route === 'ticket' ? 'commande' : route)));
    updateChrome();
    window.scrollTo(0, keepScroll ? y : 0);
    if (route === 'carte') setupScrollSpy();
  }

  let spy;
  function setupScrollSpy() {
    spy?.disconnect();
    spy = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e) => {
        const id = e.target.id.replace('cat-', '');
        document.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c.dataset.jump === id));
        document.querySelector(`.chip[data-jump="${id}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center' });
      });
    }, { rootMargin: '-160px 0px -60% 0px' });
    document.querySelectorAll('.cat').forEach((s) => spy.observe(s));
  }

  /* ---------- Événements ---------- */
  document.addEventListener('click', async (e) => {
    const el = e.target.closest('button, a'); if (!el) return;
    const d = el.dataset;
    if (el.id === 'lang') { S.lang = S.lang === 'fr' ? 'en' : 'fr'; save(); render(); return; }
    if ('compose' in d) { sheetMenu(); return; }
    if ('install' in d) { installApp(); return; }
    if ('closeSheet' in d) { $('#sheet-root').innerHTML = ''; return; }
    if (d.jump) { document.getElementById('cat-' + d.jump)?.scrollIntoView({ behavior: 'smooth' }); return; }
    if (d.add) {
      const item = byId[d.add];
      if (item.kind === 'menu') sheetMenu(); else if (item.cheesy) sheetQuesadilla(item); else addToCart(item.id);
      return;
    }
    if (d.inc != null) { S.cart[+d.inc].qty++; save(); render(); return; }
    if (d.dec != null) { const l = S.cart[+d.dec]; l.qty--; if (l.qty <= 0) S.cart.splice(+d.dec, 1); save(); render(); return; }
    if (d.rm != null) { S.cart.splice(+d.rm, 1); save(); render(); return; }
    if (d.note != null) { sheetNote(+d.note); return; }
    if (d.mode) { S.form.mode = d.mode; save(); render(); return; }
    if ('clear' in d) { S.cart = []; save(); render(); return; }
    if ('send' in d) { sendOrder(); return; }
    if ('validate' in d) {
      const { sum, tbc } = cartTotal();
      const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const rnd = crypto.getRandomValues(new Uint8Array(4));
      const code = 'CA-' + Array.from(rnd, (n) => alphabet[n % alphabet.length]).join('');
      S.ticket = { code, lines: JSON.parse(JSON.stringify(S.cart)), form: { ...S.form }, sum, tbc, at: Date.now() };
      save(); location.hash = 'ticket'; return;
    }
    if ('edit' in d) { location.hash = 'commande'; return; }
    if ('new' in d) { S.cart = []; S.ticket = null; S.form = { ...S.form, table: '', allergies: '' }; save(); location.hash = 'carte'; return; }
    if ('share' in d) {
      const text = ticketText(S.ticket);
      try {
        if (Plugins.Share) await Plugins.Share.share({ title: 'Casa Azul', text, dialogTitle: t('share') });
        else if (navigator.share) await navigator.share({ title: 'Casa Azul', text });
        else { await navigator.clipboard.writeText(text); toast(t('copied')); }
      } catch { /* partage annulé */ }
    }
  });
  document.addEventListener('input', (e) => {
    if (e.target.dataset.f) { S.form[e.target.dataset.f] = e.target.value; save(); }
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'veg') { S.veg = e.target.checked; render(); }
  });
  window.addEventListener('hashchange', render);
  setInterval(updateChrome, 60_000);

  render();
  initBackend();
  document.addEventListener('visibilitychange', pollStatus);
  if (NATIVE) setupNative();
  else if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  /* ---------- Application mobile (Capacitor : Android / iOS) ---------- */
  function setupNative() {
    document.documentElement.classList.add('native');
    const { StatusBar, App } = Plugins;
    StatusBar?.setBackgroundColor?.({ color: '#1F5BC6' }).catch(() => {});
    StatusBar?.setStyle?.({ style: 'DARK' }).catch(() => {});
    // Liens externes (Instagram, Maps…) : ouverts dans le navigateur / l'app du téléphone
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[target="_blank"]');
      if (!a) return;
      e.preventDefault();
      window.location.href = a.href;
    }, true);
    // Bouton retour Android : ferme la fenêtre d'options, revient en arrière, ou quitte depuis l'accueil
    App?.addListener?.('backButton', () => {
      if ($('#sheet-root').firstChild) { $('#sheet-root').innerHTML = ''; return; }
      const route = location.hash.slice(1) || 'accueil';
      if (route === 'accueil') App.exitApp();
      else if (route === 'ticket') location.hash = 'commande';
      else location.hash = 'accueil';
    });
  }
})();
