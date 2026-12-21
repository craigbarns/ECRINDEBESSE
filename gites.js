/* Pages gîtes : calendrier des disponibilités (choix des dates) et galerie photos */
(() => {
  'use strict';

  // ---------- Galerie photos ----------
  const lb = document.getElementById('lightbox');
  const photosEl = document.getElementById('gite-photos');
  if (lb && photosEl) {
    const photos = JSON.parse(photosEl.textContent || '[]');
    const img = document.getElementById('lb-img'), cap = document.getElementById('lb-cap');
    let index = 0;
    const show = (i) => {
      index = (i + photos.length) % photos.length;
      img.src = photos[index].src; img.alt = photos[index].legende;
      cap.textContent = `${photos[index].legende} · ${index + 1} / ${photos.length}`;
      [index + 1, index - 1].forEach(j => { const p = photos[(j + photos.length) % photos.length]; if (p) new Image().src = p.src; });
    };
    document.querySelectorAll('[data-photo]').forEach(b => b.addEventListener('click', () => {
      show(+b.dataset.photo); lb.showModal();
      if (b.dataset.photo === '4' && photos.length > 5) show(4);
    }));
    lb.querySelector('[data-lb-close]').addEventListener('click', () => lb.close());
    lb.querySelector('[data-lb-prev]').addEventListener('click', () => show(index - 1));
    lb.querySelector('[data-lb-next]').addEventListener('click', () => show(index + 1));
    lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') show(index + 1);
      if (e.key === 'ArrowLeft') show(index - 1);
    });
    let x0 = null;
    lb.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  // ---------- Calendrier ----------
  const cal = document.querySelector('[data-calendar]');
  const bookingsEl = document.getElementById('gite-bookings');
  if (!cal || !bookingsEl) return;
  const bookings = JSON.parse(bookingsEl.textContent || '[]');
  const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
  const JOURS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  const pad = (n) => String(n).padStart(2, '0');
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const fr = (s) => { const d = parse(s); return `${d.getDate() === 1 ? '1er' : d.getDate()} ${MOIS[d.getMonth()].toLowerCase()} ${d.getFullYear()}`; };

  // Nuits réservées : de la date d'arrivée (incluse) à la date de départ (exclue)
  const bookedNights = new Set();
  bookings.forEach(b => { for (let d = parse(b.debut); iso(d) < b.fin; d = addDays(d, 1)) bookedNights.add(iso(d)); });
  const isBooked = (s) => bookedNights.has(s);
  const todayIso = iso(new Date());

  const monthsBox = cal.querySelector('.cal-months');
  const range = cal.querySelector('.cal-range');
  const selBox = cal.querySelector('.cal-selection');
  const selText = cal.querySelector('.cal-sel-text');
  const request = cal.querySelector('.cal-request');
  const slug = cal.dataset.slug;
  let start = new Date(); start = new Date(start.getFullYear(), start.getMonth(), 1);
  const visible = () => (window.matchMedia('(max-width: 760px)').matches ? 1 : 2);
  let arrival = null, departure = null;

  const nightsFree = (a, b) => { for (let d = parse(a); iso(d) < b; d = addDays(d, 1)) if (isBooked(iso(d))) return false; return true; };

  const state = (s) => {
    const prev = iso(addDays(parse(s), -1));
    if (s < todayIso) return 'past';
    if (isBooked(s) && isBooked(prev)) return 'booked';
    if (isBooked(s)) return 'start';      // arrivée d'une réservation : départ possible ce jour-là
    if (isBooked(prev)) return 'end';     // départ d'une réservation : arrivée possible ce jour-là
    return 'free';
  };

  const render = () => {
    monthsBox.innerHTML = '';
    const n = visible();
    for (let k = 0; k < n; k++) {
      const m = new Date(start.getFullYear(), start.getMonth() + k, 1);
      const box = document.createElement('div');
      box.className = 'cal-month';
      box.innerHTML = `<p class="cal-title">${MOIS[m.getMonth()]} ${m.getFullYear()}</p><div class="cal-grid" role="grid">${JOURS.map(j => `<span class="cal-dow" aria-hidden="true">${j}</span>`).join('')}</div>`;
      const grid = box.querySelector('.cal-grid');
      const offset = (m.getDay() + 6) % 7;
      for (let i = 0; i < offset; i++) grid.insertAdjacentHTML('beforeend', '<span class="cal-empty"></span>');
      const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
      for (let d = 1; d <= days; d++) {
        const s = iso(new Date(m.getFullYear(), m.getMonth(), d));
        const st = state(s);
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `cal-day is-${st}`;
        b.textContent = d;
        b.dataset.date = s;
        const label = { past: 'passé', booked: 'réservé', start: 'arrivée de voyageurs, départ possible', end: 'départ de voyageurs, arrivée possible', free: 'disponible' }[st];
        b.setAttribute('aria-label', `${fr(s)}, ${label}`);
        if (st === 'past' || st === 'booked') b.disabled = true;
        if (s === todayIso) b.classList.add('is-today');
        if (arrival && s === arrival) b.classList.add('is-sel', 'is-sel-start');
        if (departure && s === departure) b.classList.add('is-sel', 'is-sel-end');
        if (arrival && departure && s > arrival && s < departure) b.classList.add('is-range');
        grid.appendChild(b);
      }
      monthsBox.appendChild(box);
    }
    const last = new Date(start.getFullYear(), start.getMonth() + n - 1, 1);
    range.textContent = n === 1 ? `${MOIS[start.getMonth()]} ${start.getFullYear()}` : `${MOIS[start.getMonth()]} – ${MOIS[last.getMonth()]} ${last.getFullYear()}`;
    cal.querySelector('[data-cal-prev]').disabled = start <= new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    updateSelection();
  };

  const updateSelection = () => {
    if (!arrival) { selBox.hidden = true; return; }
    selBox.hidden = false;
    if (!departure) {
      selText.textContent = `Arrivée le ${fr(arrival)}. Choisissez maintenant votre jour de départ.`;
      request.hidden = true;
      return;
    }
    const nights = Math.round((parse(departure) - parse(arrival)) / 864e5);
    selText.textContent = `Du ${fr(arrival)} au ${fr(departure)} · ${nights} nuit${nights > 1 ? 's' : ''}`;
    request.hidden = false;
    request.href = `/?demande=${encodeURIComponent(slug)}&arrivee=${arrival}&depart=${departure}#contact`;
  };

  monthsBox.addEventListener('click', e => {
    const b = e.target.closest('.cal-day');
    if (!b || b.disabled) return;
    const s = b.dataset.date, st = state(s);
    if (!arrival || departure || s <= arrival) {
      if (st === 'start') return; // la nuit de ce jour est déjà réservée
      arrival = s; departure = null;
    } else if (nightsFree(arrival, s)) {
      departure = s;
    } else {
      if (st === 'start') return;
      arrival = s; departure = null;
    }
    render();
  });
  cal.querySelector('.cal-reset').addEventListener('click', () => { arrival = departure = null; render(); });
  cal.querySelector('[data-cal-prev]').addEventListener('click', () => { start = new Date(start.getFullYear(), start.getMonth() - visible(), 1); const now = new Date(new Date().getFullYear(), new Date().getMonth(), 1); if (start < now) start = now; render(); });
  cal.querySelector('[data-cal-next]').addEventListener('click', () => { start = new Date(start.getFullYear(), start.getMonth() + visible(), 1); render(); });
  window.matchMedia('(max-width: 760px)').addEventListener('change', render);
  render();
})();
