// Picture effects and small interactions, set up per page.
// Each init returns a cleanup so page transitions stay clean.

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canHover = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const VIOLET = '#a78bfa';

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const i = new Image();
    i.decoding = 'async';
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
}

/* Static: the picture shows as violet dot static. Hover dissolves it, dot by dot, into the real image. */
export function initStatic(root: HTMLElement): () => void {
  const img = root.querySelector('img')!;
  const cv = root.querySelector('canvas')!;
  const cx = cv.getContext('2d')!;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let dots: { x: number; y: number; k: number; r: number }[] = [];
  let W = 0, H = 0, prog = 0, goal = 0, raf = 0, visible = false, mx = -999, my = -999, alive = true;
  const still = reduced();

  const build = async () => {
    const src = await loadImage(img.currentSrc || img.src).catch(() => null);
    if (!src || !alive) return;
    const r = root.getBoundingClientRect();
    W = r.width; H = r.height;
    if (!W || !H) return;
    cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const o = document.createElement('canvas');
    o.width = Math.round(W); o.height = Math.round(H);
    const oc = o.getContext('2d')!;
    const sc = Math.max(W / src.width, H / src.height);
    oc.drawImage(src, (W - src.width * sc) / 2, (H - src.height * sc) / 2, src.width * sc, src.height * sc);
    const d = oc.getImageData(0, 0, o.width, o.height).data;
    const s = W < 520 ? 4 : 5;
    dots = [];
    for (let y = 0; y < H; y += s) for (let x = 0; x < W; x += s) {
      const k = ((y | 0) * o.width + (x | 0)) * 4;
      const l = (d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11) / 255;
      if (l * 16 > BAYER[(y / s | 0) % 4][(x / s | 0) % 4] + 0.5) dots.push({ x, y, k: Math.random(), r: s * 0.36 });
    }
    root.classList.add('ready');
    if (still) draw(); else loop();
  };

  const draw = () => {
    cx.clearRect(0, 0, W, H);
    if (prog >= 0.999) { img.style.opacity = '1'; return; }
    cx.fillStyle = VIOLET;
    for (const p of dots) {
      const edge = (p.k - prog * 1.15) / 0.15;
      if (edge < 0) continue;
      let j = still ? 0 : 0.7;
      if (edge < 1) { j += 6 * (1 - edge); if (Math.random() < 0.5 * (1 - edge)) continue; }
      const dx = p.x - mx, dy = p.y - my, dd = dx * dx + dy * dy;
      if (dd < 4500) { const f = 1 - dd / 4500; j += 8 * f; if (Math.random() < f * 0.85) continue; }
      cx.globalAlpha = still ? 1 : 0.55 + Math.random() * 0.45;
      cx.fillRect(p.x + (Math.random() - 0.5) * j - p.r, p.y + (Math.random() - 0.5) * j - p.r, p.r * 2, p.r * 2);
    }
    cx.globalAlpha = 1;
    img.style.opacity = String(Math.min(1, prog * 1.3));
  };

  const loop = () => {
    cancelAnimationFrame(raf);
    const tick = () => {
      prog += (goal - prog) * 0.035;
      if (Math.abs(goal - prog) < 0.002) prog = goal;
      draw();
      if (visible && !(prog === 1 && goal === 1)) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };

  const enter = () => { goal = 1; if (still) { prog = 1; draw(); } else loop(); };
  const leave = () => { goal = 0; mx = my = -999; if (still) { prog = 0; draw(); } else loop(); };
  const move = (e: PointerEvent) => { const r = root.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; };

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (!canHover()) goal = e.intersectionRatio > 0.55 ? 1 : 0;
    if (visible && dots.length && !still) loop();
  }, { threshold: [0, 0.55] });
  io.observe(root);

  if (canHover()) {
    root.addEventListener('pointerenter', enter);
    root.addEventListener('pointerleave', leave);
    root.addEventListener('pointermove', move);
  }
  let rt: number;
  const resize = () => { clearTimeout(rt); rt = window.setTimeout(build, 200); };
  window.addEventListener('resize', resize);
  build();

  return () => {
    alive = false; cancelAnimationFrame(raf); io.disconnect();
    window.removeEventListener('resize', resize);
    root.removeEventListener('pointerenter', enter); root.removeEventListener('pointerleave', leave); root.removeEventListener('pointermove', move);
  };
}

/* Survey grid: the photo is uncovered square by square, then a crosshair reads out grid references. */
export function initSurvey(root: HTMLElement): () => void {
  const cells = root.querySelector<HTMLElement>('.cells');
  const xh = root.querySelector<HTMLElement>('.xh');
  if (cells && !cells.children.length) {
    const cols = 8, rows = 6;
    for (let i = 0; i < cols * rows; i++) {
      const c = document.createElement('i');
      c.style.transitionDelay = ((i % cols) + Math.floor(i / cols)) * 55 + 'ms';
      cells.appendChild(c);
    }
  }
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { root.classList.add('surveyed'); io.disconnect(); } }, { threshold: 0.35 });
  io.observe(root);
  if (reduced()) root.classList.add('surveyed');
  const w = Number(root.dataset.w || 24), h = Number(root.dataset.h || 18);
  const move = (e: PointerEvent) => {
    if (!xh) return;
    const r = root.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    xh.style.setProperty('--x', x + 'px'); xh.style.setProperty('--y', y + 'px');
    const c = xh.querySelector('.c')!;
    c.textContent = `E ${(x / r.width * w).toFixed(2)}  N ${((1 - y / r.height) * h).toFixed(2)}`;
    xh.classList.toggle('flip', x > r.width - 150);
  };
  if (canHover()) root.addEventListener('pointermove', move);
  return () => { io.disconnect(); root.removeEventListener('pointermove', move); };
}

/* Linework: the photo is drawn as violet lines first. Hover shows the photograph; leaving goes back to the drawing. */
export function initLinework(root: HTMLElement): () => void {
  const img = root.querySelector('img')!;
  const cv = root.querySelector('canvas')!;
  const cx = cv.getContext('2d')!;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let edges: [number, number, number][] = [], raf = 0, alive = true, drawn = false;

  const prep = async () => {
    const src = await loadImage(img.currentSrc || img.src).catch(() => null);
    if (!src || !alive) return;
    const r = root.getBoundingClientRect();
    if (!r.width) return;
    cv.width = r.width * dpr; cv.height = r.height * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const w = Math.round(r.width / 2), h = Math.round(r.height / 2);
    const o = document.createElement('canvas'); o.width = w; o.height = h;
    const oc = o.getContext('2d')!;
    const sc = Math.max(w / src.width, h / src.height);
    oc.drawImage(src, (w - src.width * sc) / 2, (h - src.height * sc) / 2, src.width * sc, src.height * sc);
    const d = oc.getImageData(0, 0, w, h).data;
    const L = (x: number, y: number) => { const k = (y * w + x) * 4; return d[k] * 0.3 + d[k + 1] * 0.59 + d[k + 2] * 0.11; };
    edges = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const gx = L(x + 1, y) - L(x - 1, y), gy = L(x, y + 1) - L(x, y - 1);
      if (gx * gx + gy * gy > 1400) edges.push([x * 2, y * 2, y * 2 + Math.random() * 60]);
    }
    edges.sort((a, b) => a[2] - b[2]);
    root.classList.add('ready');
    if (drawn || reduced()) paint(edges.length);
  };

  const paint = (n: number) => {
    const r = root.getBoundingClientRect();
    cx.clearRect(0, 0, r.width, r.height);
    cx.fillStyle = VIOLET;
    for (let i = 0; i < n && i < edges.length; i++) cx.fillRect(edges[i][0], edges[i][1], 1.4, 1.4);
  };

  const sketch = () => {
    if (drawn || !edges.length) return;
    drawn = true;
    if (reduced()) { paint(edges.length); return; }
    let i = 0;
    const per = Math.ceil(edges.length / 70);
    const step = () => { i += per; paint(i); if (i < edges.length) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  };

  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { sketch(); if (edges.length) io.disconnect(); } }, { threshold: 0.4 });
  prep().then(() => io.observe(root));

  const on = () => root.classList.add('photo');
  const off = () => root.classList.remove('photo');
  const tap = () => root.classList.toggle('photo');
  if (canHover()) { root.addEventListener('pointerenter', on); root.addEventListener('pointerleave', off); }
  else root.addEventListener('click', tap);

  return () => {
    alive = false; cancelAnimationFrame(raf); io.disconnect();
    root.removeEventListener('pointerenter', on); root.removeEventListener('pointerleave', off); root.removeEventListener('click', tap);
  };
}

/* Sortable table: click a column heading to sort by it. */
export function initSortable(table: HTMLTableElement): () => void {
  const body = table.tBodies[0];
  const heads = [...table.querySelectorAll<HTMLButtonElement>('thead button')];
  const fns: [HTMLButtonElement, () => void][] = [];
  heads.forEach((b, col) => {
    const fn = () => {
      const th = b.closest('th')!;
      const asc = th.getAttribute('aria-sort') === 'descending';
      table.querySelectorAll('th').forEach((t) => t.removeAttribute('aria-sort'));
      th.setAttribute('aria-sort', asc ? 'ascending' : 'descending');
      const rows = [...body.rows];
      rows.sort((a, c) => {
        const x = a.cells[col].dataset.v ?? a.cells[col].textContent!, y = c.cells[col].dataset.v ?? c.cells[col].textContent!;
        const nx = parseFloat(x), ny = parseFloat(y);
        const cmp = isNaN(nx) ? x.localeCompare(y) : nx - ny;
        return asc ? cmp : -cmp;
      });
      rows.forEach((r, i) => { r.style.setProperty('--i', String(i)); body.appendChild(r); });
      table.classList.remove('shuffled'); void table.offsetWidth; table.classList.add('shuffled');
    };
    b.addEventListener('click', fn); fns.push([b, fn]);
  });
  return () => fns.forEach(([b, fn]) => b.removeEventListener('click', fn));
}

/* Story: full-screen slides you tap through, like Spotify Wrapped. */
export function initStory(root: HTMLElement): () => void {
  const slides = [...root.querySelectorAll<HTMLElement>('[data-slide]')];
  const bars = [...root.querySelectorAll<HTMLElement>('.story-bars i')];
  const count = root.querySelector<HTMLElement>('[data-story-n]');
  const still = reduced();
  const LONG = ['k-run', 'k-fries', 'k-music'];
  let idx = 0, t0 = 0, elapsed = 0, raf = 0, held = false, suppress = false, paused = false, inView = false, focusPause = false, done = false;
  const dur = () => (LONG.some((c) => slides[idx].classList.contains(c)) ? 15000 : 8500);

  const show = (n: number, fromUser = false) => {
    idx = Math.max(0, Math.min(slides.length - 1, n));
    slides.forEach((s, i) => {
      s.classList.toggle('is-active', i === idx);
      s.classList.toggle('is-past', i < idx);
      s.toggleAttribute('inert', i !== idx);
      s.setAttribute('aria-hidden', String(i !== idx));
    });
    bars.forEach((b, i) => { b.style.width = i < idx ? '100%' : '0%'; });
    if (count) count.textContent = String(idx + 1);
    root.dataset.tone = [...slides[idx].classList].find((c) => c.startsWith('t-'))?.slice(2) || 'dark';
    document.documentElement.dataset.storyTone = root.dataset.tone;
    elapsed = 0; t0 = performance.now(); done = idx === slides.length - 1;
    if (fromUser) history.replaceState(null, '', '#' + slides[idx].id);
  };

  const tick = (now: number) => {
    if (!held && !paused && inView && !focusPause && !document.hidden && !still && !done) {
      elapsed += now - t0;
      const p = Math.min(1, elapsed / dur());
      if (bars[idx]) bars[idx].style.width = p * 100 + '%';
      if (p >= 1) show(idx + 1);
    }
    t0 = now;
    raf = requestAnimationFrame(tick);
  };

  const pauseBtn = root.querySelector<HTMLButtonElement>('[data-story-pause]');
  const setPaused = (v: boolean) => {
    paused = v;
    root.classList.toggle('paused', v);
    pauseBtn?.setAttribute('aria-pressed', String(v));
    pauseBtn?.setAttribute('aria-label', v ? 'Play the story' : 'Pause the story');
  };
  const togglePause = () => setPaused(!paused);
  const next = () => { if (idx < slides.length - 1) show(idx + 1, true); };
  const prev = () => show(idx - 1, true);

  const click = (e: MouseEvent) => {
    if (suppress) { suppress = false; return; }
    const t = e.target as HTMLElement;
    if (t.closest('a, button, table, input, [data-wrapped]')) return;
    const r = root.getBoundingClientRect();
    (e.clientX - r.left < r.width * 0.3 ? prev : next)();
  };
  let sx = 0, sy = 0, holdT = 0;
  const down = (e: PointerEvent) => { sx = e.clientX; sy = e.clientY; holdT = window.setTimeout(() => { held = true; root.classList.add('held'); }, 220); };
  const up = (e: PointerEvent) => {
    clearTimeout(holdT);
    const wasHeld = held; held = false; root.classList.remove('held');
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (e.pointerType !== 'mouse' && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { (dx < 0 ? next : prev)(); suppress = true; }
    if (wasHeld) suppress = true;
  };
  const key = (e: KeyboardEvent) => {
    if (!inView) return;
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (['input', 'textarea'].includes(tag)) return;
    if (e.key === ' ' || e.code === 'Space') { if ((document.activeElement as HTMLElement)?.closest('a, button:not([data-story-pause])')) return; e.preventDefault(); togglePause(); }
    if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
  };
  const fin = () => { focusPause = root.matches(':focus-within') && !!document.activeElement?.closest('table, [data-wrapped]'); };
  const enterTable = () => { focusPause = true; };
  const leaveTable = () => { focusPause = false; };

  root.addEventListener('click', click);
  root.addEventListener('pointerdown', down);
  window.addEventListener('pointerup', up);
  window.addEventListener('keydown', key);
  root.addEventListener('focusin', fin);
  root.addEventListener('focusout', fin);
  const pausers = [...root.querySelectorAll<HTMLElement>('.fries-wrap, [data-wrapped]')];
  pausers.forEach((el) => { el.addEventListener('pointerenter', enterTable); el.addEventListener('pointerleave', leaveTable); });
  pauseBtn?.addEventListener('click', togglePause);
  root.querySelector('[data-story-next]')?.addEventListener('click', next);
  root.querySelector('[data-story-prev]')?.addEventListener('click', prev);
  root.querySelector('[data-story-restart]')?.addEventListener('click', () => show(0, true));

  // Wrapped cards: tap to send the top card to the back
  root.querySelectorAll<HTMLElement>('[data-wrapped]').forEach((stack) => {
    stack.addEventListener('click', () => {
      const first = stack.querySelector('img');
      if (!first) return;
      first.classList.add('fly');
      setTimeout(() => { first.classList.remove('fly'); stack.appendChild(first); }, 380);
    });
  });

  const io = new IntersectionObserver(([e]) => { inView = e.intersectionRatio > 0.5; }, { threshold: [0, 0.5, 1] });
  io.observe(root);

  const start = slides.findIndex((s) => '#' + s.id === location.hash);
  show(start > -1 ? start : 0);
  if (start > -1) setTimeout(() => root.scrollIntoView({ behavior: 'instant' as ScrollBehavior }), 50);
  raf = requestAnimationFrame(tick);

  return () => {
    delete document.documentElement.dataset.storyTone;
    cancelAnimationFrame(raf); io.disconnect();
    root.removeEventListener('click', click); root.removeEventListener('pointerdown', down);
    window.removeEventListener('pointerup', up); window.removeEventListener('keydown', key);
    root.removeEventListener('focusin', fin); root.removeEventListener('focusout', fin);
    pausers.forEach((el) => { el.removeEventListener('pointerenter', enterTable); el.removeEventListener('pointerleave', leaveTable); });
  };
}
