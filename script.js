(() => {
  const stage = document.querySelector('#stage');
  const figure = document.querySelector('#figure');
  const video = document.querySelector('#morph');
  const still = document.querySelector('#still');
  const animation = document.querySelector('#animation');
  const status = document.querySelector('#play-status');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finalFrame = 'assets/morph/frame_101.webp?v=17';
  const animationSource = 'assets/m3gan-autoplay.webp?v=17';
  const animationDuration = 2424;
  let mode = 'loading-animation';
  let animationTimer = 0;

  function complete() {
    if (mode === 'finished') return;
    const replaceWithStill = mode === 'animation' || mode === 'video';
    mode = 'finished';
    window.clearTimeout(animationTimer);
    stage.classList.remove('is-transforming');
    stage.classList.add('is-complete');
    figure.setAttribute('aria-label', 'Lifelike M3GAN on the trophy base.');
    status.textContent = 'Transformation complete.';
    if (replaceWithStill) {
      still.onload = () => {
        if (mode !== 'finished') return;
        still.hidden = false;
        animation.hidden = true;
        animation.onload = null;
        animation.onerror = null;
        animation.removeAttribute('src');
        video.hidden = true;
        still.onload = null;
      };
      still.src = finalFrame;
    }
  }

  function showFinalStill() {
    mode = 'still';
    window.clearTimeout(animationTimer);
    video.pause();
    video.hidden = true;
    animation.hidden = true;
    animation.onload = null;
    animation.onerror = null;
    animation.removeAttribute('src');
    still.onload = null;
    still.src = finalFrame;
    still.hidden = false;
    complete();
  }

  function startVideoMotion() {
    if (mode !== 'starting-video' || reducedMotion.matches) return;
    mode = 'video';
    still.hidden = true;
    video.hidden = false;
    stage.classList.add('is-transforming');
  }

  function startVideoFallback() {
    if (mode !== 'loading-animation') return;
    if (reducedMotion.matches) return showFinalStill();
    mode = 'starting-video';
    animation.hidden = true;
    video.muted = true;
    try {
      const request = video.play();
      if (request && typeof request.then === 'function') {
        request.then(startVideoMotion).catch(() => {
          if (mode === 'starting-video' || mode === 'video') showFinalStill();
        });
      }
    } catch (_) {
      showFinalStill();
    }
  }

  animation.onload = () => {
    if (mode !== 'loading-animation') return;
    if (reducedMotion.matches) return showFinalStill();
    mode = 'animation';
    still.hidden = true;
    animation.hidden = false;
    stage.classList.add('is-transforming');
    animationTimer = window.setTimeout(complete, animationDuration);
  };
  animation.onerror = startVideoFallback;
  video.addEventListener('playing', startVideoMotion);
  video.addEventListener('ended', () => {
    if (mode === 'video') complete();
  });
  video.addEventListener('error', () => {
    if (mode === 'starting-video' || mode === 'video') showFinalStill();
  });
  function onMotionChange() {
    if (reducedMotion.matches) showFinalStill();
  }
  if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', onMotionChange);
  else reducedMotion.addListener(onMotionChange);

  if (reducedMotion.matches) showFinalStill();
  else animation.src = animationSource;
})();
