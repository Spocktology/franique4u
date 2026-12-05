/* Franique redesign mockup — interactions & scroll choreography
   Libraries: GSAP + ScrollTrigger + SplitText, Lenis (smooth scroll). */
(() => {
  const { products, blog } = window.FRANIQUE;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const money = n => `$${n.toFixed(2)}`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = typeof gsap !== 'undefined';
  const LOGO = 'assets/img/site/logo.webp';
  const bySlug = Object.fromEntries(products.map(p => [p.slug, p]));

  // Store hours (Eastern time). Taken from the About/Contact/Blog pages; the
  // home page currently lists different hours — confirm with the owner.
  const HOURS = { 0: null, 1: null, 2: [10, 19], 3: [10, 19], 4: [10, 19], 5: [10, 19], 6: [10, 19] };
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  // ---------------------------------------------------------------- helpers
  const botanical = p => (p.botanical.match(/Botanical Name:\s*([^\n]+)/i) || [])[1]?.trim() || '';
  const ingredients = p => {
    const m = p.botanical.match(/Ingredients:?\s*\n([^\n]+)/i);
    return m ? m[1].replace(/^Organic alcohol, water,?\s*/i, '').replace(/\.$/, '') : '';
  };
  const subtitle = p => botanical(p) || (ingredients(p) ? 'House extract blend' : p.category.replace(/s$/, ''));
  const fmtDesc = text => {
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) return '<p>Ask us in store about this one. We love talking herbs.</p>';
    return lines.map(l => {
      if (/not been evaluated|intended to diagnose/i.test(l)) return `<p class="fine">${esc(l)}</p>`;
      const kv = l.match(/^([A-Z][A-Za-z ]{2,24}):\s*(.+)$/);
      if (kv) return `<p><strong>${esc(kv[1])}:</strong> ${esc(kv[2])}</p>`;
      if (/^(Precautions|Ingredients|Medicinal uses|Medicial Uses|Uses)\s*:?\s*$/i.test(l)) return `<p><strong>${esc(l.replace(/:$/, ''))}</strong></p>`;
      return `<p>${esc(l)}</p>`;
    }).join('');
  };
  const imgTag = (p, cls = '') => p.img
    ? `<img src="${p.img}" alt="${esc(p.name)}" loading="lazy" class="${cls}">`
    : `<div class="card__placeholder"><img src="${LOGO}" alt="${esc(p.name)}"></div>`;

  // ------------------------------------------------------- smooth scrolling
  let lenis = null;
  if (hasGsap) gsap.registerPlugin(ScrollTrigger, SplitText);
  if (!reduce && typeof Lenis !== 'undefined') {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  const scrollTo = target => lenis ? lenis.scrollTo(target, { offset: 0, duration: 1.4 }) : $(target)?.scrollIntoView({ behavior: 'smooth' });
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length < 2 || !$(id)) return;
    e.preventDefault();
    closeMenu();
    scrollTo(id);
  }));

  // ------------------------------------------------------------------ nav
  const nav = $('.nav');
  const menuBtn = $('[data-menu]');
  const menu = $('[data-mobile-menu]');
  function closeMenu() { menu.classList.remove('is-open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', () => {
    const open = !menu.classList.contains('is-open');
    menu.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  });

  let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY;
    const heroH = $('.hero').offsetHeight;
    nav.classList.toggle('is-solid', y > heroH * 0.35);
    nav.classList.toggle('is-hidden', y > lastY && y > heroH && !menu.classList.contains('is-open'));
    lastY = y;
    const max = document.documentElement.scrollHeight - innerHeight;
    $('.progress span').style.transform = `scaleX(${max > 0 ? y / max : 0})`;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const navLinks = $$('.nav__links a');
  const io = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) navLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + en.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  ['shop', 'finder', 'art', 'story', 'journal', 'visit'].forEach(id => io.observe($('#' + id)));

  // ------------------------------------------------------------ open status
  function etNow() {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
    const get = t => parts.find(p => p.type === t).value;
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    return { day, h: (+get('hour') % 24) + (+get('minute')) / 60 };
  }
  const h12 = h => `${((h + 11) % 12) + 1}${h < 12 ? 'am' : 'pm'}`;
  function renderHours() {
    const { day, h } = etNow();
    const today = HOURS[day];
    const open = !!today && h >= today[0] && h < today[1];
    let msg;
    if (open) msg = `Open now · until ${h12(today[1])}`;
    else {
      let d = day, first = true;
      for (let i = 0; i < 8; i++) {
        const hrs = HOURS[d];
        if (hrs && (!first || h < hrs[0])) { msg = `Closed now · opens ${i === 0 ? 'today' : i === 1 ? 'tomorrow' : DAYS[d]} ${h12(hrs[0])}`; break; }
        d = (d + 1) % 7; first = false;
      }
    }
    $$('[data-open-pill], [data-status]').forEach(el => {
      el.classList.toggle('is-open', open);
      el.querySelector('b, span').textContent = el.matches('[data-open-pill]') ? (open ? 'Open now' : 'Closed now') : msg;
    });
    const order = [2, 3, 4, 5, 6, 0, 1];
    $('[data-hours]').innerHTML = order.map(d => {
      const hrs = HOURS[d];
      return `<tr class="${d === day ? 'is-today' : ''} ${hrs ? '' : 'is-closed'}"><td>${DAYS[d]}</td><td>${hrs ? `${h12(hrs[0])} – ${h12(hrs[1])}` : 'Closed'}</td></tr>`;
    }).join('');
  }
  renderHours();
  setInterval(renderHours, 60000);

  // --------------------------------------------------------------- bag
  const bag = JSON.parse(localStorage.getItem('franique-bag') || '{}');
  const bagEl = $('[data-bag]'), scrim = $('[data-scrim]');
  function saveBag() { localStorage.setItem('franique-bag', JSON.stringify(bag)); renderBag(); }
  function renderBag() {
    const items = Object.entries(bag).filter(([s, q]) => bySlug[s] && q > 0);
    const count = items.reduce((n, [, q]) => n + q, 0);
    $('[data-bag-count]').textContent = count;
    $('[data-bag-total]').textContent = money(items.reduce((t, [s, q]) => t + (bySlug[s].price || 0) * q, 0));
    $('[data-bag-list]').innerHTML = items.length ? items.map(([s, q]) => {
      const p = bySlug[s];
      return `<li><img src="${p.img || LOGO}" alt=""><div><h4>${esc(p.name)}</h4><div class="bag__qty"><button data-dec="${s}" aria-label="Remove one">−</button>${q}<button data-inc="${s}" aria-label="Add one">+</button></div></div><strong>${money(p.price * q)}</strong></li>`;
    }).join('') : '<li class="bag__empty">Your bag is empty, for now.</li>';
  }
  $('[data-bag-list]').addEventListener('click', e => {
    const inc = e.target.dataset.inc, dec = e.target.dataset.dec;
    if (inc) bag[inc]++;
    if (dec) { bag[dec]--; if (bag[dec] <= 0) delete bag[dec]; }
    if (inc || dec) saveBag();
  });
  function openBag() { bagEl.classList.add('is-open'); scrim.classList.add('is-on'); lenis?.stop(); }
  function closeBag() { bagEl.classList.remove('is-open'); scrim.classList.remove('is-on'); lenis?.start(); }
  $('[data-open-bag]').addEventListener('click', openBag);
  $('[data-close-bag]').addEventListener('click', closeBag);
  scrim.addEventListener('click', closeBag);

  function addToBag(slug, fromEl) {
    const p = bySlug[slug];
    if (!p || p.price == null) return;
    bag[slug] = (bag[slug] || 0) + 1;
    saveBag();
    const btn = $('[data-open-bag]');
    // Fly a thumbnail into the bag
    if (fromEl && hasGsap && !reduce) {
      const a = fromEl.getBoundingClientRect(), b = btn.getBoundingClientRect();
      const fly = Object.assign(document.createElement('img'), { src: p.img || LOGO, className: 'fly' });
      document.body.appendChild(fly);
      gsap.set(fly, { left: a.left + a.width / 2 - 35, top: a.top + a.height / 2 - 35 });
      gsap.timeline({ onComplete: () => { fly.remove(); btn.classList.remove('bump'); void btn.offsetWidth; btn.classList.add('bump'); } })
        .to(fly, { left: b.left + b.width / 2 - 35, duration: .9, ease: 'power2.inOut' }, 0)
        .to(fly, { top: b.top + b.height / 2 - 35, duration: .9, ease: 'back.in(1.4)' }, 0)
        .to(fly, { scale: .25, opacity: .2, duration: .9, ease: 'power2.in' }, 0);
    } else { btn.classList.add('bump'); }
  }
  renderBag();

  // ------------------------------------------------------------- quick view
  const quick = $('[data-quick]');
  let quickSlug = null;
  function openQuick(slug) {
    const p = bySlug[slug];
    quickSlug = slug;
    const img = $('[data-q-img]');
    img.src = p.img || LOGO; img.alt = p.name;
    $('[data-q-cat]').textContent = `${p.category}${p.size ? ' · ' + p.size.replace('oz', ' oz') : ''}`;
    $('[data-q-name]').textContent = p.name;
    $('[data-q-price]').textContent = p.price == null ? 'Out of stock' : money(p.price);
    $('[data-q-desc]').innerHTML = fmtDesc(p.botanical);
    const add = $('[data-q-add]');
    add.disabled = p.price == null;
    add.textContent = p.price == null ? 'Back soon' : 'Add to bag';
    quick.showModal();
    lenis?.stop();
  }
  $('[data-q-add]').addEventListener('click', e => { addToBag(quickSlug, e.currentTarget); });
  $$('dialog').forEach(d => {
    d.addEventListener('close', () => { lenis?.start(); d.querySelectorAll('video').forEach(v => v.pause()); });
    d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
  });

  // ------------------------------------------------------------------ shop
  const CATS = ['All', 'Extracts & Blends', 'Leaves & Herbs', 'Flowers', 'Roots, Barks & Berries', 'Powders'];
  const state = { cat: 'All', q: '', sort: 'featured', shown: 12 };
  const grid = $('[data-grid]');
  $('[data-count-products]').textContent = products.length;
  $('[data-chips]').innerHTML = CATS.map(c => {
    const n = c === 'All' ? products.length : products.filter(p => p.category === c).length;
    return `<button class="chip ${c === 'All' ? 'is-active' : ''}" role="tab" data-cat="${esc(c)}">${esc(c)} <sup>${n}</sup></button>`;
  }).join('');

  function filtered() {
    const q = state.q.trim().toLowerCase();
    let list = products.filter(p => (state.cat === 'All' || p.category === state.cat) &&
      (!q || p.name.toLowerCase().includes(q) || p.botanical.toLowerCase().includes(q)));
    const priced = p => p.price ?? Infinity;
    if (state.sort === 'az') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (state.sort === 'low') list = [...list].sort((a, b) => priced(a) - priced(b));
    if (state.sort === 'high') list = [...list].sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    return list;
  }
  function cardHTML(p) {
    const out = p.price == null;
    return `<article class="card ${out ? 'is-out' : ''}" data-slug="${p.slug}" tabindex="0" aria-label="${esc(p.name)}">
      <div class="card__inner">
        <div class="card__img">${out ? '<span class="badge">Back soon</span>' : ''}${imgTag(p)}
          ${out ? '' : `<button class="card__add" data-add="${p.slug}" aria-label="Add ${esc(p.name)} to bag">+</button>`}
        </div>
        <div class="card__meta">
          <div><h3 class="card__name">${esc(p.name)}</h3><p class="card__sub">${esc(subtitle(p))}</p></div>
          <div class="card__price">${out ? '—' : money(p.price)}<span class="card__size">${p.size ? p.size.replace('oz', ' oz') : ''}</span></div>
        </div>
      </div>
    </article>`;
  }
  function renderGrid(animateAll = true) {
    const list = filtered();
    const prevCount = grid.children.length;
    const slice = list.slice(0, state.shown);
    grid.innerHTML = slice.length ? slice.map(cardHTML).join('') : `<p class="empty">Nothing matches "${esc(state.q)}". Try another herb?</p>`;
    $('[data-showing]').textContent = list.length ? `Showing ${slice.length} of ${list.length}` : '';
    $('[data-more]').style.display = list.length > state.shown ? '' : 'none';
    if (hasGsap && !reduce) {
      const cards = $$('.card', grid).slice(animateAll ? 0 : prevCount);
      gsap.fromTo(cards, { y: 40, opacity: 0, rotateX: -8 }, { y: 0, opacity: 1, rotateX: 0, duration: .8, ease: 'expo.out', stagger: .045, overwrite: true });
    }
    if (hasGsap) ScrollTrigger.refresh();
  }
  $('[data-chips]').addEventListener('click', e => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    $$('.chip', $('[data-chips]')).forEach(c => c.classList.toggle('is-active', c === b));
    state.cat = b.dataset.cat; state.shown = 12; renderGrid();
  });
  let t;
  $('[data-search]').addEventListener('input', e => { clearTimeout(t); t = setTimeout(() => { state.q = e.target.value; state.shown = 12; renderGrid(); }, 160); });
  $('[data-sort]').addEventListener('change', e => { state.sort = e.target.value; renderGrid(); });
  $('[data-more]').addEventListener('click', () => { state.shown += 12; renderGrid(false); });
  grid.addEventListener('click', e => {
    const add = e.target.closest('[data-add]');
    if (add) { e.stopPropagation(); addToBag(add.dataset.add, add); return; }
    const card = e.target.closest('.card'); if (card) openQuick(card.dataset.slug);
  });
  grid.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('card')) openQuick(e.target.dataset.slug); });
  // 3D tilt + light that follows the pointer
  if (fine && !reduce) {
    grid.addEventListener('pointermove', e => {
      const card = e.target.closest('.card'); if (!card) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.querySelector('.card__inner').style.transform = `rotateY(${(x - .5) * 10}deg) rotateX(${(.5 - y) * 10}deg)`;
      const img = card.querySelector('.card__img');
      img.style.setProperty('--mx', `${x * 100}%`); img.style.setProperty('--my', `${y * 100}%`);
    });
    grid.addEventListener('pointerout', e => {
      const card = e.target.closest('.card');
      if (card && !card.contains(e.relatedTarget)) card.querySelector('.card__inner').style.transform = '';
    });
  }
  renderGrid();

  // ---------------------------------------------------------------- finder
  const CARE = [
    ['sleep-care-extract', 'Restful sleep'], ['relax-care-extract', 'Relaxation'], ['calm-care-extract', 'Calm'],
    ['mood-care-extract', 'Mood'], ['memory-care-extract', 'Memory'], ['tummy-care-extract', 'Digestion'],
    ['spring-care-extract', 'Seasonal'], ['immune-care', 'Immunity'], ['balance-care', 'Balance'],
    ['circulation-care-extract', 'Circulation'], ['mineral-care-extract', 'Minerals'], ['female-care-extract', "Women's care"],
    ['male-care-extract', "Men's care"], ['prostrate-care-extract', 'Prostate'], ['love-care-extract', 'Love & vitality'],
  ].filter(([s]) => bySlug[s]);
  $('[data-finder-chips]').innerHTML = CARE.map(([s, label], i) => `<button class="chip ${i === 0 ? 'is-active' : ''}" data-care="${s}">${esc(label)}</button>`).join('');
  let careSlug = null;
  function showCare(slug, animate = true) {
    careSlug = slug;
    const p = bySlug[slug];
    const fill = () => {
      const img = $('[data-finder-img]');
      img.src = p.img || LOGO; img.alt = p.name;
      $('[data-finder-kicker]').textContent = `${p.size ? p.size.replace('oz', ' oz') + ' · ' : ''}House extract blend`;
      $('[data-finder-name]').textContent = p.name;
      const ing = ingredients(p);
      $('[data-finder-desc]').textContent = ing ? `Made with ${ing}.` : 'One of our house extract blends. Ask us in store about what goes into it.';
      $('[data-finder-price]').textContent = p.price == null ? 'Back soon' : money(p.price);
      $('[data-finder-add]').disabled = p.price == null;
    };
    if (!animate || !hasGsap || reduce) return fill();
    const card = $('[data-finder-card]');
    gsap.timeline()
      .to(card, { rotateY: -12, y: 20, opacity: 0, duration: .35, ease: 'power2.in', transformPerspective: 1200 })
      .add(fill)
      .fromTo(card, { rotateY: 12, y: 20, opacity: 0 }, { rotateY: 0, y: 0, opacity: 1, duration: .7, ease: 'expo.out', transformPerspective: 1200 })
      .fromTo('[data-finder-img]', { scale: 1.2 }, { scale: 1, duration: 1.2, ease: 'expo.out' }, '<');
  }
  $('[data-finder-chips]').addEventListener('click', e => {
    const b = e.target.closest('[data-care]'); if (!b || b.dataset.care === careSlug) return;
    $$('.chip', $('[data-finder-chips]')).forEach(c => c.classList.toggle('is-active', c === b));
    showCare(b.dataset.care);
  });
  $('[data-finder-add]').addEventListener('click', e => addToBag(careSlug, e.currentTarget));
  $('[data-finder-more]').addEventListener('click', () => openQuick(careSlug));
  if (CARE.length) showCare(CARE[0][0], false);

  // --------------------------------------------------------------- journal
  const reel = $('[data-reel]');
  reel.innerHTML = blog.map((b, i) => `
    <article class="clip" data-clip="${i}" data-cursor="Play">
      <div class="clip__media"><img src="${b.poster}" alt="" loading="lazy"><span class="clip__play"></span></div>
      <h3>${esc(b.title)}</h3><p>Video · Jul 2025</p>
    </article>`).join('') + `
    <article class="clip clip--text" data-cursor="Read">
      <a href="https://www.franique4u.com/post/shop-local-unique-art-and-herbal-goods-at-franique" target="_blank" rel="noopener" style="text-decoration:none">
      <div class="clip__media"><img src="assets/img/site/blog-first-post.webp" alt="" loading="lazy"></div>
      <h3>Shop local: unique art &amp; herbal goods</h3><p>Article · Jan 2025</p></a>
    </article>`;
  let drag = null, moved = false;
  reel.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; drag = { x: e.clientX, s: reel.scrollLeft }; moved = false; });
  addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 5) { moved = true; reel.classList.add('is-drag'); }
    reel.scrollLeft = drag.s - dx;
  });
  addEventListener('pointerup', () => { drag = null; setTimeout(() => reel.classList.remove('is-drag'), 0); });
  reel.addEventListener('click', e => {
    if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; return; }
    const c = e.target.closest('[data-clip]'); if (!c) return;
    const b = blog[+c.dataset.clip];
    openLightbox(`<video src="${b.video}" poster="${b.poster}" controls autoplay playsinline></video>
      <p class="lightbox__caption">${esc(b.title)}<a href="${b.url}" target="_blank" rel="noopener">Read the post on franique4u.com ↗</a></p>`);
  }, true);
  if (fine) {
    reel.addEventListener('pointerover', e => {
      const c = e.target.closest('[data-clip]'); if (!c || c.querySelector('video')) return;
      const v = Object.assign(document.createElement('video'), { src: blog[+c.dataset.clip].video, muted: true, loop: true, playsInline: true, preload: 'none' });
      c.querySelector('.clip__media').insertBefore(v, c.querySelector('.clip__play'));
      v.play().then(() => c.classList.add('is-playing')).catch(() => {});
    });
    reel.addEventListener('pointerout', e => {
      const c = e.target.closest('[data-clip]');
      if (!c || c.contains(e.relatedTarget)) return;
      const v = c.querySelector('video');
      c.classList.remove('is-playing');
      if (v) setTimeout(() => { if (!c.classList.contains('is-playing')) v.remove(); }, 500);
    });
  }

  // -------------------------------------------------------------- lightbox
  const lb = $('[data-lightbox-dialog]');
  function openLightbox(html) { $('[data-lightbox-stage]').innerHTML = html; lb.showModal(); lenis?.stop(); }
  $$('[data-lightbox]').forEach(f => f.addEventListener('click', () => {
    openLightbox(`<img src="${f.dataset.lightbox}" alt="${esc(f.querySelector('img').alt)}"><p class="lightbox__caption">${esc(f.querySelector('figcaption').firstChild.textContent.trim())}</p>`);
  }));

  // ------------------------------------------------------------- contact
  $('[data-contact]').addEventListener('submit', e => {
    e.preventDefault();
    const f = e.currentTarget;
    let ok = true;
    $$('[required]', f).forEach(i => {
      const bad = !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value));
      i.closest('.field').classList.toggle('is-invalid', bad);
      ok = ok && !bad;
    });
    if (!ok) { hasGsap && gsap.fromTo(f.querySelector('button'), { x: -8 }, { x: 0, duration: .5, ease: 'elastic.out(1, .3)' }); return; }
    $('[data-thanks]').style.display = 'block';
    f.querySelector('button[type=submit]').disabled = true;
    hasGsap && gsap.from('[data-thanks]', { y: 20, opacity: 0, duration: .8, ease: 'expo.out' });
  });

  // -------------------------------------------------------- cursor & magnets
  if (fine && !reduce && hasGsap) {
    const cur = $('.cursor'), label = $('.cursor__label');
    const xTo = gsap.quickTo(cur, 'x', { duration: .35, ease: 'power3' });
    const yTo = gsap.quickTo(cur, 'y', { duration: .35, ease: 'power3' });
    addEventListener('pointermove', e => { xTo(e.clientX); yTo(e.clientY); });
    document.addEventListener('pointerover', e => {
      const lab = e.target.closest('[data-cursor]');
      const hov = e.target.closest('a, button, .card, select, input, textarea');
      cur.classList.toggle('is-label', !!lab);
      cur.classList.toggle('is-hover', !lab && !!hov);
      label.textContent = lab ? lab.dataset.cursor : '';
    });
    $$('.magnetic').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * .3, y: (e.clientY - r.top - r.height / 2) * .35, duration: .5, ease: 'power3' });
      });
      el.addEventListener('pointerleave', () => gsap.to(el, { x: 0, y: 0, duration: .8, ease: 'elastic.out(1, .35)' }));
    });
  }

  // ===================================================== scroll choreography
  const loader = $('.loader');
  if (!hasGsap || reduce) {
    loader.remove();
    document.body.classList.remove('is-loading');
    $$('.manifesto__text').forEach(el => el.style.opacity = 1);
    $$('[data-counter]').forEach(el => el.textContent = el.dataset.counter);
    return;
  }

  // Split manifesto into words for the scroll-fill effect
  $$('[data-words]').forEach(el => { el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' '); });
  const wm = $('[data-wordmark]');
  wm.innerHTML = [...wm.textContent].map(c => `<span class="ch">${c}</span>`).join('');

  // The intro and hero choreography assume we start at the top
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  // Intro: logo → curtain lifts → hero title rises
  lenis?.stop();
  const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
  intro
    .to('.loader__logo', { opacity: 1, scale: 1, rotate: 0, duration: 1.1 })
    .to('.loader__word', { opacity: 1, y: 0, duration: .8 }, '-=.6')
    .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: 1.1, ease: 'expo.inOut' }, '+=.25')
    .fromTo('.hero__media img', { scale: 1.35 }, { scale: 1.18, duration: 2.2 }, '<')
    .from('.hero__title .line > span', { yPercent: 110, duration: 1.3, stagger: .12 }, '-=1.4')
    .from('.hero__eyebrow, .hero__lede, .hero__cta > *', { y: 30, opacity: 0, duration: 1, stagger: .08 }, '-=1')
    .from('.hero__seal', { scale: .4, opacity: 0, rotate: -90, duration: 1.4 }, '-=1.1')
    .from('.nav > *', { y: -40, opacity: 0, duration: 1, stagger: .08 }, '-=1.2')
    .add(() => { loader.remove(); document.body.classList.remove('is-loading'); lenis?.start(); });

  // Hero: image shrinks into a rounded card and sinks as you scroll away
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
    .to('[data-hero-media]', { clipPath: 'inset(6% 4% 14% 4% round 36px)', ease: 'none' }, 0)
    .to('.hero__media img', { scale: 1.02, yPercent: 8, ease: 'none' }, 0)
    .to('.hero__content', { yPercent: -40, opacity: 0, ease: 'none' }, 0)
    .to('.hero__seal', { rotate: 120, yPercent: -60, opacity: 0, ease: 'none' }, 0);

  // Marquee drifts constantly and leans into scroll velocity
  const track = $('[data-marquee]');
  const loop = gsap.to(track, { xPercent: -50, duration: 40, ease: 'none', repeat: -1 });
  ScrollTrigger.create({
    onUpdate: self => {
      const boost = gsap.utils.clamp(1, 6, 1 + Math.abs(self.getVelocity()) / 400);
      gsap.to(loop, { timeScale: boost, duration: .25, overwrite: true, onComplete: () => gsap.to(loop, { timeScale: 1, duration: 1.2 }) });
    },
  });

  // Manifesto: words fill in as you read
  gsap.to('.manifesto__text .w', {
    opacity: 1, stagger: .08, ease: 'none',
    scrollTrigger: { trigger: '.manifesto', start: 'top 70%', end: 'bottom 60%', scrub: true },
  });
  $$('[data-float]').forEach(el => gsap.fromTo(el, { y: 120 * (+el.dataset.float || 1), rotate: -20 }, {
    y: -120 * (+el.dataset.float || 1), rotate: 20, ease: 'none',
    scrollTrigger: { trigger: '.manifesto', start: 'top bottom', end: 'bottom top', scrub: true },
  }));

  // Headings rise line by line
  $$('.display:not(.hero__title):not(.art__title)').forEach(h => {
    SplitText.create(h, {
      type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: s => gsap.from(s.lines, { yPercent: 105, duration: 1.2, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: h, start: 'top 85%' } }),
    });
  });
  $$('.eyebrow:not(.hero__eyebrow)').forEach(el => gsap.from(el, { opacity: 0, x: -20, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));

  const mm = gsap.matchMedia();

  // Store tour: pinned horizontal walk (desktop/tablet)
  mm.add('(min-width: 761px)', () => {
    const tour = $('[data-tour]');
    const dist = () => tour.scrollWidth - innerWidth;
    const tween = gsap.to(tour, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '.tour', pin: true, start: 'top top', end: () => '+=' + dist(), scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 },
    });
    $$('.tour__img img').forEach(img => gsap.fromTo(img, { xPercent: -16 }, {
      xPercent: 0, ease: 'none',
      scrollTrigger: { trigger: img.closest('figure'), containerAnimation: tween, start: 'left right', end: 'right left', scrub: true },
    }));
    $$('.tour__panel').forEach(f => gsap.from(f, {
      rotate: 4, y: 60, opacity: .3, ease: 'none',
      scrollTrigger: { trigger: f, containerAnimation: tween, start: 'left 95%', end: 'left 55%', scrub: true },
    }));
  });
  mm.add('(max-width: 760px)', () => {
    $$('.tour__panel').forEach(f => gsap.from(f, { y: 60, opacity: 0, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: f, start: 'top 85%' } }));
  });

  // Care finder slides up over the shop like a sheet
  gsap.from('.finder__stage', { y: 120, rotate: 3, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.finder', start: 'top 70%' } });
  gsap.from('.finder__chips .chip', { y: 20, opacity: 0, stagger: .03, duration: .8, ease: 'expo.out', scrollTrigger: { trigger: '.finder__chips', start: 'top 85%' } });

  // Art: title slides apart, frames open like windows
  gsap.from('.art__title span', { xPercent: i => (i ? 30 : -30), opacity: 0, duration: 1.4, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: '.art', start: 'top 70%' } });
  $$('.art__piece').forEach(piece => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: piece, start: 'top 90%', end: 'center 50%', scrub: 1 } });
    tl.to(piece.querySelector('.art__frame'), { clipPath: 'inset(0% 0% 0% 0% round 22px)', ease: 'none' }, 0)
      .to(piece.querySelector('img'), { scale: 1, ease: 'none' }, 0);
  });

  // Story: parallax backdrop + counters
  gsap.fromTo('[data-story-media] img', { yPercent: -10 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.story', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.from('.story__card', { y: 100, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.story', start: 'top 60%' } });
  $$('[data-counter]').forEach(el => {
    const o = { v: 0 };
    gsap.to(o, { v: +el.dataset.counter, duration: 2, ease: 'power3.out', onUpdate: () => el.textContent = Math.round(o.v), scrollTrigger: { trigger: el, start: 'top 85%' } });
  });

  // Journal reel glides in from the right
  gsap.from('.clip', { x: 160, opacity: 0, duration: 1.3, ease: 'expo.out', stagger: .06, scrollTrigger: { trigger: '.reel', start: 'top 80%' } });

  // Visit & contact
  gsap.from('.visit__map', { clipPath: 'inset(0 0 0 100% round 28px)', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: '.visit', start: 'top 70%' } });
  gsap.from('.hours tr', { opacity: 0, x: -20, stagger: .05, duration: .8, ease: 'expo.out', scrollTrigger: { trigger: '.hours', start: 'top 85%' } });
  $$('[data-parallax]').forEach(el => gsap.fromTo(el.querySelector('img'), { yPercent: +el.dataset.parallax }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } }));

  // Footer: wordmark letters spring up, logo rolls in
  gsap.from('.footer__wordmark .ch', { yPercent: 100, opacity: 0, rotate: 8, stagger: .05, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.footer__wordmark', start: 'top 95%' } });
  gsap.from('[data-spin]', { rotate: -180, x: -60, opacity: 0, duration: 1.6, ease: 'expo.out', scrollTrigger: { trigger: '.footer', start: 'top 85%' } });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
