// Draws the room around the bookcase (floor), lays shelf boards, and fills
// every empty .fill slot on the shelves with plain books and a few objects.
// Deterministic per page, so nothing reshuffles on reload.
(function () {
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function hash(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h;
  }
  function el(cls, w, h) {
    var s = document.createElement('span');
    s.className = cls;
    if (w) s.style.width = w + 'px';
    if (h) s.style.height = h + 'px';
    return s;
  }

  // natural spine colors; dark cloth gets gilt bands
  var SOFT = ['#2f3e56', '#ece2cb', '#7a2e2a', '#34503f', '#c99a3b', '#f3efe6',
    '#2b2b2b', '#b48a5e', '#5d6b78', '#a5502f', '#2f5f63', '#d9cfbd', '#e8dcc2', '#4a3b30'];
  var DARK = { '#2f3e56': 1, '#7a2e2a': 1, '#34503f': 1, '#2b2b2b': 1, '#5d6b78': 1, '#a5502f': 1, '#2f5f63': 1, '#4a3b30': 1 };
  var DECOR = ['', '', 'v-band', 'v-band', 'v-band2', 'v-label'];
  function spine(r, w, h) {
    var d = DECOR[Math.floor(r() * DECOR.length)];
    var s = el('spine' + (d ? ' ' + d : ''), w, h);
    var col = SOFT[Math.floor(r() * SOFT.length)];
    s.style.setProperty('--c', col);
    if (DARK[col]) s.style.setProperty('--band', 'var(--gilt)');
    return s;
  }

  // A book leaning against a standing neighbor: it rests on its bottom corner
  // nearest the neighbor's far side (the other bottom corner lifts) and its
  // top touches the neighbor's side, or the neighbor's top corner if the
  // neighbor is shorter. dir = -1 leans left onto the previous book,
  // +1 leans right onto the next one.
  function leanOn(book, neighbor, dir, deg) {
    var h = book.offsetHeight, hn = neighbor.offsetHeight;
    var t = deg * Math.PI / 180;
    var gap = hn >= h * Math.cos(t) ? h * Math.sin(t) : hn * Math.tan(t);
    var m = Math.max(0, Math.round(gap - 2)) + 'px';   // 2px = flex gap
    book.style.transformOrigin = dir < 0 ? 'bottom left' : 'bottom right';
    book.style.transform = 'rotate(' + (dir * deg) + 'deg)';
    if (dir < 0) book.style.marginLeft = m; else book.style.marginRight = m;
  }

  // Once per page: the last standing book of each group leans back onto
  // the book behind it.
  function decorate() {
    var r = rng(hash(location.pathname + '#decor'));
    // piles: widest book at the bottom so nothing overhangs
    document.querySelectorAll('.pile').forEach(function (p) {
      Array.prototype.slice.call(p.children)
        .sort(function (a, b) { return a.offsetWidth - b.offsetWidth; })
        .forEach(function (f) { p.appendChild(f); });
    });
    document.querySelectorAll('.shelf > .fill').forEach(function (slot) {
      var b1 = slot.previousElementSibling, b2 = b1 && b1.previousElementSibling;
      if (b1 && b2 && b1.matches('.book') && b2.matches('.book') && !b1.dataset.leaned) {
        leanOn(b1, b2, -1, 6 + Math.floor(r() * 6));
        b1.dataset.leaned = 1;
      }
    });
  }

  function fill(box, seed, W) {
    if (W < 12) return;
    box.style.flex = '0 0 ' + W + 'px';
    var r = rng(seed), used = 0, since = 0, objects = 0, minNext = 0;
    var GAP = 2;
    function put(node, w) { box.appendChild(node); used += w + GAP; since++; }
    while (true) {
      var left = W - used, p = r();
      // occasional extras, never two in a row
      if (since > 5 && left > 80 && objects < 1 && p < 0.12) {
        var kind = ['clock', 'frame', 'box'][Math.floor(r() * 3)];
        var wd = { clock: 42, frame: 52, box: 66 }[kind];
        put(el(kind), wd); objects++; since = 0; continue;
      }
      if (since > 2 && left > 110 && p < 0.2) {
        // a book leaning right into a gap
        var lh = 110 + Math.floor(r() * 46), lw = 16 + Math.floor(r() * 12);
        var ang = 6 + Math.floor(r() * 7);
        var room = Math.ceil(lh * Math.sin(ang * Math.PI / 180)) + 2;
        var lb = spine(r, lw, lh);
        lb.className += ' lean';
        lb.style.transform = 'rotate(' + ang + 'deg)';
        lb.style.setProperty('--room', room + 'px');
        put(lb, lw + room); since = 0;
        minNext = Math.ceil(lh * Math.cos(ang * Math.PI / 180)) + 2;
        continue;
      }
      var bw = 14 + Math.floor(r() * 18);
      if (used + bw + GAP > W) bw = W - used - GAP;
      if (bw < 12) break;
      var bh = Math.max(100 + Math.floor(r() * 64), minNext);
      minNext = 0;
      put(spine(r, Math.max(bw, 16), Math.min(bh, 164)), bw);
    }
  }

  // ul.shelf[data-layers]: make the books span exactly that many layers
  // (adding full-width filler rows as needed) and lay a board under each.
  function layout(ul) {
    ul.querySelectorAll('.board, .fill.full').forEach(function (e) { e.remove(); });
    var LAYER = 181;   // 172px of books + 9px board
    var want = +ul.dataset.layers || 0;
    var have = Math.round(ul.getBoundingClientRect().height / LAYER);
    for (var i = have; i < want; i++) {
      var f = document.createElement('li');
      f.className = 'fill full';
      f.setAttribute('aria-hidden', 'true');
      ul.appendChild(f);
    }
    var n = Math.max(want, have);
    for (var k = 0; k < n; k++) {
      var b = document.createElement('li');
      b.className = 'board';
      b.setAttribute('aria-hidden', 'true');
      b.style.top = (k * LAYER + 172) + 'px';
      ul.appendChild(b);
    }
  }

  function fillAll() {
    var page = location.pathname;
    var els = Array.prototype.slice.call(document.querySelectorAll('.fill'));
    els.forEach(function (e) { e.innerHTML = ''; e.style.flex = ''; });
    document.querySelectorAll('ul.shelf[data-layers]').forEach(layout);
    els = Array.prototype.slice.call(document.querySelectorAll('.fill'));
    var widths = els.map(function (e) { return Math.floor(e.getBoundingClientRect().width); });
    els.forEach(function (e, i) { fill(e, hash(page + '#' + i), widths[i]); });
  }

  function room() {
    var bc = document.querySelector('.bookcase');
    if (!bc || bc.querySelector('.room')) return;
    var rm = document.createElement('div');
    rm.className = 'room';
    rm.setAttribute('aria-hidden', 'true');
    rm.innerHTML = '<div class="floor"></div>';
    bc.insertBefore(rm, bc.firstChild);

    // paintings sit in their own layer (above the wall) so they can be dragged
    // [key, side, image, alt] - placement per key is in shelf.css
    [['sunset', 'left', 'sunset.jpg', 'Pink sunset clouds over the bay'],
     ['prince', 'left outer', 'prince.jpg', 'Little Prince mural'],
     ['nightbeach', 'left', 'night-beach.jpg', 'City lights over the beach at night'],
     ['ninestories', 'left outer', 'ninestories.jpg', 'Nine Stories with a stuffed dog'],
     ['stars', 'right', 'stars.jpg', 'Stars over a rocky ridge at night'],
     ['childhood', 'right outer', 'childhood.jpg', 'Childhood photos'],
     ['reading', 'right', 'reading.jpg', 'Reading by the lake'],
     ['hearts', 'right outer', 'hearts.jpg', 'Heart-shaped wish notes']
    ].forEach(function (a) {
      var d = document.createElement('div');
      d.className = 'wallart ' + a[1];
      d.dataset.key = a[0];
      d.title = 'drag to move · double-click to put back';
      var img = document.createElement('img');
      img.src = a[2]; img.alt = a[3]; img.draggable = false;
      d.appendChild(img);
      bc.appendChild(d);
      draggable(d, bc);
    });
  }

  // Drag a painting around the wall. Position is kept per visitor in
  // localStorage (relative to the bookcase); double-click restores it.
  function draggable(el, bc) {
    var KEY = 'wallart:' + el.dataset.key;
    function place(x, y) {
      el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.right = 'auto';
    }
    try {
      var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (saved) place(saved.x, saved.y);
    } catch (e) {}

    var sx, sy, ox, oy, moved;
    el.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      sx = e.clientX; sy = e.clientY;
      ox = el.offsetLeft; oy = el.offsetTop;
      moved = false;
      el.classList.add('dragging');
    });
    el.addEventListener('pointermove', function (e) {
      if (!el.classList.contains('dragging')) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
      // keep it inside the page horizontally and above the floor
      var minX = -bc.getBoundingClientRect().left + 4;
      var maxX = document.documentElement.clientWidth - bc.getBoundingClientRect().left - el.offsetWidth - 4;
      var x = Math.min(Math.max(ox + dx, minX), maxX);
      var y = Math.min(Math.max(oy + dy, -bc.offsetTop + 4), bc.offsetHeight - el.offsetHeight);
      place(x, y);
    });
    function drop() {
      if (!el.classList.contains('dragging')) return;
      el.classList.remove('dragging');
      if (moved) try {
        localStorage.setItem(KEY, JSON.stringify({ x: el.offsetLeft, y: el.offsetTop }));
      } catch (e) {}
    }
    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', drop);
    el.addEventListener('dblclick', function () {
      try { localStorage.removeItem(KEY); } catch (e) {}
      el.style.left = el.style.top = el.style.right = '';
    });
  }


  // wall above the floor line, floor color all the way down below it
  function paintFloor() {
    var bc = document.querySelector('.bookcase');
    if (!bc) return;
    var floorY = bc.getBoundingClientRect().bottom + window.scrollY + 16;
    document.documentElement.style.background =
      '#e7dcc6 linear-gradient(#f1e9d8, #f1e9d8) top / 100% ' + Math.round(floorY) + 'px no-repeat';
  }

  function run() { room(); decorate(); fillAll(); paintFloor(); }

  var t;
  window.addEventListener('resize', function () {
    clearTimeout(t);
    t = setTimeout(function () { fillAll(); paintFloor(); }, 120);
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
})();
