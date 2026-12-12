// Site-wide behaviour: smooth scroll, reveals, counters, cursor, menu, previews and the email shortcut.
// Everything is set up on astro:page-load and torn down on astro:before-swap, so page transitions stay clean.
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { inject } from '@vercel/analytics';
import { startHero } from './hero';
import { initStatic, initSurvey, initLinework, initSortable, initStory } from './effects';

gsap.registerPlugin(ScrollTrigger);

const EMAIL = 'joshua.edo01@gmail.com';
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

let lenis: Lenis | null = null;
let cleanups: (() => void)[] = [];
let booted = false;

function on<K extends keyof WindowEventMap>(t: Window, ev: K, fn: (e: WindowEventMap[K]) => void, opts?: AddEventListenerOptions) {
  t.addEventListener(ev, fn as EventListener, opts);
  cleanups.push(() => t.removeEventListener(ev, fn as EventListener));
}

function toast(msg: string) {
  const el = document.querySelector<HTMLElement>('[data-toast]');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout((el as any)._t);
  (el as any)._t = setTimeout(() => el.classList.remove('on'), 2200);
}

async function copyEmail() {
  try {
    await navigator.clipboard.writeText(EMAIL);
    toast('Email copied: ' + EMAIL);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = EMAIL; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove();
    toast(ok ? 'Email copied: ' + EMAIL : EMAIL);
  }
}

/* ---------------------------------------------------------------- once per visit */
function bootOnce() {
  if (booted) return;
  booted = true;
  inject();

  if (!reduced()) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis?.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  // cursor (persists across pages)
  if (finePointer() && !reduced()) {
    const dot = document.querySelector<HTMLElement>('.cursor')!;
    const ring = document.querySelector<HTMLElement>('.cursor-ring')!;
    const pos = { x: -100, y: -100 }, r = { x: -100, y: -100 };
    window.addEventListener('mousemove', (e) => { pos.x = e.clientX; pos.y = e.clientY; dot.style.transform = `translate(${pos.x}px, ${pos.y}px)`; });
    gsap.ticker.add(() => {
      r.x += (pos.x - r.x) * 0.16; r.y += (pos.y - r.y) * 0.16;
      ring.style.transform = `translate(${r.x}px, ${r.y}px)`;
    });
    document.addEventListener('mouseover', (e) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('a, button, [data-cursor], [data-static], [data-linework], [data-survey]');
      ring.classList.toggle('hover', !!t);
      const lab = t?.closest<HTMLElement>('[data-cursor-label]')?.dataset.cursorLabel || '';
      ring.dataset.label = lab;
      ring.classList.toggle('label', !!lab);
    });
  }

  // E copies the email (ignored while typing)
  window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'e' || e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (['input', 'textarea', 'select'].includes(tag) || (document.activeElement as HTMLElement)?.isContentEditable) return;
    copyEmail();
  });

  // header: hide on scroll down, show on scroll up
  const hdr = document.querySelector<HTMLElement>('[data-hdr]');
  let last = 0;
  const onScroll = () => {
    const y = window.scrollY;
    hdr?.classList.toggle('is-solid', y > 40);
    if (!document.documentElement.classList.contains('menu-open')) hdr?.classList.toggle('is-hidden', y > last && y > 300);
    last = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true });

  // menu
  const btn = document.querySelector<HTMLButtonElement>('[data-menu-btn]');
  const overlay = document.querySelector<HTMLElement>('[data-overlay]');
  const label = document.querySelector<HTMLElement>('[data-menu-label]');
  const setMenu = (open: boolean) => {
    document.documentElement.classList.toggle('menu-open', open);
    btn?.setAttribute('aria-expanded', String(open));
    overlay?.setAttribute('aria-hidden', String(!open));
    if (label) label.textContent = open ? 'Close' : 'Menu';
    overlay?.querySelectorAll('a').forEach((a) => a.setAttribute('tabindex', open ? '0' : '-1'));
    if (open) { lenis?.stop(); (overlay?.querySelector('a') as HTMLElement)?.focus(); } else lenis?.start();
  };
  btn?.addEventListener('click', () => setMenu(!document.documentElement.classList.contains('menu-open')));
  window.addEventListener('keydown', (e) => {
    if (!document.documentElement.classList.contains('menu-open')) return;
    if (e.key === 'Escape') { setMenu(false); btn?.focus(); }
    if (e.key === 'Tab' && overlay) {
      const items = [btn, ...overlay.querySelectorAll<HTMLElement>('a')].filter(Boolean) as HTMLElement[];
      const i = items.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); items[items.length - 1].focus(); }
      else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0].focus(); }
    }
  });
  document.addEventListener('astro:before-preparation', () => setMenu(false));

  // page transition: a violet panel rises with the next page's name, then lifts away (same overall speed as before)
  const pt = document.querySelector<HTMLElement>('[data-pt]');
  const ptTitle = document.querySelector<HTMLElement>('[data-pt-title]');
  const NAMES: Record<string, string> = {
    '/': 'Josh', '/finance-operations': 'Finance & Operations', '/civil-engineering': 'Civil Engineering', '/technology': 'Technology',
    '/about': 'About', '/wrapped': '2026, wrapped', '/work-with-me': 'Work with me', '/resume': 'Work with me', '/work': 'All work', '/archive': 'Archive', '/site-index': 'Index',
  };
  document.addEventListener('astro:before-preparation', (ev: any) => {
    if (!pt || reduced()) return;
    const path = (ev.to as URL).pathname.replace(/\/$/, '') || '/';
    if (path === (location.pathname.replace(/\/$/, '') || '/')) return;
    const src = ev.sourceElement as HTMLElement | undefined;
    const fromLink = src?.querySelector?.('.ti, .t')?.textContent || '';
    if (ptTitle) setPtTitle(ptTitle, NAMES[path] || fromLink.trim() || 'Josh');
    pt.classList.remove('out'); void pt.offsetWidth; pt.classList.add('in');
    const original = ev.loader;
    ev.loader = async () => { await Promise.all([original(), new Promise((r) => setTimeout(r, 1000))]); };
  });
  // the sheet does the transition, so skip the browser's own cross-fade (it made both pages show at once)
  document.addEventListener('astro:before-swap', (ev: any) => { try { ev.viewTransition?.skipTransition(); } catch {} });
  document.addEventListener('astro:after-swap', () => {
    if (!pt || !pt.classList.contains('in')) return;
    requestAnimationFrame(() => {
      pt.classList.add('out');
      const m = document.querySelector('main'); m?.classList.add('arrive'); setTimeout(() => m?.classList.remove('arrive'), 950);
      setTimeout(() => pt.classList.remove('in', 'out'), 820);
    });
  });
}

/* ---------------------------------------------------------------- per page */
function splitWords(el: HTMLElement) {
  if (el.dataset.split === 'done') return;
  const walk = (node: Node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent!.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const w = document.createElement('span'); w.className = 'w';
          const inner = document.createElement('span'); inner.textContent = part;
          w.appendChild(inner); frag.appendChild(w);
        });
        n.parentNode!.replaceChild(frag, n);
      } else if (n.nodeType === 1 && !(n as HTMLElement).classList.contains('w')) walk(n);
    });
  };
  const full = el.textContent?.replace(/\s+/g, ' ').trim() || '';
  walk(el);
  const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = full;
  el.appendChild(sr);
  el.querySelectorAll('.w').forEach((w) => w.setAttribute('aria-hidden', 'true'));
  el.classList.add('split');
  el.dataset.split = 'done';
}

function formatCount(target: string, p: number) {
  const m = target.match(/^([^\d]*)([\d,.]+)(.*)$/);
  if (!m) return target;
  const [, pre, num, post] = m;
  const n = parseFloat(num.replace(/,/g, ''));
  const dec = (num.split('.')[1] || '').length;
  const v = n * p;
  const s = dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-GB');
  return pre + s + post;
}

function setupPage() {
  const ctx = gsap.context(() => {
    const motion = !reduced();

    // headings that reveal word by word
    document.querySelectorAll<HTMLElement>('[data-split]').forEach((el) => {
      splitWords(el);
      const words = el.querySelectorAll('.w > span');
      if (!motion) return;
      const hero = el.closest('.hero');
      gsap.to(words, {
        y: 0, duration: 1.2, ease: 'expo.out', stagger: 0.045, delay: hero ? 0.25 : 0,
        scrollTrigger: hero ? undefined : { trigger: el, start: 'top 88%' },
      });
    });

    // fade-up reveals
    if (motion) {
      document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
        const inHero = !!el.closest('.hero');
        gsap.to(el, {
          opacity: 1, y: 0, duration: 1.1, ease: 'power3.out', delay: inHero ? 0.6 + Number(el.dataset.delay || 0) : Number(el.dataset.delay || 0),
          scrollTrigger: inHero ? undefined : { trigger: el, start: 'top 90%' },
        });
      });
    }

    // counters: numbers settle like a closed ledger
    document.querySelectorAll<HTMLElement>('[data-count]').forEach((el) => {
      const target = el.dataset.count || el.textContent || '';
      if (!motion || !/\d/.test(target)) { el.textContent = target; return; }
      const o = { p: 0 };
      el.textContent = formatCount(target, 0);
      gsap.to(o, {
        p: 1, duration: 2, ease: 'power3.out',
        onUpdate: () => { el.textContent = formatCount(target, o.p); },
        onComplete: () => { el.textContent = target; },
        scrollTrigger: { trigger: el, start: 'top 92%' },
      });
    });

    // parallax inside image strips
    if (motion) {
      document.querySelectorAll<HTMLElement>('[data-parallax] img').forEach((img) => {
        gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
      // draw lines in diagrams
      document.querySelectorAll<SVGElement>('[data-draw] path, [data-draw] line, [data-draw] rect').forEach((p) => {
        const len = (p as any).getTotalLength ? (p as any).getTotalLength() : 0;
        if (!len) return;
        gsap.fromTo(p, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut', scrollTrigger: { trigger: p.closest('[data-draw]'), start: 'top 80%' } });
      });
    }
  });
  cleanups.push(() => ctx.revert());

  // magnetic buttons
  if (finePointer() && !reduced()) {
    document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
      const move = (e: MouseEvent) => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { x: (e.clientX - r.left - r.width / 2) * 0.25, y: (e.clientY - r.top - r.height / 2) * 0.35, duration: 0.5, ease: 'power3.out' });
      };
      const leave = () => gsap.to(el, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1, 0.4)' });
      el.addEventListener('mousemove', move); el.addEventListener('mouseleave', leave);
      cleanups.push(() => { el.removeEventListener('mousemove', move); el.removeEventListener('mouseleave', leave); });
    });
  }

  // hover image preview on work rows
  const pv = document.querySelector<HTMLElement>('[data-preview]');
  const pvImg = pv?.querySelector('img');
  if (pv && pvImg && finePointer()) {
    const pos = { x: 0, y: 0 };
    const xTo = gsap.quickTo(pv, 'left', { duration: 0.6, ease: 'power3' });
    const yTo = gsap.quickTo(pv, 'top', { duration: 0.6, ease: 'power3' });
    on(window, 'mousemove', (e) => { pos.x = e.clientX; pos.y = e.clientY; xTo(pos.x); yTo(pos.y); });
    document.querySelectorAll<HTMLElement>('[data-cover]').forEach((row) => {
      const src = row.dataset.cover;
      if (!src) return;
      const enter = () => {
        pvImg.onerror = () => pv.classList.remove('on');
        pvImg.onload = () => { if (row.matches(':hover')) pv.classList.add('on'); };
        if (pvImg.getAttribute('src') !== src) pvImg.setAttribute('src', src); else pv.classList.add('on');
      };
      const leave = () => pv.classList.remove('on');
      row.addEventListener('mouseenter', enter); row.addEventListener('mouseleave', leave);
      cleanups.push(() => { row.removeEventListener('mouseenter', enter); row.removeEventListener('mouseleave', leave); pv.classList.remove('on'); });
    });
  }

  // copy-email buttons
  document.querySelectorAll<HTMLElement>('[data-copy-email]').forEach((b) => {
    const fn = (e: Event) => { e.preventDefault(); copyEmail(); };
    b.addEventListener('click', fn);
    cleanups.push(() => b.removeEventListener('click', fn));
  });

  // Spotify embed loads only on request (no third-party requests until clicked)
  document.querySelectorAll<HTMLElement>('[data-spotify]').forEach((box) => {
    const b = box.querySelector('button');
    b?.addEventListener('click', () => {
      const f = document.createElement('iframe');
      f.src = box.dataset.spotify!; f.loading = 'lazy'; f.title = 'Spotify playlist';
      f.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';
      box.replaceChildren(f);
    }, { once: true });
  });

  // picture effects and the sortable table
  document.querySelectorAll<HTMLElement>('[data-static]').forEach((el) => cleanups.push(initStatic(el)));
  document.querySelectorAll<HTMLElement>('[data-survey]').forEach((el) => cleanups.push(initSurvey(el)));
  document.querySelectorAll<HTMLElement>('[data-linework]').forEach((el) => cleanups.push(initLinework(el)));
  document.querySelectorAll<HTMLTableElement>('[data-sortable]').forEach((el) => cleanups.push(initSortable(el)));
  document.querySelectorAll<HTMLElement>('[data-story]').forEach((el) => cleanups.push(initStory(el)));

  // months strip: drag to scroll with a mouse
  document.querySelectorAll<HTMLElement>('[data-months]').forEach((el) => {
    let down = false, sx = 0, sl = 0;
    const d = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; down = true; sx = e.clientX; sl = el.scrollLeft; el.classList.add('drag'); };
    const m = (e: PointerEvent) => { if (down) el.scrollLeft = sl - (e.clientX - sx); };
    const u = () => { down = false; el.classList.remove('drag'); };
    el.addEventListener('pointerdown', d); window.addEventListener('pointermove', m); window.addEventListener('pointerup', u);
    cleanups.push(() => { el.removeEventListener('pointerdown', d); window.removeEventListener('pointermove', m); window.removeEventListener('pointerup', u); });
  });

  // hero shader
  const canvas = document.querySelector<HTMLCanvasElement>('[data-hero-canvas]');
  if (canvas) cleanups.push(startHero(canvas, reduced()));

  lenis?.scrollTo(0, { immediate: true });
  if (document.querySelector('[data-story]')) lenis?.stop(); else lenis?.start();
  ScrollTrigger.refresh();
}

function teardown() {
  cleanups.forEach((f) => f());
  cleanups = [];
  ScrollTrigger.getAll().forEach((t) => t.kill());
}

// First visit or a direct link: the same sheet starts over the page and lifts off once the page is ready.
// Loader title: one masked span per word (staggered by --i), with the brand dot on the last word
function setPtTitle(el: HTMLElement, text: string) {
  const words = text.trim().replace(/\.$/, '').split(/\s+/);
  el.replaceChildren(...words.map((w, k) => {
    const outer = document.createElement('span');
    outer.className = 'w';
    outer.style.setProperty('--i', String(k));
    const inner = document.createElement('span');
    inner.textContent = w;
    if (k === words.length - 1) { const dot = document.createElement('i'); dot.textContent = '.'; inner.append(dot); }
    outer.append(inner);
    return outer;
  }));
}

// It never waits on the network; it only holds long enough to read the name.
let entered = false;
function enterSheet() {
  if (entered) return;
  entered = true;
  const root = document.documentElement;
  if (!root.classList.contains('pt-boot')) return;
  const pt = document.querySelector<HTMLElement>('[data-pt]');
  if (!pt) { root.classList.remove('pt-boot'); return; }
  pt.classList.add('boot');
  void pt.offsetWidth; // make sure the hidden words were painted, so they animate in
  pt.classList.add('in');
  root.classList.remove('pt-boot');
  setTimeout(() => {
    pt.classList.add('out');
    const m = document.querySelector('main'); m?.classList.add('arrive'); setTimeout(() => m?.classList.remove('arrive'), 950);
    setTimeout(() => pt.classList.remove('in', 'out', 'boot'), 820);
  }, 850);
}

export function boot() {
  document.addEventListener('astro:page-load', () => { bootOnce(); setupPage(); enterSheet(); });
  document.addEventListener('astro:before-swap', teardown);
}
