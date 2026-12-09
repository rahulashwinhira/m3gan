(() => {
  const stage = document.querySelector('#stage');
  const figure = document.querySelector('#figure');
  const video = document.querySelector('#morph');
  const still = document.querySelector('#still');
  const status = document.querySelector('#play-status');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finalFrame = 'assets/morph/frame_101.webp?v=11';
  const fallbackAnimation = 'assets/m3gan-autoplay.webp?v=12';
  const fallbackDuration = 2424;
  let mode = 'starting';
  let fallbackTimer = 0;

  function complete() {
    if (mode === 'finished') return;
    mode = 'finished';
    window.clearTimeout(fallbackTimer);
    stage.classList.remove('is-transforming');
    figure.setAttribute('aria-label', 'Lifelike M3GAN on the trophy base.');
    status.textContent = 'Transformation complete.';
  }

  function showFinalStill() {
    mode = 'still';
    window.clearTimeout(fallbackTimer);
    video.pause();
    video.hidden = true;
    still.onload = null;
    still.onerror = null;
    still.src = finalFrame;
    still.hidden = false;
    complete();
  }

  function startVideoMotion() {
    if (mode !== 'starting' || reducedMotion.matches) return;
    mode = 'video';
    stage.classList.add('is-transforming');
  }

  function startFallback() {
    if (reducedMotion.matches) return showFinalStill();
    if (mode === 'fallback' || mode === 'still' || mode === 'finished') return;
    mode = 'fallback';
    video.pause();
    stage.classList.remove('is-transforming');
    still.onload = () => {
      if (mode !== 'fallback') return;
      video.hidden = true;
      still.hidden = false;
      stage.classList.add('is-transforming');
      fallbackTimer = window.setTimeout(complete, fallbackDuration);
    };
    still.onerror = showFinalStill;
    still.src = fallbackAnimation;
  }

  video.addEventListener('playing', startVideoMotion);
  video.addEventListener('ended', () => {
    if (mode === 'video') complete();
  });
  video.addEventListener('error', startFallback);
  function onMotionChange() {
    if (reducedMotion.matches) showFinalStill();
  }
  if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', onMotionChange);
  else reducedMotion.addListener(onMotionChange);

  if (reducedMotion.matches) {
    showFinalStill();
  } else {
    video.muted = true;
    try {
      const request = video.play();
      if (request && typeof request.then === 'function') request.then(startVideoMotion).catch(startFallback);
    } catch (_) {
      startFallback();
    }
  }
})();
