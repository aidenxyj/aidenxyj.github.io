// Install the last frame before either scene can paint. Ordinary visits
// keep native links and don't load the animation module.
(() => {
  const room = document.currentScript.hasAttribute('data-room');
  const params = new URLSearchParams(location.search);
  const lake = params.get('lake');
  const selector = room ? '.back' : '.home a[href^="sparkles/"]';
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let packet = null;
  try {
    const saved = sessionStorage.getItem('read-frame');
    if (saved) {
      sessionStorage.removeItem('read-frame');
      const frame = JSON.parse(saved);
      if (frame.reverse === !room && Math.abs(Date.now() - frame.created) < 10000) packet = frame;
    }
  } catch { /* Navigation works without storage. */ }
  const ready = new Promise(resolve => {
    document.addEventListener('DOMContentLoaded', () => {
      const query = new URLSearchParams();
      if (room && packet) query.set('read', 'leap');
      if (lake === 'pixel' || lake === 'real') query.set('lake', lake);
      if (query.size) document.querySelector(selector).href = (room ? '../?' : 'sparkles/?') + query;
      resolve();
    }, { once: true });
  });
  if (room ? !packet : params.get('read') !== 'leap') return;

  const effect = import('./read-transition.js').catch(() => null);
  let arriving = false, run;
  window.addEventListener('pagehide', () => {
    run?.abort();
    run = null;
    arriving = false;
  });
  if (packet && !motion.matches) {
    arriving = true;
    const still = new Image();
    still.alt = '';
    still.draggable = false;
    still.decoding = 'sync';
    still.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:10;image-rendering:pixelated;touch-action:none';
    still.addEventListener('click', event => event.stopPropagation());
    still.src = packet.src;
    document.documentElement.append(still);
    delete packet.src;
    const clear = () => still.remove();
    window.addEventListener('pagehide', clear, { once: true });
    Promise.all([effect, still.decode(), ready])
      .then(([animation]) => {
        if (still.isConnected) return animation?.arrive(packet, still);
      })
      .catch(() => { /* A failed transition still opens the destination. */ })
      .finally(() => {
        clear();
        window.removeEventListener('pagehide', clear);
        arriving = false;
      });
  }

  // Queue even the first tap before the scene or module has loaded.
  document.addEventListener('click', async event => {
    const link = event.target.closest(selector);
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || motion.matches) return;
    event.preventDefault();
    if (arriving || run) return;
    const { signal } = run = new AbortController();
    try {
      const [animation] = await Promise.all([effect, ready]);
      await document.fonts.ready;
      if (!signal.aborted) await animation?.depart(link, signal, room ? packet : null);
    } finally {
      if (!signal.aborted) location.assign(link.href);
    }
  }, true);
})();
