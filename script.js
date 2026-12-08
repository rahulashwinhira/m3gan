(() => {
  const journey = document.querySelector('.journey');
  const stage = document.querySelector('.stage');
  const canvas = document.querySelector('#morph');
  const poster = document.querySelector('#poster');
  const context = canvas.getContext('2d');
  if (!context) return;

  const count = 101;
  const cache = new Map();
  const loading = new Set();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let queue = [];
  let desired = 1;
  let scheduled = false;

  function draw(frame) {
    const image = cache.get(frame);
    if (!image) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    canvas.dataset.frame = String(frame);
    poster.hidden = true;
  }

  function trimCache() {
    while (cache.size > 10) {
      let farthest;
      for (const frame of cache.keys()) {
        if (farthest === undefined || Math.abs(frame - desired) > Math.abs(farthest - desired)) farthest = frame;
      }
      cache.delete(farthest);
    }
  }

  function pump() {
    while (loading.size < 5 && queue.length) {
      const frame = queue.shift();
      if (cache.has(frame) || loading.has(frame)) continue;
      loading.add(frame);
      const image = new Image();
      image.onload = () => {
        loading.delete(frame);
        cache.set(frame, image);
        trimCache();
        if (frame === desired) draw(frame);
        pump();
      };
      image.onerror = () => { loading.delete(frame); pump(); };
      image.src = `assets/morph/frame_${String(frame).padStart(3, '0')}.webp?v=2`;
    }
  }

  function requestFrame(frame) {
    desired = frame;
    draw(frame);
    const nearby = [0, 1, -1, 2, -2, 4, -4, 7, -7];
    queue = nearby.map(offset => frame + offset)
      .filter(index => index >= 1 && index <= count && !cache.has(index) && !loading.has(index));
    pump();
  }

  function renderProgress() {
    const rect = journey.getBoundingClientRect();
    const travel = Math.max(journey.offsetHeight - stage.offsetHeight, 1);
    const progress = Math.min(1, Math.max(0, -rect.top / travel));
    const phase = Math.min(1, Math.max(0, (progress - .02) / .95));
    const frame = reducedMotion.matches ? (phase < .5 ? 1 : count) : 1 + Math.round(phase * (count - 1));
    requestFrame(frame);
    scheduled = false;
  }

  function scheduleRender() {
    if (!scheduled) {
      scheduled = true;
      window.requestAnimationFrame(renderProgress);
    }
  }

  window.addEventListener('scroll', scheduleRender, { passive: true });
  window.addEventListener('resize', scheduleRender);
  reducedMotion.addEventListener('change', scheduleRender);
  renderProgress();
})();
