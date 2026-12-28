// Jump without a long smooth-scroll animation, including on mobile WebKit.
function scrollImmediately(scroller, top) {
  try {
    scroller.scrollTo({ top, left: 0, behavior: 'instant' });
  } catch {
    // Older browsers may not support the options overload.
    try { scroller.scrollTo(0, top); } catch { /* scrollTop is the fallback. */ }
  }
  if (Math.abs(scroller.scrollTop - top) > 1) scroller.scrollTop = top;
}

export function jumpOpponentTeamsPage(win, doc, direction) {
  const screen = doc.querySelector('#view .opponent-teams-screen');
  if (!screen) return;
  const root = doc.scrollingElement || doc.documentElement || doc.body;
  // A mobile WebView can have a scrollable body or an ancestor around the list.
  // Reset those too, but leave independent controls and modal scrollers alone.
  for (let el = screen; el && el !== root && el !== doc.documentElement; el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight &&
        /^(auto|scroll|overlay)$/.test(win.getComputedStyle(el).overflowY)) {
      scrollImmediately(el, direction === 'bottom' ? el.scrollHeight - el.clientHeight : 0);
    }
  }
  const top = direction === 'bottom'
    ? Math.max(0, root.scrollHeight - root.clientHeight) : 0;
  try {
    win.scrollTo({ top, left: 0, behavior: 'instant' });
  } catch {
    win.scrollTo(0, top);
  }
  // Some WebKit views scroll a document element directly instead of the window.
  if (Math.abs(root.scrollTop - top) > 1) scrollImmediately(root, top);
}

// Mount outside the dynamically rendered list and its overflow/clipping layers.
// Sync refreshes must not replace a button between touchstart and click.
export function syncOpponentPageScrollControls(win, doc, visible) {
  let controls = doc.getElementById('opponentPageScrollControls');
  if (!controls && visible) {
    controls = doc.createElement('div');
    controls.id = 'opponentPageScrollControls';
    controls.className = 'opponent-page-scroll-controls';
    controls.setAttribute('aria-label', '対戦チームページ移動');
    controls.innerHTML = '<button type="button" class="btn ghost" data-opponent-jump="top">最上部</button><button type="button" class="btn ghost" data-opponent-jump="bottom">最下部</button>';
    controls.addEventListener('click', event => {
      const direction = event.target.closest('[data-opponent-jump]')?.dataset.opponentJump;
      if (direction) jumpOpponentTeamsPage(win, doc, direction);
    });
    doc.body.appendChild(controls);
  }
  if (controls) controls.hidden = !visible;
}
