// The water gets its own fine sampling grid. The shoreline still belongs
// to the landscape, including every notch between the firs.
(() => {
  // A tile of wave slopes. Summing plane waves with different directions
  // gives the short, broken crests of a breeze on open water.
  const slopes = new Float32Array(256 * 256);
  function makeWaves(noise) {
    const row = new Float32Array(256);
    for (let i = 0; i < 64; i++) {
      const dx = Math.round(47 * (noise(i, 85) + noise(i, 90) - 1));
      const dy = Math.round(13 + 50 * noise(i, 71));
      const phase = noise(i, 73);
      for (let j = 0; j < 256; j++) row[j] = .177 * Math.sin(Math.PI * 2 * (phase + j / 256));
      for (let y = 0; y < 256; y++) {
        for (let x = 0; x < 256; x++) slopes[y * 256 + x] += row[(dx * x + dy * y) & 255];
      }
    }
  }

  function wave(x, y) {
    const i = Math.floor(x), j = Math.floor(y);
    const a = (j & 255) << 8, b = ((j + 1) & 255) << 8;
    const l = i & 255, r = (i + 1) & 255;
    const u = x - i, v = y - j;
    return (slopes[a + l] * (1 - u) + slopes[a + r] * u) * (1 - v)
      + (slopes[b + l] * (1 - u) + slopes[b + r] * u) * v;
  }

  function blend(a, b, t) {
    const k = t * 256 | 0, m = 256 - k;
    return 0xff000000 | ((((a & 0xff00ff) * m + (b & 0xff00ff) * k) >>> 8) & 0xff00ff)
      | ((((a & 0xff00) * m + (b & 0xff00) * k) >>> 8) & 0xff00);
  }

  window.createLake = function ({ canvas, w, shore, lakeHeight, skyRows, skyMask, pixels, water, shoreline,
    exposed, headlands, deep, cobalt, turquoise, shallows, light, noise, smooth }) {
    let surface = document.getElementById('lake');
    if (!surface) {
      surface = document.createElement('canvas');
      surface.id = 'lake';
      surface.setAttribute('aria-hidden', 'true');
      canvas.after(surface);
      makeWaves(noise);
    }
    const start = shore + skyRows;
    const rows = Math.ceil(lakeHeight);
    const width = surface.width = w * 2;
    const height = surface.height = rows * 2;
    const ctx = surface.getContext('2d');
    const frame = ctx.createImageData(width, height);
    const out = new Uint32Array(frame.data.buffer);
    const top = start / canvas.height, size = rows / canvas.height;
    surface.style.top = skyRows ? 'calc(var(--head) + var(--view) * ' + top + ')' : top * 100 + '%';
    surface.style.height = skyRows ? 'calc(var(--view) * ' + size + ')' : size * 100 + '%';

    const mask = new Uint8Array(w * rows);
    const far = new Int32Array(w);
    const shallowness = new Float32Array(w * rows);
    const breeze = new Float32Array(w * rows);
    const body = new Uint32Array(w * rows);
    const sun = new Float32Array(w * rows);
    const landscape = new Uint32Array(w * (start + 1));
    for (let x = 0; x < w; x++) {
      const bank = shoreline[x] - shore;
      const left = exposed(x);
      const shelf = rows * (.207 + left * (.043 * Math.tanh(wave(x * .061, 50)) - .036));
      let y = 0;
      while (y < rows && !water.has(pixels[(shore + y) * w + x])) y++;
      far[x] = y;
      for (; y < rows; y++) {
        const i = y * w + x;
        if (!water.has(pixels[shore * w + i])) continue;
        mask[i] = 1;
        const sand = wave(x * .095, y * .26);
        const distance = bank - y;
        const shallow = smooth(1 - (distance + 1.4 * sand) / shelf);
        // The last ripples sit in the shadow of the overhanging snow.
        const shadow = left * smooth(1 - distance / 3.4);
        shallowness[i] = shallow * (1 - .38 * shadow);
        breeze[i] = .72 + .4 * Math.tanh(wave(x * .032, y * .61)) + .09 * sand;
      }
    }

    // Rebuild only as the sun moves. The near shelf reveals the turquoise
    // lakebed. Across the deep basin more blue light survives the water.
    let dark, day;
    function relight(background, { sunX, warm, daylight, dark: night }) {
      dark = night;
      day = daylight;
      const tint = light.tint;
      const basin = tint(deep), near = tint(cobalt);
      const clear = blend(blend(tint(turquoise), tint(shallows), .29), 0xffb5c137, .45 * daylight);
      // Keep the ridgeline recognizable where white peaks meet blue sky.
      for (let i = 0; i < w * start; i++) {
        const sky = i < skyRows * w || skyMask[i - skyRows * w];
        const adjacent = blend(background[Math.max(0, i - 1)], background[i + 1], .5);
        let c = blend(background[i], adjacent, .39);
        if (sky) c = blend(c, near, .71 * daylight + .18 * night);
        landscape[i] = c;
      }
      landscape.copyWithin(start * w, (start - 1) * w);
      for (let y = 0; y < rows; y++) {
        const t = y / rows;
        const distance = w * (.018 + .043 * t);
        const blue = blend(basin, near, .87 * smooth((t - .47) * 1.82));
        const base = blend(blue, 0xff5c2800, .39 * daylight + .13 * (1 - night));
        for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (!mask[i]) continue;
          const waterColor = blend(base, clear, shallowness[i] * .93);
          const streak = Math.abs(wave(.018 * x, 1.08 * y) + .4 * wave(.095 * x, y * 1.96));
          body[i] = blend(waterColor, near, .21 * smooth(streak * .84));
          sun[i] = warm * Math.exp(-.5 * ((x - sunX) / distance) ** 2);
        }
      }
    }

    function draw(background, scene, t, change) {
      if (change) relight(background, change);
      const trail = light.trail;
      for (let y = 0; y < height; y++) {
        const d = (y + .5) / height;
        const row = (y >> 1) * w;
        // Perspective foreshortens waves at the far edge of the basin.
        const v = y * (1.62 - .46 * d);
        const fresnel = .58 - .36 * smooth(d * 1.18);
        const sparkle = (.062 + day * .022 - dark * .031) * (.33 + d);
        for (let x = 0; x < width; x++) {
          const u = x >> 1, i = row + u;
          if (!mask[i]) continue;
          // Waves at three scales travel independently. The facets tilt
          // the reflected ray through the actual, currently lit mountains.
          const swell = wave(x * .093 + t * 1.3, v * .61 - t * 1.55);
          const ripple = wave(x * .31 - t * 2.05, v * 2.03 - t * 2.65 + swell * .35);
          const chop = wave(x * 1.62 + t * 2.32, v * 3.72 + t * 4.1 + ripple * .49);
          const slope = (.44 * swell + .78 * ripple + .38 * chop) * breeze[i];
          const tilt = slope * (.44 + 4.35 * d);
          const ray = (y + .5) / 2 + tilt;
          const mirror = start - 1 - Math.max(0, ray / .92);
          const sy = Math.max(0, mirror);
          const sx = Math.max(0, Math.min(w - 1, Math.round(u + (.5 + d * 2) * (swell - .4 * slope))));
          const p = Math.floor(sy) * w + sx;
          let reflected = blend(landscape[p], landscape[p + w], sy % 1);
          // A peninsula casts a local reflection, without shifting the
          // mountains reflected farther out beyond its silhouette.
          if (headlands[sx] && ray < headlands[sx] + 2) {
            const bank = far[sx];
            const row = start + bank - 1 - Math.max(0, Math.round((ray - bank) / .8));
            reflected = blend(reflected, background[row * w + sx], smooth((headlands[sx] + 2 - ray) / 4));
          }
          const amount = Math.min(.88, Math.max(.03, fresnel + slope * sparkle)) * (1 - .59 * shallowness[i]);
          let c = blend(body[i], reflected, amount);
          const shine = slope * .043 + chop * .018 + day * .39 * smooth((slope + chop * .45 - 2.23) * 1.5);
          if (shine > 0) c = blend(c, light.reflected, shine * (1 - dark * .6));
          if (sun[i] > .001) {
            const glare = .22 + .78 * smooth((ripple + .7 * chop - .52) * .64);
            c = blend(c, light.glint, sun[i] * glare * (1 - .38 * d));
          }
          // Sample the actual streak, clipped by the mountains above.
          // A wave catches the light only when its reflected ray hits it.
          if (trail && mirror >= 0 && p + w < trail.length) {
            const power = trail[p] + (trail[p + w] - trail[p]) * (sy % 1);
            if (power) c = blend(c, 0xffffedcf, power / 255 * (.56 + .24 * Math.tanh(ripple)));
          }
          // Snow falling in front of the lake keeps its original pixel size.
          const at = start * w + i;
          if (scene[at] !== background[at]) c = scene[at];
          out[y * width + x] = c;
        }
      }
      ctx.putImageData(frame, 0, 0);
    }
    return draw;
  };
})();
