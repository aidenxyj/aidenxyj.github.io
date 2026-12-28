// The cat moves in page coordinates. Each destination belongs to a real
// book, a clear section of a ledge or the floor, even after a reflow.
window.sillCat = function sillCat(button, bookcase) {
  const { abs, min, max, round, hypot, sqrt, sign } = Math;
  const clamp = (n, a, b) => max(a, min(n, b));
  const ease = t => t * t * (3 - 2 * t);
  const mix = (a, b, t) => a + (b - a) * t;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = button.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const frame = ctx.createImageData(canvas.width, canvas.height);
  const pixels = new Uint32Array(frame.data.buffer);
  const pose = { direction: -1, stand: 0, stride: 0, trot: 0, view: 0, flight: 0, pitch: 0 };
  const sprite = window.createSillCat((u, v, color) => {
    // The shoulders rise on takeoff and the forepaws reach down first.
    const y = 23 + v + round(pose.pitch * u * pose.direction);
    pixels[y * canvas.width + 20 + u] = color;
  });
  let rows, floor, position, goal, action, fast, lastTap;
  let previous, raf, timer;

  function spot(surface, x, y = surface.y) {
    return { surface, x: clamp(x, surface.left, surface.right),
      y: surface === floor ? clamp(y, floor.y, floor.bottom) : surface.y };
  }
  function atX(row, x) {
    // Prefer the book directly under a click, including the wider volumes
    // at the bottom of a stack.
    const nearest = row.places.reduce((best, p) => {
      const distance = s => max(0, s.start - x, x - s.end);
      return distance(p) < distance(best) ? p : best;
    });
    return spot(nearest, x);
  }

  function layout(room) {
    if (!room) return;
    const byHeight = new Map();
    const wall = bookcase.getBoundingClientRect();
    for (const group of bookcase.querySelectorAll('.shelf li')) {
      const y = room.baseline(group) * 2;
      if (!byHeight.has(y)) byHeight.set(y, { y, places: [] });
      const row = byHeight.get(y);
      const stack = group.classList.contains('pile');
      for (const book of stack ? [group.firstElementChild] : group.children) {
        const r = book.getBoundingClientRect();
        const base = stack ? group.getBoundingClientRect() : r;
        // Keep paws on the top cover. The top of a tilted spine is offset
        // from its foot by the extra width of its rotated bounding box.
        const tilt = getComputedStyle(book).transform;
        const lean = tilt === 'none' ? 0 : sign(new DOMMatrix(tilt).b);
        const center = (r.left + r.right - lean * (r.width - book.offsetWidth)) / 2;
        const space = max(0, (book.offsetWidth - 48) / 2);
        const height = stack ? group.offsetHeight : book.offsetHeight;
        row.places.push({ book, row, start: base.left, end: base.right,
          left: center - space, right: center + space,
          y: y - round(height / 2) * 2 - (book.dataset.pages === 'left' && !stack ? 4 : 0) });
      }
    }
    rows = [...byHeight.values()].sort((a, b) => a.y - b.y);
    for (const row of rows) {
      row.places.sort((a, b) => a.start - b.start);
      let start = wall.left - 12;
      for (const p of row.places.slice()) {
        if (p.start - start >= 64) {
          row.places.push({ row, start, end: p.start, left: start + 27, right: p.start - 27, y: row.y });
        }
        start = p.end;
      }
    }
    floor = { left: 48, right: document.body.clientWidth - 48,
      y: min(room.ground * 2 + 12, document.body.offsetHeight - 18),
      bottom: document.body.offsetHeight - 18 };

    // Retain the chosen book across orientation and desktop/mobile changes.
    const places = rows.flatMap(row => row.places);
    const perch = goal?.surface.book || bookcase.querySelector('.nap').firstElementChild;
    const place = places.find(p => p.book === perch);
    if (goal && !goal.surface.row) {
      goal = spot(floor, goal.x, goal.y);
    } else if (place) {
      const old = goal?.surface;
      const fraction = old && old.right > old.left ? (goal.x - old.left) / (old.right - old.left) : .5;
      goal = spot(place, mix(place.left, place.right, fraction));
    }
    settle();
    wake();
  }

  function target(x, y) {
    const row = rows.find(r => y <= r.y + 32);
    return row ? atX(row, x) : spot(floor, x, y);
  }

  // Use intervening stacks as stepping stones on a long crossing. Descend
  // one shelf at a time and approach a climb from the floor below it.
  function nextSpot() {
    const a = position, b = goal;
    const from = a.surface.row, to = b.surface.row;
    const dx = b.x - a.x;
    if (!from && !to) return b;
    if (!from && abs(dx) > 115) return spot(floor, b.x - sign(dx) * 56);
    if (from && !to) {
      const lower = rows[rows.indexOf(from) + 1];
      return lower ? atX(lower, a.x + clamp(dx, -140, 140)) :
        spot(floor, a.x + clamp(dx, -140, 140), b.y);
    }
    if (from !== to) {
      const index = from ? rows.indexOf(from) : rows.length;
      const next = rows[index + sign(rows.indexOf(to) - index)];
      return next === to && abs(dx) <= 215 ? b : atX(next, a.x + clamp(dx, -160, 160));
    }
    if (abs(dx) > (fast ? 330 : 245)) {
      const dir = sign(dx);
      const choices = from.places.filter(p => p.book && p !== a.surface && p !== b.surface &&
        ((p.left + p.right) / 2 - a.x) * dir > 60 && (b.x - (p.left + p.right) / 2) * dir > 48);
      const ideal = a.x + dir * (fast ? 260 : 182);
      const cost = p => abs((p.left + p.right) / 2 - ideal) + (p.y - b.y) * .3;
      choices.sort((p, q) => cost(p) - cost(q));
      if (choices.length) {
        const p = choices[0];
        return spot(p, (p.left + p.right) / 2 - dir * 14);
      }
    }
    return b;
  }

  function settle() {
    position = goal;
    action = null;
    Object.assign(pose, { stand: 0, trot: 0, view: 0, airborne: false, landing: false, flight: 0, pitch: 0 });
  }

  function begin(kind, duration, end = position, extra = {}) {
    action = { kind, duration, start: position, end, elapsed: 0, stand: pose.stand,
      direction: pose.direction, stride: pose.stride, fast, ...extra };
  }

  function plan() {
    const next = nextSpot();
    const dx = next.x - position.x, dy = next.y - position.y;
    const distance = hypot(dx, dy);
    if (distance < 2) {
      position = next;
      if (next !== goal) return plan();
      if (pose.stand > 0) begin('sit', .24);
      else settle();
      return;
    }
    if (abs(dx) > 5 && sign(dx) !== pose.direction) {
      begin('turn', .21);
      return;
    }
    if (next.surface === position.surface) {
      if (pose.stand < .7) return begin('rise', .16);
      begin('walk', max(.16, distance / (fast ? 325 : 165)), next, { distance });
      return;
    }
    // Walk to the lip of a wide cover before taking off.
    const here = position.surface;
    const edge = dx > 0 ? here.right : here.left;
    if (here.row && abs(dx) > 100 && (edge - position.x) * sign(dx) > 22) {
      const end = spot(here, edge);
      if (pose.stand < .7) return begin('rise', .16);
      begin('walk', abs(end.x - position.x) / (fast ? 245 : 130), end,
        { distance: abs(end.x - position.x) });
      return;
    }
    begin('gather', fast ? .085 : .15, next);
  }

  function leap(end) {
    const dx = end.x - position.x, dy = end.y - position.y;
    // Ballistic flight with extra clearance over the higher landing.
    const clearance = clamp(abs(dx) * .24, 19, 72);
    let arc = (sqrt(clearance + max(0, -dy)) + sqrt(clearance + max(0, dy))) ** 2;
    if (position.surface.row === end.surface.row) {
      for (const p of end.surface.row.places) {
        if (!p.book || p === position.surface || p === end.surface) continue;
        const u = ((p.left + p.right) / 2 - position.x) / dx;
        if (u > .08 && u < .92)
          arc = max(arc, (position.y + dy * u - p.y + 12) / (u * (1 - u)));
      }
    }
    begin('jump', sqrt(2 * arc / (fast ? 2750 : 2050)), end, { arc });
  }

  function advance(dt) {
    const a = action;
    a.elapsed += dt;
    const t = min(1, a.elapsed / a.duration);
    const u = ease(t);
    pose.landing = pose.airborne = false;
    pose.pitch = pose.trot = pose.flight = pose.view = 0;
    if (a.kind === 'turn') {
      pose.view = t < .22 || t > .78 ? 1 : 2;
      pose.direction = t < .5 ? a.direction : -a.direction;
      pose.stand = min(a.stand, .45);
    } else if (a.kind === 'walk' || a.kind === 'jump') {
      const jump = a.kind === 'jump';
      const f = jump ? t : .6 * t + .4 * u;
      const lift = jump ? a.arc * t * (1 - t) : 0;
      position = { surface: a.start.surface,
        x: mix(a.start.x, a.end.x, f), y: mix(a.start.y, a.end.y, f) - lift };
      pose.stand = 1;
      pose.airborne = jump;
      pose.flight = jump ? t : 0;
      pose.trot = a.fast ? 1 : 0;
      if (jump) {
        const vertical = a.end.y - a.start.y - a.arc * (1 - 2 * t);
        const balance = Math.sin(Math.PI * t);
        pose.pitch = .36 * balance * Math.tanh(vertical / 100);
      } else {
        pose.stride = a.stride + a.distance * f / (a.fast ? 66 : 52);
      }
    } else {
      const stand = { rise: 1, sit: 0, gather: .6, land: .54 };
      pose.stand = mix(a.stand, stand[a.kind], u);
      pose.landing = a.kind === 'land' && t < .7;
    }
    if (t < 1) return;
    action = null;
    if (a.kind === 'gather') return leap(a.end);
    if (a.kind === 'jump' || a.kind === 'walk') position = a.end;
    if (a.kind === 'jump') return begin('land', .12);
    if (a.kind === 'turn') pose.view = 0;
    plan();
  }

  function render(seconds) {
    pixels.fill(0);
    pose.resting = !action && !still.matches;
    const { start, end } = position.surface;
    // A fully stretched cat needs 13 sprite pixels on either side.
    pose.roomy = position.surface === floor || min(position.x - start, end - position.x) >= 52;
    sprite.drawShelf(seconds, pose);
    ctx.putImageData(frame, 0, 0);
    if (!pose.airborne) {
      ctx.fillStyle = '#46200e54';
      ctx.fillRect(15, 24, 11, 1);
      if (position.surface === floor) {
        ctx.fillStyle = '#46200e32';
        ctx.fillRect(14, 25, 16, 1);
        ctx.fillRect(17, 26, 11, 1);
      }
    }
    const x = round(position.x) - 40;
    const y = round(position.y) - 68;
    button.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  }

  function tick(now) {
    if (document.hidden || !position) return;
    if (still.matches) settle();
    if (action) advance(clamp((now - previous) / 1000, 0, .05));
    previous = now;
    render(still.matches ? 0 : now / 1000);
    if (action) raf = requestAnimationFrame(tick);
    else if (!still.matches) timer = setTimeout(() => tick(performance.now()), 100);
  }
  function wake() {
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    previous = performance.now();
    tick(previous);
  }

  function send(destination, hurry) {
    goal = destination;
    fast = hurry;
    // A cat can redirect its feet on the ground, but must finish its arc.
    if (action?.kind !== 'jump' && action?.kind !== 'land') {
      action = null;
      plan();
    }
    wake();
  }

  document.addEventListener('click', event => {
    const prior = lastTap;
    lastTap = null;
    if (!position || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
        event.altKey || event.shiftKey || event.target.closest('a, .wallart') ||
        window.getSelection()?.isCollapsed === false) return;
    const { pageX: x, pageY: y } = event;
    const now = performance.now();
    const touch = event.pointerType === 'touch';
    // Keep the first destination even if the cat moves under the pointer.
    if (prior && hypot(prior.x - x, prior.y - y) < (touch ? 22 : 6) &&
        (now - prior.time < 350 || (!touch && event.detail >= 2))) {
      return send(goal, true);
    }
    lastTap = { x, y, time: now };
    if (event.target.closest('#sill-cat')) {
      const row = position.surface.row || rows[rows.length - 1];
      const spots = row.places.filter(p => p.book && p !== position.surface);
      const cost = p => abs(p.left - position.x - pose.direction * 165);
      spots.sort((a, b) => cost(a) - cost(b));
      const p = spots[0];
      send(spot(p, (p.left + p.right) / 2), false);
    } else {
      send(target(x, y), false);
    }
  });
  document.addEventListener('mousedown', e => {
    if (e.detail > 1 && !e.target.closest('a, .wallart')) e.preventDefault();
  });
  document.addEventListener('visibilitychange', wake);
  still.addEventListener('change', wake);
  return { layout };
};
