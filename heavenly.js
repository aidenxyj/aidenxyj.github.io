// Heavenly, looking across the lake. All drawing units are whole art pixels.
(() => {
  const canvas = document.getElementById('landscape');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const windowView = canvas.hasAttribute('data-window');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const { ceil, floor, max, min, round, sin } = Math;
  const clamp = (x, lo, hi) => max(lo, min(x, hi));
  const mix = (a, b, t) => a + (b - a) * t;
  function smooth(value) {
    const x = clamp(value, 0, 1);
    return x * x * (3 - 2 * x);
  }

  // The same speckles, tree shapes and snow banks persist through repaints.
  function noise(x, y) {
    let n = Math.imul(x, 1597334677) ^ Math.imul(y, 3812015801);
    n = Math.imul(n ^ (n >>> 16), 2246822519);
    n = Math.imul(n ^ (n >>> 13), 3266489917);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }

  function rolling(x, seed) {
    const i = floor(x);
    return mix(noise(i, seed), noise(i + 1, seed), smooth(x - i));
  }

  function colors(...hex) {
    return hex.map(c => new Uint32Array(new Uint8Array([
      c >> 16, (c >> 8) & 255, c & 255, 255
    ]).buffer)[0]);
  }

  const [white, frost, drift, shade, sky, blue, haze, slate, foothill, pine, ink] =
    colors(0xffffff, 0xeff8fd, 0xd9ecf8, 0xb6d4e9, 0xabd3ec, 0x80adcc,
      0x7294af, 0x4c728d, 0x385e73, 0x284e60, 0x1b3549);
  const [deep, cobalt, lake, turquoise, shallows] = colors(0x255683, 0x316b99, 0x4085ac, 0x599db6, 0x83bdd0);
  const [ginger, gingerDark, gingerLight, cream, ivory, innerEar, nose, eye, russet, furShadow] =
    colors(0xcf783e, 0x8e452f, 0xe9a36b, 0xe0cfc3, 0xf3e9da, 0xdf836b, 0x9a4b43, 0x37272b, 0xb65b36, 0xc4ad98);
  const [skiRed, skiLight] = colors(0xc45646, 0xfa9670);

  // Plan for the cat's whole body. A trunk blocks the route, while a
  // low bough is passable if no open trail leads to the destination.
  function snowfield(w, h, crest, trees, depth, owners, foreground) {
    const ground = new Uint8Array(w * h);
    const edge = min(13, floor(w * .18));
    for (let x = edge; x < w - edge; x++) {
      for (let y = foreground[x]; y < h - 2; y++) {
        const chest = (y - 8) * w + x;
        const covered = depth[chest - 5] > y || depth[chest] > y || depth[chest + 5] > y ||
          depth[chest - 5 * w] > y || depth[chest + 5 * w] > y;
        ground[y * w + x] = covered ? 1 : 2;
      }
    }
    for (const { x, y, size } of trees) {
      const width = 8 + ceil(size * .018);
      const radius = ceil(width / 2);
      for (let j = max(0, y - radius); j <= min(h - 1, y + radius); j++) {
        const r = ceil(width * Math.sqrt(1 - ((j - y) / (radius + .5)) ** 2));
        ground.fill(0, j * w + clamp(x - r, 0, w), j * w + clamp(x + r + 1, 0, w));
      }
    }

    function snow(x, y) {
      return x >= 0 && x < w && y >= crest[x] && y < h && !depth[y * w + x];
    }
    function safe(x, y, clearance = 1) {
      return x >= 0 && x < w && ground[y * w + x] >= clearance;
    }
    function visible(x, y) {
      return safe(x, y) && snow(x, y) && depth[(y - 9) * w + x] <= y;
    }
    function nearest(x, y) {
      if (visible(x, y)) return [x, y];
      let best = Infinity, point;
      for (let j = min(...crest); j < h; j++) {
        const dy = (j - y) ** 2;
        if (dy >= best) continue;
        for (let i = edge; i < w - edge; i++) {
          const d = (x - i) ** 2 + dy;
          if (d < best && visible(i, j)) {
            point = [i, j];
            best = d;
          }
        }
      }
      return point;
    }

    // A straight walk through the open usually needs no search at all.
    function clear(x, y, tx, ty, clearance) {
      const steps = ceil(Math.hypot(tx - x, ty - y) * 2);
      for (let i = 1; i < steps; i++) {
        if (!safe(round(mix(x, tx, i / steps)), round(mix(y, ty, i / steps)), clearance)) return false;
      }
      return true;
    }
    const parent = new Int32Array(w * h);
    const queue = new Int32Array(w * h);
    const steps = [-1, 1, -w, w];
    function search(start, goal, clearance = 1) {
      parent.fill(-1);
      parent[start] = start;
      queue[0] = start;
      let count = 1;
      for (let i = 0; i < count; i++) {
        const at = queue[i];
        if (at === goal) break;
        for (const step of steps) {
          const next = at + step;
          if (ground[next] >= clearance && parent[next] < 0) {
            parent[next] = at;
            queue[count++] = next;
          }
        }
      }
    }
    // Exclude any small pockets sealed off by trunks at the screen edges.
    const [cx, cy] = nearest(round(w / 2), round(h * .86));
    search(cy * w + cx);
    const visibleTrees = new Set();
    for (let i = 0; i < ground.length; i++) {
      if (parent[i] < 0) ground[i] = 0;
      if (owners[i]) visibleTrees.add(owners[i]);
    }

    function route(x, y, tx, ty) {
      if (!safe(x, y) || !safe(tx, ty)) return [];
      // Go around low branches when the detour is modest. Farther
      // uphill, pass behind the tree instead of circling the whole stand.
      if (safe(x, y, 2) && safe(tx, ty, 2)) {
        const open = trail(x, y, tx, ty, 2);
        if (open.length) {
          let cost = 0, ax = x, ay = y;
          for (const [bx, by] of open) {
            cost += Math.hypot(bx - ax, (by - ay) * 1.6);
            ax = bx;
            ay = by;
          }
          if (cost < Math.hypot(tx - x, (ty - y) * 1.6) + 24) return open;
        }
      }
      return trail(x, y, tx, ty, 1);
    }
    function trail(x, y, tx, ty, clearance) {
      if (clear(x, y, tx, ty, clearance)) return [[tx, ty]];
      const start = y * w + x, goal = ty * w + tx;
      search(start, goal, clearance);
      if (parent[goal] < 0) return [];
      const path = [];
      // Skip the stair steps of the grid, keeping just the turns around trees.
      for (let end = goal; end !== start;) {
        const ex = end % w, ey = floor(end / w);
        path.push([ex, ey]);
        end = parent[end];
        while (end !== start) {
          const p = parent[end];
          if (!clear(ex, ey, p % w, floor(p / w), clearance)) break;
          end = p;
        }
      }
      return path.reverse();
    }

    // Looking downhill from the near lip. A traverse across the run
    // stays level, and the banks rise above the grade toward the lake.
    const halfRun = y => w * (.08 + .105 * y / h);
    const bankEdge = (side, y) => w / 2 + side * halfRun(y);
    const bankSide = (x, y) => x < bankEdge(-1, y) ? -1 : x > bankEdge(1, y) ? 1 : 0;
    function elevation(x, y) {
      const floorHeight = .44 * y;
      const side = bankSide(x, y);
      if (!side) return floorHeight;
      const bank = side * (x - bankEdge(side, y)) / (w / 2 - halfRun(y));
      return floorHeight + min(.21 * w, .36 * h) * (.65 + .55 * y / h) * bank ** 1.55;
    }
    function skiMode(ax, ay, bx, by) {
      const rise = elevation(bx, by) - elevation(ax, ay);
      // Allow a little aiming error when traversing the same contour.
      const level = max(1, Math.hypot(bx - ax, (by - ay) * 1.6) * .08);
      return Math.abs(rise) <= level ? 'flat' : rise > 0 ? 'up' : 'down';
    }

    // Split the trip at each bank it crosses. The signed distance from
    // either straight edge varies linearly even on diagonal trips.
    function skiStops(ax, ay, bx, by) {
      const start = bankSide(ax, ay), end = bankSide(bx, by);
      if (start === end) return [];
      const stops = [];
      for (const side of [start, end]) {
        if (!side) continue;
        const a = ax - bankEdge(side, ay);
        const b = bx - bankEdge(side, by);
        const y = round(mix(ay, by, a / (a - b)));
        // Round inward so both ends of the traverse lie on the floor.
        // Stay on the floor if the exact crossing is blocked by a fir.
        for (let row = y; row < h - 2; row++) {
          const edge = bankEdge(side, row);
          let x = side < 0 ? ceil(edge) : floor(edge);
          if (row < foreground[x]) continue;
          while (side * (x - w / 2) > 0 && !safe(x, row, 2)) x -= side;
          if (!safe(x, row)) continue;
          // Don't change equipment for a bank crossing within a step
          // of either endpoint, e.g. the planted skis on narrow screens.
          if (Math.hypot(x - ax, (row - ay) * 1.6) >= 6 &&
              Math.hypot(x - bx, (row - by) * 1.6) >= 6) stops.push([x, row]);
          break;
        }
      }
      // A diagonal can run downhill across an edge. Give it one
      // continuous set of turns until the grade actually changes.
      return stops.filter(([x, y], i) => {
        const before = stops[i - 1] || [ax, ay];
        const after = stops[i + 1] || [bx, by];
        return skiMode(...before, x, y) !== skiMode(x, y, ...after);
      });
    }

    // Carve in the snow plane, then foreshorten the result just like the
    // cat's stride. Try the other edge or tighten the turns around firs.
    function carve(ax, ay, bx, by, clearance) {
      const vx = bx - ax, vy = (by - ay) * 1.6;
      const length = Math.hypot(vx, vy);
      if (!length) return [];
      const cycles = max(1, round(length / 235));
      const width = min(40, .17 * length / cycles) * smooth(length / 58);
      const count = ceil(length * 2.5);
      const path = [];
      function attempt(scale, inset = false, start = 0, end = 1) {
        path.length = 0;
        for (let i = 1; i < count; i++) {
          const t = i / count;
          const u = clamp((t - start) / (end - start), 0, 1);
          const wave = sin(u * 2 * Math.PI * cycles);
          // Ease out of the last turn parallel to the straight glide.
          const exit = min(1, (1 - u) * cycles * 4);
          const turn = inset ? 1.2 * wave * wave + .2 * sin(Math.PI * u) ** 2
            : wave * exit * (2 - exit);
          const bend = width * (end - start) * scale * turn;
          const x = mix(ax, bx, t) - vy / length * bend;
          const y = mix(ay, by, t) + vx / length * bend / 1.6;
          if (!safe(round(x), round(y), clearance)) return null;
          path.push([x, y]);
        }
        path.push([bx, by]);
        return path;
      }

      if (width < 1) return attempt(0);
      // When a centred S would cross the crest or the bottom edge,
      // swing both arcs into the open snow before shrinking them.
      const margin = min(ay - foreground[round(ax)], by - foreground[round(bx)], h - 3 - max(ay, by));
      for (const scale of [1, .67, .34]) {
        const centered = attempt(scale) || attempt(-scale);
        if (centered) return centered;
        if (margin < width) {
          const inset = attempt(scale, true) || attempt(-scale, true);
          if (inset) return inset;
        }
      }
      // A trunk at either end can require a short straight approach.
      if (clearance === 2) return null;
      for (const scale of [1, -1, .55, -.55]) {
        const partial = attempt(scale, true, .2) || attempt(scale, true, 0, .8);
        if (partial) return partial;
      }
      return attempt(0);
    }

    function skiRoute(ax, ay, bx, by, corners = route(round(ax), round(ay), bx, by)) {
      const open = carve(ax, ay, bx, by, 2);
      if (open) return open;
      // Reuse the safe gaps between trunks. Even a run that starts under
      // low branches can open into wide turns farther down the slope.
      const path = [];
      for (const [x, y] of corners) {
        const leg = carve(ax, ay, x, y, 2) || carve(ax, ay, x, y, 1);
        if (!leg) return null;
        path.push(...leg);
        ax = x;
        ay = y;
      }
      return path;
    }
    // Overlapping trees share space, but each visible needle still has
    // a single owner. Edge trees use the first reachable fork in frame.
    const perches = [];
    for (const { id, x: trunk, y, size, branches } of trees) {
      if (!branches || !visibleTrees.has(id)) continue;
      const x = clamp(trunk, 5, w - 6);
      const tip = y - size;
      const side = x < w / 2 ? 1 : -1;
      const base = min(h - 5, y + 3);
      let approach, best = Infinity;
      for (let j = base - 10; j <= min(h - 3, base + 9); j++) {
        for (let step = 9; step <= 24; step++) {
          const i = x + side * step;
          if (!safe(i, j)) continue;
          const cost = Math.abs(step - 12) + Math.abs(j - base) +
            (safe(i, j, 2) ? 0 : 12) + (depth[(j - 9) * w + i] > j ? 12 : 0) + (snow(i, j) ? 0 : 5);
          if (cost < best) {
            best = cost;
            approach = [i, j];
          }
        }
      }
      approach ??= nearest(x + side * 12, base);
      perches.push({ id, x, trunk, y, tip, side, approach, branches });
    }

    const byId = new Map(perches.map(p => [p.id, p]));
    const tips = perches.filter(p => p.trunk >= 0 && p.trunk < w &&
      owners[p.tip * w + p.trunk] === p.id);
    function treeAt(x, y) {
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      const id = owners[y * w + x];
      if (id) return byId.get(id);
      // Keep a little tolerance around exposed tips without stealing
      // snow clicks between closely spaced trees.
      let nearestTip, best = 26;
      for (const p of tips) {
        const d = (x - p.trunk) ** 2 + (y - p.tip) ** 2;
        if (d < best && d <= ((p.y - p.tip) * .12) ** 2) {
          nearestTip = p;
          best = d;
        }
      }
      return nearestTip;
    }

    // Pick a foothold on an actual bough. Leave room for the cat's paws
    // on either side, even if the click landed on the very end of a twig.
    function perchAt(tree, px, py) {
      const { id, x, trunk, y, tip, side, approach, branches } = tree;
      const direction = Math.abs(px - x) < 3 ? side : Math.sign(px - x);
      let best = Infinity, goal;
      for (const { dir, ridge } of branches) {
        const room = dir > 0 ? w - 1 - x : x;
        const inset = (x - trunk) * dir;
        if (room < 13 || ridge.length < inset + 4) continue;
        const offset = clamp((px - x) * dir, 3, min(room - 10, max(3, ridge.length - inset - 4)));
        const seatX = x + dir * offset;
        // Nest the belly just inside the needles rather than balancing on
        // their outermost pixel. Narrow tips are a last resort.
        const seatY = ridge[inset + offset] + 1;
        if (seatY < tip + 10 || seatY > approach[1] - 7) continue;
        const narrow = max(0, 8 - ridge.length);
        // Prefer a fork where the cat can look out past the next tree.
        const hidden = depth[(seatY - 7) * w + seatX + 4 * dir] > y;
        const cost = (seatX - px) ** 2 + (seatY - py) ** 2 + (dir === direction ? 0 : 256) +
          (hidden ? 120 : 0) +
          narrow * narrow * 28 + (owners[seatY * w + seatX] === id ? 0 : 30);
        if (cost < best) {
          best = cost;
          const forkY = clamp(ridge[inset + 3] + 1, seatY - round((offset - 3) * .6), seatY);
          goal = { id, x, y, tip, side, approach, seatX, seatY, forkY, click: [px, py] };
        }
      }
      if (goal) return goal;
      // If the trunk is beyond the edge, stay on the visible side.
      const seatX = x + side * 3;
      const seatY = clamp(py, tip + 10, approach[1] - 7);
      return { id, x, y, tip, side, approach, seatX, seatY, forkY: seatY, click: [px, py] };
    }
    return { safe, snow, nearest, route, perches, treeAt, perchAt, skiMode, skiRoute, skiStops, elevation };
  }

  function landscape(restore) {
    const rect = canvas.getBoundingClientRect();
    // During a resize the page can briefly collapse to a single pixel.
    // Keep the last usable scene so the cat and its equipment stay put.
    if (rect.width < 64 || !rect.height) return scene;
    const title = document.querySelector('.home h1').getBoundingClientRect();
    const links = document.querySelector('.home nav').getBoundingClientRect();
    // Two CSS pixels per art pixel, with a cap on work for very large displays.
    const scale = max(2, ceil(Math.sqrt(rect.width * rect.height / 1000000)));
    const w = canvas.width = ceil(rect.width / scale);
    const h = canvas.height = ceil(rect.height / scale);
    const top = (title.top - rect.top) * h / rect.height;
    const bottom = (links.bottom - rect.top) * h / rect.height;
    const margin = (title.left - rect.left) * w / rect.width;
    return render(w, h, top, bottom, margin, rect, restore);
  }

  function render(w, h, top, bottom, margin, rect, restore) {
    const frame = ctx.createImageData(w, h);
    const pixels = new Uint32Array(frame.data.buffer);
    // Fit the whole lake and both banks above the start of the bio.
    const shore = round(top * .337);
    const lakeHeight = top * .308;
    const relief = min(shore * .704, w * .235);
    let seed = 0;
    const rand = () => noise(++seed, 17);

    const depth = new Uint16Array(w * h);
    const owners = new Uint16Array(w * h);
    let treeId, treeBase = null;
    function dot(x, y, color) {
      x = round(x);
      y = round(y);
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      pixels[y * w + x] = color;
      if (treeBase) {
        depth[y * w + x] = treeBase;
        owners[y * w + x] = treeId;
      }
    }

    function stripe(x, y, width, color) {
      y = round(y);
      const a = max(round(x), 0), b = min(round(x + width), w);
      if (y < 0 || y >= h || b <= a) return;
      pixels.fill(color, y * w + a, y * w + b);
      if (treeBase !== null) {
        depth.fill(treeBase, y * w + a, y * w + b);
        owners.fill(treeBase ? treeId : 0, y * w + a, y * w + b);
      }
    }

    function polygon(points, fillSpan) {
      const ys = points.map(p => p[1]);
      for (let y = max(0, ceil(min(...ys))); y <= min(h - 1, max(...ys)); y++) {
        const edges = [];
        let [x0, y0] = points[points.length - 1];
        for (const [x1, y1] of points) {
          if ((y0 > y) !== (y1 > y)) edges.push(mix(x0, x1, (y - y0) / (y1 - y0)));
          x0 = x1;
          y0 = y1;
        }
        edges.sort((a, b) => a - b);
        for (let i = 0; i < edges.length; i += 2) {
          const start = max(0, round(edges[i]));
          const end = min(w, round(edges[i + 1]));
          if (end > start) fillSpan(y, start, end);
        }
      }
    }

    // Long horizontal breaks in a winter sky.
    const skyMask = new Uint8Array(w * shore).fill(1);
    pixels.fill(sky);
    for (let y = 0; y < shore; y++) {
      for (let x = 0; x < w; x++) {
        const band = y / shore + rolling(x / 56, 7) * .05 + noise(x, y) * .025;
        if (band > .17) dot(x, y, band > .33 ? drift : shade);
      }
    }
    function cloud(cx, y, length, height) {
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const thickness = sin(t * Math.PI) * height;
        const crest = rolling(i / (height * 2.5), y) + .3 * rolling(i / 5, y);
        const base = y + round(rolling(i / 23, y) * height * .36);
        const upper = round(base - thickness * (.32 + .78 * crest));
        for (let j = upper; j <= base; j++) {
          const underside = j === base && j > upper;
          const x = round(cx + i);
          if (underside && x >= 0 && x < w) skyMask[j * w + x] = 2;
          dot(x, j, underside ? drift : j < base - thickness * .34 ? white : frost);
        }
        if (rand() < .055) stripe(cx + i, base + 2 + rand() * 2, rand() * 11, frost);
      }
    }
    cloud(-w * .08, round(shore * .15), w * .36, shore * .083);
    cloud(w * .32, round(shore * .25), w * .22, shore * .04);
    cloud(w * .60, round(shore * .19), w * .35, shore * .105);
    cloud(w * .83, round(shore * .29), w * .25, shore * .046);

    // Hand-drawn ridgelines and folds. Crop the sides on a portrait screen.
    const sx = max(w / 460, relief / 68);
    const sy = relief / 50;
    const skyline = new Uint16Array(w).fill(shore);
    function rock(color, ...path) {
      const points = [];
      for (let i = 0; i < path.length; i += 2) {
        points.push([w / 2 + (path[i] - 230) * sx, shore - relief + path[i + 1] * sy]);
      }
      polygon(points, (y, start, end) => {
        pixels.fill(color, y * w + start, y * w + end);
        // Keep the sky and clouds out of the reflection.
        for (let x = start; x < end; x++) skyline[x] = min(skyline[x], y);
      });
    }
    rock(shade, -5,20, 10,16, 13,17, 29,11, 34,12, 40,9, 61,21, 89,20,
      133,17, 149,11, 159,13, 170,8, 189,17, 218,18, 229,14, 239,15,
      254,9, 264,11, 276,7, 302,19, 351,14, 384,9, 399,17, 413,14, 433,21,
      458,11, 468,15, 468,50, -5,50);
    rock(white, -5,15, 12,11, 19,12, 28,15, 33,15, 46,19, 58,15, 64,16,
      74,11, 78,12, 85,8, 90,5, 94,7, 98,5, 101,4, 104,6, 108,6, 113,10, 119,8, 123,10, 133,17, 141,15,
      148,18, 162,18, 173,13, 182,13, 189,9, 198,10, 210,17, 217,16, 230,21,
      242,18, 249,18, 257,13, 266,14, 274,9, 277,10, 286,5, 292,6, 300,1,
      307,3, 312,7, 317,6, 323,10, 329,10, 342,17, 352,18, 366,13, 372,14,
      380,10, 389,12, 404,19, 421,21, 439,15, 449,17, 467,10, 467,51, -5,51);
    rock(blue, -5,17, 12,11, 6,17, 24,14, 19,18, 35,16, 51,22, 39,33, -5,41);
    rock(shade, 13,32, 30,22, 45,22, 64,16, 56,22, 76,14, 47,37, 13,44);
    rock(haze, 101,4, 104,6, 108,6, 113,10, 120,9, 131,16, 128,18, 141,15, 148,18, 163,19,
      136,34, 141,29, 124,27, 111,18, 118,28, 105,19, 98,10);
    rock(shade, 101,4, 90,14, 92,10, 77,24, 79,19, 60,33, 78,29, 68,40, 98,27,
      91,29, 99,20, 94,22, 97,12, 111,22);
    rock(white, 119,9, 124,15, 122,14, 134,25, 121,19, 123,22, 115,15);
    rock(slate, 102,6, 108,7, 107,9, 113,12, 108,11, 111,17, 106,14, 107,16, 102,11);
    rock(blue, 188,10, 198,10, 210,17, 216,16, 231,22, 241,19, 237,31, 208,37,
      211,28, 201,20, 201,24, 192,16, 185,19);
    rock(shade, 181,13, 171,23, 173,18, 144,34, 128,36, 163,23, 153,30);
    rock(shade, 298,3, 286,16, 287,12, 262,27, 274,15, 247,31, 253,23, 220,37,
      254,38, 272,32, 265,40, 292,23, 285,25, 296,12, 304,18);
    rock(haze, 300,1, 304,3, 306,2, 310,5, 312,7, 317,6, 323,10, 329,10, 342,17, 355,20,
      364,25, 353,24, 383,39, 352,38, 332,29, 339,36, 318,24, 320,29, 307,16);
    rock(white, 307,4, 316,11, 317,7, 326,16, 323,15, 338,25, 325,20, 328,24);
    rock(slate, 301,2, 310,9, 308,9, 323,22, 312,15, 315,19, 305,12);
    rock(blue, 380,10, 391,13, 403,19, 420,21, 427,24, 446,19, 466,12,
      466,41, 391,39, 364,29, 383,30, 371,20, 388,26);
    rock(shade, 380,11, 367,22, 370,18, 348,27, 358,19, 369,14);
    rock(shade, 434,19, 419,28, 441,22, 434,28, 466,17, 466,12, 447,19);

    // Narrow spurs divide the sunlit bowls. Snow runs farther down
    // gullies than the exposed ribs on the shaded side of each pass.
    rock(drift, 42,22, 60,16, 55,21, 63,19, 43,32, 51,24, 31,32);
    rock(blue, 90,6, 92,7, 96,14, 93,12, 94,17, 88,11);
    rock(frost, 90,9, 85,17, 89,15, 80,26, 84,23, 76,30, 89,24, 88,21, 92,18);
    rock(drift, 98,14, 91,26, 95,24, 81,38, 99,29, 97,34, 108,25, 104,26);
    rock(white, 101,12, 104,18, 102,17, 107,24, 101,21, 96,27);
    rock(shade, 103,15, 110,23, 108,22, 119,33, 110,28, 113,32, 102,22);
    rock(blue, 119,20, 128,24, 126,21, 141,28, 130,27, 132,30);
    rock(slate, 124,12, 129,15, 131,18, 137,17, 145,20, 139,20, 142,23, 133,19);
    rock(drift, 187,15, 175,25, 178,20, 166,28, 157,35, 183,26, 178,31, 193,23);
    rock(haze, 191,11, 200,14, 198,15, 210,21, 206,21, 220,30, 203,24);
    rock(shade, 209,17, 218,23, 217,21, 228,26, 219,25, 222,29);
    rock(blue, 275,12, 268,21, 272,18, 269,23, 277,16, 276,17, 281,13);
    rock(drift, 298,7, 289,20, 280,24, 284,23, 268,37, 294,27, 291,33, 303,23, 300,21);
    rock(shade, 299,9, 304,18, 303,15, 309,23, 306,22, 314,30, 305,26, 302,20, 295,24);
    rock(frost, 290,18, 288,24, 291,22, 281,35, 277,34, 283,27, 280,29);
    rock(blue, 317,15, 325,18, 327,21, 338,25, 334,25, 350,34, 332,29);
    rock(slate, 321,10, 330,11, 338,15, 333,15, 335,19, 328,14, 326,16);
    rock(shade, 325,14, 332,19, 331,17, 341,21, 344,27, 336,22, 338,25);
    rock(drift, 377,17, 367,24, 358,26, 370,27, 368,30, 384,27);
    rock(haze, 385,12, 396,16, 401,23, 398,21, 405,31, 395,25, 397,28);
    rock(shade, 424,24, 411,29, 415,26, 398,33, 401,35, 417,34);

    // Broken edges along the snow line, then two layers of forest across the water.
    const peaks = pixels.slice(0, w * shore);
    for (let x = 0; x < w; x++) {
      const bank = shore - relief * (.213 + .14 * sin(x / w * 17 + 1) + .11 * rolling(x / 17, 4) + .048 * rolling(x / 47, 15));
      const woods = shore - relief * (.085 + .13 * rolling(x / 33, 22) + .032 * sin(x / 9));
      for (let y = floor(shore - relief); y < shore; y++) {
        const j = y * w + x;
        const n = noise(x, y);
        const edge = (rolling(x / 4 + y * .16, 5) - .5) * 2.05 + (n - .5) * 1.22
          + (rolling(x / 12 - y * .1, 17) - .5) * 1.65;
        const row = clamp(round(y + edge * min(1, sy)), 0, shore - 1);
        pixels[j] = peaks[row * w + x];
        if (row >= skyline[x]) skyMask[j] = 0;
        if (y > bank + (n - .5) * 3) {
          const spur = rolling(x / 12 + y * .23, 12) + .22 * n;
          pixels[j] = spur < .29 && y < bank + relief * .13 ? blue : haze;
        }
        if (y > woods - noise(x, 14) * 2) pixels[j] = slate;
        if (y >= shore - 2 && noise(x, y) < .34 && rolling(x / 26, y) > .5) pixels[j] = blue;
      }
    }

    // From high on the slope the bay is mostly open blue, with a narrow
    // shelf of turquoise water where it meets the near forest.
    const rise = min(top, w * .56);
    const waterline = x => {
      const u = x / w;
      return shore + lakeHeight * (.455 + .54 * smooth((u + .03) / .58)
        + .023 * sin(21 * u) + .012 * sin(37 * u));
    };
    const ripples = [];
    for (let y = shore; y < shore + lakeHeight; y++) {
      const depth = (y - shore) / lakeHeight;
      const wind = (rand() - .5) * .046;
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const wave = wind + (rolling(x / 18, y) - .5) * .091;
        const band = depth + wave + .063 * sin(u * 9 + depth * 3) + .046 * rolling(u * 23 + wave, 75);
        const distance = (waterline(x) - y) / lakeHeight + wave;
        const shelf = .027 + .034 * rolling(x / 47, 3) + .016 * sin(u * 15);
        let color = band < .105 ? lake : band < .32 ? cobalt : deep;
        if (band > .55 + .03 * sin(8 * u)) color = cobalt;
        if (distance < shelf + .045) color = lake;
        if (distance < shelf) color = turquoise;
        if (distance < shelf * .47) color = shallows;
        dot(x, y, color);
      }
      for (let i = 0; i < w / 60; i++) {
        const x = floor(rand() * w);
        const len = 1 + floor(rand() * 7);
        if (y >= waterline(x) - 3) continue;
        const color = pixels[y * w + x];
        stripe(x, y, len, color === deep ? cobalt : color === cobalt ? lake : turquoise);
        if (rand() < .185) ripples.push({ x, y, phase: rand() * 7, len });
      }
    }

    // The left headlands overlap in the haze. A few rows of firs are
    // just visible above the little snow shelves at the water's edge.
    const [firShade, firLight, farFir] = colors(0x34576f, 0x436983, 0x577f99);
    const headlands = new Int16Array(w);
    function headland(span, level, height, dark, mid, light) {
      const width = round(w * span);
      const base = shore + lakeHeight * level;
      const seed = round(base);
      for (let x = 0; x < width; x++) {
        const t = x / width;
        const clump = rolling(x / 6, seed);
        const bank = round(base + lakeHeight * (.022 * rolling(t * 6, seed + 1) - .036 * t));
        const contour = 1 - .67 * smooth((t - .07) / .56) - .33 * smooth((t - .58) / .42);
        const canopy = (.14 * clump + .18 * noise(x, seed) + .18 * (rolling(t * 7, seed) - .5));
        const crest = round(bank - rise * height * (contour + canopy * (1 - t ** 3)));
        headlands[x] = bank - shore + 1 + round(.8 * (bank - crest));
        for (let y = crest; y <= bank; y++) {
          const d = (y - crest) / max(1, bank - crest);
          const grove = rolling(x / 9 - d, seed + 2) + .5 * noise(x, seed + 3);
          const sun = grove + .25 * noise(x, y) - .55 * d;
          dot(x, y, sun > 1.18 ? light : sun > .57 ? mid : dark);
        }
        // Break up the reflection with horizontal ripples and leave
        // little slivers of snow on the sheltered points.
        if (rolling(x / 8, seed + 4) + .15 * noise(x, bank) > .79) {
          dot(x, bank, clump > .62 ? blue : haze);
        }
        const reflection = min(bank - crest, lakeHeight * .11);
        for (let i = 1; i < reflection; i++) {
          if (rolling(x / 7, bank + i) > i / reflection) dot(x, bank + i, i === 1 ? dark : deep);
        }
      }
    }
    headland(.235, .055, .073, firLight, slate, farFir);
    headland(.165, .17, .082, firShade, foothill, slate);

    function fir(x, ground, height, near, branches) {
      const tip = ground - height;
      const dark = near ? ink : pine;
      const width = height * (.146 + .057 * noise(treeId, 4));
      const taper = .69 + .31 * noise(treeId, 9);
      const skirt = height * (.784 + .093 * noise(treeId, 16));
      const layers = max(2, round(skirt / (3 + .024 * height)));
      const step = skirt / layers;
      const trunk = max(1, round(height * .025));
      for (let i = 0; i < height; i++) {
        const r = floor((trunk - 1) * i / height + .45);
        stripe(x - floor(r / 2), tip + i, r + 1, dark);
        if (r && i > skirt * .83) dot(x - floor(r / 2), tip + i, foothill);
      }

      // Work from the oldest boughs up. Each whorl has shorter shoots
      // toward the viewer, breaking up the silhouette across the trunk.
      for (let i = layers; i > 0; i--) {
        const t = i / layers;
        const spread = width * (.025 + .975 * t ** taper);
        const base = tip + (i - .43 + .46 * (noise(treeId, i + 20) - .5)) * step;
        for (const side of [-1, 1, 0]) {
          const key = treeId * 137 + i * 3 + side;
          const front = !side;
          if (front && (spread < 3 || noise(key, 12) < .24)) continue;
          const dir = side || (noise(key, 1) < .55 ? -1 : 1);
          const reach = front ? .18 + .32 * noise(key, 2) : .69 + .5 * noise(key, 2);
          const len = max(1, round(spread * reach));
          const y = base + step * (front ? .43 : .78 * (noise(key, 3) - .5));
          const sag = front ? step * .78 : len * (.19 + .37 * noise(key, 4) + .26 * (1 - t));
          const lift = front ? 0 : len * (.025 + .116 * noise(key, 6));
          const sun = dir < 0;
          const glow = near ? (sun ? foothill : pine) : (sun ? slate : foothill);
          const snow = noise(key, 7) + (sun ? .33 : .02);
          // The cat rests on the same ridges that carry the snow.
          const ridge = branches && !front ? [] : null;
          for (let j = 0; j <= len; j++) {
            const a = j / len;
            const px = x + dir * j;
            const tuft = rolling(j / 2, key);
            const spray = noise(j, key);
            // Loaded limbs bow, with the last few needles turning up.
            const end = a ** 4;
            const center = y + sag * a - lift * end;
            const mass = min(step, i * 1.7) * (.22 + .82 * tuft) * (1 - end * .7);
            const top = max(tip + 1 + j, round(center - mass * .64 - noise(key, j + 50) * 1.35));
            const low = min(ground - 1, max(top, round(center + mass * (.13 + .7 * spray))));
            if (ridge) ridge.push(top);
            const cap = snow + 1.22 * tuft - .98 - .52 * (1 - a);
            const cover = cap > 0 && j > 0 && len > 1 ? ceil(cap * mass * .74) : 0;
            for (let k = top; k <= low; k++) {
              const d = k - top;
              let color = k > center + tuft * .75 || a < .15 ? dark : glow;
              if (d < cover) {
                const bright = d === 0 && cap > .54;
                color = sun ? (bright ? frost : shade) : (bright ? blue : haze);
              } else if (d === cover && tuft > .46) color = sun ? haze : foothill;
              dot(px, k, color);
            }
          }
          if (ridge) branches.push({ dir, ridge });
        }
      }
      dot(x, tip, shade);
    }

    function hillside(edge, color) {
      for (let x = 0; x < w; x++) {
        for (let y = round(edge(x)); y < h; y++) pixels[y * w + x] = color;
      }
    }

    // At this distance only the pointed crowns and occasional lit branches
    // stand out. Vary the height across each stand and break up the edge.
    function woods(base, height, color, light, seed) {
      hillside(base, color);
      for (let x = 0; x < w;) {
        const size = max(1, round(height * (.45 + .76 * rolling(x / 13, seed)) * (.41 + .72 * rand())));
        const r = max(1, round(size * (.14 + .11 * rand())));
        const tip = round(base(x)) - size;
        for (let j = 0; j <= size; j++) {
          const spread = floor(r * j / size + rand() * .9);
          stripe(x - spread, tip + j, spread * 2 + 1, color);
          if (spread && j < size * .75 && rand() < .36) dot(x - spread, tip + j, light);
        }
        x += 1 + floor(r * (.34 + rand() * 1.12));
      }
    }

    // Small inlets in the exposed left bank. Keep the forest on its
    // original contour and let the strip of snow widen at the points.
    const exposed = x => 1 - smooth((x / w - .26) / .125);
    const shoreline = Float64Array.from({ length: w }, (_, x) => {
      const u = x / w;
      const left = exposed(x);
      const coast = waterline(x);
      if (!left || !window.createLake) return coast;
      const cove = (rolling(u * 26, 108) - .5) * min(5, rise * .029);
      const rocks = 1.55 * (rolling(x / 6, 110) - .5) + .85 * (rolling(x / 2.4, 112) - .5);
      return coast + left * (cove + rocks);
    });
    hillside(x => shoreline[x], shade);
    // Breaks in the snow reveal patches of blue-gray rock at the water.
    for (let x = 0; window.createLake && exposed(x) > 0; x++) {
      const y = round(shoreline[x]);
      const point = waterline(x) - shoreline[x];
      const stone = rolling(x / 7, 114) + .29 * noise(x, 115);
      const shelf = rolling(x / 4, 116) + .19 * noise(x, 117);
      if (stone < .82) dot(x, y, stone < .34 ? haze : blue);
      if (stone < .4 && shelf < .65) dot(x, y + 1, blue);
      if (stone < .23 && shelf < .48) dot(x, y, slate);
      if (shelf > .74 && point > -.35) dot(x, y + 1, drift);
      if (point > 1 && shelf > .91) dot(x, y + 2, drift);
    }
    const bank = x => waterline(x) + rise * (.026 + .018 * rolling(x / 20, 3));
    woods(bank, rise * .023, haze, blue, 3);
    for (let x = 0; x < w; x++) {
      const start = round(bank(x));
      for (let y = start; y < start + rise * .15; y++) {
        const row = y * 30 / rise;
        const i = floor(row);
        const u = x / 19;
        const field = mix(rolling(u, i), rolling(u, i + 1), smooth(row - i));
        const sun = field + .21 * noise(x, y) + .24 * rolling(x / 6, y);
        if (sun > .77) dot(x, y, sun > 1.05 ? shade : blue);
      }
    }
    woods(x => bank(x) + rise * (.052 + .05 * rolling(x / 49, 31)), rise * .036, slate, haze, 31);

    // Overlapping blue foothills beyond the opening in the snow.
    const ridge = x => {
      const u = x / w;
      return top * .651 + rise * (-.041 * smooth((u - .17) / .54)
        + .044 * sin(u * 9.3 - .25) + .03 * rolling(u * 8, 34));
    };
    woods(ridge, rise * .036, foothill, slate, 7);

    // Record the silhouette on the near side of the trail's last bend.
    // The cat passes behind these crowns, in front of the opposite bank.
    const trailCover = new Uint16Array(w).fill(h);
    const bendY = top * .735;

    // A few overlapping groups keep the headland from reading as a
    // solid strip of blue, especially where it shows through the gap.
    const [distantFir, sunlitFir] = colors(0x325469, 0x44687e);
    for (let x = 0; x < w;) {
      const group = rolling(x / 12, 93);
      const height = max(2, round(rise * (.028 + .05 * group) * (.65 + .65 * noise(x, 94))));
      const y = ridge(x) + height * (.55 + .9 * noise(x, 95));
      crown(x, y, height, group > .47 ? distantFir : foothill, sunlitFir, null);
      x += 1 + floor(height * (.21 + .31 * noise(x, 96)));
    }

    // A shallower shoulder on the left opens up the view of the bay.
    const leftShoulder = x => 1 - smooth(x / (.29 * w));
    const snow = x => {
      const u = x / w;
      return top * (.922 - .23 * (1 - smooth((u + .03) / .47))
        - .18 * smooth((u - .39) / .61) + .013 * sin(u * 25)
        - .008 * sin(u * 43) * leftShoulder(x)
        + .01 * (rolling(u * 16, 51) - .5));
    };
    const crest = Uint16Array.from({ length: w }, (_, x) => round(snow(x)));

    // At lake distance a fir is just a spire and a few uneven tiers.
    // Keep a broken line of sun on the left, with deeper shade below.
    function crown(x, y, height, dark, light, cap) {
      const tip = round(y) - height;
      const width = height * (.177 + .108 * noise(x, tip));
      const step = max(2, height * (.128 + .078 * noise(x, tip + 2)));
      const lean = (noise(x, tip + 4) - .5) * height * .1;
      const phase = noise(x, tip + 5);
      for (let j = 0; j <= height; j++) {
        const row = tip + j;
        const t = j / height;
        const axis = x + round((1 - t) * lean);
        const reach = width * t ** .83 * (1 - .39 * smooth((t - .91) / .15));
        const layer = j / step + phase;
        const tier = layer % 1;
        const branch = noise(x + tip, floor(layer));
        const l = round(reach * (.24 + .62 * tier + .25 * branch + .25 * noise(x, row)));
        const r = round(reach * (.22 + .69 * ((tier + .31) % 1) + .36 * noise(row, x)));
        stripe(axis - l, row, l + r + 1, dark);
        if (y >= bendY && x < w / 2) {
          for (let i = max(0, axis - l); i <= min(w - 1, axis + r); i++) {
            trailCover[i] = min(trailCover[i], row);
          }
        }
        if (l && tier > .18 && t < .95) {
          const span = ceil(l * (.31 + .42 * branch));
          stripe(axis - l, row, span, light);
          if (cap && tier > .6 && branch > .29) {
            stripe(axis - l + 1, row - 1, ceil(span * .7), cap);
          }
        }
        if (r > 1 && tier > .38 && tier < .67 && branch > .48) stripe(axis + 1, row, r - 1, light);
      }
    }

    const forestScale = clamp(rise * .116, 7, 30);
    const limit = x => min(ridge(x), waterline(x) + 3 + forestScale *
      (.47 * rolling(x / 24, 2) + .68 * leftShoulder(x)));
    const gap = x => max(0, crest[x] - limit(x));
    // A break in the trees winds downhill and narrows toward the shore.
    const trailCenter = t => .32 + .18 * smooth(t * 1.69) - .032 * sin(9.6 * t);
    function opening(x, y) {
      const t = (y / top - .583) / .34;
      const width = .028 + .063 * t + .014 * sin(16 * t + .8);
      return (width - Math.abs(x / w - trailCenter(t))) * w;
    }
    function stand(distance, fraction, seed, dark) {
      const group = [];
      for (let x = 0; x < w;) {
        const d = rolling(x / 18, seed);
        const size = forestScale * fraction * (.43 + .87 * d) * (.66 + .64 * noise(x, seed));
        const t = distance + .38 * (rolling(x / 31, seed + 1) - .5) + .16 * noise(x, seed + 2);
        const y = min(crest[x] - 2, limit(x) + gap(x) * t);
        const height = round(min(size, y - limit(x) + forestScale * .24 * noise(x, seed + 3)));
        if (height >= 3 && gap(x) > forestScale * .4 && (distance < .4 || opening(x, y) < (.04 + .24 * d) * size)) {
          const sun = rolling(x / 8, seed + 4) > .64;
          const light = sun || dark === foothill ? slate : foothill;
          group.push([x, y, height, sun ? foothill : dark, light, noise(x, seed + 6) < .39 ? haze : null]);
        }
        x += 1 + floor(size * (.16 + .24 * noise(x, seed + 9)));
      }
      group.sort((a, b) => a[1] - b[1]);
      for (const tree of group) crown(...tree);
    }
    stand(.19, .45, 88, pine);
    stand(.33, .54, 19, foothill);
    for (let x = 0; x < w; x++) {
      for (let y = round(limit(x)) + 1; y < crest[x]; y++) {
        const distance = opening(x, y);
        const t = (y / top - .583) / .34;
        const bank = 3 * (rolling(y / 4, 17) - .5) + noise(x, y) - .5
          + forestScale * .62 * (rolling(x / 9, 215) - .36);
        if (distance + bank < 0) continue;
        const plane = t + .066 * sin(x / w * 42 + t * 7) + .09 * rolling(x / 13, y) + .04 * noise(x, y);
        const light = plane - .12 * (1 - smooth(distance / (w * .04)));
        dot(x, y, light < .11 ? haze : light < .456 ? blue : light < .69 ? shade : light < .89 ? drift : frost);
      }
    }
    stand(.43, .53, 24, foothill);
    stand(.53, .65, 23, pine);
    stand(.656, .66, 133, pine);
    stand(.72, .73, 53, foothill);
    stand(.91, .85, 67, pine);

    // Blue snow reaches into hollows between the stands. The front
    // crowns break up the shaded lip without spilling onto the open run.
    const pocket = x => .56 * rolling(x / 38, 321) + .44 * rolling(x / 13, 54);
    for (let x = 0; x < w; x++) {
      const inset = min(gap(x) * .87, forestScale * (.10 + 1.4 * pocket(x) ** 1.7));
      for (let j = 0; j < inset; j++) {
        const y = crest[x] - j - 1;
        const forest = smooth((2 - opening(x, y)) / 6);
        const edge = j / inset + .22 * noise(x, y) + .32 * rolling(x / 5, y);
        const t = mix(.31 + .22 * smooth(j / (forestScale * .56)) + .12 * noise(x, y), edge, forest);
        dot(x, y, t < .45 ? frost : t < .67 ? drift : t < .91 ? shade : t < 1.12 ? haze : slate);
      }
    }
    const frontStand = [];
    for (let x = 0; x < w;) {
      const d = .5 * rolling(x / 16, 249) + .5 * rolling(x / 7, 14);
      const size = forestScale * (.26 + 1.14 * d) * (.62 + .78 * noise(x, 43));
      const inset = forestScale * (.84 * pocket(x) + .33 * noise(x, 38) - .14);
      const y = crest[x] - max(1, min(.5 * gap(x), inset));
      const exposure = leftShoulder(x);
      const height = round(min(size, y - limit(x)) * smooth(gap(x) / (.96 * forestScale)) * (1 - .3 * exposure));
      if (height > 3 && opening(x, y) < .12 * height && d > .23 + .32 * exposure) {
        const lit = noise(x, 71);
        const cap = lit < .09 ? shade : lit < .44 ? blue : haze;
        const sun = .46 * lit + .54 * rolling(x / 14, 58) > .48 - .36 * exposure;
        frontStand.push([x, y, height, sun ? pine : ink, sun ? slate : foothill, cap]);
      }
      x += 1 + floor(size * (.174 + .396 * noise(x, 79)));
    }
    frontStand.sort((a, b) => a[1] - b[1]);
    for (const tree of frontStand) crown(...tree);
    hillside(snow, white);

    // The narrow trunk fans out to a broken crown on the sloping snow.
    function shadow(x, y, size, color) {
      const length = size * (1.21 + rand() * .43);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const width = size * .104 * (1 - t) * smooth((t - .08) / .12);
        const upper = round(width * (.43 + rolling(i / 3, x)));
        const lower = round(width * (.24 + .74 * rolling(i / 4, y)));
        for (let j = -upper; j <= lower; j++) dot(x + i, y + i * .22 + j, color);
      }
    }

    // Draw the banks as a few connected planes. Above the saddle they
    // follow the skyline. Below it the walls fan out toward the viewer.
    const [powder] = colors(0xf5fbfe);
    const palette = [white, frost, drift, shade];
    const slopes = new Uint8Array(w * h);
    const saddle = top * .93;
    function slope(color, ...path) {
      const points = [];
      for (let i = 0; i < path.length; i += 2) {
        const u = path[i], v = path[i + 1];
        const t = (v - .93) / 1.47;
        const y = t < 0 ? v * top : mix(saddle, h, t);
        points.push([u * w, y]);
      }
      const tone = palette.indexOf(color);
      polygon(points, (y, start, end) => {
        slopes.fill(tone, y * w + start, y * w + end);
      });
    }
    slope(frost, -.02,.735, .108,.771, .18,.828, .287,.877, .385,.916, .503,.936, .449,.957,
      .407,.985, .323,1.06, .348,1.054, .318,1.096, .425,1.211, .305,1.157,
      .372,1.278, .323,1.253, .253,1.419, .35,1.494, .266,1.452, .234,1.6,
      .306,1.71, .193,1.64, .29,1.989, .19,1.9, .23,2.08, .109,2.44, -.02,2.44);
    slope(drift, -.02,.752, .07,.777, .132,.812, .178,.849, .253,.89,
      .34,.929, .412,.947, .327,.953, .349,.978, .286,.967, .308,.999,
      .257,.99, .324,1.043, .263,1.037, .247,1.062, .193,1.029, .256,1.118,
      .214,1.102, .226,1.141, .171,1.123, .151,1.161, .205,1.214, .171,1.199,
      .184,1.262, .116,1.203, .158,1.307, .119,1.304, .144,1.373, .125,1.4,
      .1,1.48, .141,1.395, .088,1.64, .04,1.94, -.02,2.12);
    slope(shade, -.02,.807, .051,.84, .122,.865, .084,.879, .16,.914, .068,.896,
      .015,.923, -.02,.945);
    slope(frost, -.02,.879, .031,.875, .084,.881, .024,.899, -.02,.932);
    slope(white, -.02,1.04, .053,.953, .142,.914, .105,.952, .121,.945, .05,1.02, -.02,1.15);
    slope(white, .11,1.48, .173,1.31, .26,1.127, .319,1.059,
      .258,1.151, .215,1.333, .232,1.255, .166,1.488);
    slope(frost, .469,.947, .58,.916, .73,.858, .882,.80, 1.02,.791, 1.02,2.415,
      .806,2.38, .788,2.19, .69,2.08, .755,2.106, .70,1.85, .615,1.923,
      .72,1.721, .654,1.752, .685,1.513, .616,1.524, .655,1.428, .58,1.46,
      .699,1.29, .631,1.319, .659,1.154, .576,1.107, .652,1.11, .557,1.007);
    slope(drift, .502,.939, .65,.897, .767,.859, .711,.897, .779,.876, .698,.923,
      .59,.932);
    slope(drift, 1.02,.81, .95,.868, .872,.944, .792,1.005, .876,.999, .832,1.036,
      .896,1.191, .956,1.46, 1.02,1.55);
    slope(white, 1.02,.872, .92,.97, .832,1.055, .717,1.077, .774,1.11,
      .88,1.059, .939,1.017, 1.02,1.002);
    slope(white, 1.02,1.208, .955,1.171, .877,1.238, .84,1.335, .88,1.51, 1.02,1.905);
    slope(drift, 1.02,1.434, .96,1.522, .912,1.77, .91,2.19, 1.02,2.412);

    // Carry the same broken strokes across the banks and the sunlit floor.
    // The strokes get closer together on the far side of the roll.
    function snowGrain(u, v) {
      const row = floor(v);
      return mix(rolling(u, row), rolling(u, row + 1), smooth(v - row));
    }
    for (let x = 0; x < w; x++) {
      const u = x / w;
      const incline = -.092 * min(w, h) * sin(Math.PI * u) + 2 * rolling(x / 37, 35);
      // The near ridge sweeps across the foot of the run. Break up its
      // outline with the same patches of blown snow as the banks above.
      const rim = bottom + (h - bottom) * (.61 + .32 * sin(6.5 * u + 2.31)
        + .085 * sin(13 * u + 1.8)) + 4 * (rolling(x / 32, 42) - .5);
      // Light spills across the open run between the wooded banks.
      const open = smooth((.50 - Math.abs(u - .48)) / .43);
      const highlights = .18 + .15 * leftShoulder(x);
      const roll = saddle + (h - saddle) * (.14 + .055 * sin(10 * x / w - 1)
        + .028 * sin(23 * x / w + .7)) + 4 * (rolling(x / 28, 39) - .5);
      for (let y = crest[x]; y < h; y++) {
        const distance = (y - saddle) / (h - saddle);
        const stroke = snowGrain(x / 13, (y - incline) / 2.3 + 9 * smooth(distance * 3));
        const grain = noise(x, y) - .5;
        const k = clamp(x + round(6 * (stroke - .5) + grain), 0, w - 1);
        const row = clamp(y + round(4 * (rolling(x / 7, y) - .5) + grain), crest[k], h - 1);
        let tone = slopes[row * w + k];
        const value = stroke + grain * .28;
        // Let the sunlit lip overlap the colder, more distant snow.
        const hollow = (roll - y) / (h - saddle) + .06 * (value - .5);
        if (hollow > 0) tone = max(tone, hollow > .055 ? 2 : 1);
        const fall = (rim - y) / (h - saddle);
        if (fall > 0) {
          const drop = .24 + .128 * (value - .5) - fall;
          if (drop > 0) tone = max(tone, drop < .085 ? 1 : drop < .218 ? 2 : 3);
        } else {
          const near = value - fall * 3.6;
          tone = near > 1.14 ? 2 : near > .89 ? 1 : 0;
        }
        if (!tone) {
          // Break up the highlights in broad patches without a boundary around the bio.
          const trace = value + .86 * snowGrain(x / 46, (y - incline) / 10);
          if (trace > 1.19) pixels[y * w + x] = trace > 1.55 ? frost : powder;
          continue;
        }
        // Let the shadows follow the two uneven ridges, all the way
        // through the lettering. A little powder softens the valley floor.
        const powderCover = open * smooth((.19 - hollow) / .20) * smooth((fall + .012) / .135);
        const contrast = clamp(1 - .64 * powderCover + .48 * (value - .5), 0, 1);
        const cut = value < (tone === 1 ? .42 : highlights);
        const accent = cut ? -1 : value > .95 ? contrast : 0;
        const shadeIndex = clamp(round(1 + (tone - 1) * contrast + accent), 0, 3);
        const pale = shadeIndex === 1 && value + contrast < .74;
        pixels[y * w + x] = pale ? powder : palette[shadeIndex];
      }
    }

    // Old turns under fresh powder. Foreshorten both the spacing of the
    // bends and the width of the tracks as they drop toward the pass.
    const span = min(w, h * 1.65);
    const samples = max(w, h) * 6;
    for (let i = 0; i <= samples * 1.02; i++) {
      const t = i / samples;
      const turn = 13 * (t - .616);
      const width = span * (.025 + .23 * t);
      const x = w / 2 - width * Math.cos(turn);
      const y = mix(.89 * top, h, t * t);
      const dx = 13 * width * sin(turn) - span * .23 * Math.cos(turn);
      const dy = 1.6 * (h - .89 * top) * 2 * t;
      const length = Math.hypot(dx, dy);
      const gauge = max(.85, (.002 + .008 * t * t + .004 * smooth((t - .91) / .12)) * span);
      const weight = .46 + .28 * t * t + .22 * rolling(t * 42, 701);
      // Fresh snow fills both grooves along the middle of the run.
      const cover = smooth((t - .06) / .26) * smooth((1 - t) / .22);
      for (const side of [-1, 1]) {
        const u = round(x + side * gauge * dy / length);
        const v = round(y - side * gauge * dx / (1.6 * length));
        if (v < crest[u] || v >= h) continue;
        const cut = weight - (.24 + .21 * t * t) * cover + .24 * (noise(u, v) - .5);
        if (cut > .26) {
          const deepCut = cut > (v < top ? .57 : t > .92 ? .68 : .84);
          dot(u, v, deepCut ? shade : cut > .45 ? drift : frost);
          if (cut > .42) dot(u, v + 1, white);
          if (cut > .74) dot(u, v - 1, drift);
        }
      }
    }

    // Short blue shadows anchor only the crowns touching the snow.
    for (const [x, y, height] of frontStand) {
      if (crest[x] - y > height * .24) continue;
      const span = height * (.4 + .43 * noise(x, 70));
      for (let j = 0; j < span; j++) {
        const u = x + j, v = round(y + j * .29 + 1);
        if (u >= w || v < crest[u]) continue;
        dot(u, v, j < span * .52 ? shade : drift);
        if (j < .45 * span && noise(x, j) > .34) dot(u, v + 1, drift);
      }
    }

    const seats = {};
    // The lift descends toward the pass. Both tracks share one
    // vanishing point, so the seats, towers and gaps all shrink together.
    function chairlift() {
      const end = .354 * w, span = .257 * w;
      const spread = min(max(span * .148, 12), span * .24, .058 * h);
      const level = top * .91, lift = min(.31 * top, span * .54, 35 + spread);
      const pitch = min(.6 * h - level, span * .68);
      const towers = [2, 1, .44, .238, .146];
      const last = towers.at(-1);

      function line(ax, ay, bx, by, color, plot = dot) {
        const steps = max(1, ceil(max(Math.abs(bx - ax), Math.abs(by - ay))));
        for (let i = 0; i <= steps; i++) plot(round(mix(ax, bx, i / steps)), round(mix(ay, by, i / steps)), color);
      }

      // Seats and wheels follow the same sagging rope. Its two strands
      // converge in the distance, with the return strand behind the towers.
      function cable(x, side) {
        const scale = clamp((end - x) / (span - side * spread), last, towers[0]);
        let i = 1;
        while (towers[i] > scale) i++;
        const near = towers[i - 1], far = towers[i];
        const sag = (near - scale) * (scale - far) / (near - far);
        return round(level - lift * (scale - .39 * sag));
      }
      function groundAt(x, scale) {
        // Keep the footings above the lettering on narrow screens.
        const room = smooth((margin - x - 5) / 30);
        return round(level + mix(top * .043, pitch, room) * scale);
      }

      // A tapered steel column, with a sunlit edge and a snow-covered
      // footing. At the farther towers these details merge into one stroke.
      for (const scale of towers.slice(1)) {
        const x = round(end - span * scale);
        const y = groundAt(x, scale);
        const high = round(level - lift * scale);
        const r = round(spread * scale);
        const half = round(r * .104);
        const dark = scale < .42 ? slate : pine;
        const shadowLength = (y - high) * .72;
        for (let j = 0; j < shadowLength; j++) {
          const t = j / shadowLength;
          const row = y + .22 * j;
          const width = round(half * (.86 - .48 * t));
          const strength = smooth((margin - x - j) / 26);
          for (let k = -width; k <= width; k++) {
            if (noise(j, k) < strength) dot(x + j, row + k, t < .27 && strength > .85 ? shade : drift);
          }
        }
        // The crossarm casts a thin, foreshortened bar across the shaft.
        const tip = x + shadowLength;
        if (tip + r * .54 < margin) {
          line(tip - r * .54, y + .22 * shadowLength - r * .27,
            tip + r * .54, y + .22 * shadowLength + r * .27, drift);
        }

        treeId = 0;
        treeBase = y;
        const foot = round(r * .49);
        for (let j = high; j < y; j++) {
          const t = (j - high) / (y - high);
          const a = round(r * (.055 + .049 * t));
          const b = round(r * (.071 + .033 * t));
          stripe(x - a, j, a + b + 1, dark);
          if (a) stripe(x - a, j, a, slate);
          if (a + b > 2) {
            dot(x - a, j, haze);
            dot(x + b, j, ink);
            // Flush joints and the narrow ladder on the shaded side.
            if (r >= 18) {
              if (j === round(high + .56 * (y - high))) stripe(x - a, j, a + b + 1, foothill);
              if ((j - high) % 5 === 0) dot(x + b + 1, j, slate);
              dot(x + b + 2, j, firLight);
            }
          }
          if (j >= y - foot && half) {
            stripe(x - half - 1, j, 2 * half + 3, firShade);
            stripe(x - half - 1, j, half + 1, slate);
            dot(x - half - 1, j, blue);
            if (j === y - foot) stripe(x - half - 1, j, half + 2, shade);
          }
        }

        // Triangular braces join a capped crossarm. Each end supports
        // a short pair of roller wheels aligned with the local rope angle.
        const beam = high - round(.15 * r);
        for (const side of [-1, 1]) {
          const at = round(end - (span - side * spread) * scale);
          line(x, high + .48 * r, x + side * r * .74, beam, dark);
          if (r > 12) line(x, high + .4 * r, x + side * r * .73, beam, slate);
          line(at, beam, at, high, dark);
          const len = round(.21 * r);
          for (let i = -len; i <= len; i++) {
            const row = cable(at + i, side);
            dot(at + i, row - 1, dark);
            if (r >= 10 && (i + len) % 3 !== 2) dot(at + i, row + 1, ink);
          }
        }
        for (let j = 0; j < max(1, round(.12 * r)); j++) {
          stripe(x - r, beam + j, 2 * r + 1, j ? dark : slate);
        }
        if (r > 4) stripe(x - r + 1, beam - 1, 2 * r - 1, drift);
        if (r > 12) {
          stripe(x - 2, beam - 3, 5, pine);
          stripe(x - 1, beam - 2, 4, slate);
          stripe(x - 2, beam - 4, 4, frost);
        }
        treeBase = null;
        // Wind-packed snow banks up against the base at uneven heights.
        const bank = 2 * half + 3;
        for (let j = -bank; j <= bank; j++) {
          const rise = round((1 - (j / bank) ** 2) * half * (1.3 - .55 * j / bank + .3 * noise(x + j, y)));
          for (let k = 0; k <= rise; k++) {
            dot(x + j, y - k, k === rise ? white : j - k < 0 ? frost : drift);
          }
        }
      }
      for (const side of [-1, 1]) {
        for (let x = 0; x <= end - (span - side * spread) * last; x++) {
          dot(x, cable(x, side), x > end - .36 * span ? slate : pine);
        }
      }

      function chair(x, y, size, side, swing) {
        const r = round(size);
        const front = side < 0;
        const frame = tint(r > 4 ? ink : pine);
        const snow = tint(drift);
        // A chair on the far cable disappears behind the steel column.
        function put(u, v, color) {
          const p = v * w + u;
          if (depth[p] && (front || owners[p])) return;
          dot(u, v + skyRows, color);
        }
        function rail(ax, ay, bx, by, color = frame) {
          line(ax, ay, bx, by, color, put);
        }
        const seat = y + round(2.42 * size);
        if (r < 4) {
          rail(x, y, x, seat);
          rail(x - r, seat, x + r, seat);
          if (r > 1) {
            rail(x - r, seat - 1, x + r, seat - 1, tint(slate));
            rail(x - r, seat - 2, x + r, seat - 2, snow);
          }
          return;
        }

        // Only the grip is fixed to the rope. The bent hanger carries
        // the bench at a slight angle, revealing the side of the seat.
        const cx = x + round(swing * size);
        const bar = y + round(.86 * size);
        const elbow = x - side * round(.22 * size);
        const grip = max(1, round(size * .19));
        rail(x - grip, y - 1, x + grip, y);
        rail(x, y, elbow, y + .25 * size);
        rail(elbow, y + .25 * size, cx, bar);
        if (r > 7) rail(elbow - 1, y + .25 * size, cx - 1, bar, tint(slate));

        const depthX = round(.31 * size);
        const depthY = round(.21 * size);
        const lean = round(.085 * size);
        const left = cx - r, right = cx + r;
        const backL = left + (front ? depthX : 0);
        const backR = right - (front ? 0 : depthX);
        const back = seat - round(size * .46);
        const topL = backL + round(size * .27), topR = backR - round(size * .27);
        rail(cx, bar, topL, bar + 1);
        rail(cx, bar, topR, bar + 1 + lean);
        for (const sign of [-1, 1]) {
          const a = sign < 0 ? topL : topR;
          const b = sign < 0 ? backL : backR;
          const v = bar + 1 + (sign > 0 ? lean : 0);
          rail(a, v, b, v + .24 * size);
          rail(b, v + .24 * size, b, seat + sign * lean);
        }
        // Separate pads, a darker underside, and a thin rim of snow.
        const cushion = tint(front ? foothill : firLight);
        for (let u = backL; u <= backR; u++) {
          const t = (u - backL) / (backR - backL);
          const dy = round((2 * t - 1) * lean);
          const seam = r > 6 && Math.abs(t * 3 - round(t * 3)) < 1.5 / (backR - backL);
          const edge = seat + dy - (front ? depthY : 0);
          put(u, back + dy - (front ? depthY : 0), snow);
          for (let k = edge - (seat - back) + 1; k < edge; k++) put(u, k, seam ? frame : cushion);
          if (front) rail(u, edge, u - depthX, edge + depthY, tint(haze));
          if (!front) put(u, seat + dy, frame);
        }
        const noseL = backL + side * depthX, noseR = backR + side * depthX;
        const lip = seat - (front ? 0 : depthY);
        if (front) {
          rail(noseL, lip - lean, noseR, lip + lean);
          rail(noseL, lip - lean - 1, noseR, lip + lean - 1, snow);
        } else {
          rail(backR, lip + lean, noseR, lip + lean, tint(slate));
          rail(backL + 1, seat - lean - 1, backR - 1, seat + lean - 1, tint(pine));
        }
        // The near armrest turns down over the front edge of the seat.
        const corner = front ? backL : backR;
        const nose = front ? noseL : noseR;
        rail(corner, back + side * lean, nose, back + side * lean - side * depthY);
        rail(nose, back + side * lean - side * depthY, nose, lip + side * lean);
        rail(corner, seat + side * lean, nose, lip + side * lean);
        if (front && r >= 6) {
          const foot = seat + round(.34 * size);
          for (const t of [-.4, .4]) {
            const u = cx + t * size - .5 * depthX;
            const dy = round(t * lean * 2);
            rail(u, seat + dy - 1, u - grip, foot + dy);
            rail(u - 2 * grip, foot + dy, u, foot + dy);
          }
        }
      }

      function chairShadow(x, y, size, scale) {
        const ground = groundAt(x, scale);
        const cast = .72 * (ground - y - 2.42 * size);
        const u = round(x + cast), v = round(ground + .22 * cast);
        if (cast < 1 || u < 0 || u >= margin || v >= h - skyRows) return;
        const opacity = .42 * smooth((margin - u) / 28) * smooth(size / 6);
        const color = tint(shade);
        function shadowPixel(i, j) {
          if (i >= 0 && j >= crest[i] && j < h - skyRows && !depth[j * w + i]) {
            paint(i, j + skyRows, color, opacity);
          }
        }
        const width = round(size * .69);
        for (let i = -width; i <= width; i++) {
          const row = v + round(.22 * i);
          for (let j = 0; j < size * .35; j++) shadowPixel(u + i, row + j);
        }
        line(u, v, u + 1.6 * size, v + .35 * size, color, shadowPixel);
      }

      // Identify a hanger by its position along the rope, independent of
      // which chairs are currently on screen. Drawing, picking and the
      // cat's predicted landing all sample this same motion.
      const visible = [];
      const gap = 1.32;
      const phase = (side, t) => (side > 0 ? .78 : 1.32) + side * t * .022;
      seats.at = ({ side, index }, seconds) => {
        const time = still.matches ? 0 : seconds;
        const d = phase(side, time) + index * gap;
        if (d < .5 || d > 1 / last) return;
        const scale = 1 / d;
        const anchor = round(end - (span - side * spread) * scale);
        const wire = cable(anchor, side);
        const size = spread * .44 * scale * smooth((scale - last) / .08);
        const swing = .055 * sin(time * 1.9 + 4 * d) - .022 * side;
        const x = anchor + round(swing * size);
        const y = wire + round(2.42 * size) - 1;
        // A passenger uses the very same perspective as the seat, even
        // where the last chairs narrow as they disappear into the pass.
        const riderScale = size / max(7.5, spread * .54);
        return { side, index, x, y, size, riderScale, anchor, wire, scale, swing };
      };
      seats.pick = (x, y, touch) => {
        let best, score = Infinity;
        // Keep the bench a single hit area even when a narrow tower
        // crosses its center. On a phone the two cables are close together.
        for (const s of visible) {
          const dx = Math.abs(s.x - x), dy = Math.abs(s.y - .24 * s.size - y);
          const pad = touch ? 6 : 2;
          if (dx > s.size + pad || dy > .55 * s.size + pad) continue;
          const distance = dx * dx + 2 * dy * dy;
          if (distance <= score) { best = s; score = distance; }
        }
        return best;
      };
      return seconds => {
        visible.length = 0;
        for (const side of [-1, 1]) {
          const start = phase(side, seconds);
          for (let index = floor((1 / last - start) / gap); index >= ceil((.5 - start) / gap); index--) {
            const s = seats.at({ side, index }, seconds);
            if (!s) continue;
            const { anchor, wire, size, scale, swing } = s;
            if (size > 2) chairShadow(anchor, wire, size, scale);
            if (anchor + size < -1 || size < .5) continue;
            chair(anchor, wire, size, side, swing);
            if (size >= 3.5) visible.push(s);
          }
        }
      };
    }

    // Lay out whole stands of firs around a widening run. Each tree and
    // shadow is placed before drawing so no branches need to be cut away.
    const trees = [];
    const th = min(h, w * 1.2);
    function tree(x, y, size, frontRow, id = seed) {
      x = round(x);
      y = round(y);
      // A fir farther down the run occupies less of the view.
      size = round(size * (.69 + .44 * smooth((y / h - .56) / .44)));
      const left = x < w / 2;
      const room = (left ? margin - x : x - (w - margin)) - 6;
      if (y > bottom && room < size * .3) size = min(size, floor((y - bottom - 6) * (.6 + .36 * rand())));
      if (size < 8 || x < -size * .18 || x > w + size * .18 || y < snow(x)) return;
      const beside = y + size * .39 >= top - 4 && y - size <= bottom + 4;
      if (beside && (margin < 22 || room < size * .26)) return;
      const shadeSize = beside && left ? min(size, room * (.35 + .245 * noise(x, y))) : size;
      // Leave saplings alone. The front row needs at least two cat
      // heights in view. Farther up the run only the tallest firs qualify.
      const inView = min(y, h) - (y - size);
      const climbable = inView >= (frontRow ? max(36, th * .10) : max(60, th * .22));
      trees.push({ id, x, y, size, shadeSize, branches: climbable ? [] : null });
    }
    seed = 104;
    for (const [u, v, height, count] of [
      [.01, .61, .19, 9], [.135, .65, .13, 6], [.18, .72, .1, 3],
      [.89, .57, .13, 5], [.98, .67, .24, 12], [.81, .74, .14, 4],
      [.035, .82, .17, 8], [.19, .86, .13, 5], [.245, .8, .09, 3],
      [.96, .81, .19, 10], [.28, .965, .18, 3], [.025, 1.03, .38, 8],
      [.13, .98, .21, 4], [.91, .99, .28, 8], [1.01, .95, .39, 5], [.80, .91, .12, 3],
      [.24, .54, .082, 6], [.29, .50, .056, 3], [.21, .61, .112, 5],
      [.77, .56, .09, 5], [.735, .505, .058, 6], [.84, .65, .105, 6],
      [.16, 1.085, .35, 5], [.837, 1.06, .31, 4],
      [.047, 1.13, .47, 4], [.931, 1.12, .50, 3]
    ]) {
      for (let i = 0; i < count * min(w / 560, 1.12); i++) {
        tree(w * (u + (rand() - .5) * .142), h * (v + (rand() - .5) * .08),
          th * height * (.4 + rand() * .63), v >= .9);
      }
    }
    // Fixed foreground trees need their own IDs outside the seeded stands.
    tree(.154 * w, 1.21 * h, .47 * th, true, 1);
    tree(.889 * w, 1.14 * h, .50 * th, true, 2);
    trees.sort((a, b) => a.y - b.y);
    for (const { x, y, shadeSize } of trees) shadow(x, y, shadeSize, shadeSize < th * .13 ? drift : shade);
    const drawChairs = chairlift();
    for (const { id, x, y, size, branches } of trees) {
      treeId = id;
      const near = size > th * .13;
      treeBase = y;
      fir(x, y, size, near, branches);
      treeBase = 0;
      stripe(x - size * .065, y, size * .22, drift);
      // A shallow pocket of shade and a sunlit lip at the foot of the trunk.
      if (size > 18) {
        const r = round(size * .105);
        for (let i = -r; i <= r; i++) {
          const t = i / r;
          const edge = y + round((1 - t * t) * r * .28);
          dot(x + i, edge - 1, i >= -1 && i <= r * .55 ? shade : drift);
          dot(x + i, edge, i > 0 ? drift : frost);
          if (i < r * .65) dot(x + i, edge + 1, white);
        }
      }
      treeBase = null;
    }

    const skyRows = windowView ? 18 : 0;
    const light = window.createTahoeLight?.({
      w, shore, lakeHeight, pixels, skyMask, skyRows, noise, smooth, colors,
      white, frost, powder, drift, shade, sky, blue, haze, slate, foothill, pine, ink,
      firShade, firLight, farFir, distantFir, sunlitFir, deep, cobalt, lake, turquoise, shallows,
      fur: [ginger, gingerDark, gingerLight, cream, ivory, innerEar, nose, eye, russet, furShadow, skiRed, skiLight]
    });
    const tint = light ? light.tint : c => c;
    const brush = new Uint32Array(1);
    const rgb = new Uint8Array(brush.buffer);
    function paint(x, y, color, opacity = 1) {
      if (opacity === 1) return dot(x, y, color);
      // Blend reflections, snow and fading tracks over the terrain.
      brush[0] = color;
      const offset = (y * w + x) * 4;
      for (let i = 0; i < 3; i++) {
        frame.data[offset + i] = mix(frame.data[offset + i], rgb[i], opacity);
      }
    }

    // The windowsill uses the seated pose without a ski route.
    function placeCat() {
      // Allow a closer approach under the lift on the left bank, keeping
      // the usual setback from the little firs along the lake trail.
      const foreground = crest.map((y, x) => {
        const bank = seats.at ? smooth((.32 - x / w) / .09) : 0;
        return max(y + 30, round(mix(top + min(18, top * .07), .95 * top, bank)));
      });
      for (let x = 0; x < w; x++) {
        while (crest[x] > top * .73) {
          const y = crest[x] - 1;
          const color = pixels[y * w + x];
          if (opening(x, y) < 0 || (color !== frost && color !== drift && color !== shade)) break;
          crest[x] = y;
        }
      }
      const field = snowfield(w, h, crest, trees, depth, owners, foreground);
      field.seats = seats;
      const farY = max(...foreground);
      // Connect the open run to the very same winding gap used to draw
      // the forest. Sample by distance so the cat doesn't race round bends.
      const gate = field.nearest(round(w / 2), farY);
      const lakeTrail = [gate];
      // The stand is several trees deep. Once a bough obscures a row,
      // gaps between the trunks farther left don't reveal the trail again.
      for (let i = w - 2; i >= 0; i--) trailCover[i] = min(trailCover[i], trailCover[i + 1]);
      const radius = top * .04;
      let behindTrees;
      let [px, py] = gate;
      trail: for (let i = 1; i <= 160; i++) {
        const row = mix(gate[1], top * .65, i / 160);
        const t = (row / top - .583) / .34;
        const x = mix(gate[0], w * trailCenter(t), smooth((1.05 - t) / .27));
        // Perspective flattens the far traverse as it turns behind the firs.
        const y = row >= bendY + radius ? row : bendY + radius * Math.exp((row - bendY) / radius - 1);
        const distance = Math.hypot(x - px, (y - py) * 1.6);
        const steps = floor(distance * 2);
        for (let j = 0; j < steps; j++) {
          px += (x - px) / (distance * 2 - j);
          py += (y - py) / (distance * 2 - j);
          if (t < .5 && trailCover[round(px)] <= py) behindTrees ??= px;
          if (behindTrees !== undefined && px < behindTrees - 6) break trail;
          lakeTrail.push([px, py]);
        }
      }
      field.distant = (x, y) => y >= skyline[x] && y <= min(shoreline[x], ridge(x));
      field.nearby = (x, y) => y > min(shoreline[x], ridge(x)) && y < h;
      const trunks = new Map(trees.map(tree => [tree.id, tree.x]));
      let anchors;
      function placeSkis(px, py, lines) {
        const cx = clamp(round(px), 10, w - 11), cy = clamp(round(py), 24, h - 6);
        function open(x, y) {
          if (y > h - 6 || !field.safe(x, y, 2)) return false;
          if (lines?.some(([l, t, r, b]) => x > l - 9 && x < r + 9 && y > t - 2 && y < b + 24)) return false;
          if (anchors.some(([l, t, r, b]) => x >= l - 10 && x <= r + 10 && y >= t - 4 && y <= b + 25)) return false;
          for (let j = y - 23; j <= y + 2; j++) {
            for (let i = x - 8; i <= x + 8; i++) if (!field.snow(i, j)) return false;
          }
          return true;
        }
        for (let r = 0; r < max(w, h); r++) {
          for (let i = -r; i <= r; i++) {
            const dy = r - Math.abs(i);
            if (open(cx + i, cy - dy)) return [cx + i, cy - dy];
            if (dy && open(cx + i, cy + dy)) return [cx + i, cy + dy];
          }
        }
      }
      function measureTextSpots() {
        const rect = canvas.getBoundingClientRect();
        // Measure the actual lettering, including changes in line breaks and font metrics.
        const range = document.createRange();
        const title = document.querySelector('.home h1');
        range.selectNodeContents(title);
        const name = range.getBoundingClientRect();
        const artX = x => (x - rect.left) * w / rect.width;
        const artY = y => (y - rect.top) * h / rect.height;
        const [startX, startY] = field.nearest(round(artX(name.right)) + 15, round(top + 18));
        // Leave room for both tips, including after a resize or a drop near a
        // tree. A planted pair should never compete with a link for a click.
        anchors = Array.from(document.querySelectorAll('.home a, .home button'), link => {
          const box = link.getBoundingClientRect();
          return [(box.left - rect.left) * w / rect.width, (box.top - rect.top) * h / rect.height,
            (box.right - rect.left) * w / rect.width, (box.bottom - rect.top) * h / rect.height];
        });
        const paragraph = document.getElementById('standing').closest('p');
        const bio = paragraph.getBoundingClientRect();
        const lines = [];
        for (const node of document.querySelectorAll('.home p, .home nav')) {
          range.selectNodeContents(node);
          for (const box of range.getClientRects()) {
            if (box.width) lines.push([artX(box.left), artY(box.top), artX(box.right), artY(box.bottom)]);
          }
        }
        // The open snow beside “surface area” is clear in both faces.
        // Phones have a reserved strip below the paragraph instead.
        const phone = matchMedia('(max-width: 540px)').matches;
        const sx = bio.left + bio.width * (phone ? .32 : .72);
        const sy = phone ? bio.bottom + 51 : bio.top + 110;
        const skiSpot = placeSkis(artX(sx), artY(sy), lines);
        return { startX, startY, skiSpot };
      }
      const nearY = round(bottom + (h - bottom) * .6);
      const { startX, startY, skiSpot } = measureTextSpots();
      const cat = window.createSnowCat({
        w, h, startX, startY, farY, nearY, lakeTrail, restore, ...field, skiSpot, placeSkis, tint,
        paint: (x, y, color, opacity) => paint(x, y, light && color === blue ? light.skiEdge : tint(color), opacity),
        colors: { white, frost, shade, blue, slate, ink, ginger, gingerDark, gingerLight, cream,
          ivory, innerEar, nose, eye, russet, furShadow, skiRed, skiLight }
      });
      return { cat, field, trunks, measureTextSpots };
    }
    const { cat, field, trunks, measureTextSpots } = windowView ? {} : placeCat();

    if (skyClock && !windowView) {
      // Follow the ridgeline, leaving the slopes below it open to the cat.
      const edge = [];
      for (let x = 0; x < w; x += 3) {
        edge.push((100 * x / w).toFixed(2) + '% ' + max(40, round(skyline[x] * rect.height / h)) + 'px');
      }
      skyClock.style.height = max(40, ceil(shore * rect.height / h)) + 'px';
      skyClock.style.clipPath = 'polygon(0 0,' + edge.join(',') + ',100% ' +
        max(40, round(skyline[w - 1] * rect.height / h)) + 'px,100% 0)';
    }

    // Only animate sparkles whose whole stroke lies on the visible water.
    const water = new Set([deep, cobalt, lake, turquoise, shallows]);
    const drawLake = light && window.createLake?.({ canvas, w, shore, lakeHeight, skyRows, skyMask,
      pixels, water, shoreline, exposed, headlands, deep, cobalt, turquoise, shallows, light, noise, smooth });
    const glints = drawLake ? [] : ripples.filter(({ x, y, len }) => {
      const start = y * w + x;
      return x + len <= w && pixels.subarray(start, start + len).every(c => water.has(c));
    });

    // Reflect the finished mountains, compressed vertically and broken
    // into small horizontal bands. Only sample above the far shore.
    const reflectedLight = new Map([[white, .30], [shade, .185], [blue, .09], [haze, .045]]);
    const compression = .79;
    const reflectionHeight = relief * compression;
    const shimmer = [];
    for (let i = 0; !drawLake && i < reflectionHeight + 3; i++) {
      const y = shore + i;
      const t = i / reflectionHeight;
      const swell = (noise(y, 93) - .5) * 1.4;
      for (let x = 0; x < w; x++) {
        if (!water.has(pixels[y * w + x])) continue;
        const wave = (rolling(x / 12, y + 61) - .5) * 4.4;
        const ripple = (swell + wave) * (.32 + .82 * t);
        const row = shore - 1 - max(0, round((i + ripple) / compression));
        if (row < skyline[x]) continue;
        const source = pixels[row * w + x];
        const weight = (.32 + .94 * smooth(rolling(x / 8, y) * 1.35)) * (1 - .29 * min(t, 1));
        if (source === slate) {
          if (light) light.reflection[i * w + x] = -.16 * weight;
          else paint(x, y, ink, .16 * weight);
          continue;
        }
        const brightness = reflectedLight.get(source) || 0;
        // Only the edges between tones need to move. Crossfade one row
        // of reflected light to the next as a breeze passes over the lake.
        const next = row === skyline[x] ? 0 : reflectedLight.get(pixels[(row - 1) * w + x]) || 0;
        if (brightness !== next) {
          shimmer.push({ x, y, a: brightness * weight, b: next * weight, phase: y * 13.7 + x * .095 });
        } else if (brightness) {
          if (light) light.reflection[i * w + x] = brightness * weight;
          else paint(x, y, drift, brightness * weight);
        }
      }
    }
    const background = pixels.slice();
    if (windowView) {
      // Leave sky above the peaks in the wide window. Move the reflected
      // highlights with the lake, then let snow cross the whole view.
      if (!light) {
        background.copyWithin(w * skyRows, 0);
        background.fill(sky, 0, w * skyRows);
      }
      for (const p of shimmer) p.y += skyRows;
      for (const r of glints) r.y += skyRows;
    }

    // Small, distant flakes fall more slowly. A shared breeze carries them
    // across the lake, with a little independent sway in each path.
    // The original light snowfall is 25%. Keep a stable pool so changing
    // the density never moves the flakes that are already falling.
    const lightSnow = ceil(w * h / 1550);
    function flakeCount(level) {
      // Leave the lighter settings alone and build to triple the old maximum.
      const heavy = max(0, (level - 60) / 40);
      return ceil(lightSnow * ((level / 25) ** 1.5 + 16 * heavy ** 2));
    }
    const flakes = Array.from({ length: flakeCount(100) }, () => {
      const near = rand();
      return {
        x: rand() * w, y: rand() * h, phase: rand() * Math.PI * 2,
        fall: 5 + 10 * near + 2 * rand(), sway: .55 + .5 * rand(),
        opacity: .38 + .55 * near, large: near > .84, visibility: 0
      };
    });
    let lastSnow, active = 0;
    function snowfall(seconds) {
      const count = flakeCount((snowControl?.value ?? 25) * (light?.snowAmount ?? 1));
      const fade = lastSnow === undefined || still.matches ? 1 : 1 - Math.exp(-12 * (seconds - lastSnow));
      lastSnow = seconds;
      const breeze = seconds * .15 + .55 * sin(seconds * .33);
      const flake = light ? light.flake : white;
      // Only visit extra flakes while they are fading out.
      const limit = max(count, active);
      active = count;
      for (let i = 0; i < limit; i++) {
        const f = flakes[i];
        const target = i < count ? 1 : 0;
        if (f.visibility !== target) {
          f.visibility += (target - f.visibility) * fade;
          if (Math.abs(target - f.visibility) < .005) f.visibility = target;
        }
        if (!f.visibility) continue;
        if (i >= count) active = i + 1;
        const wind = breeze + .22 * sin(seconds * f.sway + f.phase);
        const x = floor((f.x + f.fall * wind + w) % w);
        const y = floor((f.y + f.fall * seconds) % h);
        paint(x, y, flake, f.opacity * f.visibility);
        if (f.large && x + 1 < w && y + 1 < h) {
          paint(x + 1, y, flake, .65 * f.visibility);
          paint(x, y + 1, flake, .65 * f.visibility);
          paint(x + 1, y + 1, flake, .42 * f.visibility);
        }
      }
    }

    function draw(seconds) {
      const change = light && light.update(background, Date.now());
      if (windowView && change) canvas.dispatchEvent(new CustomEvent('tahoelight', { detail: change }));
      pixels.set(background);
      light?.stargaze(pixels, seconds);
      const wind = still.matches ? 0 : seconds * 1.25;
      const reflected = light ? light.reflected : drift;
      for (const p of shimmer) {
        paint(p.x, p.y, reflected, mix(p.a, p.b, .5 + .45 * sin(p.phase - wind)));
      }
      for (const r of glints) {
        const gleam = sin(r.phase + (still.matches ? 0 : seconds * 1.65));
        const color = light ? (gleam > .94 ? light.glint : light.ripple) : (gleam > .94 ? sky : blue);
        if (gleam > .2) stripe(r.x, r.y, r.len * gleam, color);
      }
      drawChairs(still.matches ? 0 : seconds);
      snowfall(still.matches ? 0 : seconds);
      if (cat) drawCat(seconds);
      if (drawLake) drawLake(background, pixels, still.matches ? 0 : seconds, change);
      ctx.putImageData(frame, 0, 0);
      return !!light?.trail;
    }

    function drawCat(seconds) {
      cat.draw(seconds, still.matches, reading || film?.flying(seconds), snowControl?.value !== 0);
      // Keep trunks and the snowy edges of crossing boughs solid. Inside
      // dense needles the cat is in shade, with the branch pattern above it.
      const [x, y] = cat.position();
      const front = cat.depth();
      const remaining = cat.trailRemaining();
      for (let j = max(0, y - 32); j <= min(h - 1, y + 13); j++) {
        for (let i = max(0, x - 22); i <= min(w - 1, x + 22); i++) {
          const p = j * w + i;
          // At the far turn, mask the complete pose and both skis behind
          // the firs. Soften only the last few pixels between branches.
          if (remaining > 0 && remaining < 15 && pixels[p] !== background[p]) {
            paint(i, j, background[p], j >= trailCover[i] ? 1 : 1 - smooth(remaining / 7));
            continue;
          }
          if (depth[p] <= front || pixels[p] === background[p]) continue;
          const color = background[p];
          const woody = Math.abs(i - trunks.get(owners[p])) <= 1;
          const solid = !owners[p] || woody || color === tint(shade) || color === tint(frost) || color === tint(blue);
          const cover = smooth((depth[p] - front) / 4);
          paint(i, j, color, solid ? cover : .55 * cover);
        }
      }
    }
    // The window reveal follows the actual tree colors, even at dusk.
    const pines = () => [ink, pine, foothill, slate, distantFir, sunlitFir].map(tint);
    return { draw, cat, field, pines, measureTextSpots, rect };
  }

  let scene, timer, film, frame, interacted = false, reading = false;
  function animate() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    if (document.hidden || !scene) return;
    const seconds = performance.now() / 1000;
    if (film?.active) scene.cat.pause(seconds);
    const meteor = !film?.coversScene(seconds) && scene.draw(seconds);
    if (film?.active) {
      film.draw(seconds, scene.cat);
      if (!film.active) return closeFilm();
      frame = requestAnimationFrame(animate);
    } else if (!still.matches || scene.cat?.hasTracks()) {
      const delay = scene.cat?.isClimbing() || (meteor && !still.matches) ? 16 :
        scene.cat?.isWalking() ? 33 : still.matches ? 250 : 50;
      timer = setTimeout(animate, delay);
    } else if (window.createTahoeLight) {
      timer = setTimeout(animate, 10000);
    }
  }

  still.addEventListener('change', animate);
  document.addEventListener('visibilitychange', animate);
  const skyClock = window.installSkyClock?.(animate);
  const snowControl = window.installSnowfall?.(animate);

  if (windowView) {
    // Keep the indoor cat in its original colors, out of the outdoor light.
    window.createSillCat = paint => window.createSnowCat({
      startX: 0, startY: 0, snow: () => false, paint,
      colors: { ginger, gingerDark, gingerLight, cream, ivory, innerEar, nose, eye, russet, furShadow }
    });
    // Use the same mountains, lake and weather at a fixed camera angle.
    // The shorter canvas crops the bottom of the ski run at the sill.
    scene = render(500, 434, 222, 417, 132);
    animate();
    return;
  }

  window.setReading = active => {
    reading = active;
    animate();
    return scene;
  };

  const home = document.querySelector('.home');
  const nameButton = document.getElementById('font-toggle');
  let typeChanged = false;
  if (nameButton) {
    const key = 'tahoe-handwriting';
    const select = on => {
      if (scene && home.classList.contains('handwritten') !== on) typeChanged = true;
      home.classList.toggle('handwritten', on);
      nameButton.setAttribute('aria-pressed', String(on));
    };
    // Keep the pairing on a trip to the bookshelf. A reload starts in Times.
    try {
      if (performance.getEntriesByType('navigation')[0]?.type === 'reload') sessionStorage.removeItem(key);
      select(sessionStorage.getItem(key) === 'on');
    } catch { /* The switch also works without storage. */ }

    let handwritten = home.classList.contains('handwritten');
    nameButton.addEventListener('click', async () => {
      handwritten = !handwritten;
      // Wait for both faces so the name and text change in a single reflow.
      const transition = still.matches ? null : import('./text-shatter.js').catch(() => null);
      try {
        if (handwritten) await Promise.all([
          document.fonts.load('35px Caveat'), document.fonts.load('19px "Klee One"')
        ]);
      } catch { handwritten = false; }
      const effect = await transition;
      if (effect && !still.matches && !reading && !film?.active) effect.changeType(home, handwritten, select);
      else select(handwritten);
      try {
        if (handwritten) sessionStorage.setItem(key, 'on');
        else sessionStorage.removeItem(key);
      } catch { /* Keep the choice on this page. */ }
    });
  }

  // Load the alpine chase only on demand. Keep the cat's route, skis and
  // weather in the live scene while the full-screen sequence is playing.
  const campfires = document.getElementById('campfires');
  const dialog = document.getElementById('campfire-show');
  const effects = dialog.querySelector('canvas');
  function closeFilm() {
    if (!dialog.open) return;
    film?.reset();
    dialog.close();
    campfires.setAttribute('aria-expanded', 'false');
    animate();
  }
  campfires.addEventListener('click', async event => {
    if (dialog.open) return closeFilm();
    if (!scene || reading) return;
    const bounds = canvas.getBoundingClientRect();
    const y = bounds.top + scene.cat.position()[1] * bounds.height / canvas.height;
    if (y < 64 || y > innerHeight - 24) window.scrollBy(0, y - innerHeight * .68);
    campfires.setAttribute('aria-expanded', 'true');
    // Preserve keyboard focus on return, without leaving a focus ring
    // around the word after a touch or mouse click.
    if (event.detail) campfires.blur();
    dialog.showModal();
    try {
      const { createLasers } = await import('./campfires/lasers.js');
      if (!dialog.open || film?.active) return;
      film ??= createLasers(canvas, effects, document.getElementById('film-sound'));
      film.start(performance.now() / 1000, still.matches);
      animate();
    } catch (error) {
      closeFilm();
      console.error('Could not start the campfire sequence', error);
    }
  });
  document.getElementById('film-close').addEventListener('click', closeFilm);
  effects.addEventListener('click', closeFilm);
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    closeFilm();
  });
  dialog.addEventListener('keydown', event => {
    // Escape belongs to the movie here, leaving the chosen time intact.
    if (event.key === 'Escape') event.stopPropagation();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) closeFilm(); });
  window.addEventListener('pagehide', closeFilm);

  // Listen through the transparent page, preserving links, scrolling and selection.
  function targetAt(event) {
    if (reading || !scene || event.target.closest('a, button, input, textarea, select, dialog, .sky-clock')) return;
    const rect = canvas.getBoundingClientRect();
    const x = floor((event.clientX - rect.left) * canvas.width / rect.width);
    const y = floor((event.clientY - rect.top) * canvas.height / rect.height);
    if (scene.cat.equippedCatAt(x, y)) return { x, y, cat: true };
    if (scene.cat.skisAt(x, y)) return { x, y, skis: true };
    const seat = scene.field.seats.pick?.(x, y, event.pointerType === 'touch');
    if (seat) return { x, y, seat };
    if (scene.field.distant(x, y)) return { x, y, lake: true };
    const tree = scene.field.treeAt(x, y);
    if (tree || scene.field.snow(x, y) || (scene.cat.away() && scene.field.nearby(x, y))) return { x, y, tree };
  }
  document.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    const hit = targetAt(event);
    document.body.classList.toggle('over-snow', hit?.seat
      ? scene.cat.canBoard(hit.seat, performance.now() / 1000) : !!hit);
  });
  // The bio spans the middle of the snow. Word selection on the second
  // press would swallow the run command, even in a paragraph's margins.
  // Single-press drags can still select text, and links own their clicks.
  document.addEventListener('mousedown', event => {
    if (event.button || event.detail < 2 || event.ctrlKey || event.metaKey ||
        event.altKey || event.shiftKey) return;
    if (targetAt(event)) event.preventDefault();
  });
  let lastTap;
  document.addEventListener('click', event => {
    const prior = lastTap;
    lastTap = null;
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey ||
        event.altKey || event.shiftKey || window.getSelection()?.isCollapsed === false) return;
    const point = targetAt(event);
    if (!point) return;
    const now = performance.now();
    if (point.seat) {
      if (scene.cat.board(point.seat, now / 1000)) {
        interacted = true;
        animate();
      }
      return;
    }
    interacted = true;
    // Touch browsers may report every tap as a single click, or group
    // the first tap on the cat with the preceding tap on the snow.
    const touch = event.pointerType === 'touch';
    const nearby = prior && Math.hypot(event.clientX - prior.x, event.clientY - prior.y) < (touch ? 22 : 6);
    const fast = !!nearby && (now - prior.time < 350 || (!touch && event.detail >= 2));
    if (!fast) lastTap = { time: now, x: event.clientX, y: event.clientY, cat: point.cat, skis: point.skis };
    // Use the first hit so a moving cat can glide past the pointer, and
    // arriving at a double-clicked destination never counts as removal.
    const drop = fast && prior.cat;
    if (drop || point.skis) {
      const { skis, skiSpot } = scene.cat.save();
      if (drop ? !skis : skis) return;
      scene.cat.moveTo(...skiSpot, now / 1000, fast, undefined, true);
      animate();
      return;
    }
    // A single click on the cat does nothing. With reduced motion a ski
    // pickup can already be complete by the second click.
    if (point.cat || (fast && prior.skis)) return;
    if (point.lake) {
      scene.cat.goToLake(now / 1000, fast);
      animate();
      return;
    }
    const tree = point.tree && scene.field.perchAt(point.tree, point.x, point.y);
    const goal = tree?.approach || scene.field.nearest(point.x, point.y);
    scene.cat.moveTo(...goal, now / 1000, fast, tree);
    animate();
  });

  // ResizeObserver also paints the first frame after the text has been laid out.
  function layout() {
    if (typeChanged && scene) {
      const rect = canvas.getBoundingClientRect();
      // Keep the live footprints, gait and ski tracks. Only a change in
      // page size requires more terrain below the new last line.
      if (rect.height !== scene.rect.height || rect.width !== scene.rect.width) {
        scene = landscape({ ...scene.cat.save(), reflow: true });
      }
      const spots = scene.measureTextSpots();
      if (!interacted) scene.cat.followText(spots, performance.now() / 1000);
    } else {
      scene = landscape(interacted ? scene?.cat.save() : undefined);
    }
    typeChanged = false;
    animate();
  }
  const resize = new ResizeObserver(layout);
  document.fonts.ready.then(() => { if (!interacted) layout(); });
  resize.observe(document.body);
  // The name can change width without changing the size of its heading.
  // Recalculate the cat's starting spot and ski placement in that case too.
  if (nameButton) resize.observe(nameButton);
  for (const node of home.children) resize.observe(node);
})();
