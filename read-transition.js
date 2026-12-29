import { windowReveal } from './window-reveal.js';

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
  // The handwritten homepage loads its two faces on the first name click.
  const handwritten = body.querySelector('.home.handwritten');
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
      if (font.origin !== location.origin) continue;
      if (!handwritten && !document.querySelector('link[as=font][href="' + source + '"]')) continue;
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

// Photograph each plane separately. The extra view behind the books
// keeps the lake continuous while the shelves and sash are still moving.
function capture(full, labels, actor, scene, paws) {
  const { width, height } = full;
  const room = document.querySelector('#room');
  const outside = document.querySelector('#landscape');
  const water = document.querySelector('#lake');
  const bounds = el => {
    const r = el.getBoundingClientRect();
    const sx = width / (2 * innerWidth), sy = height / (2 * innerHeight);
    return { left: r.left * sx, right: r.right * sx, top: r.top * sy, bottom: r.bottom * sy };
  };
  const layout = { view: bounds(outside), lake: bounds(water), paws };
  if (room) {
    const aperture = bounds(document.querySelector('.bookcase'));
    aperture.bottom = bounds(document.querySelector('.nap')).bottom;
    layout.aperture = aperture;
    layout.books = Array.from(document.querySelectorAll('.shelf li'), bounds);
  } else {
    layout.pines = scene.pines();
    layout.read = bounds(document.querySelector('.home a[href="sparkles/"]'));
  }

  function plane() {
    const ctx = layer(width, height).getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = false;
    ctx.scale(width / innerWidth, height / innerHeight);
    return ctx;
  }
  const view = plane();
  paint(view, outside);
  paint(view, water);
  const wood = room && plane();
  const shelves = room && plane();
  if (wood) {
    window.drawRoom(room, document.querySelector('.bookcase'), wall => paint(shelves, wall));
    paint(wood, room);
    for (const el of document.querySelectorAll('.wallart canvas')) {
      paint(wood, el);
      paint(shelves, el);
    }
  }
  const cat = plane();
  if (actor || room) {
    const sprite = actor || document.querySelector('#sill-cat canvas');
    paint(cat, sprite);
    if (!actor) {
      const r = bounds(sprite);
      const scale = (r.right - r.left) / sprite.width;
      layout.paws = { x: (r.left + r.right) / 2, y: r.top + 23 * scale, scale, direction: -1 };
    }
  } else {
    // On the return trip the cat is normally part of the snow canvas.
    // Isolate that small patch so it can travel back to its footprints.
    const [x, y] = scene.cat.position();
    const box = outside.getBoundingClientRect();
    window.setReading(false);
    const sx = box.width / outside.width, sy = box.height / outside.height;
    const vista = layout.view;
    const scale = (vista.right - vista.left) / outside.width;
    layout.paws = { x: vista.left + x * scale, y: vista.top + y * (vista.bottom - vista.top) / outside.height,
      scale, direction: -1 };
    const r = view.getImageData(0, 0, width, height);
    cat.beginPath();
    cat.rect(box.left + (x - 22) * sx, box.top + (y - 28) * sy, 48 * sx, 36 * sy);
    cat.clip();
    paint(cat, outside);
    const c = cat.getImageData(0, 0, width, height);
    const pixels = new Uint32Array(c.data.buffer), background = new Uint32Array(r.data.buffer);
    for (let i = 0; i < pixels.length; i++) if (pixels[i] === background[i]) pixels[i] = 0;
    cat.putImageData(c, 0, 0);
  }
  const ctx = full.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(view.canvas, 0, 0);
  if (wood) ctx.drawImage(wood.canvas, 0, 0);
  if (labels) ctx.drawImage(labels, 0, 0, width, height);
  ctx.drawImage(cat.canvas, 0, 0);
  return { layout, view: view.canvas, wood: wood?.canvas, shelves: shelves?.canvas, cat: cat.canvas, full };
}

// Store only the pixels hidden by the foreground. The hand-off stays
// synchronous for first paint without duplicating the full vista in storage.
function saveShot(shot, reverse) {
  const { full, layout, cat, view, wood } = shot;
  const ctx = view.getContext('2d');
  const raw = ctx.getImageData(0, 0, view.width, view.height);
  const a = new Uint32Array(raw.data.buffer);
  const b = new Uint32Array(full.getContext('2d').getImageData(0, 0, view.width, view.height).data.buffer);
  for (let i = 0; i < a.length; i++) if (a[i] === b[i]) a[i] = 0;
  ctx.putImageData(raw, 0, 0);
  sessionStorage.setItem(key, JSON.stringify({
    reverse, layout, src: full.toDataURL(), view: view.toDataURL(), cat: cat.toDataURL(),
    wood: wood?.toDataURL(), shelves: shot.shelves?.toDataURL(), created: Date.now()
  }));
}

async function restoreShot(packet, full) {
  const { width, height } = full;
  async function decode(src, base) {
    if (!src) return;
    const img = new Image();
    img.src = src;
    await img.decode();
    const ctx = layer(width, height).getContext('2d', { willReadFrequently: true });
    if (base) ctx.drawImage(base, 0, 0);
    ctx.drawImage(img, 0, 0);
    return ctx.canvas;
  }
  const [view, wood, shelves, cat] = await Promise.all([
    decode(packet.view, full), decode(packet.wood), decode(packet.shelves), decode(packet.cat)
  ]);
  return { full, layout: packet.layout, view, wood, shelves, cat };
}

// Use the same articulated cat for the link jump and the move to the sill.
function makeSprite(scene) {
  const canvas = layer(48, 44);
  const brush = canvas.getContext('2d');
  const frame = brush.createImageData(48, 44);
  const pixels = new Uint32Array(frame.data.buffer);
  let pitch = 0;
  function paintPixel(u, v, color) {
    pixels[(32 + v + Math.round(u * pitch)) * 48 + 24 + u] = color;
  }
  const actor = scene ? scene.cat.jumpToLink(paintPixel) : window.createSillCat(paintPixel);
  const draw = scene ? actor.draw : actor.drawShelf;
  function render(ctx, x, y, size, tilt, seconds, state) {
    pitch = tilt;
    pixels.fill(0);
    draw(seconds, state);
    brush.putImageData(frame, 0, 0);
    ctx.drawImage(canvas, Math.round(x - 24 * size), Math.round(y - 32 * size),
      Math.round(48 * size), Math.round(44 * size));
  }
  return { ...actor, render };
}

export async function depart(link, signal, reverse) {
  const landscape = document.querySelector('#landscape');
  const sill = document.querySelector('#sill-cat canvas');
  const scene = reverse ? null : window.setReading?.(true);
  const cat = scene?.cat;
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
  const actor = makeSprite(scene);
  let ax, ay;
  if (reverse) {
    // The room draws at four CSS pixels per sprite pixel. Start at the
    // live paw position, even after a jump to a different shelf.
    const box = sill.getBoundingClientRect();
    const scale = box.width * sx / sill.width;
    actor.scale = scale;
    ax = (box.left + box.width / 2) * sx;
    ay = box.top * sy + 23 * scale;
    ctx.filter = getComputedStyle(sill).filter;
    sill.style.visibility = 'hidden';
  } else {
    link.style.position = 'relative';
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
    const pitch = reverse ? .38 * ease(clamp(f * 3)) + .09 * arc
      : (f - .5) * .88 * arc * direction + direction * press * .08;
    ctx.clearRect(0, 0, overlay.width, overlay.height);
    actor.render(ctx, x, y, size, pitch, seconds, {
      stand: ease(clamp(ms / gather)), view: 0, direction, stride: .85 + .35 * f,
      trot: reverse ? Math.max(arc, .75 * press) : arc, flight: f, airborne: f > 0 && (reverse || f < 1),
      tap: reverse ? 0 : press, reachUp: reverse ? press : 0,
      landing: (ms > gather * .7 && !f) || (!reverse && ms >= land && ms < land + 80)
    });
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
  try {
    const paws = { x: bx, y: by + (reverse ? 4 : 0), scale: reverse ? actor.scale : 1, direction };
    saveShot(capture(frameCanvas, text, overlay, scene, paws), reverse);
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
    const saved = restoreShot(packet, cover).catch(() => null);
    // Ignore taps on the moving pixels, including double-clicks carried
    // through from the home page. They shouldn't send the room cat running.
    cover.addEventListener('click', event => event.stopPropagation());
    const labels = lettering().catch(() => null);
    // The painted frames are ready with the room. Original photos can
    // continue loading independently for the hover reveal.
    await Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 1800))]);
    const [text, source] = await Promise.all([labels, saved]);
    await nextFrame();
    if (run.signal.aborted || !source || reduced.matches) return;
    const scene = packet.reverse && window.setReading?.(true);
    if (packet.reverse ? !scene : !document.querySelector('.bookcase.painted')) return;
    const target = capture(layer(cover.width, cover.height), text, null, scene);
    const [outside, room] = packet.reverse ? [target, source] : [source, target];
    const render = windowReveal(ctx, outside, room, makeSprite(scene).render, packet.reverse);
    await play(1920, t => render(packet.reverse ? 1 - t : t), run.signal);
  } finally {
    if (packet.reverse) window.setReading?.(false);
    window.removeEventListener('pagehide', stop);
    cover.remove();
  }
}
