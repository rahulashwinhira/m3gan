(() => {
  const mode = new URLSearchParams(location.search).get('motion');
  if (!['depth', 'lens', 'vision', 'autonomy', 'memory'].includes(mode)) return;
  const story = document.querySelector('.story');
  if (!story) return;
  document.body.dataset.motion = mode;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const figures = [...story.querySelectorAll('.story-block > .story-image')];
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

  // Quiet fades frame the reading area without blocking pointer or touch input.
  const topFade = document.createElement('div');
  const bottomFade = document.createElement('div');
  topFade.className = 'motion-edge motion-edge--top';
  bottomFade.className = 'motion-edge motion-edge--bottom';
  topFade.setAttribute('aria-hidden', 'true');
  bottomFade.setAttribute('aria-hidden', 'true');
  document.body.append(topFade, bottomFade);
  function updateEdges() {
    const rect = story.getBoundingClientRect();
    const visible = rect.top < innerHeight * .18 && rect.bottom > innerHeight * .3;
    topFade.classList.toggle('is-visible', visible);
    bottomFade.classList.toggle('is-visible', visible);
  }
  let edgeQueued = false;
  function queueEdges() {
    if (edgeQueued) return;
    edgeQueued = true;
    requestAnimationFrame(() => { edgeQueued = false; updateEdges(); });
  }
  addEventListener('scroll', queueEdges, { passive: true });
  addEventListener('resize', queueEdges, { passive: true });
  queueEdges();

  // A halo is reserved for relevant images of M3GAN and AI, not every photo.
  const glowPassages = new Set([4, 6, 8, 10, 12, 14, 16, 22, 32, 37, 49, 50, 53, 55, 58]);
  const glowing = [];
  for (const figure of figures) {
    const block = figure.closest('.story-block');
    const id = Number(block?.querySelector('p[data-doc-paragraph]')?.dataset.docParagraph);
    const imageLink = figure.querySelector('img')?.closest('a');
    if (glowPassages.has(id) && imageLink) {
      imageLink.classList.add('motion-glow');
      glowing.push(imageLink);
    }
  }
  if ('IntersectionObserver' in window) {
    const glowObserver = new IntersectionObserver(changes => {
      for (const change of changes) change.target.classList.toggle('is-glowing', change.isIntersecting);
    }, { rootMargin: '-12% 0px -12% 0px', threshold: .35 });
    glowing.forEach(image => glowObserver.observe(image));
  }

  function updateOnScroll(update) {
    let queued = false;
    function queue() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; update(); });
    }
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue, { passive: true });
    queue();
  }

  // 01: Pictures travel through real CSS perspective while the text stays still.
  function depth() {
    updateOnScroll(() => {
      if (reducedMotion.matches) return;
      for (const figure of figures) {
        const rect = figure.parentElement.getBoundingClientRect();
        if (rect.bottom < -250 || rect.top > innerHeight + 250) continue;
        const t = clamp((innerHeight - rect.top) / (innerHeight + rect.height), 0, 1);
        const sign = figure.classList.contains('story-image--left') ? 1 : -1;
        figure.style.setProperty('--depth-yaw', `${(0.5 - t) * 28 * sign}deg`);
        figure.style.setProperty('--depth-pitch', `${(0.5 - t) * 8}deg`);
        figure.style.setProperty('--depth-rise', `${(0.5 - t) * 42}px`);
        figure.style.setProperty('--depth-z', `${-70 + Math.sin(t * Math.PI) * 70}px`);
      }
    });
  }

  // 02: A real magnified copy follows the pointer over the existing essay.
  function lens() {
    const glass = document.createElement('div');
    glass.className = 'motion-lens';
    glass.setAttribute('aria-hidden', 'true');
    glass.setAttribute('inert', '');
    const inner = document.createElement('div');
    inner.className = 'motion-lens__content';
    const copy = story.cloneNode(true);
    copy.removeAttribute('id');
    copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    copy.querySelectorAll('img').forEach(image => { image.loading = 'eager'; });
    inner.append(copy);
    glass.append(inner);
    document.body.append(glass);
    const size = 150;
    const scale = 1.6;
    let point = null;
    function render() {
      if (!point) { glass.classList.remove('is-visible'); return; }
      const rect = story.getBoundingClientRect();
      const inside = point.x >= rect.left && point.x <= rect.right && point.y >= rect.top && point.y <= rect.bottom;
      glass.classList.toggle('is-visible', inside);
      if (!inside) return;
      inner.style.width = `${rect.width}px`;
      glass.style.transform = `translate3d(${point.x - size / 2}px, ${point.y - size / 2}px, 0)`;
      inner.style.transform = `translate3d(${size / 2 - (point.x - rect.left) * scale}px, ${size / 2 - (point.y - rect.top) * scale}px, 0) scale(${scale})`;
    }
    document.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch' && !event.buttons) return;
      point = { x: event.clientX, y: event.clientY };
      render();
    }, { passive: true });
    story.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'touch') return;
      point = { x: event.clientX, y: event.clientY };
      render();
    }, { passive: true });
    document.addEventListener('pointerup', event => {
      if (event.pointerType === 'touch') { point = null; render(); }
    }, { passive: true });
    document.addEventListener('pointercancel', () => { point = null; render(); }, { passive: true });
    document.addEventListener('pointerleave', () => { point = null; render(); });
    function followTouch(event) {
      const touch = event.touches[0];
      if (!touch) return;
      point = { x: touch.clientX, y: touch.clientY };
      render();
    }
    story.addEventListener('touchstart', followTouch, { passive: true });
    story.addEventListener('touchmove', followTouch, { passive: true });
    story.addEventListener('touchend', () => { point = null; render(); }, { passive: true });
    story.addEventListener('touchcancel', () => { point = null; render(); }, { passive: true });
    updateOnScroll(render);
  }

  // 03: The moving scan reveals color inside the real photographs.
  function vision() {
    const images = [...story.querySelectorAll('.story-image a > img, .toy-comparison__image > img')];
    for (const image of images) {
      const windowEl = image.parentElement;
      windowEl.classList.add('vision-window');
      const copy = image.cloneNode();
      copy.classList.add('vision-color');
      copy.alt = '';
      copy.setAttribute('aria-hidden', 'true');
      copy.draggable = false;
      const imageStyle = getComputedStyle(image);
      copy.style.objectFit = imageStyle.objectFit;
      copy.style.objectPosition = imageStyle.objectPosition;
      windowEl.append(copy);
      function position(event) {
        const rect = windowEl.getBoundingClientRect();
        windowEl.style.setProperty('--scan-x', `${event.clientX - rect.left}px`);
        windowEl.style.setProperty('--scan-y', `${event.clientY - rect.top}px`);
        windowEl.classList.add('is-scanning');
      }
      windowEl.addEventListener('pointermove', position, { passive: true });
      windowEl.addEventListener('pointerdown', position, { passive: true });
      windowEl.addEventListener('pointerleave', () => windowEl.classList.remove('is-scanning'));
      windowEl.addEventListener('pointerup', event => { if (event.pointerType === 'touch') windowEl.classList.remove('is-scanning'); });
      windowEl.addEventListener('pointercancel', () => windowEl.classList.remove('is-scanning'));
    }
    const reticle = document.createElement('div');
    reticle.className = 'vision-reticle';
    reticle.setAttribute('aria-hidden', 'true');
    document.body.append(reticle);
    let lastPoint = null;
    function refreshReticle() {
      if (!lastPoint) return;
      const target = document.elementFromPoint(lastPoint.x, lastPoint.y);
      const imageWindow = target?.closest('.vision-window');
      reticle.classList.toggle('is-visible', Boolean(target && story.contains(target)));
      reticle.classList.toggle('is-over-image', Boolean(imageWindow));
      story.querySelectorAll('.vision-window.is-scanning').forEach(element => {
        if (element !== imageWindow) element.classList.remove('is-scanning');
      });
    }
    story.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch') return;
      lastPoint = { x: event.clientX, y: event.clientY };
      reticle.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
      refreshReticle();
    }, { passive: true });
    story.addEventListener('pointerleave', () => { lastPoint = null; reticle.classList.remove('is-visible'); });
    updateOnScroll(refreshReticle);
  }

  // 04: The pictures develop a little independent movement as the story darkens.
  function autonomy() {
    if (reducedMotion.matches) return;
    const visible = new Set();
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(changes => changes.forEach(change => {
        if (change.isIntersecting) visible.add(change.target);
        else visible.delete(change.target);
      }), { rootMargin: '150px 0px 150px 0px' });
      figures.forEach(figure => observer.observe(figure));
    } else figures.forEach(figure => visible.add(figure));
    let mouse = { x: -10000, y: -10000 };
    story.addEventListener('pointermove', event => { mouse = { x: event.clientX, y: event.clientY }; }, { passive: true });
    story.addEventListener('pointerleave', () => { mouse = { x: -10000, y: -10000 }; });
    function tick(time) {
      if (!reducedMotion.matches && !document.hidden) {
        for (const figure of visible) {
          const paragraph = figure.parentElement.querySelector('p[data-doc-paragraph]');
          const id = Number(paragraph?.dataset.docParagraph || 0);
          const strength = id >= 10 && id <= 16 ? 1 : id < 10 ? .35 : .55;
          const rect = figure.getBoundingClientRect();
          const dx = mouse.x - (rect.left + rect.width / 2);
          const dy = mouse.y - (rect.top + rect.height / 2);
          const near = Math.hypot(dx, dy) < 420;
          const followX = near ? clamp(dx / 100, -4, 4) : 0;
          const followY = near ? clamp(dy / 130, -3, 3) : 0;
          const seed = id * .37;
          figure.style.setProperty('--auto-x', `${Math.sin(time / 1800 + seed) * 9 * strength + followX}px`);
          figure.style.setProperty('--auto-y', `${Math.cos(time / 2100 + seed) * 7 * strength + followY}px`);
          figure.style.setProperty('--auto-rotate', `${Math.sin(time / 2200 + seed) * 2 * strength}deg`);
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // 05: A second, slower image layer makes the reading feel like memory.
  function memory() {
    const backdrop = document.createElement('div');
    backdrop.className = 'memory-backdrop';
    backdrop.setAttribute('aria-hidden', 'true');
    const viewport = document.createElement('div');
    viewport.className = 'memory-backdrop__viewport';
    const image = document.createElement('img');
    image.alt = '';
    viewport.append(image);
    backdrop.append(viewport);
    story.prepend(backdrop);
    const blocks = [...story.querySelectorAll('.story-block, .toy-comparison')].filter(block => block.querySelector('img'));
    let current = blocks[0];
    function setCurrent(block) {
      const source = block?.querySelector('img');
      if (!source) return;
      current = block;
      if (image.getAttribute('src') !== source.getAttribute('src')) image.src = source.getAttribute('src');
    }
    setCurrent(current);
    if ('IntersectionObserver' in window) {
      const visible = new Set();
      const observer = new IntersectionObserver(changes => {
        for (const change of changes) {
          if (change.isIntersecting) visible.add(change.target);
          else visible.delete(change.target);
        }
        if (!visible.size) return;
        const nearest = [...visible].sort((a, b) =>
          Math.abs(a.getBoundingClientRect().top - innerHeight * .3) - Math.abs(b.getBoundingClientRect().top - innerHeight * .3)
        )[0];
        setCurrent(nearest);
      }, { rootMargin: '-15% 0px -55% 0px', threshold: 0 });
      blocks.forEach(block => observer.observe(block));
    }
    updateOnScroll(() => {
      if (reducedMotion.matches || !current) return;
      const distance = clamp(current.getBoundingClientRect().top - innerHeight / 2, -innerHeight, innerHeight);
      image.style.setProperty('--memory-offset', `${distance * .08}px`);
    });
  }

  ({ depth, lens, vision, autonomy, memory })[mode]();
})();
