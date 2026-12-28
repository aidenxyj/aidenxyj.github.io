// Draw each spine lengthwise in the room's art pixels, then turn it to match
// the position of its HTML lettering. The clear border lets angled books
// keep their stepped edges when sampled with smoothing off.
window.drawBindings = function drawBindings(ctx, bookcase, baseline) {
  const { round, floor, PI } = Math;
  const wall = ctx.canvas.getBoundingClientRect();
  const spine = document.createElement('canvas');
  const brush = spine.getContext('2d');
  const edge = '#412724';
  const paper = '#f0cd90';
  function box(x, y, w, h, color) {
    brush.fillStyle = color;
    brush.fillRect(x, y, w, h);
  }

  const ornaments = {
    pine: ['..#..', '.###.', '..#..', '.###.', '#####', '..#..'],
    star: ['..#..', '.###.', '#####', '.###.', '..#..'],
    peaks: ['.......##....', '....#..##....', '...###...#...', '..##.##.###..', '.##...###.##.', '##.....#...##']
  };
  function mark(name, w, h, upright, color) {
    const rows = ornaments[name];
    const center = floor(h / 2);
    rows.forEach((row, y) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] !== '#') continue;
        const x = i - floor(row.length / 2);
        if (upright) box(w - 11 + y, center - x, 1, 1, color);
        else box(w - 8 + x, center - 2 + y, 1, 1, color);
      }
    });
  }

  function paint(el, seed) {
    const upright = el.classList.contains('book');
    const soft = el.classList.contains('paper');
    const gilt = el.classList.contains('gilt');
    const style = getComputedStyle(el);
    const cloth = style.getPropertyValue('--cloth').trim();
    const foil = style.getPropertyValue('--foil').trim();
    const rect = el.getBoundingClientRect();
    const w = round((upright ? el.offsetHeight : el.offsetWidth) / 2);
    const h = round((upright ? el.offsetWidth : el.offsetHeight) / 2);
    const left = (rect.left - wall.left) / 2;
    const group = el.parentElement;
    const bottom = baseline(group) - round((group.getBoundingClientRect().bottom - rect.bottom) / 2);
    const pad = 10;

    // Each binding has persistent wear, concentrated at the corners.
    function rand(n) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return floor(n * seed / 4294967296);
    }
    spine.width = w + 2 * pad;
    spine.height = h + 2 * pad;
    brush.translate(pad, pad);

    // Board edges and the curved shoulder of the spine, lit from the left.
    box(1, 0, w - 2, h, edge);
    box(0, 1, w, h - 2, edge);
    box(1, 1, w - 2, h - 2, cloth);
    const light = upright ? h - 2 : 1;
    const dark = upright ? 1 : h - 2;
    box(2, light, w - 4, 1, '#ffcf806e');
    box(1, dark, w - 2, 1, '#280f1969');
    if (h >= 13) {
      box(1, upright ? h - 3 : 2, w - 2, 1, '#ffe29f25');
      box(1, upright ? 2 : h - 3, w - 2, 1, '#35172038');
    }
    for (let i = 0; i < w * h / 12; i++) {
      const u = 1 + rand(w - 4), v = 1 + rand(h - 2);
      box(u, v, 1 + rand(3), 1, rand(2) ? '#ffdb9230' : '#25112733');
    }
    for (const side of [0, 1]) {
      brush.save();
      if (side) {
        brush.translate(w, 0);
        brush.scale(-1, 1);
      }
      box(1, 2, 1, h - 4, '#ffb76755');
      if (!soft) {
        const band = upright ? 3 : 2;
        box(band, 1, 1, h - 2, foil);
        if (gilt && (upright || parseFloat(style.paddingLeft) >= 11)) {
          box(band + 1, 1, 1, h - 2, '#35151e77');
          box(band + 2, 2, 1, h - 4, foil);
        }
      }
      for (let j = 0; j < h / 2; j++) {
        const v = 1 + rand(h - 2);
        box(1 + rand(4), v, 1, 1, rand(2) ? '#fee1a273' : '#381b2666');
      }
      brush.restore();
    }
    for (let j = 0; j < w / 5; j++) {
      const u = 1 + rand(w - 5);
      box(u, rand(2) ? light : dark, 1 + rand(3), 1, rand(2) ? '#f4c88080' : '#37262572');
    }
    if (el.dataset.stamp) mark(el.dataset.stamp, w, h, upright, foil);

    // A few volumes are turned just enough to show yellowed page edges.
    if (el.dataset.pages) {
      const depth = upright ? 2 : 4;
      const start = el.dataset.pages === 'left' ? -depth : w;
      box(start, 0, depth, h, edge);
      box(start, 1, depth, h - 2, cloth);
      box(start, 2, depth, h - 4, paper);
      for (let i = 3; i < h - 2; i += 2 + rand(2)) {
        box(start, i, depth, 1, '#c49660');
      }
      box(start < 0 ? start : w + depth - 1, 1, 1, h - 2, edge);
    }
    if (el.classList.contains('ribbon')) {
      box(w - 14, h - 1, 4, 9, '#702a26');
      box(w - 13, h - 1, 2, 8, '#c45030');
      box(w - 14, h + 8, 1, 1, '#702a26');
      box(w - 11, h + 8, 1, 1, '#702a26');
    }

    ctx.save();
    if (style.transform !== 'none') {
      // The lowest corner of a leaning book touches the same board.
      const matrix = new DOMMatrix(style.transform);
      ctx.translate(left + rect.width / 4, bottom - rect.height / 4 + 1);
      ctx.rotate(PI / 2 + Math.atan2(matrix.b, matrix.a));
      ctx.translate(-w / 2, -h / 2);
    } else if (upright) {
      ctx.translate(round(left) + h, bottom - w);
      ctx.rotate(PI / 2);
    } else {
      ctx.translate(round(left), bottom - h);
    }
    ctx.drawImage(spine, -pad, -pad);
    ctx.restore();
  }

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  for (const group of bookcase.querySelectorAll('.shelf li')) {
    const foot = group.classList.contains('pile') ? group.lastElementChild : group;
    const r = foot.getBoundingClientRect();
    ctx.fillStyle = '#57242275';
    ctx.fillRect(round((r.left - wall.left) / 2), baseline(group), round(r.width / 2) + 2, 2);
  }
  const books = [...bookcase.querySelectorAll('.book, .flat')];
  books.reverse().forEach((el, i) => paint(el, 2377 * (i + 1)));
  ctx.restore();
  bookcase.classList.add('painted');
};
