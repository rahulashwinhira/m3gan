(() => {
  const stage = document.querySelector('#stage');
  const figure = document.querySelector('#figure');
  const video = document.querySelector('#morph');
  const still = document.querySelector('#still');
  const progress = document.querySelector('#progress');
  const status = document.querySelector('#play-status');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finalFrame = 'assets/morph/frame_101.webp?v=11';
  const fallbackAnimation = 'assets/m3gan-autoplay.webp?v=12';
  const fallbackDuration = 2424;
  let mode = 'starting';
  let animationFrame = 0;
  let fallbackTimer = 0;

  function setProgress(value) {
    const bounded = Math.min(1, Math.max(0, value));
    progress.style.transform = `scaleX(${bounded})`;
  }

  function complete() {
    if (mode === 'finished') return;
    mode = 'finished';
    window.cancelAnimationFrame(animationFrame);
    window.clearTimeout(fallbackTimer);
    stage.classList.remove('is-transforming');
    setProgress(1);
    figure.setAttribute('aria-label', 'Lifelike M3GAN on the trophy base.');
    status.textContent = 'Transformation complete.';
  }

  function showFinalStill() {
    mode = 'still';
    window.cancelAnimationFrame(animationFrame);
    window.clearTimeout(fallbackTimer);
    video.pause();
    video.hidden = true;
    still.onload = null;
    still.onerror = null;
    still.src = finalFrame;
    still.hidden = false;
    complete();
  }

  function trackVideo() {
    if (mode !== 'video') return;
    if (Number.isFinite(video.duration) && video.duration > 0) {
      setProgress(video.currentTime / video.duration);
    }
    if (!video.paused && !video.ended) animationFrame = window.requestAnimationFrame(trackVideo);
  }

  function startVideoMotion() {
    if (mode !== 'starting' || reducedMotion.matches) return;
    mode = 'video';
    stage.classList.add('is-transforming');
    trackVideo();
  }

  function startFallback() {
    if (reducedMotion.matches) return showFinalStill();
    if (mode === 'fallback' || mode === 'still' || mode === 'finished') return;
    mode = 'fallback';
    video.pause();
    window.cancelAnimationFrame(animationFrame);
    stage.classList.remove('is-transforming');
    still.onload = () => {
      if (mode !== 'fallback') return;
      video.hidden = true;
      still.hidden = false;
      stage.classList.add('is-transforming');
      const started = window.performance.now();
      function trackFallback() {
        if (mode !== 'fallback') return;
        setProgress((window.performance.now() - started) / fallbackDuration);
        animationFrame = window.requestAnimationFrame(trackFallback);
      }
      trackFallback();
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
