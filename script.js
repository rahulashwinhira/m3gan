(() => {
  const journey = document.querySelector('.journey');
  const stage = document.querySelector('.stage');
  const canvas = document.querySelector('#morph');
  const poster = document.querySelector('#poster');
  const context = canvas.getContext('2d');
  if (!context) return;

  // A visit starts on the printed figure instead of restoring an old scroll position.
  if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });

  const count = 101;
  const cache = new Map();
  const loading = new Set();
  const attempts = new Map();
  const failed = new Set();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let queue = [];
  let displayed = 1;
  let target = 1;
  let drawn = 0;
  let direction = 1;
  let lastStep = -Infinity;
  let scheduled = false;
  let finishedAt = null;
  let gateStartedAt = null;

  function draw(frame, time) {
    const image = cache.get(frame);
    if (!image) return false;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    canvas.dataset.frame = String(frame);
    poster.hidden = true;
    if (frame === count && drawn !== count) finishedAt = time;
    else if (frame !== count) finishedAt = null;
    drawn = frame;
    return true;
  }

  function trimCache() {
    while (cache.size > 12) {
      let farthest;
      for (const frame of cache.keys()) {
        if (frame === displayed || (reducedMotion.matches && frame === target)) continue;
        if (farthest === undefined || Math.abs(frame - displayed) > Math.abs(farthest - displayed)) farthest = frame;
      }
      if (farthest === undefined) break;
      cache.delete(farthest);
    }
  }

  function schedule() {
    if (!scheduled) {
      scheduled = true;
      window.requestAnimationFrame(animate);
    }
  }

  function pump() {
    while (loading.size < 5 && queue.length) {
      const frame = queue.shift();
      if (cache.has(frame) || loading.has(frame) || failed.has(frame)) continue;
      loading.add(frame);
      const image = new Image();
      image.onload = () => {
        loading.delete(frame);
        attempts.delete(frame);
        cache.set(frame, image);
        trimCache();
        schedule();
        pump();
      };
      image.onerror = () => {
        loading.delete(frame);
        const tries = (attempts.get(frame) || 0) + 1;
        attempts.set(frame, tries);
        if (tries < 3) queue.unshift(frame);
        else failed.add(frame);
        schedule();
        pump();
      };
      image.src = `assets/morph/frame_${String(frame).padStart(3, '0')}.webp?v=8`;
    }
  }

  function prepareFrames() {
    const wanted = reducedMotion.matches ? [target] : [displayed];
    if (!reducedMotion.matches) {
      for (let offset = 1; offset <= 11; offset++) wanted.push(displayed + direction * offset);
    }
    queue = wanted.filter(frame => frame >= 1 && frame <= count && !cache.has(frame) && !loading.has(frame) && !failed.has(frame));
    pump();
  }

  function animate(time) {
    scheduled = false;
    if (reducedMotion.matches) {
      if (cache.has(target)) {
        displayed = target;
        if (drawn !== displayed) draw(displayed, time);
      }
      prepareFrames();
      return;
    }

    if (drawn !== displayed && !draw(displayed, time)) {
      prepareFrames();
      return;
    }

    direction = Math.sign(target - displayed) || direction;
    if (target !== displayed && time - lastStep >= 1000 / 60) {
      let next = displayed + direction;
      while (failed.has(next) && next !== target) next += direction;
      if (failed.has(next)) target = displayed;
      else if (cache.has(next)) {
        displayed = next;
        draw(displayed, time);
        lastStep = time;
      }
    }
    prepareFrames();
    if (displayed !== target) schedule();
  }

  function renderProgress() {
    const rect = journey.getBoundingClientRect();
    // The final two stage heights hold the finished figure without changing the morph speed.
    const travel = Math.max(journey.offsetHeight - stage.offsetHeight * 3, 1);
    const endOfMorph = travel * .92;
    const now = window.performance.now();
    const finishedAndSeen = drawn === count && finishedAt !== null && now - finishedAt >= 600;
    let offset = -rect.top;

    // If a fast scroll reaches the story before the frames catch up, keep the
    // stage in view until the transformation has played and the result is seen.
    // A timeout and failed final frame keep a broken connection from trapping scroll.
    if (offset > endOfMorph && !finishedAndSeen && !failed.has(count)) {
      if (gateStartedAt === null) gateStartedAt = now;
      if (now - gateStartedAt < 12000) {
        window.scrollTo({ top: window.scrollY + rect.top + endOfMorph, behavior: 'instant' });
        offset = endOfMorph;
      }
    } else if (offset < endOfMorph - stage.offsetHeight / 2) {
      gateStartedAt = null;
    }

    const progress = Math.min(1, Math.max(0, offset / travel));
    const phase = Math.min(1, Math.max(0, (progress - .08) / .84));
    target = reducedMotion.matches ? (phase < .5 ? 1 : count) : 1 + Math.round(phase * (count - 1));
    direction = Math.sign(target - displayed) || direction;
    prepareFrames();
    schedule();
  }

  window.addEventListener('scroll', renderProgress, { passive: true });
  window.addEventListener('resize', renderProgress);
  reducedMotion.addEventListener('change', renderProgress);
  renderProgress();
})();
