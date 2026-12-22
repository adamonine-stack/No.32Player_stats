// The fixed layout viewport and the visual viewport can temporarily disagree
// after the iOS keyboard closes, especially when the modal has fixed the body.
export function correctedBottomOffset(currentOffset, navBottom, viewport) {
  if (!viewport || Math.abs(viewport.scale - 1) > .01) return 0;
  const visibleBottom = viewport.offsetTop + viewport.height;
  if (!Number.isFinite(visibleBottom) || !Number.isFinite(navBottom) || !Number.isFinite(currentOffset)) return 0;
  const difference = navBottom - visibleBottom;
  return Math.abs(difference) < 1 ? currentOffset : Math.round(currentOffset + difference);
}

export function installMobileBottomNav(win, doc) {
  const nav = doc.getElementById('mobileNav');
  if (!nav) return;
  const viewport = win.visualViewport;
  const mobile = win.matchMedia('(max-width: 800px)');
  const root = doc.documentElement;
  let offset = 0, frame = 0, lateChecks = [], quietTimer = 0;
  let touching = false, moving = false, recovering = false, finalCheckDue = false;
  let wasModalOpen = doc.body.classList.contains('modal-open');

  function setOffset(value) {
    if (offset === value) return;
    offset = value;
    if (value === 0) root.style.removeProperty('--r32-mobile-bottom-offset');
    else root.style.setProperty('--r32-mobile-bottom-offset', value + 'px');
  }

  function update() {
    frame = 0;
    if (!mobile.matches || doc.body.classList.contains('modal-open') ||
        !viewport || Math.abs(viewport.scale - 1) > .01 || !nav.getClientRects().length) {
      setOffset(0);
      if (finalCheckDue) { recovering = false; finalCheckDue = false; }
      return;
    }
    // Never compensate for the visual viewport while Safari is scrolling,
    // rubber-banding, or animating its browser chrome.
    if (touching || moving) return;
    setOffset(correctedBottomOffset(offset, nav.getBoundingClientRect().bottom, viewport));
    if (finalCheckDue) { recovering = false; finalCheckDue = false; }
  }

  function schedule() {
    if (!frame) frame = win.requestAnimationFrame(update);
  }

  function waitForViewport() {
    moving = true;
    win.clearTimeout(quietTimer);
    quietTimer = win.setTimeout(() => {
      moving = false;
      if (!touching && (recovering || offset !== 0)) schedule();
    }, 180);
  }

  function settle() {
    // Only modal/focus/orientation recovery may start a correction. Ordinary
    // scroll and toolbar changes leave the native fixed position alone.
    recovering = true;
    finalCheckDue = false;
    lateChecks.forEach(id => win.clearTimeout(id));
    lateChecks = [120, 400, 800].map(delay => win.setTimeout(() => {
      if (delay === 800) finalCheckDue = true;
      if (!touching && !moving) schedule();
    }, delay));
    if (!touching && !moving) schedule();
  }

  // Scroll events extend the quiet period, but never initiate a correction.
  function viewportMoved() {
    // Record motion even before a modal closes so a late recovery cannot
    // race against an ongoing scroll. CSS remains the source of truth.
    waitForViewport();
  }

  new win.MutationObserver(() => {
    const modalOpen = doc.body.classList.contains('modal-open');
    if (modalOpen === wasModalOpen) return;
    wasModalOpen = modalOpen;
    setOffset(0);
    settle();
  }).observe(doc.body, { attributes: true, attributeFilter: ['class'] });

  doc.addEventListener('touchstart', () => { touching = true; }, { passive: true, capture: true });
  function touchEnded(event) {
    touching = Boolean(event.touches?.length);
    if (!touching) waitForViewport();
  }
  doc.addEventListener('touchend', touchEnded, { passive: true, capture: true });
  doc.addEventListener('touchcancel', touchEnded, { passive: true, capture: true });
  viewport?.addEventListener('resize', viewportMoved);
  viewport?.addEventListener('scroll', viewportMoved);
  win.addEventListener('scroll', viewportMoved, { passive: true });
  mobile.addEventListener('change', settle);
  win.addEventListener('resize', viewportMoved);
  win.addEventListener('orientationchange', settle);
  win.addEventListener('pageshow', settle);
  doc.addEventListener('focusout', settle);
  nav.addEventListener('click', settle);
  settle();
}

if (typeof window !== 'undefined') installMobileBottomNav(window, document);
