(() => {
  const video = document.querySelector('#morph');
  const still = document.querySelector('#still');
  const figure = document.querySelector('#figure-action');
  const playButton = document.querySelector('#play-button');
  const playLabel = document.querySelector('#play-label');
  const playIcon = document.querySelector('.play-button__icon');
  const figureCue = document.querySelector('.figure__cue');
  const status = document.querySelector('#play-status');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const firstFrame = 'assets/morph/frame_001.webp?v=11';
  const lastFrame = 'assets/morph/frame_101.webp?v=11';
  let state = 'idle';
  let stillIsFinal = false;
  let videoFailed = false;

  const controls = {
    idle: ['Play transformation', 'Play the M3GAN transformation', '▶'],
    loading: ['Pause', 'Pause the M3GAN transformation', 'Ⅱ'],
    playing: ['Pause', 'Pause the M3GAN transformation', 'Ⅱ'],
    paused: ['Continue transformation', 'Continue the M3GAN transformation', '▶'],
    ended: ['Replay transformation', 'Replay the M3GAN transformation', '↺'],
    stillInitial: ['Show M3GAN', 'Show the lifelike M3GAN image', '▶'],
    stillFinal: ['Show the trophy', 'Show the printed M3GAN trophy', '↺']
  };

  function setState(next, announcement = '') {
    state = next;
    const [label, figureLabel, icon] = controls[next];
    playLabel.textContent = label;
    figure.setAttribute('aria-label', figureLabel);
    playIcon.textContent = icon;
    figureCue.textContent = icon;
    figure.classList.toggle('is-playing', next === 'playing' || next === 'loading');
    status.textContent = announcement;
  }

  function showStill(final) {
    video.pause();
    stillIsFinal = final;
    still.src = final ? lastFrame : firstFrame;
    video.hidden = true;
    still.hidden = false;
    setState(final ? 'stillFinal' : 'stillInitial');
  }

  function activate() {
    if (reducedMotion.matches || videoFailed) {
      const currentlyFinal = state === 'ended' || (state === 'stillFinal' && stillIsFinal);
      showStill(!currentlyFinal);
      return;
    }

    if (state === 'playing' || state === 'loading') {
      video.pause();
      setState('paused');
      return;
    }

    if (video.ended || state === 'ended' || (state === 'stillFinal' && stillIsFinal)) {
      video.currentTime = 0;
    }
    still.hidden = true;
    video.hidden = false;
    setState('loading');
    const request = video.play();
    if (request && typeof request.catch === 'function') {
      request.catch(() => {
        if (state === 'loading') {
          setState('paused', 'The animation could not start. Try playing it again.');
        }
      });
    }
  }

  figure.addEventListener('click', activate);
  playButton.addEventListener('click', activate);
  video.addEventListener('playing', () => setState('playing'));
  video.addEventListener('ended', () => setState('ended', 'Transformation complete.'));
  video.addEventListener('pause', () => {
    if (!video.ended && (state === 'playing' || state === 'loading')) setState('paused');
  });
  video.addEventListener('error', () => {
    videoFailed = true;
    showStill(false);
    status.textContent = 'The animation could not load. You can still view the final image.';
  });
  function onMotionChange() {
    if (reducedMotion.matches) {
      showStill(state === 'ended' || stillIsFinal);
    } else if (!videoFailed && video.hidden) {
      setState(stillIsFinal ? 'ended' : 'idle');
    } else if (!videoFailed && video.paused && !video.ended) {
      setState(video.currentTime > 0 ? 'paused' : 'idle');
    }
  }
  if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', onMotionChange);
  else reducedMotion.addListener(onMotionChange);

  setState(reducedMotion.matches ? 'stillInitial' : 'idle');
})();
