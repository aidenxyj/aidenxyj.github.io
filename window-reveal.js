// One camera move, played in either direction. All coordinates except
// canvas reads and writes are in the two-CSS-pixel grid of the paintings.
const { min, max, abs, round, floor, sin, PI } = Math;
const clamp = t => max(0, min(1, t));
const lerp = (a, b, t) => a + (b - a) * t;
function ease(a, b, x) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

function mix(a, b, t) {
  const u = 256 - t;
  return 0xff000000 | ((((a & 0xff00ff) * u + (b & 0xff00ff) * t) >>> 8) & 0xff00ff)
    | ((((a & 0xff00) * u + (b & 0xff00) * t) >>> 8) & 0xff00);
}

function read(canvas) {
  return canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
}

// Use the real silhouettes, including the small gaps inside each letter.
// A pixel carries all four of its samples so fine lines stay sharp at rest.
function separate(shot) {
  const { width, height } = shot.full;
  const image = read(shot.full);
  const full = new Uint32Array(image.data.buffer);
  const vista = new Uint32Array(read(shot.view).data.buffer);
  const wood = shot.shelves && new Uint32Array(read(shot.shelves).data.buffer);
  const actor = new Uint32Array(read(shot.cat).data.buffer);
  const ink = [];
  let base = vista;
  if (wood) {
    const plane = document.createElement('canvas');
    plane.width = width;
    plane.height = height;
    const ctx = plane.getContext('2d');
    ctx.drawImage(shot.view, 0, 0);
    ctx.drawImage(shot.wood, 0, 0);
    base = new Uint32Array(read(plane).data.buffer);
  }
  // Save just the lettering as a difference against the exact surface
  // beneath it, not a brightness threshold that changes at night.
  const type = full.slice();
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      const a = y * width + x, b = a + width;
      if ((actor[a] | actor[a+1] | actor[b] | actor[b+1]) >>> 24) {
        type[a] = base[a];
        type[b] = base[b];
        type[a+1] = base[a+1];
        type[b+1] = base[b+1];
      } else if (full[a] !== base[a] || full[a+1] !== base[a+1] ||
                 full[b] !== base[b] || full[b+1] !== base[b+1]) {
        ink.push(a);
      }
    }
  }
  return { image, type, vista, base, wood, cat: shot.cat, ink, ...shot.layout };
}

// Fine, deterministic timing within a single board or cluster of needles.
function grain(n) {
  const a = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((a ^ (a >>> 16)) & 65535) / 65536;
}

function put(out,p,src,a,dst,b,stride,t) {
  out[p] = mix(src[a],dst[b],t);
  out[p+1] = mix(src[a+1],dst[b+1],t);
  out[p+stride] = mix(src[a+stride],dst[b+stride],t);
  out[p+stride+1] = mix(src[a+stride+1],dst[b+stride+1],t);
}

// Mask at the painting's pixel size, then let the browser move the whole
// room at screen resolution. This keeps adjacent boards and picture frames
// locked together even when the camera travels less than a pixel per frame.
function roomLayers(ctx, shot, ready, bound) {
  const { width, height } = shot.wood;
  function surface(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return canvas.getContext('2d', { willReadFrequently: true });
  }
  const layer = surface(width,height), mask = surface(width/2,height/2);
  const opacity = mask.createImageData(width/2,height/2);
  const alpha = new Uint32Array(opacity.data.buffer);
  layer.imageSmoothingEnabled = false;

  function masked(art, timing, time, span) {
    for (let i = 0; i < alpha.length; i++) {
      const f = clamp((time-timing[i])/span + .5);
      alpha[i] = (255*f*f*(3-2*f)) << 24;
    }
    mask.putImageData(opacity,0,0);
    layer.globalCompositeOperation = 'copy';
    layer.drawImage(art,0,0);
    layer.globalCompositeOperation = 'destination-in';
    layer.drawImage(mask.canvas,0,0,width,height);
    return layer.canvas;
  }

  return (time, dx, dy, scale) => {
    if (time < .10) return;
    ctx.save();
    ctx.setTransform(scale,0,0,scale,2*dx,2*dy);
    ctx.imageSmoothingEnabled = true;
    if (time < .74) {
      const walls = time < .61 ? masked(shot.shelves,ready,time,.16) : shot.shelves;
      ctx.drawImage(walls,0,0);
      if (time > .41) ctx.drawImage(masked(shot.wood,bound,time,.1),0,0);
    } else {
      ctx.drawImage(shot.wood,0,0);
    }
    ctx.restore();
  };
}

export function windowReveal(ctx, outsideShot, roomShot, drawCat, reverse) {
  const outside = separate(outsideShot), inside = separate(roomShot);
  const { width: stride, height } = outside.image;
  const w = stride / 2, h = height / 2;
  const frame = ctx.createImageData(stride, height);
  const pixels = new Uint32Array(frame.data.buffer);
  const { left, right, top, bottom } = inside.aperture;
  const cx = (left + right) / 2, cy = (top + bottom) / 2;
  const startScale = 1.12 * max(w / (right - left), h / (bottom - top), 1);
  const binding = new Uint8Array(w*h);
  const ready = new Float32Array(w*h);
  const bound = new Float32Array(w*h).fill(1);
  const pines = new Set(outside.pines);
  const branches = [[], []], snow = [[], []], timber = [[], []], boards = [[], []];
  const index = (x, y) => 2 * (x + y * stride);
  const xOf = a => (a % stride) >> 1;
  const yOf = a => floor(a / (2 * stride));
  const { type, wood, vista, view, lake } = inside;
  const groups = inside.books;
  // The paint pass already knows the exact tilt of every book. Compare
  // against the bare shelf so even narrow spaces between books stay open.
  const covers = new Uint32Array(read(roomShot.wood).data.buffer);
  groups.forEach(({ left, right, top, bottom }, number) => {
    for (let y = max(0, floor(top)-4); y < min(h, bottom+2); y++) {
      for (let x = max(0, floor(left)-5); x < min(w, right+5); x++) {
        const a = index(x,y);
        if (covers[a] !== wood[a] || covers[a+1] !== wood[a+1] ||
            covers[a+stride] !== wood[a+stride] || covers[a+stride+1] !== wood[a+stride+1]) {
          binding[y*w+x] = number+1;
        }
      }
    }
  });

  // A continuous wave travels up from the sill. Neighbouring wood pixels
  // share the same timing, with just a little variation along the grain.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = x + y*w, a = index(x, y), side = +(x >= w/2);
      const jitter = grain(i);
      const lateral = clamp(2*abs(x - cx) / (right - left));
      if (y >= outside.lake.bottom - 1 && pines.has(outside.vista[a]) && jitter < .42) {
        branches[side].push(a);
      } else if (y > outside.lake.bottom + .08*h && jitter < .058) {
        snow[side].push(a);
      }
      const spine = groups[binding[i]-1];
      if (spine) {
        const up = clamp((spine.bottom - y) / (spine.bottom - spine.top));
        bound[i] = .475 + .165*up + .028*grain(binding[i]) + .008*jitter;
      }
      if (!(wood[a] >>> 24)) continue;
      const shelf = y >= bottom - 1 && y < bottom + 15 && x >= left-14 && x < right+14;
      const rail = y >= top-9 && y <= top+2 && x >= left-3 && x < right+3;
      const post = y > top && y < bottom && x >= left && x < right;
      const up = clamp((bottom-y)/(bottom-top));
      const inset = 1-lateral;
      if (rail || shelf || post) {
        ready[i] = .245 + .16*up + (.085+.025*up)*inset + .008*jitter;
        if (jitter < .085) timber[side].push(a);
      } else {
        const gap = max(0,top-y,y-bottom,left-x,x-right);
        ready[i] = .245 + .16*up + .085*inset - .065*clamp(gap/36) + .006*jitter;
        if (jitter < .013) boards[side].push(a);
      }
    }
  }

  // Pair the dark needles with the sash and the snow with cedar. Match
  // columns on each side of the valley to avoid crossing the open view.
  const byColumn = (a,b) => xOf(a) - xOf(b) || a - b;
  const flecks = [];
  function transfer(source, destination) {
    source.sort(byColumn);
    destination.sort(byColumn);
    const n = min(source.length,destination.length);
    for (let i = 0; i < n; i++) {
      const a = source[floor(i * source.length / n)], b = destination[floor(i * destination.length / n)];
      const x = xOf(a), y = yOf(a), u = xOf(b), v = yOf(b);
      const end = ready[v*w+u] + .025, delay = grain(a);
      flecks.push({ a,b,x,y,u,v,start: max(.025,end - .17 - .13*delay),end,
        lift: h * (.01 + .064*delay), drift: w * .032 * (delay - .5) });
    }
  }
  for (let side = 0; side < 2; side++) {
    transfer(snow[side], boards[side]);
    transfer(branches[side], timber[side]);
  }

  // The tap lifts each line of type into a thin strand. Feed the strokes
  // onto the spines in reading order, with a little delay along each line.
  const titles = inside.ink.filter(a => binding[yOf(a)*w+xOf(a)]).sort(byColumn);
  const lines = [];
  for (const a of outside.ink) {
    const y = yOf(a);
    if (!lines.length || y > lines.at(-1).last+3) lines.push({ start:y, last:y, pixels:[] });
    lines.at(-1).last = y;
    lines.at(-1).pixels.push(a);
  }
  const ink = [];
  const arrival = new Float32Array(w*h);
  for (const [i,line] of lines.entries()) {
    const dots = line.pixels.sort(byColumn);
    const start = clamp((line.start-outside.read.top)/h);
    const lo = floor(titles.length * i/lines.length);
    const hi = floor(titles.length * (i+1)/lines.length);
    const n = max(hi-lo,dots.length);
    for (let j = 0; j < n && hi>lo; j++) {
      const a = dots[floor(j*dots.length/n)], b = titles[lo+floor(j*(hi-lo)/n)];
      const x = xOf(a), y = yOf(a), u = xOf(b), v = yOf(b);
      const k = j/n, q = (i+k)/lines.length;
      const guideX = lerp(w * (.13 + .74*q), x, .26);
      const guideY = lerp((line.start+line.last)/2, h * (.43 + .072*sin(2*PI*q+.2)), .68)
        + .48*(y-(line.start+line.last)/2) - .022*h*sin(k*PI);
      const end = .78+.105*k+.017*(i%3);
      arrival[v*w+u] = end;
      ink.push({ a,b,x,y,u,v,guideX,guideY,start: .015 + .15*start + .07*k, end });
    }
  }

  const homeX = new Int32Array(w), paneX = new Int32Array(w);
  const drawRoom = roomLayers(ctx,roomShot,ready,bound);
  const sheet = document.createElement('canvas');
  sheet.width = stride;
  sheet.height = height;
  const letters = sheet.getContext('2d');
  const oldLake = outside.lake;
  const cropLeft = max(0,view.left), cropRight = min(w,view.right);
  const depth = l => l.bottom - l.top;
  const eye = l => l.top - depth(l)*.337/.308;
  // On a short display the room can extend below the captured image.
  // Preserve the treeline's height and take that crop out of the snow.
  const landmarks = (water,limit) => [
    eye(water), water.top, water.bottom,
    water.bottom + min(.82 * depth(water), .65 * (limit-water.bottom)),
    limit
  ];
  const horizon = landmarks(oldLake,h);
  const final = landmarks(lake,min(h,view.bottom));
  ctx.imageSmoothingEnabled = false;

  function printStroke(a, t) {
    put(pixels,a,inside.base,a,type,a,stride,256*t|0);
  }
  function settled(i, time) {
    const end = arrival[i] || .9;
    return ease(end-.1,end,time);
  }

  function scenery(time, pull, dx, dy, scale) {
    if (pull === 1) {
      // Once the camera stops, only the last title strokes are changing.
      // Use the exact final subpixels along the glass and the sill.
      pixels.set(type);
      for (const a of titles) {
        const t = settled(yOf(a)*w+xOf(a),time);
        if (t < 1) printStroke(a,t);
      }
      ctx.putImageData(frame,0,0);
      return;
    }
    const glassLeft = min(lerp(0,cropLeft,pull), max(0,dx + left*scale));
    const glassRight = max(lerp(w,cropRight,pull), min(w,dx + right*scale));
    const bounds = horizon.map((v,i) => lerp(v,final[i],pull));
    // The bottom of the window tracks the moving sill. The near snow
    // stays in perspective even while the entire frame is still offscreen.
    bounds[4] = lerp(min(h,dy+scale*bottom),final[4],ease(.7,.87,time));
    for (let x = 0; x < w; x++) {
      const u = clamp((x+.5-glassLeft) / (glassRight-glassLeft));
      homeX[x] = 2 * max(0,min(w-1,floor(u*w)));
      paneX[x] = 2 * max(0,min(w-1,floor(lerp(cropLeft,cropRight,u))));
    }
    for (let y = 0; y < h; y++) {
      // Match both banks, the snow line and the sky above the mountain
      // passes. The foreground falls away faster than the distant ridge.
      const band = y < bounds[1] ? 0 : y < bounds[2] ? 1 : y < bounds[3] ? 2 : 3;
      const f = (y+.5-bounds[band]) / (bounds[band+1]-bounds[band]);
      const old = lerp(horizon[band],horizon[band+1],f);
      const next = lerp(final[band],final[band+1],f);
      const homeY = max(0,min(h-1,floor(old))) * 2*stride;
      const paneY = max(0,min(h-1,floor(min(view.bottom-.5,view.top+abs(next-view.top))))) * 2*stride;
      // Hold the near pines until the sill is almost in place so their
      // silhouettes keep their proportions on a tall phone.
      const near = ease(bounds[2],bounds[3],y);
      const reveal = max((1-ease(0,h*.05,old))*ease(0,.22,time),
        ease(.22+.24*near,.54+.20*near,time));
      const cut = 256*reveal | 0;
      const row = 2 * stride * y;
      for (let x = 0; x < w; x++) {
        const a = homeY + homeX[x], c = paneY + paneX[x];
        put(pixels,row+2*x,outside.vista,a,vista,c,stride,cut);
      }
    }

    for (const r of flecks) {
      if (time >= r.end || time <= r.start) continue;
      const f = ease(r.start,r.end,time);
      const arc = 4*f*(1-f);
      const x = round(lerp(r.x,dx+scale*r.u,f) + r.drift*arc);
      const y = round(lerp(r.y,dy+scale*r.v,f) - r.lift*arc);
      if (x < 0 || x >= w || y < 0 || y >= h) continue;
      const p = index(x,y);
      const weight = .42*ease(0,.33,f)*(1-ease(.72,1,f));
      const tint = 256*f | 0;
      const amount = 256*weight | 0;
      pixels[p] = pixels[p+1] = pixels[p+stride] = pixels[p+stride+1] =
        mix(pixels[p],mix(outside.vista[r.a],wood[r.b],tint),amount);
    }
    ctx.putImageData(frame,0,0);
    drawRoom(time, dx, dy, scale);
  }

  return time => {
    if (time === 0 || time === 1) {
      ctx.putImageData(time ? inside.image : outside.image, 0, 0);
      return;
    }
    const pull = ease(.025,.87,time);
    // Ease the camera's distance. The walls enter earlier and decelerate
    // together as the camera settles in front of the bookcase.
    const scale = 1/lerp(1/startScale,1,pull);
    const travel = pull*scale;
    const dx = lerp(w/2,cx,travel) - cx*scale, dy = lerp(h/2,cy,travel) - cy*scale;
    scenery(time, pull, dx, dy, scale);

    // Keep the lettering above the moving boards. The print and the back
    // arrow inherit the same camera transform as their painted surfaces.
    pixels.fill(0);
    if (time > .68 && pull < 1) {
      const arrow = ease(.76,.84,time);
      for (const a of inside.ink) {
        const i = yOf(a)*w+xOf(a);
        const t = binding[i] ? settled(i,time) : arrow;
        if (t) printStroke(a,t);
      }
      letters.putImageData(frame,0,0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(sheet,2*dx,2*dy,scale*stride,scale*height);
      ctx.imageSmoothingEnabled = false;
      pixels.fill(0);
    }
    for (const r of ink) {
      if (time >= r.end) continue;
      const a = ease(r.start,.47,time), b = ease(.34+.095*(r.end-.78)/.14,r.end-.04,time);
      const x = round(2*lerp(lerp(r.x,r.guideX,a), dx+scale*r.u,b));
      const y = round(2*lerp(lerp(r.y,r.guideY,a), dy+scale*r.v,b));
      if (x < 0 || x >= stride-1 || y < 0 || y >= height-1) continue;
      const p = y*stride+x;
      put(pixels,p,outside.type,r.a,type,r.b,stride,256*b|0);
      const gold = 256*ease(.08,.74,a)*(1-ease(.15,.97,b))|0;
      if (gold) {
        const color = grain(r.a) > .59 ? 0xffecf9ff : 0xff95ceee;
        pixels[p] = mix(pixels[p],color,gold);
        pixels[p+1] = mix(pixels[p+1],color,gold);
        pixels[p+stride] = mix(pixels[p+stride],color,gold);
        pixels[p+stride+1] = mix(pixels[p+stride+1],color,gold);
      }
      // Pass the color to its stationary stroke on the spine before the
      // moving sample can jitter against the fine lines of the title.
      if (time > r.end-.1) {
        const mask = 0xffffff | ((255*(1-ease(r.end-.1,r.end,time))) << 24);
        pixels[p] &= mask;
        pixels[p+1] &= mask;
        pixels[p+stride] &= mask;
        pixels[p+stride+1] &= mask;
      }
    }
    letters.putImageData(frame,0,0);
    ctx.drawImage(sheet,0,0);
    carryCat(ctx,outside,inside,time,drawCat,reverse);
  };
}

function carryCat(ctx, outside, inside, time, draw, reverse) {
  // The back-arrow tap is already airborne. Release the paw and continue
  // that jump. Outbound, gather at Read and land as the top book fills in.
  const a = reverse ? inside.paws : outside.paws;
  const b = reverse ? outside.paws : inside.paws;
  const t = reverse ? 1-time : time;
  const start = reverse ? 0 : .16, end = reverse ? .59 : .72;
  if (t < start-.045 || t > end+.115) {
    ctx.drawImage(time < .5 ? outside.cat : inside.cat, 0, 0);
    return;
  }
  const f = clamp((t-start)/(end-start)), arc = 4*f*(1-f);
  const distance = b.x-a.x;
  const height = reverse ? max(0,(b.y-a.y)*.23) : min(65,min(a.y,b.y)*.36);
  const x = lerp(a.x,b.x,f), y = lerp(a.y,b.y,f)-height*arc;
  const travel = abs(distance) < 14 ? a.direction : Math.sign(distance);
  const turn = reverse && f < .14;
  const direction = turn || t <= start ? a.direction : t > end+.05 ? b.direction : travel;
  const tilt = reverse && turn ? .38*(1-ease(0,.14,f))
    : direction*.42*arc*Math.tanh((b.y-a.y-height*4*(1-2*f))/75);
  const size = 2*lerp(a.scale,b.scale,ease(0,1,f));
  draw(ctx,2*x,2*y,size,tilt,performance.now()/1000,{
    stand: 1-ease(end,end+.11,t), direction, view: 0, stride: .2+f*.35, trot: arc,
    flight: reverse ? .48+.52*f : f, airborne: (reverse || t > start) && f < 1,
    reachUp: turn ? .76*(1-ease(0,.12,f)) : 0,
    landing: t < start || (t >= end && t < end+.045)
  });
}
