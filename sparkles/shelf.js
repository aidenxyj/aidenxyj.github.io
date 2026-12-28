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

  function frame(art, width, height, wire, border) {
    art.width = width;
    art.height = height + wire;
    const ctx = art.getContext('2d');
    function box(x, y, w, h, color) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    }
    const mid = Math.round(width / 2);
    const edge = '#512e25';
    // A short loop of fine wire, fastened behind the wood.
    const reach = Math.round(width * .31);
    for (let x = 0; x <= reach; x++) {
      const y = 1 + Math.round((wire - 1) * x / reach);
      box(mid + x, y, 1, 1, '#613b2996');
      box(mid - 1 - x, y, 1, 1, '#613b2996');
    }
    box(mid - 1, 0, 2, 3, '#75422e');
    box(mid - 1, 0, 1, 1, '#f6ce8b');
    ctx.translate(0, wire);
    box(1, 0, width - 2, height, edge);
    box(0, 1, width, height - 2, edge);
    box(1, 1, width - 2, height - 2, '#88462e');
    box(1, 1, width - 2, 2, '#c9793e');
    box(1, 1, 2, height - 2, '#b76638');
    box(1, 1, width - 3, 1, '#ffbf6d');
    box(2, 2, 1, height - 5, '#df9650');
    box(border - 2, border - 2, width - 2 * border + 4, height - 2 * border + 4, edge);
    box(border - 1, border - 1, width - 2 * border + 2, height - 2 * border + 2, '#fff0d5');
    for (const x of [1, width - 3]) {
      for (const y of [1, height - 3]) {
        if (border > 3) box(x, y, 2, 2, '#b66a38');
        box(x, y, 1, 1, '#ffdc8c');
      }
    }
  }

  // Offsets are local to the visit. Keep the pin and the frame on screen
  // when switching between the side walls and the narrow layout.
  function draggable(el) {
    let start, dx = 0, dy = 0;
    function place(x, y) {
      const r = el.getBoundingClientRect();
      const left = r.left - dx, top = r.top + window.scrollY - dy;
      const snap = value => 2 * Math.round(value / 2);
      dx = snap(Math.max(4, Math.min(left + x, document.body.clientWidth - r.width - 4))) - left;
      dy = snap(Math.max(4, Math.min(top + y, document.body.offsetHeight - r.height - 4))) - top;
      el.style.translate = dx + 'px ' + dy + 'px';
    }
    el.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !e.isPrimary) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      start = { x: dx - e.pageX, y: dy - e.pageY, left: e.pageX, top: e.pageY };
    });
    el.addEventListener('pointermove', e => {
      if (!start || !e.isPrimary) return;
      if (!start.dragging && Math.hypot(e.pageX - start.left, e.pageY - start.top) < 4) return;
      start.dragging = true;
      el.classList.add('dragging');
      place(start.x + e.pageX, start.y + e.pageY);
    });
    el.addEventListener('pointerup', e => {
      if (start && !start.dragging && e.pointerType === 'touch') el.classList.toggle('revealed');
    });
    el.addEventListener('lostpointercapture', () => {
      start = null;
      el.classList.remove('dragging');
    });
    return () => place(dx, dy);
  }

  document.addEventListener('pointerdown', event => {
    for (const el of gallery.querySelectorAll('.revealed')) {
      if (!el.contains(event.target)) el.classList.remove('revealed');
    }
  });

  const fitFrames = [];
  for (const [file, side, row, width, height, alt] of photos) {
    const el = document.createElement('div');
    el.className = 'wallart ' + side;
    el.dataset.key = file;
    el.style.setProperty('--row', row);
    el.style.setProperty('--w', width);
    el.style.setProperty('--h', height);
    el.tabIndex = 0;
    const img = new Image();
    img.alt = alt;
    img.draggable = false;
    img.loading = 'lazy';
    const print = document.createElement('canvas');
    print.className = 'print';
    print.setAttribute('aria-hidden', 'true');
    // Keep the painting visible until the original can be revealed.
    print.style.opacity = 1;
    img.onload = () => { print.style.opacity = ''; };
    img.src = file + '.jpg';
    const photo = document.createElement('div');
    photo.className = 'photo';
    photo.append(img, print);
    const art = document.createElement('canvas');
    art.setAttribute('aria-hidden', 'true');
    el.append(art, photo);
    gallery.append(el);
    const align = draggable(el);
    fitFrames.push(() => {
      align();
      // Each art pixel occupies two CSS pixels along either axis.
      const w = Math.round(el.clientWidth / 2), h = Math.round(el.clientHeight / 2);
      if (!w || !h || (art.width === w && art.height === h)) return;
      const wire = Math.round(12 * w / width);
      const border = Math.max(3, Math.min(5, Math.round(5 * w / width)));
      frame(art, w, h - wire, wire, border);
      photo.style.setProperty('--top', (wire + border) * 2 + 'px');
      photo.style.setProperty('--border', border * 2 + 'px');
      print.width = w - 2 * border;
      print.height = h - wire - 2 * border;
      window.paintMiniature(print, file);
    });
  }

  const cat = window.sillCat(document.querySelector('#sill-cat'), bookcase);
  function draw() {
    cat.layout(window.drawRoom(canvas, bookcase));
    for (const fit of fitFrames) fit();
  }
  document.fonts.ready.then(draw);
  const resize = new ResizeObserver(draw);
  resize.observe(document.body);
  resize.observe(bookcase);
})();
