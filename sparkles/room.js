// The window is the only clock. Repaint the cedar when the sun moves,
// leaving the cat's route and the positions of the photos alone.
let roomLight = { daylight: 1, sunlight: 1, dark: 0, warm: 0, morning: false };
document.getElementById('landscape').addEventListener('tahoelight', event => {
  roomLight = event.detail;
  const bookcase = document.querySelector('.bookcase.painted');
  if (bookcase) window.drawRoom(document.getElementById('room'), bookcase);
});

// Like the lake on the home page, the room is painted in whole two-pixel
// units. The titles and authors are set separately in HTML.
window.drawRoom = function drawRoom(canvas, bookcase, beforeBooks) {
  const { round, floor, ceil, min, max } = Math;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width = ceil(canvas.clientWidth / 2);
  const h = canvas.height = ceil(canvas.clientHeight / 2);
  const left = round(bookcase.offsetLeft / 2);
  const top = round(bookcase.offsetTop / 2);
  const width = round(bookcase.offsetWidth / 2);
  const right = left + width;
  const nap = bookcase.querySelector('.nap');
  const baseline = group => top + round((group.offsetTop + group.offsetHeight) / 2);
  const sill = baseline(nap);
  const ground = top + round(bookcase.offsetHeight / 2) + 51;
  const line = '#61352b';
  const { daylight, sunlight, dark, warm, morning } = roomLight;
  const dim = .16 * (1 - daylight) + .65 * dark;
  const tint = (rgb, a) => rgb + round(255 * a).toString(16).padStart(2, '0');
  const wallSun = tint('#fff4cf', sunlight * 66 / 255);
  const floorSun = tint('#ffe298', sunlight * 105 / 255);
  document.body.style.setProperty('--photo-light', 1 - .29 * dim);
  document.body.style.setProperty('--cat-light', 1 - .13 * dim);
  document.body.classList.toggle('low-light', dim > .46);
  let seed = 35719;
  function rand(n) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return floor(n * seed / 4294967296);
  }
  function rect(x, y, dx, dy, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, dx, dy);
  }
  function dot(x, y, color) { rect(x, y, 1, 1, color); }

  // A broken shaft of light through a window, continuing across the floor.
  function light(y, start, span, color) {
    const edge = min(y, ground) * .63 + max(0, y - ground) * 1.9;
    const x = floor(start + edge);
    rect(x, y, span, 1, color);
    rect(x - 1 - rand(3), y, 2, 1, color);
    rect(x + span + rand(3), y, 2, 1, color);
  }
  function sun(y, color) {
    const origin = left - 176;
    if (y < ground && (y + 38) % 153 < 10) return;
    light(y, origin, 6, color);
    light(y, origin + 10, 74, color);
    light(y, origin + 99, 83, color);
    light(y, origin + 188, 3, color);
    light(y, origin + 220, 42, color);
  }

  // Horizontal cedar boards on the wall.
  function cedar(x, y, length, depth) {
    const palette = ['#dda16b', '#dfaa76', '#ebb57c', '#e7ac70'];
    rect(x, y, length, depth, palette[rand(palette.length)]);
    for (let i = 0; i < length * depth / 75; i++) {
      const u = x + rand(length - 2), v = y + rand(depth - 3) + 2;
      const dx = min(2 + rand(18), x + length - u);
      const streak = rand(2) ? '#8d3d2d21' : '#fff0ab39';
      rect(u, v, dx, 1, streak);
      if (dx > 11) rect(u + 3, v - 1, 5, 1, streak);
    }
    for (let i = 0; i < floor(length / 135); i++) {
      const u = x + 16 + rand(length - 32), v = y + rand(depth - 10) + 5;
      const shade = '#733a2b38';
      rect(u - 6, v, 11, 1, shade);
      rect(u - 4, v - 1, 5, 3, shade);
      rect(u - 10, v - 2, 14, 1, shade);
      rect(u - 9, v + 2, 17, 1, '#fff1b640');
      rect(u + 4, v - 1, 9, 1, shade);
    }
    rect(x, y, length, 1, '#994d3480');
    rect(x, y + 1, length, 1, '#ffda945e');
    rect(x, y + depth - 2, length, 2, '#913d2821');
  }
  function room() {
    const depth = 45;
    for (let y = top - 40 - ceil((top - 40) / depth) * depth; y < ground; y += depth) {
      cedar(0, y, w, depth);
    }
    for (let y = 0; y < ground; y++) {
      const edge = round(w * .75 + .65 * y);
      rect(edge, y, w, 1, '#662c3820');
      rect(edge + 3, y, w, 1, '#94618914');
      sun(y, wallSun);
      if (y > ground * .63) rect(0,y,w,1,'#822d2915');
    }
    rect(0, ground - 20, w, 20, '#bb7962');
    rect(0, ground - 22, w, 2, '#985e51');
    rect(0, ground - 21, w, 1, '#f5bc83');
    rect(0, ground - 18, w, 2, '#864c48');
    rect(0, ground - 15, w, 1, '#d99468');
    rect(0, ground - 4, w, 4, '#854947');
    rect(0, ground - 3, w, 1, '#eba775');
    for (let i = 0; i < w / 3; i++) {
      rect(rand(w), ground - 14 + rand(10), rand(11), 1, '#89434747');
    }
    const planks = ['#dba073', '#d39871', '#e5ad7e', '#dca77e'];
    for (let y = ground, row = 0; y < h; row++) {
      const depth = min(34, 11 + row * 4);
      const size = depth * 6 + 34;
      const start = -size + rand(size);
      for (let x = start; x < w; x += size) {
        const color = planks[rand(planks.length)];
        for (let i = 0; i < depth; i++) {
          const seam = x + round((x - w / 2) * i / 650);
          rect(seam, y + i, size + 18, 1, color);
          dot(seam, y + i, '#9a5550');
          dot(seam + 1, y + i, '#efb680');
        }
        for (let i = 0; i < size * depth / 100; i++) {
          const a = x + rand(size), b = y + rand(depth), len = 2 + rand(19);
          const tint = rand(2) ? '#9045433d' : '#ffe7ad59';
          rect(a, b, len, 1, tint);
          if (!rand(4)) rect(a + len, b + 1, rand(5) + 2, 1, tint);
        }
      }
      rect(0, y, w, 1, '#96544c');
      rect(0, y + 1, w, 1, '#f1b882');
      y += depth;
    }
    for (let y = ground; y < h; y++) sun(y, floorSun);
  }

  // As the direct sun recedes, keep pools of amber light along the
  // side walls and a cooler patch underneath the window.
  function lightWood() {
    if (daylight === 1) return;
    rect(0, 0, w, h, tint('#292342', dim));
    if (warm) rect(0, 0, w, h, tint(morning ? '#ffbbb1' : '#ff863a', .22 * warm));
    if (!dark) return;
    const radius = max(110, min(w * .39, 300));
    for (const x of [0, w]) {
      const lamp = ctx.createRadialGradient(x, sill, 0, x, sill, radius);
      lamp.addColorStop(0, tint('#ffb557', .48 * dark));
      lamp.addColorStop(.56, tint('#ed7c36', .23 * dark));
      lamp.addColorStop(1, '#ed7c3600');
      rect(0, 0, w, ground, lamp);
      // The planks catch a little diffuse light below the baseboard.
      ctx.globalAlpha = .24;
      rect(0, ground, w, h - ground, lamp);
      ctx.globalAlpha = 1;
    }
    rect(0, ground, w, 3, tint('#291628', .32 * dark));
    rect(0, ground + 3, w, 4, tint('#291628', .14 * dark));
    const pool = ctx.createRadialGradient(w / 2, sill, 0, w / 2, sill, width * .62);
    pool.addColorStop(0, tint('#94b4ef', .29 * dark));
    pool.addColorStop(1, '#94b4ef00');
    rect(0, sill, w, ground - sill, pool);
  }

  // Light along the top lip, shadow under the molding and streaks of grain.
  function board(x, y, length, depth) {
    rect(x, y, length, depth, line);
    rect(x + 1, y + 1, length - 2, depth - 3, '#ae6042');
    rect(x + 1, y + 1, length - 2, 1, '#ffce87');
    rect(x + 1, y + 2, length - 2, 2, '#db9057');
    rect(x + 1, y + depth - 3, length - 2, 2, '#814141');
    for (let i = 0; i < length * depth / 36; i++) {
      const len = 1 + rand(13);
      const a = x + 1 + rand(length - len - 2), b = y + 2 + rand(depth - 4);
      rect(a, b, len, 1, rand(2) ? '#ffe3934a' : '#762f3c56');
      if (len > 9) rect(a + 2, b - 1, 3, 1, '#f8b96e99');
    }
    rect(x + 1, y + 1, 1, depth - 3, '#f6b770');
    rect(x + length - 3, y + 2, 2, depth - 3, '#71363c');
  }
  function post(x, size) {
    const height = sill - top;
    rect(x, top, size, height, line);
    rect(x + 1, top, size - 2, height, '#ad603e');
    rect(x + 1, top, 1, height, '#f0ae61');
    rect(x + size - 2, top, 1, height, '#743c30');
    for (let i = 0; i < height / 3; i++) {
      rect(x + 1 + rand(size - 2), top + rand(height - 5), 1, 2 + rand(4),
        rand(2) ? '#febb715a' : '#74303058');
    }
  }

  function windowFrame() {
    const height = sill - top;
    const inset = min(9, floor(width / 20));
    const glass = width - 2 * inset;
    const panes = width > 265 ? 3 : 2;
    rect(left + 5, top - 3, width, height + 5, '#65332244');
    ctx.clearRect(left + inset, top, glass, height);
    // Warm reflections on the glass sit between the moving lake and the sash.
    for (let y = 0; y < height; y++) {
      const x = left + inset + round(glass * .06 + y * .49);
      rect(x, top + y, round(glass * .06), 1, '#ffffff0d');
      rect(x + round(glass * .07), top + y, 3, 1, '#ffffff13');
    }
    for (let i = 1; i < panes; i++) {
      const x = left + inset + round(glass * i / panes) - 2;
      rect(x - 1, top, 8, height, '#39263730');
      post(x, 5);
    }
    post(left, inset + 1);
    post(right - inset - 1, inset + 1);
    board(left - 3, top - 9, width + 6, 11);
  }

  function bracket(x, y, dir) {
    for (let i = 0; i < 29; i++) {
      const len = 5 + floor((1 - i / 29) ** 2 * 21);
      rect(x, y + i, dir * len, 1, line);
      rect(x + dir, y + i, dir * (len - 2), 1, i < 5 ? '#854732' : '#b6653c');
      dot(x + dir * 2, y + i, '#f7ad62');
    }
  }

  function ledges() {
    const overhang = min(14, left - 3);
    const rows = new Set([...bookcase.querySelectorAll('.shelf li')].map(baseline));
    for (const y of rows) {
      rect(left - overhang + 3, y + 9, width + overhang * 2, 12, '#63232432');
      if (rows.size === 1) {
        bracket(left + 16, y + 12, 1);
        bracket(right - 16, y + 12, -1);
      }
      board(left - 4, y + 6, width + 8, 8);
      board(left - overhang, y, width + 2 * overhang, 10);
    }
  }

  room();
  lightWood();
  windowFrame();
  ledges();
  // Darken the wood while keeping the view through the glass clear.
  ctx.globalCompositeOperation = 'source-atop';
  rect(0, 0, w, h, tint('#291631', .27 * dim));
  ctx.globalCompositeOperation = 'source-over';
  beforeBooks?.(canvas);
  window.drawBindings(ctx, bookcase, baseline);

  return { baseline, ground };
};
