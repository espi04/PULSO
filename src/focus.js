/** Native fullscreen when available, distraction-free viewport mode everywhere. */
export function createFocusMode(root, { onExit = () => {}, onChange = () => {}, returnTo = null } = {}) {
  let active = false, nativeEntered = false;
  const outside = [document.querySelector('.topbar'), document.querySelector('.library')].filter(Boolean);
  function exit() {
    if (!active) return;
    active = false;
    root.classList.remove('is-focused');
    root.setAttribute('aria-labelledby','exercise-title');
    document.body.classList.remove('focus-open');
    outside.forEach(node => { node.inert = false; });
    onExit();
    if (document.fullscreenElement === root) document.exitFullscreen?.().catch(() => {});
    nativeEntered = false;
    onChange(false);
    returnTo?.focus({ preventScroll: true });
  }
  function enter() {
    if (active) return;
    active = true;
    root.classList.add('is-focused');
    root.setAttribute('aria-labelledby','focus-title');
    document.body.classList.add('focus-open');
    outside.forEach(node => { node.inert = true; });
    onChange(true);
    root.querySelector('#focus-play')?.focus({ preventScroll: true });
    // Must run in the play-click handler, before awaiting audio startup.
    if (root.requestFullscreen && document.fullscreenEnabled) {
      try {
        Promise.resolve(root.requestFullscreen()).then(() => {
          if (!active && document.fullscreenElement === root) document.exitFullscreen?.().catch(() => {});
        }).catch(() => { /* Keep viewport mode if Safari or policy denies fullscreen. */ });
      } catch { /* The same fallback covers synchronous denials. */ }
    }
  }
  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement === root) nativeEntered = true;
    else if (active && nativeEntered) exit();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && active) { event.preventDefault(); exit(); }
  });
  return { enter, exit, get active() { return active; } };
}
