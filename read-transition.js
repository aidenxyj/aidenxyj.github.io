// Carry the last frame of either scene across a normal navigation.
const key = 'read-frame';
const ease = t => t * t * (3 - 2 * t);
const clamp = t => Math.max(0, Math.min(1, t));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));

function layer(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:10;image-rendering:pixelated;touch-action:none';
  return canvas;
}

// A fresh clock for every pass. A slow frame or a backgrounded tab
// shouldn't consume the rest of the animation in one step.
async function play(duration, render, signal) {
  let previous, elapsed = 0;
  while (elapsed < duration) {
    const now = await nextFrame();
    if (signal.aborted) return;
    elapsed += Math.min(50, now - (previous ?? now));
    previous = now;
    if (reduced.matches) elapsed = duration;
    render(clamp(elapsed / duration), now / 1000);
  }
}

// Let the browser lay out the actual HTML with the same fonts and CSS.
// This preserves wrapped links, rotated spines, authors and the Back arrow.
async function lettering() {
  const body = document.body.cloneNode(false);
  for (const el of document.querySelectorAll('.home, .back, .bookcase')) body.append(el.cloneNode(true));
  body.querySelector('.bookcase')?.classList.add('painted');
  body.querySelector('.gallery')?.remove();
  const css = [];
  for (const sheet of document.styleSheets) {
    if (!sheet.href || new URL(sheet.href).origin !== location.origin) continue;
    for (const rule of sheet.cssRules) {
      if (rule.type !== CSSRule.FONT_FACE_RULE) {
        css.push(rule.cssText);
        continue;
      }
      const source = rule.style.getPropertyValue('src').match(/url\(["']?([^"')]+)/)?.[1];
      if (!source) continue;
      const font = new URL(source, sheet.href);
      if (font.origin !== location.origin || !document.querySelector('link[as=font][href="' + source + '"]')) continue;
      const bytes = new Uint8Array(await (await fetch(font)).arrayBuffer());
      let raw = '';
      for (let i = 0; i < bytes.length; i += 8192) raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
      css.push(rule.cssText.replace(source, 'data:font/ttf;base64,' + btoa(raw)));
    }
  }
  const style = document.createElement('style');
  style.textContent = css.join('\n');
  body.prepend(style);
  const content = new XMLSerializer().serializeToString(body);
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + innerWidth + '" height="' + innerHeight +
    '"><foreignObject x="' + -scrollX + '" y="' + -scrollY + '" width="' + document.body.clientWidth +
    '" height="' + document.body.offsetHeight + '">' + content + '</foreignObject></svg>';
  const image = new Image();
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await image.decode();
  // Some browsers disallow reading a foreignObject back from a canvas.
  // Test it separately so the art layers remain usable on their own.
  const test = layer(1, 1).getContext('2d');
  test.drawImage(image, 0, 0);
  test.getImageData(0, 0, 1, 1);
  return image;
}

function paint(ctx, el) {
  const { left, top, width, height } = el.getBoundingClientRect();
  if (!width || !height || top >= innerHeight || top + height <= 0) return;
  ctx.save();
  const art = el.closest('.wallart');
  if (art) {
    ctx.filter = getComputedStyle(art).filter;
    if (!el.classList.contains('print')) {
      ctx.shadowColor = '#59281e38';
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 4;
    }
  } else if (el.closest('#sill-cat')) ctx.filter = getComputedStyle(el).filter;
  ctx.drawImage(el, left, top, width, height);
  ctx.restore();
}

function snapshot(ctx, labels, actor) {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = getComputedStyle(document.documentElement).backgroundColor;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.save();
  ctx.scale(ctx.canvas.width / innerWidth, ctx.canvas.height / innerHeight);
  paint(ctx, document.querySelector('#landscape'));
  const water = document.querySelector('#lake');
  if (water) paint(ctx, water);
  const room = document.querySelector('#room');
  if (room) paint(ctx, room);
  if (labels) ctx.drawImage(labels, 0, 0);
  for (const el of document.querySelectorAll('.wallart canvas')) paint(ctx, el);
  if (actor) paint(ctx, actor);
  else if (room) paint(ctx, document.querySelector('#sill-cat canvas'));
  ctx.restore();
}

function windowBounds() {
  const view = document.querySelector('#landscape').getBoundingClientRect();
  return { left: view.left / innerWidth, right: view.right / innerWidth,
    top: view.top / innerHeight, bottom: view.bottom / innerHeight };
}

export async function depart(link, signal, reverse) {
  const landscape = document.querySelector('#landscape');
  const sill = document.querySelector('#sill-cat canvas');
  const cat = reverse ? null : window.setReading?.(true);
  if (reverse ? !sill || !window.createSillCat : !cat) {
    window.setReading?.(false);
    return;
  }
  const rect = landscape.getBoundingClientRect();
  const sx = reverse ? .5 : landscape.width / rect.width;
  const sy = reverse ? .5 : landscape.height / rect.height;
  const box = (link.querySelector('svg') || link).getBoundingClientRect();
  const hit = { x: reverse ? box.right - 4 : box.left + box.width / 2, y: box.top + box.height / 2 };
  const overlay = layer(Math.ceil(innerWidth * sx), Math.ceil(innerHeight * sy));
  overlay.addEventListener('click', event => event.stopPropagation());
  document.body.append(overlay);
  signal.addEventListener('abort', () => {
    overlay.remove();
    if (reverse) sill.style.visibility = '';
    else {
      link.style.position = link.style.top = '';
      window.setReading(false);
    }
  }, { once: true });
  const labels = lettering().catch(() => null);
  const ctx = overlay.getContext('2d');
  const sprite = layer(48, 44);
  const brush = sprite.getContext('2d');
  const frame = brush.createImageData(48, 44);
  const pixels = new Uint32Array(frame.data.buffer);
  let pitch = 0;
  const paintPixel = (u, v, color) => {
    pixels[(32 + v + Math.round(u * pitch)) * 48 + 24 + u] = color;
  };
  let actor, ax, ay;
  if (reverse) {
    // The room draws at four CSS pixels per sprite pixel. Start at the
    // live paw position, even after a jump to a different shelf.
    const box = sill.getBoundingClientRect();
    const scale = box.width * sx / sill.width;
    actor = { scale, draw: window.createSillCat(paintPixel).drawShelf };
    ax = (box.left + box.width / 2) * sx;
    ay = box.top * sy + 23 * scale;
    ctx.filter = getComputedStyle(sill).filter;
    sill.style.visibility = 'hidden';
  } else {
    link.style.position = 'relative';
    actor = cat.jumpToLink(paintPixel);
    ax = actor.x + rect.left * sx;
    ay = actor.y + rect.top * sy;
  }
  const direction = reverse || hit.x * sx < ax ? -1 : 1;
  // On the return flight the extended paw is 13 sprite pixels forward
  // and 16 up, including body pitch. Meet the arrow at the apex.
  const bx = hit.x * sx + (reverse ? 12.5 * actor.scale : -direction * 8);
  const by = hit.y * sy + (reverse ? 15.5 * actor.scale : -4);
  const distance = Math.hypot(ax - bx, ay - by);
  const rise = reverse ? (ay - by) / 4
    : Math.max(0, Math.min(ay - 19, by - 19, 21 + distance * .23));
  const flight = Math.min(720, 415 + .94 * distance);
  const gather = 145, land = gather + flight, tap = reverse ? land : land + 128, end = tap + 165;
  ctx.imageSmoothingEnabled = false;
  await play(end, (t, seconds) => {
    const ms = t * end;
    const f = clamp((ms - gather) / flight);
    const arc = 4 * f * (1 - f);
    const travel = reverse ? (f < .8 ? f / .9 : 1 - (1 - f) ** 2 / .36) : f;
    const x = ax + (bx - ax) * travel;
    const pulse = (ms - tap) / (end - tap);
    const y = ay + (by - ay) * f - rise * arc + (reverse ? 4 * clamp(pulse) ** 2 : 0);
    const press = reverse ? ease(clamp((f - .65) / .35)) * (1 - .24 * ease(clamp(pulse)))
      : ease(clamp((ms - land - 35) / 93)) * (1 - ease(clamp((ms - tap - 76) / 89)));
    const size = reverse ? actor.scale : actor.scale + (1 - actor.scale) * ease(f);
    pitch = reverse ? .38 * ease(clamp(f * 3)) + .09 * arc
      : (f - .5) * .88 * arc * direction + direction * press * .08;
    pixels.fill(0);
    actor.draw(seconds, {
      stand: ease(clamp(ms / gather)), view: 0, direction, stride: .85 + .35 * f,
      trot: reverse ? Math.max(arc, .75 * press) : arc, flight: f, airborne: f > 0 && (reverse || f < 1),
      tap: reverse ? 0 : press, reachUp: reverse ? press : 0,
      landing: (ms > gather * .7 && !f) || (!reverse && ms >= land && ms < land + 80)
    });
    brush.putImageData(frame, 0, 0);
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    ctx.drawImage(sprite, Math.round(x - 24 * size), Math.round(y - 32 * size), Math.round(48 * size), Math.round(44 * size));
    if (!reverse && ms >= land) link.style.top = Math.round(press * 2) + 'px';
    if (pulse > 0) {
      ctx.fillStyle = '#f3ac52';
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        const r = 4 + 11 * pulse;
        ctx.fillRect(Math.round(hit.x * sx + r * Math.cos(a)), Math.round(hit.y * sy + r * Math.sin(a)), 1, 1);
      }
    }
  }, signal);
  const text = await labels;
  if (signal.aborted || reduced.matches) return;
  // Two screen samples per axis keep fine type within each artwork pixel.
  const frameCanvas = layer(overlay.width * 2, overlay.height * 2);
  snapshot(frameCanvas.getContext('2d'), text, overlay);
  try {
    const origin = reverse ? { view: windowBounds() }
      : { x: hit.x / innerWidth, y: hit.y / innerHeight };
    sessionStorage.setItem(key, JSON.stringify({ ...origin, reverse, created: Date.now(), src: frameCanvas.toDataURL() }));
  } catch { /* Ordinary navigation is still available without storage. */ }
}

export async function arrive(packet, img) {
  const run = new AbortController();
  const cover = layer(img.naturalWidth, img.naturalHeight);
  const stop = () => { run.abort(); cover.remove(); };
  window.addEventListener('pagehide', stop, { once: true });
  try {
    const ctx = cover.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    img.replaceWith(cover);
    // Ignore taps on the moving pixels, including double-clicks carried
    // through from the home page. They shouldn't send the room cat running.
    cover.addEventListener('click', event => event.stopPropagation());
    const labels = lettering().catch(() => null);
    // The painted frames are ready with the room. Original photos can
    // continue loading independently for the hover reveal.
    await Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 1800))]);
    const text = await labels;
    await nextFrame();
    if (run.signal.aborted) return;
    if (packet.reverse) {
      if (!window.setReading?.(false)) return;
      // Measure Read on the returning page so the same paths also work
      // after opening the bookshelf directly or rotating the screen.
      const read = document.querySelector('.home a[href="sparkles/"]').getBoundingClientRect();
      packet.x = (read.left + read.width / 2) / innerWidth;
      packet.y = (read.top + read.height / 2) / innerHeight;
    } else if (!document.querySelector('.bookcase.painted')) return;
    const target = layer(cover.width, cover.height).getContext('2d', { willReadFrequently: true });
    snapshot(target, text);
    const before = ctx.getImageData(0, 0, cover.width, cover.height);
    const after = target.getImageData(0, 0, cover.width, cover.height);
    await scatter(ctx, before, after, packet, run.signal);
  } finally {
    window.removeEventListener('pagehide', stop);
    cover.remove();
  }
}

// Give every outdoor pixel exactly one room pixel. Fill the window in
// landscape order, distributing narrow columns over neighboring source
// columns. The snow below the vista supplies the walls, frames and books.
function destinations(w, h, view = windowBounds()) {
  const left = Math.round(w * clamp(view.left));
  const right = Math.round(w * clamp(view.right));
  const top = Math.round(h * clamp(view.top));
  const bottom = Math.round(h * clamp(view.bottom));
  const width = right - left, height = bottom - top;
  const order = new Int32Array(w * h).fill(-1);
  const row = new Uint32Array(w);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const column = Math.floor((x * height + y) * w / (width * height));
      order[row[column]++ * w + column] = (top + y) * w + left + x;
    }
  }
  let source = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x >= left && x < right && y >= top && y < bottom) continue;
      while (order[source] !== -1) source++;
      order[source++] = y * w + x;
    }
  }
  return order;
}

function mix(a, b, t) {
  const u = 256 - t;
  return 0xff000000 | ((((a & 0xff00ff) * u + (b & 0xff00ff) * t) >>> 8) & 0xff00ff)
    | ((((a & 0xff00) * u + (b & 0xff00) * t) >>> 8) & 0xff00);
}

async function scatter(ctx, before, after, hit, signal) {
  const stride = before.width, w = stride / 2, h = before.height / 2;
  // Keep the same outdoor-to-room pairing and gusts in both directions.
  // Rewind the clock on return, sampling the current scenes at both ends.
  const src = new Uint32Array((hit.reverse ? after : before).data.buffer);
  const dst = new Uint32Array((hit.reverse ? before : after).data.buffer);
  const frame = ctx.createImageData(before.width, before.height);
  const pixels = new Uint32Array(frame.data.buffer);
  const n = w * h;
  const order = destinations(w, h, hit.view);
  const vx = new Float32Array(n), vy = new Float32Array(n);
  const delay = new Float32Array(n), rate = new Float32Array(n);
  const diagonal = Math.hypot(w, h);
  // The same paw tap produces the same trajectories on every visit.
  let seed = 7391;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  for (let i = 0; i < n; i++) {
    const x = i % w - hit.x * w, y = Math.floor(i / w) - hit.y * h;
    const r = Math.hypot(x, y);
    const gust = Math.sin(x * 13 / w + y * 7 / h);
    const force = (.055 + .085 * random()) * diagonal / Math.max(1, r);
    vx[i] = force * (.51 * x - .58 * y) + w * (.065 * gust + .056 * (random() - .5));
    vy[i] = force * (.51 * y + .58 * x) - h * (.09 + .05 * gust + .085 * (random() - .5));
    delay[i] = .42 * r / diagonal + .035 * random();
    rate[i] = 1 / (1 - delay[i] - .05 * random() - .18 * (1 - Math.floor(order[i] / w) / h));
  }

  // A single moving layer. Only empty space shows through the gaps.
  // Each point carries the four CSS samples of ONE original art pixel.
  const sky = src[0];
  const gap = mix(sky, src[src.length - 1], 150);
  await play(1660, progress => {
    const time = hit.reverse ? 1 - progress : progress;
    pixels.fill(gap);
    for (let i = 0; i < n; i++) {
      const j = order[i];
      const sx = i % w, sy = (i / w) | 0;
      const tx = j % w, ty = (j / w) | 0;
      const t = ease(clamp((time - delay[i]) * rate[i]));
      const arc = 4 * t * (1 - t);
      const x = Math.round(sx + (tx - sx) * t + vx[i] * arc);
      const y = Math.round(sy + (ty - sy) * t + vy[i] * arc);
      if (x < 0 || x >= w || y < 0 || y >= h) continue;
      const a = 2 * (sy * stride + sx), b = 2 * (ty * stride + tx), p = 2 * (y * stride + x);
      const tint = Math.round(256 * t);
      pixels[p] = mix(src[a], dst[b], tint);
      pixels[p + 1] = mix(src[a + 1], dst[b + 1], tint);
      pixels[p + stride] = mix(src[a + stride], dst[b + stride], tint);
      pixels[p + stride + 1] = mix(src[a + stride + 1], dst[b + stride + 1], tint);
    }
    ctx.putImageData(frame, 0, 0);
  }, signal);
}
