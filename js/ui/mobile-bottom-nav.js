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
  let offset = 0, frame = 0, lateChecks = [];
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
      return;
    }
    setOffset(correctedBottomOffset(offset, nav.getBoundingClientRect().bottom, viewport));
  }

  function schedule() {
    if (!frame) frame = win.requestAnimationFrame(update);
  }

  function settle() {
    // Keyboard/orientation animations on WebKit may finish well after focusout.
    lateChecks.forEach(id => win.clearTimeout(id));
    lateChecks = [120, 400, 800].map(delay => win.setTimeout(schedule, delay));
    schedule();
  }

  new win.MutationObserver(() => {
    const modalOpen = doc.body.classList.contains('modal-open');
    if (modalOpen === wasModalOpen) return;
    wasModalOpen = modalOpen;
    setOffset(0);
    settle();
  }).observe(doc.body, { attributes: true, attributeFilter: ['class'] });

  viewport?.addEventListener('resize', schedule);
  viewport?.addEventListener('scroll', schedule);
  mobile.addEventListener('change', settle);
  win.addEventListener('resize', schedule);
  win.addEventListener('orientationchange', settle);
  win.addEventListener('pageshow', settle);
  doc.addEventListener('focusout', settle);
  nav.addEventListener('click', settle);
  schedule();
}

if (typeof window !== 'undefined') installMobileBottomNav(window, document);
