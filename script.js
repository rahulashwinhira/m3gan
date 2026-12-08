(() => {
  const journey = document.querySelector(".journey");
  const stage = document.querySelector(".stage");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let scheduled = false;

  function renderProgress() {
    const rect = journey.getBoundingClientRect();
    const travel = Math.max(journey.offsetHeight - stage.offsetHeight, 1);
    const progress = Math.min(1, Math.max(0, -rect.top / travel));
    const phase = Math.min(1, Math.max(0, (progress - 0.08) / 0.78));
    const eased = phase * phase * (3 - 2 * phase);
    stage.style.setProperty("--life", reducedMotion.matches ? (phase >= 0.5 ? 1 : 0) : eased);
    scheduled = false;
  }

  function scheduleRender() {
    if (!scheduled) {
      scheduled = true;
      window.requestAnimationFrame(renderProgress);
    }
  }

  window.addEventListener("scroll", scheduleRender, { passive: true });
  window.addEventListener("resize", scheduleRender);
  reducedMotion.addEventListener("change", scheduleRender);
  renderProgress();
})();
