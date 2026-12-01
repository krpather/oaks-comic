/* The Righteous Oaks: cover, chapter dots, end section, boot. */
(function () {
  'use strict';
  const C = window.Comic;
  if (!window.gsap || !C) return;

  document.getElementById('thanks-note').textContent = window.THANK_YOU;
  C.init().then(start);
  function start() {

  const smooth = C.reduced ? 'auto' : 'smooth';
  const go = (node) => node.scrollIntoView({ behavior: smooth, block: 'start' });

  // cover: ask for tilt permission (iOS needs a tap for it), then jump into chapter 1
  document.getElementById('begin').addEventListener('click', async () => {
    C.enableGyro();
    go(C.list[0].el);
  });
  document.getElementById('back-to-top').addEventListener('click', () => go(document.getElementById('cover')));

  // chapter dots
  const dots = document.getElementById('dots');
  const targets = C.list.map((rt) => ({ node: rt.el, label: 'Chapter ' + (rt.index + 1) + ': ' + rt.data.title }))
    .concat([{ node: document.getElementById('end'), label: 'Thank you' }]);
  const links = targets.map((t) => {
    const a = document.createElement('a');
    a.href = '#' + t.node.id;
    a.setAttribute('aria-label', t.label);
    a.title = t.label;
    a.addEventListener('click', (e) => { e.preventDefault(); go(t.node); });
    dots.append(a);
    return a;
  });
  targets.forEach((t, i) => {
    window.ScrollTrigger.create({
      trigger: t.node, start: 'top 50%', end: 'bottom 50%',
      onToggle: (s) => { if (s.isActive) links.forEach((l, j) => l.setAttribute('aria-current', String(j === i))); }
    });
  });
  window.ScrollTrigger.create({
    trigger: '#cover', start: 'bottom 60%',
    onEnter: () => dots.classList.add('show'), onLeaveBack: () => dots.classList.remove('show')
  });
  window.ScrollTrigger.create({ // keep the dots off the thank-you note
    trigger: '#end', start: 'top 40%',
    onEnter: () => dots.classList.remove('show'), onLeaveBack: () => dots.classList.add('show')
  });

  // gentle entrance for the cover and end
  if (!C.reduced) {
    window.gsap.from('.sign', { y: -120, rotation: -10, duration: 1.2, ease: 'bounce.out' });
    window.gsap.from(['.subtitle', '.btn-begin', '.cover-tip'], { autoAlpha: 0, y: 20, stagger: 0.15, delay: 0.8, duration: 0.6 });
    window.gsap.from(['.end-title', '.note', '.end-actions'], {
      autoAlpha: 0, y: 40, stagger: 0.2, duration: 0.8, ease: 'back.out(1.6)',
      scrollTrigger: { trigger: '#end', start: 'top 60%' }
    });
  }
  }
})();
