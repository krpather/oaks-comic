/* The Righteous Oaks: one signature interaction per scene. */
(function () {
  'use strict';
  const gsap = window.gsap;
  const C = window.Comic;
  const H = C.hooks;
  const clamp = C.clamp;
  const rand = C.rand;
  const el = C.el;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  /* ================================================== 1. The Brotherhood
     Pull Erik and Donovan apart: the other one leans after you, and they snap back together. */
  H.s1 = {
    init(rt) {
      const pair = (me, other) => C.makeDraggable(rt, me, {
        onDrag(d) {
          gsap.set(rt.layers[other].inner, { x: d.x * 0.3, y: d.y * 0.12, rotation: clamp((d.x / rt.W) * 60, -10, 10) });
        },
        onRelease(d, vx, vy) {
          C.springBack(rt.layers[me].inner, vx, vy);
          C.springBack(rt.layers[other].inner, -vx * 0.4, 0);
          if (Math.abs(d.x) / rt.W > 0.05) gsap.delayedCall(C.reduced ? 0 : 0.2, () => bump(rt));
          return false;
        }
      });
      pair('erik', 'donovan');
      pair('donovan', 'erik');
    }
  };
  function bump(rt) {
    const a = C.rectIn(rt, rt.layers.erik.img), b = C.rectIn(rt, rt.layers.donovan.img);
    C.sfx(rt, pick(['BRO!', 'BRU!', 'BUMP!']), (a.x + a.w + b.x) / 2, Math.min(a.y, b.y) + rt.H * 0.12);
    C.poke(rt.layers.erik.inner);
    C.poke(rt.layers.donovan.inner);
  }

  /* ================================================== 2. Crossing the Red Sea
     The Keanan-fish follows your finger or cursor around the picture. The bakkie can be pulled (default drag). */
  H.s2 = {
    init(rt) {
      const st = rt.state, F = rt.layers.fish;
      st.ptr = null;
      const track = (e) => {
        if (e.pointerType !== 'mouse' && !e.buttons && e.type !== 'pointerdown') return;
        st.ptr = C.toStage(rt, e.clientX, e.clientY);
        st.ptrT = performance.now();
        if (e.type === 'pointerdown') C.dismissHint(rt);
      };
      rt.box.addEventListener('pointermove', track, { passive: true });
      rt.box.addEventListener('pointerdown', track, { passive: true });
      F.qx = gsap.quickTo(F.inner, 'x', { duration: C.reduced ? 0.01 : 1.3, ease: 'power2' });
      F.qy = gsap.quickTo(F.inner, 'y', { duration: C.reduced ? 0.01 : 1.3, ease: 'power2' });
      let lastX = null, face = 1;
      const facesLeft = rt.data.fishFaces !== 'right';
      st.fishTick = () => {
        if (!rt.visible || !F.img.complete || !F.el.offsetWidth) return;
        const fw = F.el.offsetWidth, fh = F.el.offsetHeight;
        const hx = F.el.offsetLeft + fw / 2, hy = F.el.offsetTop + fh / 2;
        const now = performance.now();
        let tx, ty;
        if (st.ptr && now - st.ptrT < 3000) { tx = st.ptr.x; ty = st.ptr.y; }
        else { const t = now / 1000; tx = hx + Math.sin(t * 0.6) * rt.W * 0.025; ty = hy + Math.sin(t * 0.9) * rt.H * 0.03; }
        // the fish only swims inside its patch of the right-hand water wall
        const z = rt.data.fishZone;
        const zx0 = (rt.W * z.x) / 100 + fw / 2, zx1 = (rt.W * (z.x + z.w)) / 100 - fw / 2;
        const zy0 = (rt.H * z.y) / 100 + fh / 2, zy1 = (rt.H * (z.y + z.h)) / 100 - fh / 2;
        tx = clamp(tx, zx0, Math.max(zx0, zx1));
        ty = clamp(ty, zy0, Math.max(zy0, zy1)) + Math.sin(now / 380) * fh * 0.05;
        F.qx(tx - hx); F.qy(ty - hy);
        if (lastX != null && Math.abs(tx - lastX) > 2) {
          const goingRight = tx > lastX;
          const nf = goingRight === facesLeft ? -1 : 1;
          if (nf !== face) { face = nf; gsap.to(F.img, { scaleX: face, duration: 0.25 }); }
        }
        lastX = tx;
      };
      gsap.ticker.add(st.fishTick);
    },
    enter(rt) {
      if (C.reduced) return;
      gsap.from(rt.layers.hilux.inner, { scale: 0.9, y: -rt.H * 0.04, duration: 1.2, ease: 'power2.out', clearProps: 'scale' });
    }
  };

  /* ================================================== 3. The Walls of Jericho
     Tap the vuvuzela: noise, screen shake, the wall breaks into chunks and becomes rubble. */
  H.s3 = {
    init(rt) {
      const hs = rt.data.hotspot;
      const btn = el('button', { class: 'hotspot', type: 'button', 'aria-label': hs.label });
      Object.assign(btn.style, { left: hs.x - hs.size / 2 + '%', top: hs.y + '%', width: hs.size + '%', aspectRatio: '1', translate: '0 -50%' });
      rt.layers[hs.on].inner.append(btn);
      btn.addEventListener('click', () => blow(rt, btn));
      rt.state.btn = btn;
      // tapping Erik anywhere also blows; dragging him still pulls him around
      C.makeDraggable(rt, hs.on, { onClick: () => blow(rt, btn) });
    }
  };

  function blow(rt, btn) {
    const st = rt.state;
    if (st.busy) return;
    st.busy = true;
    C.dismissHint(rt);
    btn.classList.add('used');
    vuvuzela(1.5);
    const h = C.rectIn(rt, btn);
    C.poke(rt.layers.erik.inner);
    for (let i = 0; i < 4; i++) {
      const r = el('div', { class: 'ring' });
      const s = rt.W * 0.05;
      Object.assign(r.style, { width: s + 'px', height: s + 'px', left: h.cx - s / 2 + 'px', top: h.cy - s / 2 + 'px' });
      rt.stage.append(r);
      gsap.fromTo(r, { scale: 0.3, autoAlpha: 1 }, { scale: C.reduced ? 2 : 7, autoAlpha: 0, duration: 1.1, delay: i * 0.18, ease: 'power1.out', onComplete: () => r.remove() });
    }
    C.sfx(rt, 'VUUUUUUU!', h.cx + rt.W * 0.1, h.cy - rt.H * 0.06, { rot: -8, hold: 0.9 });
    C.say(rt, 'b3', 0.05);
    const done = () => { st.busy = false; btn.classList.remove('used'); };
    if (st.down) { gsap.delayedCall(1.4, done); return; }
    // phones: first glance at Danielle ("Erik!!"), then swing right to watch the wall go
    const ph = rt.minX < 0, T = ph ? 1.9 : 0;
    gsap.delayedCall(0.45, () => C.shake(rt, rt.W * 0.009, 1.1 + T));
    // on a phone the wall is off to the right: swing the camera over to watch it go
    const wa = rt.data.wallArea;
    if (ph) gsap.delayedCall(1.4 + T, () => C.panTo(rt, wa.x + wa.w * 0.45, 0.7));
    gsap.delayedCall(C.reduced ? 0.1 : (ph ? 2.0 + T : 1.5), () => shatter(rt));
    gsap.delayedCall(C.reduced ? 0.3 : 3.7 + T, () => { st.down = true; done(); C.showAgain(rt, () => rebuild(rt), '↺ Tap again'); });
    if (ph) gsap.delayedCall(C.reduced ? 0.4 : 5.3 + T, () => C.panTo(rt, rt.data.focus, 1.3)); // and ease back to Erik
  }

  // the old grid shatter: the wall layer is sliced into chunks that tumble and fall, then dust rolls out
  function shatter(rt) {
    const W = rt.layers.wall;
    const r = C.rectIn(rt, W.img);
    const src = W.img.currentSrc || W.img.src;
    gsap.set(W.el, { autoAlpha: 0 });
    if (C.reduced) return;
    const cols = 8, rows = 6, cw = r.w / cols, ch = r.h / rows;
    const ground = rt.H * 0.72;
    for (let row = 0; row < rows; row++) for (let c = 0; c < cols; c++) {
      const n = el('div', { class: 'chunk' });
      Object.assign(n.style, {
        left: r.x + c * cw + 'px', top: r.y + row * ch + 'px', width: cw + 1 + 'px', height: ch + 1 + 'px',
        backgroundImage: `url("${src}")`, backgroundSize: `${r.w}px ${r.h}px`, backgroundPosition: `${-c * cw}px ${-row * ch}px`
      });
      rt.stage.append(n);
      const fall = Math.max(ground - (r.y + row * ch), rt.H * 0.1) + rand(0, rt.H * 0.25);
      const d = rand(0.8, 1.3);
      gsap.timeline({ delay: (rows - row) * 0.06 + rand(0, 0.15), onComplete: () => n.remove() })
        .to(n, { y: -rt.H * rand(0, 0.05), duration: 0.15, ease: 'power1.out' }, 0)
        .to(n, { y: fall, duration: d, ease: 'power2.in' }, 0.15)
        .to(n, { x: (c - cols / 2 + rand(-0.5, 0.5)) * cw * rand(0.4, 1), rotation: rand(-220, 220), duration: d + 0.15, ease: 'power1.out' }, 0)
        .to(n, { autoAlpha: 0, duration: 0.35 }, d - 0.05);
    }
    for (let i = 0; i < 14; i++) {
      const s = rt.W * rand(0.06, 0.12);
      const p = el('div', { class: 'dust' });
      Object.assign(p.style, { width: s + 'px', height: s + 'px', left: r.x + rand(-0.05, 1) * r.w - s / 2 + 'px', top: ground - s * 0.7 + 'px' });
      rt.stage.append(p);
      gsap.timeline({ delay: 0.5 + rand(0, 0.6), onComplete: () => p.remove() })
        .fromTo(p, { scale: 0.2, autoAlpha: 0.95 }, { scale: rand(1.6, 2.8), x: rt.W * rand(-0.08, 0.05), y: -rt.H * rand(0.04, 0.14), duration: rand(1.2, 1.8), ease: 'power2.out' })
        .to(p, { autoAlpha: 0, y: '+=' + rt.H * 0.03, duration: 1.2, ease: 'power1.in' }, '-=0.6');
    }
  }
  function rebuild(rt) {
    const W = rt.layers.wall;
    gsap.set(W.el, { autoAlpha: 1 });
    if (!C.reduced) gsap.from(W.inner, { y: rt.H * 0.4, scaleY: 0.3, transformOrigin: '50% 100%', duration: 0.9, ease: 'back.out(1.5)' });
    C.hush(rt, 'b3');
    rt.state.down = false;
  }

  // a synthesised B-flat vuvuzela: two detuned saws through a nasal filter
  function vuvuzela(dur) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = C.audio || (C.audio = new AC());
      if (ctx.state === 'suspended') ctx.resume();
      const t = ctx.currentTime;
      const out = ctx.createGain();
      out.gain.setValueAtTime(0, t);
      out.gain.linearRampToValueAtTime(0.13, t + 0.09);
      out.gain.setValueAtTime(0.13, t + dur - 0.25);
      out.gain.linearRampToValueAtTime(0, t + dur);
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.9;
      f.connect(out); out.connect(ctx.destination);
      [233, 236.5].forEach((hz) => {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(hz * 0.92, t);
        o.frequency.linearRampToValueAtTime(hz, t + 0.12);
        const lfo = ctx.createOscillator(), lg = ctx.createGain();
        lfo.frequency.value = 5.5; lg.gain.value = 3;
        lfo.connect(lg); lg.connect(o.frequency);
        o.connect(f);
        o.start(t); lfo.start(t); o.stop(t + dur); lfo.stop(t + dur);
      });
    } catch (e) { /* no sound, no problem */ }
  }

  /* ================================================== 4. David and Goliath
     Pull the stone back and let go. A trajectory line shows the arc. Hit Goliath and he topples. */
  H.s4 = {
    init(rt) {
      const st = rt.state;
      const s = rt.data.sling;
      const E = rt.layers[s.on];
      const hand = el('div', { class: 'sling-hand' });
      Object.assign(hand.style, { position: 'absolute', left: s.x + '%', top: s.y + '%', width: '1px', height: '1px' });
      E.inner.append(hand);
      const ns = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('class', 'aim');
      svg.setAttribute('aria-hidden', 'true');
      const band = document.createElementNS(ns, 'polyline');
      band.setAttribute('fill', 'none'); band.setAttribute('stroke', '#5a3418'); band.setAttribute('stroke-width', '5'); band.setAttribute('stroke-linecap', 'round');
      const dots = document.createElementNS(ns, 'g');
      svg.append(band, dots);
      rt.stage.append(svg);
      const pouch = el('button', { class: 'pouch', type: 'button', 'aria-label': 'Sling the stone at Goliath' });
      const img = el('img', { alt: '', draggable: 'false' });
      img.src = C.prop('stone.webp');
      pouch.append(img);
      rt.stage.append(pouch);
      Object.assign(st, { hand, svg, band, dots, pouch, flying: false, dragging: false, ko: false });

      const maxPull = () => rt.W * 0.13;
      st.home = () => { const h = C.rectIn(rt, hand); return { x: h.cx, y: h.cy }; };
      const size = () => rt.W * 0.032;

      // keep the pouch in Erik's hand while idle
      st.tick = () => {
        if (!rt.visible || st.flying) return;
        const h = st.home(), sz = size();
        pouch.style.width = sz + 'px';
        pouch.style.left = h.x - sz / 2 + 'px';
        pouch.style.top = h.y - sz / 2 + 'px';
        if (!st.dragging) band.setAttribute('points', '');
      };
      gsap.ticker.add(st.tick);

      window.Draggable.create(pouch, {
        type: 'x,y', dragClickables: true, minimumMovement: 3,
        liveSnap: { points(p) { const m = maxPull(), d = Math.hypot(p.x, p.y); return d > m ? { x: (p.x / d) * m, y: (p.y / d) * m } : p; } },
        onPress() {
          if (st.flying || st.ko) return this.endDrag();
          C.dismissHint(rt);
          pouch.classList.add('quiet');
          C.quiet(rt); // nothing covers the stone or the trajectory
        },
        onDragStart() { st.dragging = true; },
        onDrag() { aim(rt, this.x, this.y); },
        onRelease() {
          st.dragging = false;
          clearAim(rt);
          if (st.flying || st.ko) return;
          const pull = Math.hypot(this.x, this.y);
          if (pull < rt.W * 0.02) { C.springBack(pouch, 0, 0); return; }
          const v = launchVel(rt, this.x, this.y);
          fire(rt, { x: this.x, y: this.y }, v);
        },
        onClick() {
          if (st.flying || st.ko) return;
          C.dismissHint(rt);
          pouch.classList.add('quiet');
          C.quiet(rt);
          fire(rt, { x: 0, y: 0 }, autoAim(rt));
        }
      });
    },
  };
  const G_ = 0.9; // gravity, in stage-widths per s²
  const K_ = 8.5; // launch speed per stage-width of pull, per s
  function launchVel(rt, px, py) { return { x: -px * K_, y: -py * K_ }; }
  function autoAim(rt) {
    const st = rt.state, h = st.home(), g = C.rectIn(rt, rt.layers.goliath.img);
    const dx = g.x + g.w * 0.45 - h.x, dy = g.y + g.h * 0.18 - h.y, G = G_ * rt.W;
    for (const deg of [35, 45, 55, 65]) {
      const th = (deg * Math.PI) / 180, den = 2 * Math.cos(th) ** 2 * (dy + dx * Math.tan(th)); // y points down
      if (den > 0) { const v = Math.sqrt((G * dx * dx) / den); return { x: v * Math.cos(th), y: -v * Math.sin(th) }; }
    }
    return { x: rt.W * 0.8, y: -rt.W * 0.5 };
  }
  function aim(rt, px, py) {
    const st = rt.state, h = st.home();
    const sx = h.x + px, sy = h.y + py;
    st.band.setAttribute('points', `${h.x - rt.W * 0.012},${h.y - rt.W * 0.01} ${sx},${sy} ${h.x + rt.W * 0.012},${h.y + rt.W * 0.004}`);
    const v = launchVel(rt, px, py), G = G_ * rt.W;
    const ns = 'http://www.w3.org/2000/svg';
    while (st.dots.childNodes.length < 22) {
      const c = document.createElementNS(ns, 'circle');
      c.setAttribute('fill', '#fffdf7'); c.setAttribute('stroke', '#1d140e'); c.setAttribute('stroke-width', '2');
      st.dots.append(c);
    }
    st.dots.childNodes.forEach((c, i) => {
      const t = (i + 1) * 0.045;
      c.setAttribute('cx', sx + v.x * t);
      c.setAttribute('cy', sy + v.y * t + 0.5 * G * t * t);
      c.setAttribute('r', Math.max(2, rt.W * 0.0045 * (1 - i / 30)));
      c.setAttribute('opacity', String(1 - i / 24));
    });
  }
  function clearAim(rt) {
    rt.state.band.setAttribute('points', '');
    while (rt.state.dots.firstChild) rt.state.dots.firstChild.remove();
  }
  function fire(rt, start, v) {
    const st = rt.state;
    st.flying = true;
    const pouch = st.pouch, h = st.home();
    let x = h.x + start.x, y = h.y + start.y, vx = v.x, vy = v.y, rot = 0;
    const G = G_ * rt.W;
    gsap.set(pouch, { x: start.x, y: start.y });
    const ox = h.x, oy = h.y;
    let last = performance.now();
    const step = () => {
      const now = performance.now();
      let left = Math.min((now - last) / 1000, 0.25); // real time, so slow frames don't slow the stone
      last = now;
      const g = C.rectIn(rt, rt.layers.goliath.img);
      while (left > 0) {
        const dt = Math.min(left, 1 / 120);
        left -= dt;
        vy += G * dt; x += vx * dt; y += vy * dt; rot += 720 * dt;
        if (x > g.x + g.w * 0.2 && x < g.x + g.w * 0.85 && y > g.y && y < g.y + g.h * 0.75) {
          gsap.ticker.remove(step);
          gsap.set(pouch, { x: x - ox, y: y - oy, rotation: rot });
          return hit(rt, x, y, vx);
        }
        if (x > rt.W + 60 || y > rt.H + 60 || x < -60 || y < -rt.H) {
          gsap.ticker.remove(step);
          C.sfx(rt, 'MISS!', clamp(x, rt.W * 0.1, rt.W * 0.9), clamp(y, rt.H * 0.2, rt.H * 0.8), { size: 'clamp(1.4rem,4vw,3rem)' });
          return respawn(rt);
        }
      }
      gsap.set(pouch, { x: x - ox, y: y - oy, rotation: rot });
      // phones: the camera follows the stone across the picture
      if (rt.minX < 0 && !rt.panDrag.isPressed) {
        const cur = gsap.getProperty(rt.pan, 'x'), want = clamp(rt.bw * 0.45 - x, rt.minX, 0);
        gsap.set(rt.pan, { x: cur + (want - cur) * 0.12 });
        rt.offX = gsap.getProperty(rt.pan, 'x');
      }
    };
    gsap.ticker.add(step);
  }
  function respawn(rt) {
    const st = rt.state;
    C.panTo(rt, rt.data.focus, 0.9); // back to Erik for another go
    gsap.set(st.pouch, { x: 0, y: 0, rotation: 0 });
    st.flying = false;
    if (!C.reduced) gsap.from(st.pouch, { scale: 0, duration: 0.5, ease: 'back.out(3)' });
  }
  function hit(rt, x, y, vx) {
    const st = rt.state, G = rt.layers.goliath;
    st.ko = true;
    C.sfx(rt, 'BONK!', x, y - rt.H * 0.05, { rot: 10 });
    gsap.to(st.pouch, { x: '-=' + rt.W * 0.06, y: '+=' + rt.H * 0.5, rotation: '-=360', autoAlpha: 0, duration: 0.9, ease: 'power2.in' });
    C.hush(rt, 'b1');
    if (G.drag) G.drag.disable();
    gsap.killTweensOf(G.inner);
    // cartoon stars circling his head (they rotate with him as he falls)
    const stars = el('div', { class: 'ko-stars', 'aria-hidden': 'true' });
    for (let i = 0; i < 5; i++) {
      const sp = el('span', { text: '★' });
      sp.style.transform = `rotate(${i * 72}deg) translateX(3.2em) rotate(${-i * 72}deg)`;
      stars.append(sp);
    }
    G.inner.append(stars);
    st.stars = stars;
    if (!C.reduced) gsap.to(stars, { rotation: 360, duration: 1.6, repeat: -1, ease: 'none' });
    // he falls over backwards; slide him so he lands inside the visible part of the stage
    gsap.set(G.inner, { x: 0, y: 0, rotation: 0, scale: 1 });
    const g0 = C.rectIn(rt, G.img);
    const reach = g0.x + g0.w * 0.65 + g0.h * 0.95;
    const shift = Math.min(0, rt.bw - rt.offX - 12 - reach);
    const tl = gsap.timeline();
    if (C.reduced) {
      tl.set(G.inner, { rotation: 76, transformOrigin: '65% 98%', x: shift, y: 0 });
    } else {
      tl.to(G.inner, { rotation: -6, transformOrigin: '65% 98%', duration: 0.25, ease: 'power1.out' })
        .to(G.inner, { rotation: 82, x: shift, duration: 0.95, ease: 'power3.in' })
        .add(() => {
          C.shake(rt, rt.W * 0.012, 0.6);
          const g = C.rectIn(rt, G.img);
          C.sfx(rt, 'THUD!', g.x + g.w * 0.6, g.y + g.h * 0.6, { rot: -6 });
        })
        .to(G.inner, { rotation: 76, duration: 0.5, ease: 'bounce.out' });
    }
    tl.add(() => C.showAgain(rt, () => standUp(rt)), '+=0.4');
  }
  function standUp(rt) {
    const st = rt.state, G = rt.layers.goliath;
    C.say(rt, 'b2', 1);
    gsap.to(G.inner, { rotation: 0, x: 0, duration: C.reduced ? 0.2 : 1.2, ease: 'elastic.out(1, 0.45)', onComplete: () => G.drag && G.drag.enable() });
    if (st.stars) { gsap.killTweensOf(st.stars); st.stars.remove(); st.stars = null; }
    gsap.set(st.pouch, { autoAlpha: 1 });
    respawn(rt);
    st.ko = false;
    C.say(rt, 'b1', 0.8);
  }

  /* ================================================== 5. Donovan and the Lion
     Tap the lion: it bristles, the camera swings to Donovan for "Shhh. Not today, big guy.",
     then eases back toward the lion for its tiny "…yes sir." */
  H.s5 = {
    init(rt) {
      const st = rt.state, L = rt.layers.lion, h = rt.data.lionHint;
      const ring = el('div', { class: 'pulse-ring', 'aria-hidden': 'true' });
      Object.assign(ring.style, { left: h.x - 12 + '%', top: h.y + '%', width: '24%', aspectRatio: '1', translate: '0 -50%' });
      L.inner.append(ring);
      st.ring = ring;
      const btn = el('button', { class: 'hotspot-cover', type: 'button', 'aria-label': 'Tap the lion' });
      Object.assign(btn.style, { position: 'absolute', inset: '0', background: 'transparent', border: '0', cursor: 'pointer', touchAction: 'pan-y' });
      L.inner.append(btn);
      btn.addEventListener('click', () => tapLion(rt));
    }
  };
  function tapLion(rt) {
    const st = rt.state, L = rt.layers.lion;
    if (st.busy) return;
    st.busy = true;
    C.dismissHint(rt);
    gsap.to(st.ring, { autoAlpha: 0, duration: 0.2 });
    C.quiet(rt);
    if (!C.reduced) gsap.fromTo(L.img, { x: -4, rotation: -1.5 }, { x: 4, rotation: 1.5, duration: 0.05, repeat: 9, yoyo: true, onComplete: () => gsap.set(L.img, { x: 0, rotation: 0 }) });
    const phone = rt.minX < 0;
    if (phone) C.panTo(rt, rt.data.donovanAt + 12, 0.9);       // swing over to Donovan
    gsap.delayedCall(phone ? 0.95 : 0.3, () => {
      const r = C.rectIn(rt, L.img);
      C.sfx(rt, 'SHHH!', clamp(r.x - rt.W * 0.04, -rt.offX + rt.bw * 0.25, -rt.offX + rt.bw * 0.75), r.y + r.h * 0.45, { rot: 6, hold: 0.8, size: 'clamp(2rem, 8vw, 4rem)' });
      C.say(rt, 'b1');
      C.say(rt, 'b2', phone ? 0 : 2.2); // phones: queued to follow "Shhh"
    });
    const t2 = (phone ? 0.95 : 0.3) + Math.max(2.5, 1.8 + 0.06 * 25) + 0.4;
    if (phone) gsap.delayedCall(t2 - 0.6, () => C.panTo(rt, rt.data.focus, 0.8)); // ease back toward the lion
    gsap.delayedCall(t2, () => {
      if (!C.reduced) gsap.fromTo(L.img, { x: -2 }, { x: 2, duration: 0.05, repeat: 11, yoyo: true, onComplete: () => gsap.set(L.img, { x: 0 }) });
    });
    gsap.delayedCall(t2 + 3.2, () => { st.busy = false; gsap.to(st.ring, { autoAlpha: 1, duration: 0.4 }); });
  }

  /* ================================================== 6. The Armour of God
     Drag each piece onto plain Donovan: it snaps onto the right body part with its Ephesians label.
     All six: a bright flash, crossfade to the armoured art, burst, confetti and the bubbles. */
  H.s6 = {
    init(rt) {
      const st = rt.state;
      st.count = 0;
      const D = rt.layers.donovan;
      const glow = el('div', { class: 'glow', 'aria-hidden': 'true' });
      rt.stage.insertBefore(glow, rt.layers.bg.el.nextSibling);
      st.glow = glow;
      const tray = el('div', { class: 'tray', role: 'group', 'aria-label': 'Armour of God' });
      const live = el('p', { class: 'sr', 'aria-live': 'polite' });
      rt.inner.append(tray, live);
      Object.assign(st, { live, tray });
      st.pieces = rt.data.armour.map((a) => {
        const slot = el('div', { class: 'slot' });
        const btn = el('button', { class: 'piece', type: 'button', 'aria-label': 'Put on the ' + a.label.toLowerCase() });
        btn.append(el('img', { alt: '', draggable: 'false', src: C.prop(a.src + '.webp') }));
        slot.append(btn);
        tray.append(slot);
        const P = { a, btn, slot, on: false, moved: false, worn: null };
        P.drag = window.Draggable.create(btn, {
          type: 'x,y', dragClickables: true, zIndexBoost: false, minimumMovement: 3,
          onPress() { P.moved = false; if (P.on) return; gsap.killTweensOf(btn); C.dismissHint(rt); },
          onDragStart() { P.moved = true; btn.style.zIndex = 50; },
          onRelease(e) {
            if (P.on || !P.moved) return;
            const pt = (e && e.changedTouches && e.changedTouches[0]) || e || {};
            const d = D.img.getBoundingClientRect();
            const cx = pt.clientX != null ? pt.clientX : this.pointerX - scrollX;
            const cy = pt.clientY != null ? pt.clientY : this.pointerY - scrollY;
            const m = d.width * 0.6;
            if (cx > d.left - m && cx < d.right + m && cy > d.top - m * 0.5 && cy < d.bottom + m) equip(rt, P);
            else C.springBack(btn, 0, 0);
          },
          onClick() { if (!P.on) { C.dismissHint(rt); equip(rt, P); } }
        })[0];
        return P;
      });
    },
    layout(rt) {
      const D = rt.layers.donovan, g = rt.state.glow;
      if (!g || !D.el.offsetWidth) return;
      const s = D.el.offsetHeight * 1.25;
      Object.assign(g.style, { width: s + 'px', height: s + 'px', left: D.el.offsetLeft + D.el.offsetWidth / 2 - s / 2 + 'px', top: D.el.offsetTop + D.el.offsetHeight * 0.45 - s / 2 + 'px' });
    }
  };
  function equip(rt, P) {
    const st = rt.state, D = rt.layers.donovan, s = P.a.slot;
    P.on = true;
    P.drag.disable();
    const d = D.img.getBoundingClientRect(), b = P.btn.getBoundingClientRect();
    const tx = d.left + (d.width * s.x) / 100, ty = d.top + (d.height * s.y) / 100;
    const scale = ((d.width * s.w) / 100) / (b.width * 0.86);
    gsap.to(P.btn, {
      x: '+=' + (tx - (b.left + b.width / 2)), y: '+=' + (ty - (b.top + b.height / 2)), scale, rotation: s.r || 0,
      duration: C.reduced ? 0.01 : 0.45, ease: 'power2.inOut',
      onComplete() {
        const worn = el('img', { class: 'worn', alt: '', src: C.prop(P.a.src + '.webp'), draggable: 'false' });
        Object.assign(worn.style, { position: 'absolute', left: s.x - s.w / 2 + '%', top: s.y + '%', width: s.w + '%', translate: '0 -50%', rotate: (s.r || 0) + 'deg', pointerEvents: 'none', zIndex: 3 });
        D.inner.append(worn);
        P.worn = worn;
        gsap.set(P.btn, { autoAlpha: 0, x: 0, y: 0, scale: 1, rotation: 0 });
        P.btn.style.zIndex = '';
        P.slot.classList.add('done');
        if (!C.reduced) gsap.from(worn, { scale: 1.5, duration: 0.6, ease: 'elastic.out(1.2, 0.35)' });
        C.poke(D.inner);
        label(rt, P.a.label, tx, ty);
        st.live.textContent = P.a.label + ' is on.';
        st.count++;
        if (st.count === rt.data.armour.length) gsap.delayedCall(C.reduced ? 0 : 0.7, () => finale(rt));
      }
    });
  }
  function label(rt, text, clientX, clientY) {
    const p = C.toStage(rt, clientX, clientY);
    const n = el('div', { class: 'armour-label', text });
    Object.assign(n.style, { left: clamp(p.x, -rt.offX + 100, -rt.offX + rt.bw - 100) + 'px', top: p.y + 'px' });
    rt.stage.append(n);
    if (C.reduced) { gsap.to(n, { autoAlpha: 0, delay: 2.2, onComplete: () => n.remove() }); return; }
    gsap.timeline({ onComplete: () => n.remove() })
      .from(n, { scale: 0, rotation: rand(-10, 10), duration: 0.5, ease: 'back.out(3)' })
      .to(n, { y: '-=' + rt.H * 0.05, autoAlpha: 0, duration: 0.5, delay: 2 });
  }
  function finale(rt) {
    const st = rt.state, D = rt.layers.donovan, A = rt.layers.armoured;
    const r = C.rectIn(rt, D.img);
    // bright flash, then the plain-plus-pieces Donovan crossfades into the finished armoured art
    const flash = el('div', { class: 'flash' });
    flash.style.setProperty('--fx', (r.cx / rt.W) * 100 + '%');
    rt.stage.append(flash);
    gsap.timeline({ onComplete: () => flash.remove() }).fromTo(flash, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.18 }).to(flash, { autoAlpha: 0, duration: 0.9, delay: 0.25 });
    gsap.to(D.el, { autoAlpha: 0, duration: 0.3, delay: 0.2 });
    gsap.set(A.el, { autoAlpha: 1 });
    if (!C.reduced) gsap.from(A.inner, { autoAlpha: 0, scale: 0.92, duration: 0.8, delay: 0.2, ease: 'back.out(1.6)' });
    const s = rt.W * 0.55;
    const burst = el('div', { class: 'burst' });
    Object.assign(burst.style, {
      width: s + 'px', height: s + 'px', left: r.cx - s / 2 + 'px', top: r.cy - s / 2 + 'px', zIndex: 1,
      background: 'repeating-conic-gradient(rgba(255,214,80,.75) 0 8deg, rgba(255,255,255,0) 8deg 20deg)',
      maskImage: 'radial-gradient(circle, #000 30%, transparent 70%)', WebkitMaskImage: 'radial-gradient(circle, #000 30%, transparent 70%)'
    });
    rt.stage.insertBefore(burst, st.glow.nextSibling);
    st.burst = burst;
    gsap.to(st.tray, { autoAlpha: 0, duration: 0.4 });
    C.sfx(rt, 'FULLY KITTED!', clamp(r.cx, -rt.offX + rt.bw * 0.3, -rt.offX + rt.bw * 0.7), r.y + r.h * 0.12, { rot: -5, hold: 1.1 });
    if (!C.reduced) {
      gsap.fromTo(burst, { scale: 0, rotation: 0 }, { scale: 1, rotation: 40, duration: 1.2, ease: 'back.out(1.5)' });
      st.spin = gsap.to(burst, { rotation: '+=360', duration: 30, ease: 'none', repeat: -1, delay: 1.2 });
      const colours = ['#ffc62e', '#4f8a2b', '#d7382b', '#fffdf7', '#2f86d6'];
      for (let i = 0; i < 46; i++) {
        const c = el('div', { class: 'confetti' });
        c.style.background = pick(colours);
        c.style.left = r.cx + 'px'; c.style.top = r.y + r.h * 0.3 + 'px';
        rt.stage.append(c);
        const a = rand(-Math.PI, 0), v = rt.W * rand(0.12, 0.35);
        gsap.timeline({ onComplete: () => c.remove() })
          .to(c, { x: Math.cos(a) * v, y: Math.sin(a) * v, rotation: rand(-360, 360), duration: 0.6, ease: 'power2.out' })
          .to(c, { y: '+=' + rt.H * rand(0.5, 0.8), x: '+=' + rand(-30, 30), rotation: '+=' + rand(-540, 540), duration: rand(1.2, 2), ease: 'power1.in' })
          .to(c, { autoAlpha: 0, duration: 0.3 }, '-=0.3');
      }
    }
    C.sayWhen(rt, 'armed');
    st.live.textContent = 'All six pieces on. You can never be too prepared, brother!';
    C.showAgain(rt, () => unarm(rt));
  }
  function unarm(rt) {
    const st = rt.state, D = rt.layers.donovan, A = rt.layers.armoured;
    (rt.data.bubbles || []).forEach((b) => C.hush(rt, b.id));
    if (st.spin) st.spin.kill();
    if (st.burst) st.burst.remove();
    gsap.to(A.el, { autoAlpha: 0, duration: 0.3 });
    gsap.to(D.el, { autoAlpha: 1, duration: 0.3 });
    gsap.to(st.tray, { autoAlpha: 1, duration: 0.3 });
    st.pieces.forEach((P, i) => {
      if (P.worn) P.worn.remove();
      P.worn = null; P.on = false;
      P.slot.classList.remove('done');
      P.drag.enable();
      gsap.set(P.btn, { autoAlpha: 1 });
      if (!C.reduced) gsap.from(P.btn, { scale: 0, duration: 0.5, delay: i * 0.08, ease: 'back.out(3)' });
    });
    st.count = 0;
  }

  /* ================================================== 7. The Righteous Oaks
     Acorns drop from the big oak and each one sprouts a sapling. Tap the tree for more acorns. */
  H.s7 = {
    init(rt) {
      const st = rt.state, d = rt.data;
      st.sprouts = d.saplings.map((x) => {
        const im = el('img', { class: 'sapling', alt: '', draggable: 'false', src: C.prop('sapling.svg') });
        Object.assign(im.style, { left: x + '%', top: d.ground + '%' });
        rt.stage.insertBefore(im, rt.layers.bg.el.nextSibling);
        gsap.set(im, { xPercent: -50, yPercent: -100, scale: C.reduced ? 1 : 0, transformOrigin: '50% 100%' });
        return { im, x, up: C.reduced };
      });
      if (C.reduced) st.grown = true;
    },
    enter(rt) {
      if (C.reduced) return;
      gsap.delayedCall(0.8, () => grown(rt));
    },
    bgTap(rt) {
      C.dismissHint(rt);
      if (!rt.state.grown) return grown(rt);
      for (let i = 0; i < 3; i++) gsap.delayedCall(i * 0.15, () => acorn(rt, null));
    }
  };
  function grown(rt) {
    const st = rt.state;
    if (st.grown) return;
    st.grown = true;
    dropAcorns(rt);
  }
  function dropAcorns(rt) {
    const st = rt.state;
    st.sprouts.forEach((sp, i) => {
      if (sp.up) return;
      gsap.delayedCall(0.4 + i * 0.55, () => acorn(rt, sp, () => {
        sp.up = true;
        gsap.to(sp.im, { scale: 1, duration: 0.9, ease: 'elastic.out(1.1, 0.4)' });
        if (st.sprouts.every((s) => s.up)) C.showAgain(rt, () => replant(rt));
      }));
    });
  }
  function acorn(rt, sp, landed) {
    const d = rt.data, c = d.canopy;
    const size = rt.W * 0.022;
    const a = el('div', { class: 'acorn' });
    a.append(el('img', { alt: '', src: C.prop('acorn.webp'), draggable: 'false' }));
    a.style.width = size + 'px';
    const sx = (rt.W * (c.x + rand(0, c.w))) / 100, sy = (rt.H * (c.y + rand(0, c.h))) / 100;
    a.style.left = sx - size / 2 + 'px'; a.style.top = sy - size / 2 + 'px';
    rt.stage.append(a);
    const ty = (rt.H * d.ground) / 100 - size * 0.9;
    const tx = sp ? (rt.W * sp.x) / 100 : sx + rt.W * rand(-0.1, 0.1);
    const roll = sp ? 0 : rand(-1, 1) * rt.W * 0.08;
    const T = rand(0.75, 1), dx = tx - sx, dy = ty - sy;
    const tl = gsap.timeline({ onComplete: () => a.remove() });
    tl.from(a, { scale: 0, duration: 0.2 })
      .to(a, { x: dx, duration: T, ease: 'none' }, 0.15)
      .to(a, { y: dy, duration: T, ease: 'power2.in' }, 0.15)
      .to(a, { rotation: rand(200, 500) * (Math.random() < 0.5 ? -1 : 1), duration: T, ease: 'none' }, 0.15)
      .to(a, { y: dy - rt.H * 0.05, duration: 0.2, ease: 'power2.out' })
      .to(a, { y: dy, duration: 0.2, ease: 'power2.in' })
      .to(a, { y: dy - rt.H * 0.015, duration: 0.1, ease: 'power2.out' })
      .to(a, { y: dy, duration: 0.1, ease: 'power2.in' });
    if (sp) tl.add(landed).to(a, { scale: 0, duration: 0.25 });
    else tl.to(a, { x: dx + roll, rotation: '+=' + roll * 3, duration: 0.8, ease: 'power2.out' }).to(a, { autoAlpha: 0, duration: 0.4 });
  }
  function replant(rt) {
    rt.state.sprouts.forEach((s) => { s.up = false; gsap.to(s.im, { scale: 0, duration: 0.3 }); });
    gsap.delayedCall(0.4, () => dropAcorns(rt));
  }
})();
