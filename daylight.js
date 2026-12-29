// Tahoe light is tied to the place in the picture. The UTC instant is
// sufficient, even when the visitor and the lake observe different DST rules.
(() => {
  const { sin, cos, atan2, asin, PI, min, max, round, abs, exp } = Math;
  const rad = PI / 180;
  const latitude = 38.94 * rad, longitude = -119.97 * rad;

  // US Naval Observatory, https://aa.usno.navy.mil/faq/sun_approx
  function sunAt(ms) {
    const days = (ms - Date.UTC(2000, 0, 1, 12)) / 86400000;
    const anomaly = (357.529 + .98560028 * days) * rad;
    const mean = (280.459 + .98564736 * days) * rad;
    const ecliptic = mean + rad * (1.915 * sin(anomaly) + .020 * sin(2 * anomaly));
    const tilt = (23.439 - .00000036 * days) * rad;
    const rightAscension = atan2(cos(tilt) * sin(ecliptic), cos(ecliptic));
    const declination = asin(sin(tilt) * sin(ecliptic));
    const hour = 2 * PI * (days % 1) + longitude + mean - rightAscension;
    const altitude = asin(sin(latitude) * sin(declination) +
      cos(latitude) * cos(declination) * cos(hour)) / rad;
    return { altitude, morning: sin(hour) < 0 };
  }

  // The sky fades through civil twilight at -6°, then the brightest
  // color reaches the ridge at sunrise or sunset (-50 arcminutes).
  const horizon = -50 / 60;
  const night = {
    snow: [0x30476a, 0x2b4163, 0x23395b, 0x1c3252],
    trees: [0x426084, 0x314967, 0x213550, 0x172d47, 0x10233c, 0x09192f],
    water: [0x12294b, 0x193359, 0x244369, 0x30557b, 0x426991],
    peaks: [0x9ab4d5, 0x7996be, 0x506c99, 0x394e78, 0x283e65],
    sky: [0x080f27, 0x172a50, 0x375782],
    clouds: [0x21375b, 0x293e61, 0x304664],
    reflection: 0x739bc6, glint: 0xa8caeb, snowflake: 0x8aa6c8
  };
  const firstLight = {
    snow: [0x7389b1, 0x6b83ac, 0x536c9c, 0x435a85],
    trees: [0x536f95, 0x445a80, 0x2b4568, 0x1d365a, 0x172c4b, 0x0e213a],
    water: [0x1a3962, 0x304e81, 0x4b6898, 0x6587b1, 0x87a5c8],
    peaks: [0xcfcbea, 0xa7a8d1, 0x7482ac, 0x536d9a, 0x3e527d],
    sky: [0x284773, 0x8b95c4, 0xffc0c4],
    clouds: [0x838bbe, 0xb19dc0, 0xe6abc1],
    reflection: 0xd6c0ec, glint: 0xffd6c2, snowflake: 0xb8cbef
  };
  const twilight = {
    snow: [0x556590, 0x50608a, 0x3f557e, 0x394e78],
    trees: [0x566890, 0x44547b, 0x303f63, 0x223454, 0x182643, 0x101e37],
    water: [0x213663, 0x354375, 0x535b8b, 0x5f7299, 0x8494bb],
    peaks: [0xb8bbdc, 0x929fc7, 0x6f7fb0, 0x4d5e8e, 0x394873],
    sky: [0x262e62, 0x89679f, 0xff9076],
    clouds: [0x585487, 0x976899, 0xe28696],
    reflection: 0xb5a0cd, glint: 0xffb798, snowflake: 0xa8bce0
  };
  const dawn = {
    snow: [0xe4e5f4, 0xdadff1, 0xbac6e2, 0x99acd3],
    trees: [0x8294bb, 0x687ba1, 0x4d6189, 0x394c71, 0x293b5d, 0x202c48],
    water: [0x32487b, 0x495d91, 0x707baa, 0x889fc0, 0x9db9d5],
    peaks: [0xffd6be, 0xeab8bd, 0xb194ac, 0x827fa8, 0x5e678e],
    sky: [0x797eb0, 0xefadbf, 0xffdfad],
    clouds: [0xfeb8ae, 0xffceb1, 0xffdebb],
    reflection: 0xffc4c3, glint: 0xffeed1, snowflake: 0xfff5ed
  };
  const sunset = {
    snow: [0xf8e0dc, 0xebd8df, 0xc4bfd8, 0x9d9ec7],
    trees: [0x8584ac, 0x66688d, 0x484b71, 0x343b5e, 0x2c3052, 0x1e223d],
    water: [0x433d70, 0x665484, 0x9e7696, 0xb58a9c, 0xdbacac],
    peaks: [0xffbc86, 0xed9180, 0xb06979, 0x896388, 0x624f78],
    sky: [0x645c94, 0xf48a80, 0xffc161],
    clouds: [0xc67688, 0xff996d, 0xffce80],
    reflection: 0xff987d, glint: 0xffefad, snowflake: 0xfff3de
  };
  const lowSun = {
    snow: [0xfffbef, 0xf5f0ef, 0xdeddea, 0xb8c2df],
    trees: [0x89a2c0, 0x768ca8, 0x536e8a, 0x415c77, 0x31485f, 0x20354b],
    water: [0x305783, 0x456e97, 0x6487ab, 0x83a5ba, 0xa9c4cf],
    peaks: [0xffedca, 0xfcd8ae, 0xd4bfbc, 0xabb1c7, 0x7885a5],
    sky: [0x83add6, 0xe8d6cf, 0xffe8b4],
    clouds: [0xfff2d8, 0xffdeb9, 0xffce9f],
    reflection: 0xffdcbe, glint: 0xffedbe, snowflake: 0xfffbf5
  };
  const day = {
    snow: [0xffffff, 0xeff8fd, 0xd9ecf8, 0xb6d4e9],
    trees: [0x80adcc, 0x7294af, 0x4c728d, 0x385e73, 0x284e60, 0x1b3549],
    water: [0x255683, 0x316b99, 0x4085ac, 0x599db6, 0x83bdd0],
    peaks: [0xffffff, 0xeff8fd, 0xd9ecf8, 0xb6d4e9, 0x80adcc],
    sky: [0xabd3ec, 0xb6d4e9, 0xd9ecf8],
    clouds: [0xffffff, 0xeff8fd, 0xd9ecf8],
    reflection: 0xd9ecf8, glint: 0xabd3ec, snowflake: 0xffffff
  };

  // Interpolate packed colors one channel at a time (the alpha is fixed).
  function blend(a, b, t) {
    const r = round((a & 255) * (1 - t) + (b & 255) * t);
    const g = round(((a >>> 8) & 255) * (1 - t) + ((b >>> 8) & 255) * t);
    const u = round(((a >>> 16) & 255) * (1 - t) + ((b >>> 16) & 255) * t);
    return ((a & 0xff000000) | (u << 16) | (g << 8) | r) >>> 0;
  }

  // Both edges use relative drags. Keep vertical scrolling and pinch zoom
  // available, and commit only completed gestures to this tab's session.
  let activeSlider, clock, snowfall, skyScene, fadingStars;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const skyWords = document.querySelectorAll('button[data-sky]');
  function setScene(scene, pauseSnow = scene?.stars ?? false) {
    if (skyScene?.stars && scene && !scene.stars && !still.matches) {
      // Keep the same meteor paths and lake reflections during their fade.
      fadingStars = { scene: skyScene, start: scene.start, resumeSnow: snowfall.paused };
    } else if (!scene || scene.stars) fadingStars = null;
    skyScene = scene;
    snowfall.pause(pauseSnow);
    for (const word of skyWords) {
      word.setAttribute('aria-pressed', String(scene?.stars === (word.dataset.sky === 'stars')));
    }
  }
  function edgeSlider(redraw, { name, label, key, initial, maximum, describe, slide, step }) {
    const zone = document.createElement('div');
    zone.className = 'edge-slider ' + name;
    zone.setAttribute('role', 'slider');
    zone.setAttribute('aria-label', label);
    zone.setAttribute('aria-valuemin', 0);
    zone.setAttribute('aria-valuemax', maximum);
    zone.tabIndex = 0;
    const badge = document.createElement('span');
    zone.append(badge);
    document.body.append(zone);

    let value = initial, drag, timer, frame, paused = false;
    const current = () => paused ? 0 : value;
    function readout() {
      const { now, text, display } = describe(current());
      zone.setAttribute('aria-valuenow', now);
      zone.setAttribute('aria-valuetext', text);
      badge.textContent = display;
    }
    function restore(reload) {
      try {
        if (reload) sessionStorage.removeItem(key);
        const stored = Number(sessionStorage.getItem(key) ?? initial);
        value = Number.isFinite(stored) ? slide(stored, 0) : initial;
      } catch { /* Private browsing may limit the adjustment to this page. */ }
      if (value !== initial) activeSlider = zone;
      readout();
    }
    restore(performance.getEntriesByType('navigation')[0]?.type === 'reload');
    window.addEventListener('pageshow', event => {
      if (event.persisted) { restore(false); redraw(); }
    });
    function save() {
      try {
        if (value !== initial) sessionStorage.setItem(key, value);
        else sessionStorage.removeItem(key);
      } catch { /* The control still works without storage. */ }
    }
    function change(next) {
      activeSlider = zone;
      paused = false;
      value = next;
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        readout();
        redraw();
      });
      clearTimeout(timer);
      zone.classList.add('show-value');
      if (!drag) timer = setTimeout(() => zone.classList.remove('show-value'), 950);
    }

    zone.addEventListener('focus', () => { activeSlider = zone; readout(); });
    // The snow in the bottom strip is still a destination. Let a tap
    // reach the scene, but consume the click generated after a drag.
    let snowTap = false;
    zone.addEventListener('click', event => {
      if (!snowTap) event.stopPropagation();
      snowTap = false;
    });
    zone.addEventListener('pointerdown', event => {
      if (drag || !event.isPrimary || event.button !== 0) return;
      snowTap = false;
      event.preventDefault();
      zone.setPointerCapture(event.pointerId);
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, original: current(), width: zone.clientWidth };
    });
    function move(event) {
      if (drag?.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      if (!drag.active && (abs(dx) < 5 || abs(dx) <= abs(event.clientY - drag.y))) return;
      drag.active = true;
      change(slide(drag.original, dx / drag.width));
    }
    zone.addEventListener('pointermove', move);
    zone.addEventListener('pointerup', event => {
      if (drag?.id !== event.pointerId) return;
      move(event);
      const { active } = drag;
      snowTap = name === 'snowfall' && !active &&
        Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 8;
      drag = null;
      if (active) { change(value); save(); }
    });
    function cancel() {
      if (!drag) return;
      const { active, original } = drag;
      drag = null;
      if (active) change(original);
    }
    zone.addEventListener('lostpointercapture', cancel);
    zone.addEventListener('pointercancel', cancel);
    window.addEventListener('blur', cancel);
    zone.addEventListener('keydown', event => {
      const next = step(current(), event.key, event.shiftKey);
      if (next === undefined) return;
      event.preventDefault();
      change(next);
      save();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && activeSlider === zone && (current() !== initial || drag)) {
        drag = null;
        change(initial);
        save();
      }
    });
    // The words in the bio set this same slider, without covering the sky
    // with its drag readout. Escape still returns to the live clock.
    function select(next) {
      activeSlider = zone;
      drag = null;
      zone.classList.remove('show-value');
      value = next;
      readout();
      save();
      redraw();
    }
    // Hold the saved snowfall while watching for meteors. An explicit
    // adjustment of the snow slider always wins over the pause.
    function pause(on) {
      paused = on;
      readout();
    }
    return { zone, select, pause, get paused() { return paused; }, get value() { return current(); } };
  }

  window.installSkyClock = function (redraw) {
    const minute = 60000;
    const format = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'America/Los_Angeles', hour: '2-digit', minute: '2-digit'
    });
    clock = edgeSlider(redraw, {
      name: 'sky-clock', key: 'tahoe-time-offset', initial: 0, maximum: 1439,
      label: 'Lake Tahoe time. Arrow keys adjust time. Escape returns to live time.',
      describe(offset) {
        const [h, m] = format.format(Date.now() + offset).split(':');
        const text = (Number(h) % 12 || 12) + ':' + m + (h < 12 ? ' am' : ' pm') + ' PT';
        return { now: h * 60 + Number(m), text, display: (offset ? '' : 'Live · ') + text };
      },
      slide: (start, fraction) => start + round(1440 * fraction) * minute,
      step(value, key, shift) {
        const delta = (shift ? 60 : 15) * minute;
        if (key === 'ArrowLeft') return value - delta;
        if (key === 'ArrowRight') return value + delta;
      }
    });
    for (const word of skyWords) {
      word.addEventListener('click', () => {
        const stars = word.dataset.sky === 'stars';
        if (skyScene?.stars === stars) {
          setScene({ returning: true, offset: 0, start: performance.now() });
          clock.select(0);
          return;
        }
        const now = Date.now(), shown = now + clock.value;
        const [h, m] = format.format(shown).split(':').map(Number);
        // Search the displayed Tahoe afternoon for the descending sun.
        // Use the horizon for sunset and a fully dark sky for stargazing.
        let lo = shown + (720 - h * 60 - m) * minute, hi = lo + 720 * minute;
        while (hi - lo > 1000) {
          const mid = (lo + hi) / 2;
          if (sunAt(mid).altitude > (stars ? -14 : horizon)) lo = mid;
          else hi = mid;
        }
        const offset = round((lo + hi) / 2 - now);
        setScene({ stars, offset, start: performance.now() });
        if (scrollY > 0) window.scrollTo({ top: 0, behavior: still.matches ? 'instant' : 'smooth' });
        clock.select(offset);
      });
    }
    return clock.zone;
  };

  window.installSnowfall = function (redraw) {
    const limit = value => max(0, min(100, round(value)));
    snowfall = edgeSlider(redraw, {
      name: 'snowfall', key: 'tahoe-snowfall', initial: 25, maximum: 100,
      label: 'Snowfall. Arrow keys adjust intensity. Escape restores light snow.',
      describe(now) {
        const text = now ? now + '%' : 'Off';
        return { now, text, display: 'Snow · ' + text };
      },
      slide: (start, fraction) => limit(start + 150 * fraction),
      step(value, key, shift) {
        const delta = shift ? 20 : 5;
        if (key === 'ArrowLeft' || key === 'ArrowDown') return limit(value - delta);
        if (key === 'ArrowRight' || key === 'ArrowUp') return limit(value + delta);
        if (key === 'Home') return 0;
        if (key === 'End') return 100;
      }
    });
    // Carry either shortcut through the bookshelf window and back. A reload
    // resets the clock offset, so it also returns to the ordinary weather.
    const key = 'tahoe-sky-scene';
    window.addEventListener('pagehide', () => {
      try {
        if (skyScene && !skyScene.returning) {
          sessionStorage.setItem(key, JSON.stringify({ stars: skyScene.stars, offset: skyScene.offset,
            start: performance.timeOrigin + skyScene.start + .72 * (skyScene.duration ?? 0),
            paused: snowfall.paused }));
        } else sessionStorage.removeItem(key);
      } catch { /* Local to this page when session storage is unavailable. */ }
    });
    function resume() {
      try {
        const saved = JSON.parse(sessionStorage.getItem(key));
        if (saved && clock.value && saved.offset === clock.value) {
          setScene({ stars: saved.stars, offset: saved.offset, start: saved.start - performance.timeOrigin,
            duration: 0, done: true }, saved.paused);
          activeSlider = clock.zone;
        }
      } catch { /* Ignore unavailable or invalid session data. */ }
    }
    resume();
    window.addEventListener('pageshow', event => {
      if (event.persisted) { resume(); redraw(); }
    });
    return snowfall;
  };

  window.createTahoeLight = function ({ w, shore, lakeHeight, pixels, skyMask, skyRows = 0, noise, smooth, colors,
    white, frost, powder, drift, shade, sky, blue, haze, slate, foothill, pine, ink,
    firShade, firLight, farFir, distantFir, sunlitFir, deep, cobalt, lake, turquoise, shallows, fur }) {
    // Keep material IDs, so a change of light never rebuilds terrain,
    // moves a trail or resets the cat, even in the middle of a leap.
    const tones = [white, frost, drift, shade, blue, haze, slate, foothill, pine, ink,
      deep, cobalt, lake, turquoise, shallows, powder, sky, firShade, firLight, farFir, distantFir, sunlitFir];
    const id = new Map(tones.map((c, i) => [c, i]));
    const map = new Uint8Array(pixels.length);
    for (let i = 0; i < map.length; i++) map[i] = id.get(pixels[i]);
    // The window crops the foreground and reveals more sky. Move the
    // material map once, before shading the peaks and their reflection.
    if (skyRows) {
      shore += skyRows;
      const extended = new Uint8Array(w * shore);
      extended.fill(1, 0, skyRows * w);
      extended.set(skyMask, skyRows * w);
      skyMask = extended;
      map.copyWithin(skyRows * w, 0);
      map.fill(id.get(sky), 0, skyRows * w);
    }
    const firstWater = id.get(deep), lastWater = id.get(shallows);
    const cloudShadow = id.get(drift);
    const reflection = new Float32Array(w * Math.ceil(lakeHeight));
    const lit = new Map();
    const light = { reflection, update, stargaze, tint: c => lit.get(c) ?? c };
    let lastTick, lastAngle, wasMorning;
    const [star, gold, goldLight, cool] = colors(0xf2f8ff, 0xffce83, 0xfff7d5, 0x6378b2);

    function update(background, now) {
      now += clock?.value ?? 0;
      // A manual change of time immediately takes over from either shortcut.
      if (skyScene && skyScene.offset !== clock.value) {
        setScene(null);
      }
      const tick = Math.floor(now / 10000);
      if (lastTick === tick && (!skyScene || skyScene.done)) return;
      let { altitude, morning } = sunAt(now);
      let angle = min(18, max(-12, altitude));
      // A tab left open overnight follows the clock into daylight.
      if (skyScene?.stars && skyScene.done && angle >= -4) {
        setScene(null);
      }
      // Travel only through the visible range of sun angles. Use the
      // existing scene loop, even if the reader changes their mind mid-fade.
      if (skyScene && !skyScene.done) {
        const scene = skyScene;
        if (scene.from === undefined) {
          scene.from = lastAngle ?? angle;
          scene.fromMorning = wasMorning ?? morning;
          // The two horizons are on opposite sides of the lake. Change
          // sides only while the sun is below the ridge or above the frame.
          if (scene.fromMorning !== morning) {
            scene.turn = angle + scene.from < 6 ? -12 : 18;
          }
          const distance = scene.turn == null ? abs(angle - scene.from) :
            abs(scene.turn - scene.from) + abs(angle - scene.turn);
          scene.duration = distance < .1 || still.matches ? 0 : min(2100, distance * 55 + 450);
        }
        const t = scene.duration && !still.matches ? (performance.now() - scene.start) / scene.duration : 1;
        if (t < 1) {
          const p = smooth(t);
          if (scene.turn == null) {
            angle = scene.from + (angle - scene.from) * p;
          } else {
            const first = abs(scene.turn - scene.from);
            const travel = p * (first + abs(angle - scene.turn));
            if (travel < first) morning = scene.fromMorning;
            angle = scene.turn + (scene.turn < 0 ? 1 : -1) * abs(travel - first);
          }
        } else if (scene.returning) skyScene = null;
        else scene.done = true;
      }
      lastTick = skyScene && !skyScene.done ? undefined : tick;
      if (angle === lastAngle && morning === wasMorning) return;
      lastAngle = angle;
      wasMorning = morning;
      const stops = [[-12, night], [-6, morning ? firstLight : twilight],
        [horizon, morning ? dawn : sunset], [6, lowSun], [18, day]];
      const j = stops.findIndex(([height], i) => i > 0 && angle <= height);
      const [lo, a] = stops[j - 1], [hi, b] = stops[j];
      const t = smooth((angle - lo) / (hi - lo));
      const color = (a, b) => colors(blend(a, b, t))[0];
      const band = key => a[key].map((c, i) => color(c, b[key][i]));
      const snow = band('snow'), trees = band('trees'), water = band('water');
      if (!skyRows) setText(snow);
      const peaks = band('peaks'), skyBand = band('sky'), clouds = band('clouds');
      const [litBlue, litHaze, litSlate, litHill, litPine] = trees;
      const palette = [...snow, ...trees, ...water, blend(snow[0], snow[1], .58), skyBand[0],
        blend(litPine, litSlate, .36), blend(litHill, litSlate, .61), blend(litSlate, litHaze, .34),
        blend(litPine, litHill, .55), blend(litHill, litSlate, .51)];
      // Finish on the exact hand-picked daytime accents.
      const daylight = smooth((angle - 6) / 12);
      for (let i = lastWater + 1; i < palette.length; i++) palette[i] = blend(palette[i], tones[i], daylight);
      const dark = 1 - smooth((angle + 12) / 11);
      const warm = smooth((angle + 9) / 8) * (1 - smooth((angle - 1) / 10));
      const glint = color(a.glint, b.glint);
      light.reflected = color(a.reflection, b.reflection);
      light.flake = color(a.snowflake, b.snowflake);
      light.glint = glint;
      light.ripple = blend(litBlue, glint, .35 * (1 - daylight));
      tones.forEach((c, i) => lit.set(c, palette[i]));
      // The ski edges and tracks need a little sky light on dark snow.
      light.skiEdge = blend(litBlue, star, .21 * dark);
      for (const c of fur) lit.set(c, blend(blend(c, gold, .07 * warm), cool, .24 * dark));

      // A single palette lookup per snow pixel. Only the small strip
      // above the trees needs directional light and sky detail.
      for (let p = 0; p < map.length; p++) background[p] = palette[map[p]];
      // Locate the disc at a pass in the illustrated ridge. Its height
      // follows the real sun, compressed to fit the shallow strip of sky.
      const sunX = round(w * (morning ? .777 : .29));
      let pass = 0;
      while (pass < shore && skyMask[pass * w + sunX]) pass++;
      const sunY = round(pass - shore * (.02 + (angle - horizon) * .072));
      const radius = max(2, round(shore * .089));
      const sun = smooth((angle + 2.3) / 1.8) * (1 - smooth((angle - 5) / 3));
      const stars = 1 - smooth((angle + 11) / 7);
      const skyHeight = skyRows + (shore - skyRows) * .59;
      for (let y = 0; y < shore && daylight < 1; y++) {
        for (let x = 0; x < w; x++) {
          const p = y * w + x, material = map[p];
          const dx = x - sunX, dy = y - sunY;
          const halo = exp(-((dx / (w * .21)) ** 2 + (dy / (shore * .46)) ** 2));
          if (skyMask[p]) {
            // A handful of dithered steps preserves the pixel-art sky.
            const n = noise(x, y);
            const level = min(1, Math.floor((y / skyHeight) * 11 + n * .75) / 11);
            const [top, mid, bottom] = skyBand;
            let c = level < .56 ? blend(top, mid, level / .56) : blend(mid, bottom, (level - .56) / .44);
            c = blend(c, goldLight, warm * halo * (morning ? .51 : .42));
            if (stars && n > .993 && y > 0) {
              const power = noise(x, y + 154);
              c = blend(c, power > .86 ? goldLight : star, stars * (.21 + .79 * power));
            }
            if (dx ** 2 + dy ** 2 <= radius ** 2) c = blend(c, goldLight, sun);
            if (material < cloudShadow || (material === cloudShadow && skyMask[p] === 2)) {
              c = blend(clouds[material], goldLight, warm * halo * .55);
            }
            background[p] = blend(c, tones[material], daylight);
          } else if (material < peaks.length) {
            const high = smooth((.93 - y / shore) / .54);
            const rock = blend(palette[material], peaks[material], high);
            background[p] = blend(rock, goldLight, (material < 3 ? .32 : .1) * warm * halo);
          }
        }
      }

      // Break the column of low sunlight into horizontal slivers. The
      // mountain reflection and animated wave edges remain separate.
      for (let i = 0; i < reflection.length; i++) {
        const p = w * shore + i, material = map[p];
        if (material < firstWater || material > lastWater) continue;
        const amount = reflection[i];
        let c = palette[material];
        if (amount) c = blend(c, amount < 0 ? lit.get(ink) : light.reflected, abs(amount));
        if (warm) {
          const row = Math.floor(i / w), depth = row / lakeHeight;
          const distance = (i % w - sunX) / (w * (.038 + depth * .043));
          const streak = noise(Math.floor((i % w + noise(row, 37) * 16) / 7), row);
          const strength = (.16 + .72 * streak ** 4) * exp(-.5 * distance ** 2);
          c = blend(c, glint, warm * strength * (1 - .48 * depth));
        }
        background[p] = c;
      }
      // A few scattered lights and their broken reflections along the
      // opposite shore. The nearer headland covers the western end.
      if (stars) {
        for (let x = round(w * .24); x < w - 2; x++) {
          if (noise(x, 493) > .024) continue;
          for (let dx = 0; dx < 3; dx++) {
            const u = x + dx * 2;
            if (u >= w || (dx && noise(u, 165) > .39)) continue;
            const row = shore - 1 - Math.floor(noise(u, 46) * 3);
            const p = row * w + u;
            const amount = stars * (.46 + .5 * noise(u, 315));
            background[p] = blend(background[p], gold, amount);
            for (let y = 0; y < 4; y++) {
              const q = (shore + y) * w + u;
              if (map[q] >= firstWater && map[q] <= lastWater) {
                background[q] = blend(background[q], gold, amount * noise(u, y) * .4);
              }
            }
          }
        }
      }
      return { morning, sunX, warm, dark, daylight, sunlight: smooth((angle + 2.3) / 4) };
    }

    // Keep the trail on the same pixel grid as the ridgeline. The lake
    // samples its brightness through the same moving waves as the peaks.
    const [ice, pearl] = colors(0xa5cbff, 0xfff9e5);
    let pinpoints, trail;
    function stargaze(frame, seconds) {
      light.trail = null;
      light.snowAmount = 1;
      const scene = skyScene?.stars ? skyScene : fadingStars?.scene;
      if (!scene) return;
      const sinceExit = fadingStars ? seconds - fadingStars.start / 1000 : 0;
      if (fadingStars && (still.matches || sinceExit >= .85)) {
        fadingStars = null;
        return;
      }
      if (fadingStars?.resumeSnow) light.snowAmount = smooth(sinceExit / .85);
      const elapsed = seconds - (scene.start + .72 * scene.duration) / 1000;
      if (!still.matches && elapsed < 0) return;
      if (!pinpoints) {
        pinpoints = [];
        trail = new Uint8Array(skyMask.length);
        for (let p = w; p < skyMask.length; p++) {
          if (!skyMask[p] || noise(p, 329) < .993) continue;
          pinpoints.push({ p, phase: 6 * noise(p, 718), power: noise(p, 521) });
        }
      }
      const fade = smooth((-lastAngle - 4) / 7) *
        (still.matches ? 1 : smooth((elapsed - sinceExit) / .85) * (1 - smooth(sinceExit / .85)));
      for (const { p, phase, power } of pinpoints) {
        const strength = fade * (.38 + .48 * power + .12 * sin(phase + seconds * (1 + power)));
        frame[p] = blend(frame[p], power > .83 ? goldLight : star, strength);
      }

      // Let the slower trails overlap. Draw every active crossing into
      // one brightness map so the lake sees all of them on the same frame.
      const interval = 3, crossing = 5.4, jitter = .85, fadeEnd = 1.34;
      const time = still.matches ? .68 * crossing : elapsed - .5;
      if (time < 0) return;
      const latest = still.matches ? 0 : Math.floor(time / interval);
      // Keep even the longest, latest-starting trail until it fades out.
      const lifetime = jitter + crossing * (.65 + .44) * fadeEnd;
      const earliest = max(0, Math.ceil((time - lifetime) / interval));
      for (let n = earliest; n <= latest; n++) {
        const age = time - n * interval - (n ? noise(n, 912) * jitter : 0);
        const duration = crossing * (n ? .65 + noise(n, 389) * .44 : .94);
        const t = age / duration;
        if (age < sinceExit || t > fadeEnd) continue;
        if (!light.trail) {
          trail.fill(0);
          light.trail = trail;
        }
        meteor(frame, n, t, fade);
      }
    }

    function meteor(frame, n, t, fade) {
      const direction = n && noise(n, 60) > .53 ? 1 : -1;
      const span = min(w * .42, shore * (1.85 + 1.4 * noise(n, 87)));
      const center = w * (n ? .39 + .37 * noise(n, 901) : .61);
      const x0 = center - direction * span / 2;
      const y0 = 1 + .07 * shore * noise(n, 262);
      const drop = shore * (.24 + .14 * noise(n, 693));
      const length = .52, strength = fade * smooth(t / .16) * (1 - smooth((t - .88) / .46));
      function glow(x, y, amount) {
        const p = y * w + x;
        if (x < 0 || x >= w || !skyMask[p]) return;
        const brightness = round(255 * min(1, strength * amount));
        if (brightness <= trail[p]) return;
        trail[p] = brightness;
        const color = brightness > 210 ? pearl : brightness > 150 ? star : ice;
        frame[p] = blend(frame[p], color, brightness / 255);
      }
      for (let i = 0; i <= length * span; i++) {
        const u = t - i / span;
        if (u < 0) break;
        const x = round(x0 + direction * span * u), y = round(y0 + drop * u);
        const power = (1 - (t - u) / length) ** 1.6;
        glow(x, y, power * 1.24);
        for (const side of [-1, 1]) {
          glow(x, y + side, power * .34);
          glow(x, y + 2 * side, power * .09);
        }
        if (i < 2) {
          glow(x, y - 1, power * .85);
          glow(x, y + 1, power * .85);
          glow(x + direction, y, power);
        }
      }
    }

    function setText(snow) {
      // Keep the snow beneath the bio quiet while light and dark type
      // have nearly equal contrast. Switch ink at their crossover.
      const linear = c => ((c / 255 + .055) / 1.055) ** 2.4;
      const [r, g, b] = new Uint8Array(Uint32Array.of(snow[0]).buffer);
      const luminance = .2126 * linear(r) + .7152 * linear(g) + .0722 * linear(b);
      const distance = luminance - .179;
      snow[1] = blend(snow[0], snow[1], smooth(abs(distance) / .08));
      const style = document.body.style;
      const css = c => '#' + c.toString(16).padStart(6, '0');
      const contrast = min(1, max(0, distance / .821));
      style.setProperty('--page-ink', distance < 0 ? '#ffffff' : css(blend(0, 0x1b2c39, smooth(contrast * 1.6))));
    }
    return light;
  };
})();
