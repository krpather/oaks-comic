/* The Righteous Oaks: comic engine (layout, lazy art, drag + spring, parallax, bubbles). */
(function () {
  'use strict';

  const gsap = window.gsap;
  gsap.registerPlugin(window.Draggable, window.InertiaPlugin, window.ScrollTrigger);

  const ASSETS = 'assets/scenes/';
  const EXT = '.webp';
  const qs = new URLSearchParams(location.search);
  const reducedMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const landscapeMQ = matchMedia('(min-aspect-ratio: 1/1)');

  const Comic = (window.Comic = {
    reduced: reducedMQ.matches,
    portrait: !landscapeMQ.matches,
    layoutMode: qs.has('layout'),
    tilt: { x: 0, y: 0 },
    scenes: {},
    list: [],
    hooks: {},
    src: (name) => ASSETS + name + EXT,
    prop: (name) => 'assets/props/' + name,
    clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
    rand: (a, b) => a + Math.random() * (b - a)
  });
  const clamp = Comic.clamp;

  /* ---------------------------------------------------------- helpers */
  function el(tag, attrs, kids) {
    const n = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'class') n.className = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach((c) => c && n.append(c));
    return n;
  }
  Comic.el = el;

  function emit(rt, name) {
    const h = Comic.hooks[rt.id];
    if (h && h.on && h.on[name]) h.on[name](rt);
  }
  Comic.emit = emit;

  /* ---------------------------------------------------------- build */
  function tailSVG(kind) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'tail');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(ns, 'path');
    let w = 40, h = 24, d;
    // the tip is always at the anchor point (0,0 of the anchor)
    if (kind === 'bl') d = 'M14 -3 L1 23 L34 -3';
    else if (kind === 'br') d = 'M26 -3 L39 23 L6 -3';
    else if (kind === 'tl') d = 'M14 27 L1 1 L34 27';
    else if (kind === 'tr') d = 'M26 27 L39 1 L6 27';
    else if (kind === 'l') { w = 24; h = 24; d = 'M27 4 L1 12 L27 20'; }
    else { w = 24; h = 24; d = 'M-3 4 L23 12 L-3 20'; } // 'r'
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    path.setAttribute('d', d);
    path.setAttribute('fill', '#fffdf7');
    path.setAttribute('stroke', '#1d140e');
    path.setAttribute('stroke-width', '3');
    path.setAttribute('stroke-linejoin', 'round');
    svg.append(path);
    return svg;
  }

  function buildBubble(rt, b) {
    const anchor = el('div', { class: 'bubble-anchor tail-' + (b.tail || 'bl') });
    const body = el('div', { class: 'bubble' + (b.size ? ' ' + b.size : '') + (b.offpanel ? ' offpanel' : '') }, [
      el('span', { class: 'who', text: b.who + ': ' }),
      el('p', { text: b.text })
    ]);
    anchor.append(body, tailSVG(b.tail || 'bl'));
    rt.stage.append(anchor);
    rt.bubbles[b.id] = { data: b, anchor, body, shown: false, layer: b.on ? rt.layers[b.on] : null, tail: b.tail || 'bl' };
    gsap.set(anchor, { scale: 0, autoAlpha: 0 });
  }

  function buildScene(d, i) {
    const rt = { id: d.id, data: d, index: i, layers: {}, bubbles: {}, state: {}, W: 1, H: 1, offX: 0, offY: 0 };
    const sec = el('section', { class: 'scene', id: d.id, 'aria-labelledby': d.id + '-title', 'data-index': i });
    sec.style.setProperty('--sky-top', d.sky || '#3a8ad8');
    const inner = el('div', { class: 'scene-inner' });

    // caption
    const verseId = d.id + '-verse';
    const refBtn = el('button', { class: 'ref', type: 'button', 'aria-controls': verseId, 'aria-expanded': 'false', text: d.ref });
    const verse = el('blockquote', { class: 'verse', id: verseId, text: d.verse });
    const caption = el('header', { class: 'caption parchment' }, [
      el('span', { class: 'chapter', text: 'Chapter ' + (i + 1) }),
      el('h2', { id: d.id + '-title', text: d.title }),
      refBtn, verse,
      el('p', { class: 'cap', text: d.caption })
    ]);
    if (d.caption.length > 70) { // long captions fold to two lines on phones, with a "more" tap
      const more = el('button', { class: 'more', type: 'button', 'aria-expanded': 'false', text: 'more' });
      more.addEventListener('click', () => {
        const open = caption.classList.toggle('open');
        more.textContent = open ? 'less' : 'more';
        more.setAttribute('aria-expanded', String(open));
      });
      caption.append(more);
    }
    refBtn.addEventListener('click', () => {
      rt.verseTouched = true;
      setVerse(rt, refBtn.getAttribute('aria-expanded') !== 'true');
    });

    // stage
    const box = el('div', { class: 'stage-box' });
    box.style.background = d.sky || '';
    const pan = el('div', { class: 'pan' });
    const stage = el('div', { class: 'stage' });
    pan.append(stage);
    box.append(pan);
    d.layers.forEach((L, z) => {
      const wrap = el('div', { class: 'layer' + (L.bg ? ' layer-bg' : '') + (L.flip ? ' flip' : ''), 'data-id': L.id });
      wrap.style.zIndex = L.z != null ? L.z : z + 1;
      const lin = el('div', { class: 'layer-inner' });
      const img = el('img', { alt: '', draggable: 'false', decoding: 'async' });
      img.dataset.src = Comic.src(L.src);
      lin.append(img);
      let swap = null;
      if (L.swap) {
        swap = el('img', { alt: '', draggable: 'false', decoding: 'async', class: 'swap' });
        swap.dataset.src = Comic.src(L.swap);
        lin.append(swap);
      }
      wrap.append(lin);
      stage.append(wrap);
      if (!L.bg) wrap.style.display = 'none'; // shown once its position is known (manifest or fallback)
      if (L.hidden) gsap.set(wrap, { autoAlpha: 0 });
      img.addEventListener('error', () => missing(wrap, L.src));
      img.addEventListener('load', () => relayoutSoon(rt));
      rt.layers[L.id] = { data: L, el: wrap, inner: lin, img, swap, depth: L.depth != null ? L.depth : 0.5 };
    });

    const hint = el('div', { class: 'hint', 'aria-hidden': 'true' }, [el('span', { class: 'hand' }), el('span', { text: d.hint })]);
    gsap.set(hint, { autoAlpha: 0 });
    const again = el('button', { class: 'scene-btn', type: 'button', hidden: '', text: '↺ Again' });
    box.append(hint, again);

    inner.append(caption, box);
    let takeaway = null;
    if (d.takeaway) {
      takeaway = el('p', { class: 'takeaway', text: d.takeaway });
      inner.append(el('div', { class: 'takeaway-wrap' }, [takeaway]));
    }
    sec.append(inner);

    Object.assign(rt, { el: sec, inner, caption, refBtn, verse, box, pan, stage, hint, again, takeaway });
    (d.bubbles || []).forEach((b) => buildBubble(rt, b));
    return rt;
  }

  function missing(wrap, name) {
    wrap.classList.add('missing'); // hidden by CSS; add ?layout to the URL to see it as a pink box
    console.warn('Missing art: assets/scenes/' + name + EXT);
  }

  function setVerse(rt, open) {
    rt.refBtn.setAttribute('aria-expanded', String(open));
    rt.verse.hidden = !open;
  }

  /* ---------------------------------------------------------- layout */
  // where a layer sits, in % of the 16:9 stage: background fills it; cut-outs come from manifest.json
  function layerPos(L) {
    if (L.data.bg) return { x: 0, y: 0, w: 100 };
    const p = (Comic.manifest && Comic.manifest[L.data.src]) || L.data;
    const k = L.data.scale;
    if (!k || p.x == null) return p;
    // shrink around the cut-out's centre (height unknown here, so the top moves by the same share of width)
    return { x: p.x + (p.w * (1 - k)) / 2, y: (p.y || 0) + (p.w * (1 - k)) / 2, w: p.w * k };
  }
  function placeLayer(rt, L) {
    const d = layerPos(L);
    const s = L.el.style;
    if (d.x == null || d.w == null) { s.display = 'none'; return; }
    s.display = '';
    s.left = d.x + '%';
    s.width = d.w + '%';
    if (d.y == null && d.b != null) { s.bottom = d.b + '%'; s.top = ''; }
    else { s.top = (d.y || 0) + '%'; s.bottom = ''; }
  }

  function layoutScene(rt) {
    const bw = rt.box.clientWidth, bh = rt.box.clientHeight;
    if (!bw || !bh) return;
    let sw, sh;
    // The full height of the 16:9 picture is ALWAYS shown; only the sides are cropped (and panned) on phones.
    sh = bh; sw = (sh * 16) / 9;
    if (!Comic.portrait && sw > bw + 2) { sw = bw; sh = (sw * 9) / 16; } // landscape box is 16:9 already
    const top = Math.max(0, (bh - sh) * 0.5);
    const minX = bw - sw < -2 ? bw - sw : 0; // ignore sub-pixel slack
    let x;
    if (sw <= bw + 2) x = (bw - sw) / 2; // narrower than the box: centre it, no panning
    else if (!rt.W || rt.W === 1) x = bw / 2 - (sw * (rt.data.focus != null ? rt.data.focus : 50)) / 100;
    else x = gsap.getProperty(rt.pan, 'x') * (sw / rt.W) + (bw - (rt.bw || bw)) / 2;
    if (sw > bw + 2) x = clamp(x, minX, 0);
    Object.assign(rt.pan.style, { width: sw + 'px', height: sh + 'px', top: top + 'px' });
    gsap.set(rt.pan, { x });
    rt.W = sw; rt.H = sh; rt.offX = x; rt.offY = top; rt.bw = bw; rt.bh = bh; rt.minX = minX;
    if (rt.panDrag) {
      rt.panDrag.applyBounds({ minX, maxX: 0, minY: 0, maxY: 0 });
      rt.panDrag[minX < 0 ? 'enable' : 'disable']();
    }
    for (const id in rt.layers) placeLayer(rt, rt.layers[id]);
    placeBubbles(rt);
    const h = Comic.hooks[rt.id];
    if (h && h.layout) h.layout(rt);
    clampBubbles(rt);
  }

  // glide the camera so `pct` (0-100 across the picture) is centred, e.g. to show where the action is
  Comic.panTo = (rt, pct, dur) => {
    if (!(rt.minX < 0)) return;
    const x = clamp(rt.bw / 2 - (rt.W * pct) / 100, rt.minX, 0);
    gsap.to(rt.pan, { x, duration: Comic.reduced ? 0 : dur == null ? 0.8 : dur, ease: 'power2.inOut', onUpdate: () => { rt.offX = gsap.getProperty(rt.pan, 'x'); } });
  };

  // one-finger sideways drag on the art pans it (with inertia); cut-outs and buttons win over panning
  function makePan(rt) {
    const dr = window.Draggable.create(rt.pan, {
      type: 'x', trigger: rt.box, inertia: true, edgeResistance: 0.85, minimumMovement: 6,
      bounds: { minX: rt.minX || 0, maxX: 0, minY: 0, maxY: 0 },
      allowNativeTouchScrolling: true, zIndexBoost: false,
      clickableTest: (n) => !!(n && n.closest && n.closest('.is-drag .layer-inner, button, a, .pouch, .tray, .piece')),
      onDrag() { rt.offX = this.x; },
      onThrowUpdate() { rt.offX = this.x; }
    })[0];
    rt.panDrag = dr;
    if (!(rt.minX < 0)) dr.disable();
  }

  function relayoutSoon(rt) {
    if (rt.relayout) return;
    rt.relayout = requestAnimationFrame(() => { rt.relayout = 0; layoutScene(rt); });
  }

  // bubbles live on the stage (always above the art); their anchor is a point on the speaker's layer
  function placeBubbles(rt) {
    for (const id in rt.bubbles) {
      const B = rt.bubbles[id];
      const b = Comic.portrait && B.data.m ? Object.assign({}, B.data, B.data.m) : B.data;
      B.layer = b.on ? rt.layers[b.on] : null;
      let ax, ay;
      if (B.layer) {
        const e = B.layer.el;
        ax = e.offsetLeft + (e.offsetWidth * b.x) / 100;
        ay = e.offsetTop + (e.offsetHeight * b.y) / 100;
      } else {
        ax = (rt.W * b.x) / 100;
        ay = (rt.H * b.y) / 100;
      }
      B.ax = ax; B.ay = ay;
      B.anchor.style.left = ax + 'px';
      B.anchor.style.top = ay + 'px';
    }
  }

  // per frame: gyro panning, and shown bubbles ride along with their speaker and stay on screen
  function sceneTick() {
    const gp = gsap.getProperty;
    Comic.list.forEach((rt) => {
      if (!rt.visible) return;
      rt.offX = gp(rt.pan, 'x');
      for (const id in rt.bubbles) {
        const B = rt.bubbles[id];
        if (!B.shown || !B.bodyW) continue;
        if (B.data.edge === 'right') { B.ax = rt.bw - rt.offX - 12; B.anchor.style.left = B.ax + 'px'; }
        let dx = 0, dy = 0;
        if (B.layer) {
          const L = B.layer;
          dx = gp(L.el, 'x') + gp(L.inner, 'x');
          dy = gp(L.el, 'y') + gp(L.inner, 'y');
          gsap.set(B.anchor, { x: dx, y: dy });
        }
        B.dx = dx;
        clampOne(rt, B, dx, dy);
      }
    });
  }
  Comic.layoutScene = layoutScene;

  // ---- bubble placement: never over a face, always inside the visible art ----
  function setTail(B, k) {
    B.tail = k;
    B.anchor.className = 'bubble-anchor tail-' + k + (B.away ? ' away' : '');
    B.anchor.querySelector('svg.tail').replaceWith(tailSVG(k));
    B.bodyL = B.body.offsetLeft; B.bodyW = B.body.offsetWidth;
    B.bodyT = B.body.offsetTop; B.bodyH = B.body.offsetHeight;
  }
  // faces in box pixels: fixed ones from the scene data, plus moving cut-outs listed in faceLayers
  function faceRects(rt) {
    const out = (rt.data.faces || []).map(([x, y, w, h]) => ({
      l: rt.offX + (rt.W * x) / 100, t: rt.offY + (rt.H * y) / 100, r: rt.offX + (rt.W * (x + w)) / 100, b: rt.offY + (rt.H * (y + h)) / 100
    }));
    (rt.data.faceLayers || []).forEach(([id, fx, fy, fw, fh]) => {
      const L = rt.layers[id];
      if (!L || !L.img.complete) return;
      const r = Comic.rectIn(rt, L.img);
      out.push({ l: rt.offX + r.x + (r.w * fx) / 100, t: rt.offY + r.y + (r.h * fy) / 100, r: rt.offX + r.x + (r.w * (fx + fw)) / 100, b: rt.offY + r.y + (r.h * (fy + fh)) / 100 });
    });
    return out;
  }
  const TAILS = ['bl', 'br', 'tl', 'tr', 'l', 'r'];
  // Try every tail side and a few slides; keep the spot that covers no face, fits on screen and stays nearest the authored one.
  function placeSmart(rt, B, dx, dy) {
    const pad = 8, faces = faceRects(rt), above = 36; // bubbles may rise into the safe strip above the art
    const ax = rt.offX + (B.ax || 0) + (dx || 0), ay = rt.offY + (B.ay || 0) + (dy || 0);
    const pref = B.data.tail || 'bl';
    const tails = B.data.edge === 'right' ? ['r'] : [pref].concat(TAILS.filter((t) => t !== pref));
    let best = null;
    for (const k of tails) {
      setTail(B, k);
      const W = B.bodyW, H = B.bodyH, side = k === 'l' || k === 'r';
      const left0 = ax + B.bodyL, top0 = ay + B.bodyT - (side ? H / 2 : 0);
      for (const sl of [0, -0.33, 0.33, -0.66, 0.66, -1, 1]) {
        let nx = side ? 0 : sl * Math.max(0, W - 70), ny = side ? sl * Math.max(0, H / 2 - 16) : 0;
        let l = left0 + nx, t = top0 + ny;
        const cx = l < pad ? pad - l : (l + W > rt.bw - pad ? rt.bw - pad - (l + W) : 0);
        const cy = t < -above ? -above - t : (t + H > rt.bh - pad ? rt.bh - pad - (t + H) : 0);
        nx += cx; ny += cy; l += cx; t += cy;
        let face = 0;
        for (const f of faces) {
          const ix = Math.min(l + W, f.r) - Math.max(l, f.l), iy = Math.min(t + H, f.b) - Math.max(t, f.t);
          if (ix > 0 && iy > 0) face += ix * iy;
        }
        // the tail has to meet the body
        let detached;
        if (side) detached = ay < t + 12 || ay > t + H - 12;
        else { const bx = ax + (k[1] === 'l' ? 24 : -24); detached = bx < l + 14 || bx > l + W - 14; }
        const score = face * 10 + (detached ? 1e7 : 0) + Math.abs(nx) + Math.abs(ny) + (k === pref ? 0 : 40);
        if (!best || score < best.score) best = { score, k, nx, ny };
      }
    }
    if (B.tail !== best.k) setTail(B, best.k);
    B.nudge = best.nx; B.nudgeY = best.ny;
    B.body.style.setProperty('--nudge', best.nx + 'px');
    B.body.style.setProperty('--nudgeY', best.ny + 'px');
    B.placedOff = rt.offX; B.placedDx = dx || 0; B.placedDy = dy || 0;
  }
  function clampOne(rt, B, dx, dy) {
    // a speaker panned off screen: tuck their bubble away until they're back in view
    const sx = rt.offX + (B.ax || 0) + (dx || 0);
    const away = B.data.edge !== 'right' && (sx < -24 || sx > rt.bw + 24);
    if (away !== B.away) { B.away = away; B.anchor.classList.toggle('away', away); }
    if (Math.abs(rt.offX - (B.placedOff || 0)) > 6 || Math.abs((dx || 0) - (B.placedDx || 0)) > 6 || Math.abs((dy || 0) - (B.placedDy || 0)) > 6) placeSmart(rt, B, dx, dy);
  }
  function clampBubbles(rt) {
    for (const id in rt.bubbles) {
      const B = rt.bubbles[id];
      if (B.data.edge === 'right') { B.ax = rt.bw - rt.offX - 12; B.anchor.style.left = B.ax + 'px'; }
      if (B.shown) placeSmart(rt, B, B.dx || 0, 0);
      else if (!B.bodyW) setTail(B, B.data.tail || 'bl');
    }
  }

  function layoutAll() {
    Comic.portrait = !landscapeMQ.matches;
    Comic.list.forEach((rt) => {
      if (!rt.verseTouched) setVerse(rt, true);
      layoutScene(rt);
    });
  }
  Comic.layoutAll = layoutAll;

  /* ---------------------------------------------------------- lazy loading */
  function loadScene(rt) {
    if (rt.loaded) return;
    rt.loaded = true;
    rt.el.querySelectorAll('img[data-src]').forEach((img) => {
      img.src = img.dataset.src;
      img.removeAttribute('data-src');
    });
    (rt.data.armour || []).forEach((a) => { const i = new Image(); i.src = Comic.prop(a.src + '.webp'); });
    const h = Comic.hooks[rt.id];
    if (h && h.loaded) h.loaded(rt);
  }

  /* ---------------------------------------------------------- drag + spring */
  function springBack(t, vx, vy, opts) {
    opts = opts || {};
    if (Comic.reduced) {
      gsap.to(t, { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, duration: 0.35, ease: 'power2.out', overwrite: true });
      return;
    }
    const spin = clamp(-(vx || 0) / 70, -24, 24);
    gsap.to(t, { x: opts.x || 0, y: opts.y || 0, duration: 1.25, ease: 'elastic.out(1.05, 0.3)', overwrite: 'auto' });
    gsap.fromTo(t, { rotation: gsap.getProperty(t, 'rotation') + spin }, { rotation: 0, duration: 1.5, ease: 'elastic.out(1.3, 0.22)', overwrite: false });
    const sq = clamp(Math.hypot(vx || 0, vy || 0) / 9000, 0.05, 0.16);
    gsap.fromTo(t, { scaleX: 1 + sq, scaleY: 1 - sq }, { scaleX: 1, scaleY: 1, duration: 1, ease: 'elastic.out(1.2, 0.28)', overwrite: false });
  }
  Comic.springBack = springBack;

  function poke(t) {
    if (Comic.reduced) return;
    gsap.fromTo(t, { scaleX: 1.12, scaleY: 0.88 }, { scaleX: 1, scaleY: 1, duration: 0.9, ease: 'elastic.out(1.2, 0.28)', overwrite: 'auto' });
    gsap.fromTo(t, { rotation: Comic.rand(-7, 7) }, { rotation: 0, duration: 1.1, ease: 'elastic.out(1.4, 0.2)' });
  }
  Comic.poke = poke;

  /**
   * Make a layer pullable. opts: { range, onPress(drag), onDrag(drag), onRelease(drag, vx, vy) -> false to skip spring, onClick() }
   */
  function makeDraggable(rt, id, opts) {
    opts = opts || {};
    const L = rt.layers[id];
    const t = L.inner;
    L.el.classList.add('is-drag');
    // cut-outs have smudged holes behind them, so a pull is a short stretchy wobble, not a move
    const range = () => rt.W * (opts.range || 0.025);
    let moved = false;
    const dr = window.Draggable.create(t, {
      type: opts.type || 'x', // sideways wobble only, so vertical swipes always scroll the page
      allowNativeTouchScrolling: true,
      edgeResistance: 0.92,
      dragResistance: 0.05,
      minimumMovement: 4,
      allowContextMenu: true,
      onPress() {
        gsap.killTweensOf(t);
        moved = false;
        window.InertiaPlugin.track(t, 'x,y');
        const r = range();
        if (!Comic.layoutMode) this.applyBounds({ minX: -r, maxX: r, minY: -r * 0.8, maxY: r * 0.8 });
        Comic.dismissHint(rt);
        if (opts.onPress) opts.onPress(this);
      },
      onDragStart() { moved = true; L.el.classList.add('dragging'); },
      onDrag() {
        if (!Comic.reduced && !Comic.layoutMode) {
          const k = this.x / range();
          gsap.set(t, { rotation: clamp(k * 5, -9, 9), scaleX: 1 + Math.min(Math.abs(k), 2) * 0.025, scaleY: 1 - Math.min(Math.abs(k), 2) * 0.02 });
        }
        if (opts.onDrag) opts.onDrag(this);
      },
      onRelease() {
        L.el.classList.remove('dragging');
        const tr = window.InertiaPlugin;
        const vx = tr.isTracking(t) ? tr.getVelocity(t, 'x') : 0;
        const vy = tr.isTracking(t) ? tr.getVelocity(t, 'y') : 0;
        if (tr.isTracking(t)) tr.untrack(t);
        if (Comic.layoutMode) return layoutDrop(rt, id, this);
        if (!moved) return; // a tap: onClick handles it (GSAP has already cleared isDragging here)
        if (opts.onRelease && opts.onRelease(this, vx, vy) === false) return;
        springBack(t, vx, vy);
      },
      onClick() {
        if (Comic.layoutMode) return;
        if (opts.onClick) opts.onClick(this);
        else poke(t);
      }
    })[0];
    L.drag = dr;
    return dr;
  }
  Comic.makeDraggable = makeDraggable;

  /* ---------------------------------------------------------- bubbles, hints, fx */
  // Phones held upright: bubbles play ONE at a time, each long enough to read, then make way for the next,
  // so they never overlap and always fit in the visible part of the art. Lines from an interaction
  // (lion, armour, Goliath, Jericho…) cut in cleanly ahead of the opening chatter.
  const GAP = 0.35;
  const holdFor = (rt, id) => Math.max(2.5, 1.8 + 0.06 * rt.bubbles[id].data.text.length);
  function offView(rt, B) {
    if (B.data.edge === 'right') return false;
    const sx = rt.offX + (B.ax || 0);
    return sx < -24 || sx > rt.bw + 24;
  }
  function pump(rt) {
    if (rt.pumpT) return;
    if (rt.cur) { // finish the current line, pause, then the next
      const c = rt.cur; rt.cur = null; hush(rt, c);
      rt.pumpT = gsap.delayedCall(GAP, () => { rt.pumpT = null; pump(rt); });
      return;
    }
    let next = rt.q && rt.q.shift();
    while (next && !rt.evt && rt.bubbles[next].data.pan == null && offView(rt, rt.bubbles[next])) next = rt.q.shift(); // speaker panned out of view: skip
    if (!next) { rt.evt = false; return; }
    rt.cur = next;
    // a line can ask the camera to look somewhere first (phones, where the picture is wider than the screen)
    const pan = rt.bubbles[next].data.pan;
    const wait = pan != null && rt.minX < 0 && Math.abs(rt.offX - clamp(rt.bw / 2 - (rt.W * pan) / 100, rt.minX, 0)) > 12 ? 0.8 : 0;
    if (wait) Comic.panTo(rt, pan, 0.75);
    showBubble(rt, next, wait);
    rt.pumpT = gsap.delayedCall(wait + holdFor(rt, next) + 0.3, () => { rt.pumpT = null; pump(rt); });
  }
  function queue(rt, ids, evt) {
    if (rt.pumpT) { rt.pumpT.kill(); rt.pumpT = null; }
    if (rt.cur) { const c = rt.cur; rt.cur = null; hush(rt, c); }
    rt.q = ids.slice();
    rt.evt = !!evt;
    pump(rt);
  }
  Comic.quiet = (rt) => { // stop all speech in a scene (e.g. while aiming the sling, or when it scrolls away)
    if (rt.pumpT) { rt.pumpT.kill(); rt.pumpT = null; }
    rt.q = []; rt.evt = false;
    for (const id in rt.bubbles) hush(rt, id);
    rt.cur = null;
  };
  Comic.resumeTalk = () => {};

  function showBubble(rt, id, delay) {
    const B = rt.bubbles[id];
    B.shown = true;
    clampBubbles(rt);
    if (Comic.reduced) { gsap.set(B.anchor, { scale: 1, autoAlpha: 1, rotation: 0 }); return; }
    gsap.fromTo(B.anchor, { scale: 0, autoAlpha: 1, rotation: Comic.rand(-12, 12) },
      { scale: 1, rotation: 0, duration: 0.6, delay: delay || 0, ease: Comic.portrait ? 'back.out(1.3)' : 'back.out(2.6)', overwrite: true });
  }
  function say(rt, id, delay) {
    if (!rt.bubbles[id]) return;
    {
      const go = () => {
        if (rt.evt && (rt.cur || (rt.q && rt.q.length))) { rt.q = (rt.q || []).filter((k) => k !== id); rt.q.push(id); pump(rt); }
        else queue(rt, [id], true);
      };
      if (delay) gsap.delayedCall(delay, go); else go();
    }
  }
  function hush(rt, id) {
    const B = rt.bubbles[id];
    if (!B) return;
    if (rt.q) rt.q = rt.q.filter((k) => k !== id);
    if (!B.shown) return;
    B.shown = false;
    if (rt.cur === id) rt.cur = null;
    gsap.to(B.anchor, { scale: 0, autoAlpha: 0, duration: Comic.reduced ? 0 : 0.25, ease: 'back.in(2)', overwrite: true });
  }
  // pop every bubble whose `when` matches the event, honouring their delays in sequence
  function sayWhen(rt, when) {
    const ids = (rt.data.bubbles || []).filter((b) => (b.when || 'enter') === when).map((b) => b.id);
    // every screen size: one line at a time, each long enough to read
    if (ids.length) queue(rt, ids, when !== 'enter');
    return 0.6;
  }
  Object.assign(Comic, { say, hush, sayWhen });

  Comic.showHint = (rt) => {
    if (rt.hintDone || !rt.data.hint) return;
    gsap.to(rt.hint, { autoAlpha: 1, duration: 0.4 });
  };
  Comic.dismissHint = (rt) => {
    if (rt.hintDone) return;
    rt.hintDone = true;
    gsap.to(rt.hint, { autoAlpha: 0, duration: 0.4 });
  };
  Comic.showAgain = (rt, fn, label) => {
    rt.again.textContent = label || '↺ Again';
    rt.again.hidden = false;
    rt.again.onclick = () => { rt.again.hidden = true; fn(); };
    if (!Comic.reduced) gsap.from(rt.again, { scale: 0, duration: 0.5, ease: 'back.out(3)' });
  };
  Comic.hideAgain = (rt) => { rt.again.hidden = true; };

  // stage-pixel coordinates of an element (centre + size), ignoring nothing: uses live transforms
  Comic.rectIn = (rt, node) => {
    const s = rt.stage.getBoundingClientRect();
    const r = node.getBoundingClientRect();
    return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height, cx: r.left - s.left + r.width / 2, cy: r.top - s.top + r.height / 2 };
  };
  Comic.toStage = (rt, clientX, clientY) => {
    const s = rt.stage.getBoundingClientRect();
    return { x: clientX - s.left, y: clientY - s.top };
  };

  Comic.sfx = (rt, text, x, y, opts) => {
    opts = opts || {};
    const n = el('div', { class: 'sfx', 'aria-hidden': 'true', text });
    n.style.left = x + 'px';
    n.style.top = y + 'px';
    if (opts.size) n.style.fontSize = opts.size;
    rt.stage.append(n);
    gsap.set(n, { xPercent: -50, yPercent: -50, rotation: opts.rot != null ? opts.rot : Comic.rand(-12, 12) });
    if (Comic.reduced) { gsap.to(n, { autoAlpha: 0, delay: 1, duration: 0.3, onComplete: () => n.remove() }); return n; }
    gsap.timeline({ onComplete: () => n.remove() })
      .from(n, { scale: 0, duration: 0.45, ease: 'back.out(3)' })
      .to(n, { y: '-=30', autoAlpha: 0, duration: 0.5, delay: opts.hold || 0.5, ease: 'power1.in' });
    return n;
  };

  Comic.shake = (rt, strength, dur) => {
    if (Comic.reduced) return;
    const s = strength || 12;
    const tl = gsap.timeline();
    const n = Math.round((dur || 0.6) / 0.05);
    for (let i = 0; i < n; i++) {
      const k = 1 - i / n;
      tl.to(rt.stage, { x: Comic.rand(-s, s) * k, y: Comic.rand(-s, s) * k, rotation: Comic.rand(-0.6, 0.6) * k, duration: 0.05, ease: 'none' });
    }
    tl.to(rt.stage, { x: 0, y: 0, rotation: 0, duration: 0.08 });
    return tl;
  };

  // (no tilt/gyro or pointer parallax: on phones it made the art jitter)

  /* ---------------------------------------------------------- intro on scroll-in */
  function prepIntro(rt) {
    if (Comic.reduced) return;
    gsap.set(rt.caption, { autoAlpha: 0, x: -30, rotation: -3 });
    if (rt.takeaway) gsap.set(rt.takeaway, { autoAlpha: 0, scaleX: 0.2 });
  }
  function playIntro(rt) {
    if (rt.introPlayed) return;
    rt.introPlayed = true;
    const h = Comic.hooks[rt.id];
    if (Comic.reduced) {
      gsap.set([rt.caption, rt.takeaway].filter(Boolean), { autoAlpha: 1, x: 0, rotation: 0, scaleX: 1 });
      Comic.showHint(rt);
      if (h && h.enter) h.enter(rt);
      return;
    }
    gsap.to(rt.caption, { autoAlpha: 1, x: 0, rotation: 0, duration: 0.7, ease: 'back.out(2)' });
    // a little sideways glide on phones says "this picture is wider than your screen"
    if (rt.minX < 0) {
      const x = gsap.getProperty(rt.pan, 'x');
      gsap.fromTo(rt.pan, { x: clamp(x + rt.bw * 0.12, rt.minX, 0) }, { x, duration: 1.4, ease: 'power2.out', onUpdate: () => { rt.offX = gsap.getProperty(rt.pan, 'x'); } });
    }
    const t = 0.8;
    if (rt.takeaway) gsap.to(rt.takeaway, { autoAlpha: 1, scaleX: 1, duration: 0.7, delay: t + 0.5, ease: 'back.out(1.7)' });
    gsap.delayedCall(t + 1.1, () => Comic.showHint(rt));
    if (h && h.enter) h.enter(rt);
  }

  /* ---------------------------------------------------------- layout mode (?layout) */
  let panel;
  function layoutDrop(rt, id, drag) {
    const L = rt.layers[id];
    const r = Comic.rectIn(rt, L.el);
    const dx = (drag.x / rt.W) * 100, dy = (drag.y / rt.H) * 100;
    const d = Comic.portrait && L.data.m ? Object.assign({}, L.data, L.data.m) : L.data;
    const target = Comic.portrait ? (L.data.m = L.data.m || {}) : L.data;
    target.x = +(d.x + dx).toFixed(1);
    target.w = d.w;
    if (d.b != null && d.y == null) target.b = +(d.b - dy).toFixed(1); else target.y = +((d.y || 0) + dy).toFixed(1);
    gsap.set(L.inner, { x: 0, y: 0, rotation: 0, scale: 1 });
    layoutScene(rt);
    printLayout(rt, r);
  }
  function printLayout(rt) {
    panel = panel || document.body.appendChild(el('div', { class: 'layout-panel' }));
    const lines = rt.data.layers.map((L) => {
      const o = { id: L.id, x: L.x, w: L.w };
      if (L.b != null && L.y == null) o.b = L.b; else o.y = L.y;
      if (L.m) o.m = L.m;
      return '  ' + JSON.stringify(o).replace(/"(\w+)":/g, '$1: ');
    });
    panel.textContent = '// ' + rt.id + (Comic.portrait ? ' (portrait: edits go into m)' : ' (landscape)') + '\n' + lines.join(',\n') +
      '\n// drag to move · alt/option + scroll on a layer to resize';
  }
  function initLayoutMode() {
    document.body.classList.add('layout-mode');
    Comic.list.forEach((rt) => {
      for (const id in rt.layers) {
        const L = rt.layers[id];
        if (L.data.bg) continue;
        if (!L.drag) makeDraggable(rt, id);
        L.el.addEventListener('wheel', (e) => {
          if (!e.altKey) return;
          e.preventDefault();
          const target = Comic.portrait ? (L.data.m = L.data.m || {}) : L.data;
          const cur = (Comic.portrait && L.data.m && L.data.m.w) || L.data.w;
          target.w = +(cur * (e.deltaY < 0 ? 1.03 : 0.97)).toFixed(1);
          layoutScene(rt);
          printLayout(rt);
        }, { passive: false });
      }
    });
  }

  /* ---------------------------------------------------------- boot */
  Comic.init = async function () {
    try {
      const r = await fetch(ASSETS + 'manifest.json', { cache: 'no-cache' });
      Comic.manifest = r.ok ? await r.json() : {};
    } catch (e) { Comic.manifest = {}; }
    const host = document.getElementById('scenes');
    window.SCENES.forEach((d, i) => {
      const rt = buildScene(d, i);
      Comic.scenes[d.id] = rt;
      Comic.list.push(rt);
      host.append(rt.el);
    });
    layoutAll();

    // interactions
    Comic.list.forEach((rt) => {
      const h = Comic.hooks[rt.id];
      if (h && h.init && !Comic.layoutMode) h.init(rt);
      // every other layer marked drag:true gets the default pull-and-spring
      rt.data.layers.forEach((L) => { if (L.drag && !rt.layers[L.id].drag && !Comic.layoutMode) makeDraggable(rt, L.id); });
      prepIntro(rt);
      if (!Comic.layoutMode) makePan(rt);
      // cut-outs, buttons and the sling win over panning: their presses never reach the pan
      rt.box.querySelectorAll('.is-drag .layer-inner, button, .pouch').forEach((n) => {
        ['pointerdown', 'mousedown', 'touchstart'].forEach((t) => n.addEventListener(t, (e) => e.stopPropagation(), { passive: true }));
      });
      layoutScene(rt);
      rt.box.addEventListener('click', (e) => {
        const h = Comic.hooks[rt.id];
        if (h && h.bgTap && !e.target.closest('.is-drag .layer-inner, button')) h.bgTap(rt, e);
      });
    });
    if (Comic.layoutMode) initLayoutMode();

    // lazy load: a scene's art starts loading when it's within ~1.5 screens
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const rt = Comic.scenes[en.target.id];
        if (en.isIntersecting) loadScene(rt);
      });
    }, { rootMargin: '150% 0px 150% 0px' });
    const vis = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const rt = Comic.scenes[en.target.id];
        rt.visible = en.isIntersecting;
        const h = Comic.hooks[rt.id];
        if (h && h.visible) h.visible(rt, en.isIntersecting);
      });
    });
    // speech starts ~0.5s after the art has settled in view, and only replays once the scene has left completely
    const talk = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const rt = Comic.list.find((r) => r.box === en.target);
        if (!rt) return;
        if (!en.isIntersecting) {
          if (rt.talked) { rt.talked = false; if (rt.talkT) rt.talkT.kill(); Comic.quiet(rt); }
        } else if (en.intersectionRatio >= 0.6 && !rt.talked) {
          rt.talked = true;
          rt.talkT = gsap.delayedCall(0.5, () => sayWhen(rt, 'enter'));
        }
      });
    }, { threshold: [0, 0.6] });
    Comic.list.forEach((rt) => {
      io.observe(rt.el);
      vis.observe(rt.el);
      talk.observe(rt.box);
      window.ScrollTrigger.create({
        trigger: rt.el, start: 'top 60%', end: 'bottom 40%',
        onEnter: () => playIntro(rt), onEnterBack: () => playIntro(rt)
      });
    });

    gsap.ticker.add(sceneTick);

    // every art panel re-lays itself out whenever its box changes size (rotation, URL bar, fonts…)
    if (window.ResizeObserver) {
      const ro = new ResizeObserver((entries) => entries.forEach((en) => {
        const rt = Comic.list.find((r) => r.box === en.target);
        if (!rt) return;
        if (Math.abs(rt.box.clientWidth - rt.bw) < 2 && Math.abs(rt.box.clientHeight - rt.bh) < 2) return;
        relayoutSoon(rt);
      }));
      Comic.list.forEach((rt) => ro.observe(rt.box));
    }
    // Mobile URL bars resize the window while scrolling. Only a real width/orientation change re-lays things out,
    // so the page never jumps mid-scroll.
    window.ScrollTrigger.config({ ignoreMobileResize: true });
    let rz, lastW = innerWidth, lastP = Comic.portrait;
    const onResize = () => {
      const p = !landscapeMQ.matches;
      if (Math.abs(innerWidth - lastW) < 2 && p === lastP) return;
      lastW = innerWidth; lastP = p;
      cancelAnimationFrame(rz);
      rz = requestAnimationFrame(() => { layoutAll(); window.ScrollTrigger.refresh(); });
    };
    window.addEventListener('resize', onResize);
    landscapeMQ.addEventListener('change', onResize);
    reducedMQ.addEventListener('change', () => location.reload());
    const settle = () => { layoutAll(); window.ScrollTrigger.refresh(); };
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(settle);
    window.addEventListener('load', settle);
  };
})();
