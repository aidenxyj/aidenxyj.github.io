// Each word keeps its own ink, including words that wrap to a different line.
const clamp = n => Math.max(0, Math.min(1, n));
const ease = n => { const t = clamp(n); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
let flight;

function measure(home, ctx) {
  const words = [];
  const walk = document.createTreeWalker(home, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const box = home.getBoundingClientRect();
  while (walk.nextNode()) {
    const node = walk.currentNode;
    if (!node.data.trim()) continue;
    const style = getComputedStyle(node.parentElement);
    const font = style.fontStyle + ' ' + style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily;
    ctx.font = font;
    const metrics = ctx.measureText('Ag');
    const midline = ((metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent) -
      (metrics.fontBoundingBoxDescent ?? metrics.actualBoundingBoxDescent)) / 2;
    for (const { 0: text, index } of node.data.matchAll(/\S+/g)) {
      range.setStart(node, index);
      range.setEnd(node, index + text.length);
      const r = range.getBoundingClientRect();
      words.push({ text, font, x: r.left - box.left,
        y: Math.round(r.top - box.top + r.height / 2 + midline), width: r.width });
    }
  }
  return words;
}

// Rasterize the real glyphs on the same grid as the snow. Scan by column
// so matching the two sets of pixels preserves reading order.
function ink(ctx, word, size) {
  const { width, height } = ctx.canvas;
  const baseline = 36, left = 6;
  ctx.clearRect(0, 0, width, height);
  ctx.font = word.font;
  ctx.fillText(word.text, left, baseline);
  const data = ctx.getImageData(0, 0, width, height).data;
  const points = [];
  for (let x = 0; x < word.width + 12; x += size) {
    for (let y = 0; y < height; y += size) {
      let sum = 0;
      for (let j = 0; j < size; j++) {
        for (let i = 0; i < size; i++) sum += data[4 * ((y + j) * width + x + i) + 3];
      }
      if (sum > 8) points.push({ x: word.x + x - left, y: word.y + y - baseline,
        alpha: clamp(sum / (175 * size * size)) });
    }
  }
  return points;
}

function fragments(ctx, before, after, size) {
  const a = ink(ctx, before, size), b = ink(ctx, after, size);
  const count = Math.max(a.length, b.length);
  const pieces = [];
  if (!a.length || !b.length) return pieces;
  for (let i = 0; i < count; i++) {
    const from = a[Math.floor(i * a.length / count)];
    const to = b[Math.floor(i * b.length / count)];
    const angle = Math.random() * 2 * Math.PI;
    const radius = 3 + 15 * Math.random() ** 2;
    pieces.push({ from, to, delay: .18 * Math.random(),
      dx: radius * Math.cos(angle), dy: radius * Math.sin(angle) - 5 });
  }
  return pieces;
}

function drawWord(ctx, word, opacity) {
  if (opacity <= 0) return;
  ctx.globalAlpha = opacity;
  ctx.font = word.font;
  ctx.fillText(word.text, word.x, word.y);
}

function draw(ctx, group, time, size) {
  const { before, after, pieces, delay } = group;
  const t = clamp((time - delay) / group.duration);
  // Ease from crisp letters into square fragments, then back to sharp ink.
  const broken = ease(t / .16) * ease((1 - t) / .16);
  drawWord(ctx, t < .5 ? before : after, 1 - broken);
  if (!broken) return;
  for (const { from, to, dx, dy, delay } of pieces) {
    const f = clamp((t - delay) / .82);
    const p = ease(f), lift = Math.sin(Math.PI * f);
    const x = mix(from.x, to.x, p) + dx * lift;
    const y = mix(from.y, to.y, p) + dy * lift;
    ctx.globalAlpha = broken * mix(from.alpha, to.alpha, p);
    ctx.fillRect(size * Math.round(x / size), size * Math.round(y / size), size, size);
  }
}

export function changeType(home, handwritten, select) {
  if (flight) {
    // Run the same particles backwards without spawning a second loop.
    flight.goal = flight.target === handwritten ? 1 : 0;
    select(handwritten);
    return;
  }
  if (home.classList.contains('handwritten') === handwritten) return;
  const tile = document.createElement('canvas');
  const mask = tile.getContext('2d', { willReadFrequently: true });
  const before = measure(home, mask);
  select(handwritten);
  const after = measure(home, mask);
  const paper = document.createElement('canvas');
  const ctx = paper.getContext('2d');
  const landscape = document.getElementById('landscape');
  const size = Math.max(2, Math.round(landscape.clientWidth / landscape.width));
  const all = before.concat(after);
  const top = Math.min(...all.map(w => w.y)) - 64;
  const height = Math.max(...all.map(w => w.y)) - top + 40;
  const width = home.offsetWidth;
  tile.width = Math.ceil((Math.max(...all.map(w => w.width)) + 12) / size) * size;
  tile.height = Math.ceil(48 / size) * size;
  const groups = before.map((word, i) => ({
    before: word, after: after[i], pieces: fragments(mask, word, after[i], size),
    // Leave time for the cat to turn away from the expanding name.
    delay: word.y === before[0].y && !handwritten ? .23 :
      .48 * (word.y - top - 64) / (height - 104) + .09 * word.x / width,
    duration: word.y === before[0].y && !handwritten ? .55 : .43
  }));

  const scale = Math.min(devicePixelRatio, 2);
  paper.width = Math.ceil(width * scale);
  paper.height = Math.ceil(height * scale);
  paper.className = 'type-pixels';
  paper.setAttribute('aria-hidden', 'true');
  Object.assign(paper.style, { left: home.offsetLeft + 'px', top: top + home.offsetTop + 'px',
    width: width + 'px', height: height + 'px' });
  ctx.scale(scale, scale);
  ctx.translate(0, -top);
  document.body.append(paper);
  home.classList.add('shattering');

  const events = new AbortController();
  const state = flight = { target: handwritten, goal: 1 };
  let progress = 0, previous, frame;
  function finish() {
    cancelAnimationFrame(frame);
    events.abort();
    paper.remove();
    home.classList.remove('shattering');
    flight = null;
  }
  function tick(now) {
    const dt = Math.max(0, Math.min(55, now - (previous ?? now)));
    previous = now;
    progress = clamp(progress + (state.goal ? dt : -dt) / 980);
    if (progress === state.goal) return finish();
    ctx.clearRect(0, top, width, height);
    ctx.fillStyle = getComputedStyle(home).color;
    for (const group of groups) draw(ctx, group, progress, size);
    frame = requestAnimationFrame(tick);
  }
  const options = { signal: events.signal, capture: true };
  for (const type of ['resize', 'pagehide', 'visibilitychange']) window.addEventListener(type, finish, options);
  window.addEventListener('click', event => {
    if (!event.target.closest('#font-toggle')) finish();
  }, options);
  tick(performance.now());
}
