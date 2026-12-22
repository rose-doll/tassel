const KEYBOARD_PIXELS = 140;

export function attachKeyboardRoom(root) {
  const view = window.visualViewport;
  if (!view) return () => {};
  function measure() {
    const covered = Math.max(0, window.innerHeight - view.height);
    const typing = covered > KEYBOARD_PIXELS && view.scale < 1.05;
    root.style.setProperty('--keyboard', typing ? `${Math.round(covered)}px` : '0px');
    root.classList.toggle('typing', typing);
    if (typing) window.scrollTo(0, 0);
  }
  view.addEventListener('resize', measure);
  view.addEventListener('scroll', measure);
  return () => {
    view.removeEventListener('resize', measure);
    view.removeEventListener('scroll', measure);
  };
}
