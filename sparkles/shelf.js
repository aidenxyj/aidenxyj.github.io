(() => {
  const bookcase = document.querySelector('.bookcase');
  const canvas = document.querySelector('#room');
  const gallery = bookcase.querySelector('.gallery');
  const photos = [
    ['sunset', 'left inset', 1, 60, 79, 'Pink sunset clouds over the bay'],
    ['prince', 'left', 2, 48, 63, 'Little Prince mural'],
    ['night-beach', 'left inset', 3, 62, 49, 'City lights over the beach at night'],
    ['ninestories', 'left', 4, 46, 61, 'Nine Stories with a stuffed dog'],
    ['childhood', 'right', 1, 52, 68, 'Childhood photos'],
    ['stars', 'right inset', 2, 70, 54, 'Stars over a rocky ridge at night'],
    ['reading', 'right', 3, 68, 53, 'Reading by the lake'],
    ['hearts', 'right inset', 4, 58, 46, 'Heart-shaped wish notes']
  ];

  // Draw only the hardware and the frame on the low-resolution layer.
  function frame(width, height) {
    const art = document.createElement('canvas');
    art.setAttribute('aria-hidden', 'true');
    art.width = width;
    art.height = height + 12;
    const ctx = art.getContext('2d');
    function box(x, y, w, h, color) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    }
    const mid = width / 2;
    const edge = '#512e25';
    // A short loop of fine wire, fastened behind the wood.
    const reach = Math.round(width * .31);
    for (let x = 0; x <= reach; x++) {
      const y = 1 + Math.round(11 * x / reach);
      box(mid + x, y, 1, 1, '#613b2996');
      box(mid - 1 - x, y, 1, 1, '#613b2996');
    }
    box(mid - 1, 0, 2, 3, '#75422e');
    box(mid - 1, 0, 1, 1, '#f6ce8b');
    ctx.translate(0, 12);
    box(1, 0, width - 2, height, edge);
    box(0, 1, width, height - 2, edge);
    box(1, 1, width - 2, height - 2, '#88462e');
    box(1, 1, width - 2, 2, '#c9793e');
    box(1, 1, 2, height - 2, '#b76638');
    box(1, 1, width - 3, 1, '#ffbf6d');
    box(2, 2, 1, height - 5, '#df9650');
    box(3, 3, width - 6, height - 6, edge);
    box(4, 4, width - 8, height - 8, '#fff0d5');
    for (const x of [1, width - 3]) {
      for (const y of [1, height - 3]) {
        box(x, y, 2, 2, '#b66a38');
        box(x, y, 1, 1, '#ffdc8c');
      }
    }
    return art;
  }

  // Offsets are local to the visit. Keep the pin and the frame on screen
  // when switching between the side walls and the narrow layout.
  function draggable(el) {
    let start, dx = 0, dy = 0;
    function place(x, y) {
      const r = el.getBoundingClientRect();
      const left = r.left - dx, top = r.top + window.scrollY - dy;
      dx = Math.max(4 - left, Math.min(x, document.body.clientWidth - left - r.width - 4));
      dy = Math.max(4 - top, Math.min(y, document.body.offsetHeight - top - r.height - 4));
      el.style.translate = dx + 'px ' + dy + 'px';
    }
    el.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !e.isPrimary) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      start = { x: dx - e.pageX, y: dy - e.pageY };
      el.classList.add('dragging');
    });
    el.addEventListener('pointermove', e => {
      if (start && e.isPrimary) place(start.x + e.pageX, start.y + e.pageY);
    });
    el.addEventListener('lostpointercapture', () => {
      start = null;
      el.classList.remove('dragging');
    });
    window.addEventListener('resize', () => {
      if (dx || dy) place(dx, dy);
    });
  }

  for (const [file, side, row, width, height, alt] of photos) {
    const el = document.createElement('div');
    el.className = 'wallart ' + side;
    el.dataset.key = file;
    el.style.setProperty('--row', row);
    el.style.setProperty('--w', width);
    el.style.setProperty('--h', height);
    el.title = 'drag to move';
    const img = new Image();
    img.alt = alt;
    img.draggable = false;
    img.loading = 'lazy';
    img.onerror = () => el.remove();
    img.src = file + '.jpg';
    el.append(frame(width, height), img);
    gallery.append(el);
    draggable(el);
  }

  const cat = window.sillCat(document.querySelector('#sill-cat'), bookcase);
  function draw() {
    cat.layout(window.drawRoom(canvas, bookcase));
  }
  document.fonts.ready.then(draw);
  const resize = new ResizeObserver(draw);
  resize.observe(document.body);
  resize.observe(bookcase);
})();
