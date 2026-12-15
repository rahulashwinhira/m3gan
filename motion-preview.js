(() => {
  const mode = new URLSearchParams(location.search).get('motion') || 'vision';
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

  // The scan reveals the same page in color, including the title and essay.
  function vision() {
    const phoneView = matchMedia('(max-width: 760px), (hover: none) and (pointer: coarse)');
    if (phoneView.matches) {
      const startOnDesktop = () => {
        if (phoneView.matches) return;
        if (phoneView.removeEventListener) phoneView.removeEventListener('change', startOnDesktop);
        else phoneView.removeListener(startOnDesktop);
        vision();
      };
      if (phoneView.addEventListener) phoneView.addEventListener('change', startOnDesktop);
      else phoneView.addListener(startOnDesktop);
      return;
    }
    const main = document.querySelector('main');
    const stage = document.querySelector('#stage');
    const still = document.querySelector('#still');
    if (!main || !stage || !still) return;
    const imageLinks = [...story.querySelectorAll('.story-image a > img, .toy-comparison__image > img')]
      .map(image => image.parentElement);
    imageLinks.forEach(link => link.classList.add('vision-window'));

    const reveal = document.createElement('div');
    reveal.className = 'vision-reveal';
    reveal.setAttribute('aria-hidden', 'true');
    reveal.setAttribute('inert', '');
    const page = document.createElement('div');
    page.className = 'vision-reveal__page';
    const copy = main.cloneNode(true);
    const copyStage = copy.querySelector('#stage');
    const copyFigure = copy.querySelector('#figure');
    const colorHero = document.createElement('img');
    colorHero.className = 'figure__image vision-hero-color';
    colorHero.src = 'assets/m3gan-color-reveal.png';
    colorHero.width = 1080;
    colorHero.height = 1440;
    colorHero.alt = '';
    copyFigure.replaceChildren(colorHero);
    copyStage.classList.remove('is-transforming');
    copy.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
    copy.querySelectorAll('img').forEach(image => { image.loading = 'eager'; });
    const footer = document.querySelector('.site-footer');
    page.append(copy);
    if (footer) page.append(footer.cloneNode(true));
    reveal.append(page);
    document.body.append(reveal);

    // Keep the duplicate image hover and the glow aligned with the real page.
    const copies = [...copy.querySelectorAll('.vision-window')];
    const mirror = new Map();
    imageLinks.forEach((link, index) => {
      const copyLink = copies[index];
      if (!copyLink) return;
      mirror.set(link, copyLink);
      const hover = on => {
        link.classList.toggle('is-hovered', on);
        copyLink.classList.toggle('is-hovered', on);
      };
      link.addEventListener('pointerenter', event => { if (event.pointerType !== 'touch') hover(true); });
      link.addEventListener('pointerleave', () => hover(false));
      link.addEventListener('focus', () => hover(true));
      link.addEventListener('blur', () => hover(false));
    });
    const classObserver = new MutationObserver(changes => changes.forEach(({ target }) => {
      mirror.get(target)?.classList.toggle('is-glowing', target.classList.contains('is-glowing'));
    }));
    imageLinks.forEach(link => classObserver.observe(link, { attributes: true, attributeFilter: ['class'] }));

    // Only show the color image when the existing spin and its final still finish.
    function syncHero() {
      const finished = stage.classList.contains('is-complete');
      copyStage.classList.toggle('is-complete', finished);
      const ready = finished && !still.hidden && still.complete && still.naturalWidth > 0 &&
        still.currentSrc.includes('frame_101.webp') && colorHero.complete && colorHero.naturalWidth > 0;
      copyFigure.classList.toggle('is-color-ready', ready);
      copyStage.classList.toggle('is-color-ready', ready);
    }
    const heroObserver = new MutationObserver(syncHero);
    heroObserver.observe(stage, { attributes: true, attributeFilter: ['class'] });
    heroObserver.observe(still, { attributes: true, attributeFilter: ['hidden', 'src'] });
    still.addEventListener('load', syncHero);
    colorHero.addEventListener('load', syncHero);
    syncHero();

    const colors = [
      { name: 'Rainbow', value: '#ef3045', swatch: 'conic-gradient(#ff4f69, #ffc34d, #56d9a2, #5da8ff, #bd82ff, #ff4f69)' },
      { name: 'Ruby', value: '#ef3045' },
      { name: 'Coral', value: '#ff8a6b' },
      { name: 'Gold', value: '#e8bd5a' },
      { name: 'Teal', value: '#5ad1be' },
      { name: 'Blue', value: '#75aaff' },
      { name: 'Violet', value: '#c496ff' }
    ];
    const palette = document.createElement('div');
    palette.className = 'vision-palette';
    palette.setAttribute('role', 'group');
    palette.setAttribute('aria-label', 'Choose reveal color');
    const label = document.createElement('span');
    label.className = 'vision-palette__label';
    label.textContent = 'Color';
    const selected = document.createElement('span');
    selected.className = 'vision-palette__selected';
    label.append(selected);
    palette.append(label);
    const swatches = colors.map(color => {
      const swatch = document.createElement('button');
      swatch.type = 'button';
      swatch.className = 'vision-palette__swatch';
      swatch.style.setProperty('--swatch-color', color.swatch || color.value);
      swatch.setAttribute('aria-label', `${color.name} reveal color`);
      swatch.title = color.name;
      swatch.addEventListener('click', () => chooseColor(color.name));
      palette.append(swatch);
      return swatch;
    });
    document.body.append(palette);
    function chooseColor(name) {
      const color = colors.find(item => item.name === name) || colors[0];
      document.documentElement.style.setProperty('--vision-accent', color.value);
      document.body.dataset.visionColor = color.name === 'Rainbow' ? 'rainbow' : 'solid';
      selected.textContent = color.name;
      swatches.forEach((swatch, index) => swatch.setAttribute('aria-pressed', String(colors[index] === color)));
      try { localStorage.setItem('m3gan-reveal-color-v2', color.name); } catch (_) {}
    }
    let savedColor;
    try { savedColor = localStorage.getItem('m3gan-reveal-color-v2'); } catch (_) {}
    chooseColor(savedColor || 'Rainbow');

    const reticle = document.createElement('div');
    reticle.className = 'vision-reticle';
    reticle.setAttribute('aria-hidden', 'true');
    document.body.append(reticle);
    const lensRadius = 68;
    let point = null;
    function render() {
      if (phoneView.matches) {
        point = null;
        reveal.classList.remove('is-visible');
        reticle.classList.remove('is-visible');
        return;
      }
      page.style.width = `${document.documentElement.clientWidth}px`;
      const visible = Boolean(point);
      reveal.classList.toggle('is-visible', visible);
      reticle.classList.toggle('is-visible', visible);
      if (!point) return;
      // Pictures reveal their color at their original size; text is magnified.
      const underPointer = document.elementFromPoint(point.x, point.y);
      const magnification = underPointer?.closest('.vision-window, #figure') ? 1 : 1.35;
      const x = point.x * (1 - magnification);
      const y = point.y - (point.y + scrollY) * magnification;
      page.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${magnification})`;
      reveal.style.clipPath = `circle(${lensRadius}px at ${point.x}px ${point.y}px)`;
      reticle.style.transform = `translate3d(${point.x}px, ${point.y}px, 0)`;
    }
    document.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch' && !event.buttons) return;
      point = { x: event.clientX, y: event.clientY };
      render();
    }, { passive: true });
    document.addEventListener('pointerleave', () => { point = null; render(); });
    document.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'touch') return;
      point = { x: event.clientX, y: event.clientY };
      render();
    }, { passive: true });
    document.addEventListener('pointerup', event => {
      if (event.pointerType === 'touch') { point = null; render(); }
    }, { passive: true });
    function followTouch(event) {
      const touch = event.touches[0];
      if (!touch) return;
      point = { x: touch.clientX, y: touch.clientY };
      render();
    }
    document.addEventListener('touchstart', followTouch, { passive: true });
    document.addEventListener('touchmove', followTouch, { passive: true });
    document.addEventListener('touchend', () => { point = null; render(); }, { passive: true });
    document.addEventListener('touchcancel', () => { point = null; render(); }, { passive: true });
    updateOnScroll(render);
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
