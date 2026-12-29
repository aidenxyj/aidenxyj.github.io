// The ginger-and-white cat. Coordinates are canvas pixels at the cat's paws.
window.createSnowCat = function createSnowCat({
  w, h, startX, startY, farY = 0, nearY = startY, colors, paint, safe, route,
  snow = () => true, nearest = (x, y) => [x, y], perches = [], perchAt, restore,
  skiSpot, placeSkis, skiMode, skiRoute, skiStops, lakeTrail, elevation, seats, tint = c => c
}) {
  const { white, frost, shade, blue, slate, ink, ginger, gingerDark, gingerLight, cream,
    ivory, innerEar, nose, eye, russet, furShadow, skiRed, skiLight } = colors;
  const { min, max, round, abs, sin, cos, atan2, hypot, PI } = Math;
  const fur = { w: ivory, c: cream, s: furShadow, l: gingerLight, o: ginger,
    m: russet, b: gingerDark, k: eye, p: innerEar, n: nose };

  // The face is nine pixels across. Keep the muzzle, cheek bars and ear
  // markings in the same positions as the head turns through five views.
  const profile = [
    '..o....m.',
    '..lo..mo.',
    '..ollolo.',
    '.llooloom',
    '.lklcoomm',
    '.nwwcmoom',
    '..cwwwco.',
    '...scco..'
  ];
  const front = [
    '.o.....m.',
    '.lp...po.',
    '.lplolpo.',
    'lllowlooo',
    'olkcwckom',
    'ocwwnwwco',
    '.cwwwwwc.',
    '..scccs..'
  ];
  const toward = [
    '.o.....m.',
    '.lo...op.',
    '.lplllpo.',
    '.llwllooo',
    'olkwcklom',
    'cwwnwwcom',
    '.cwwwcco.',
    '..sccco..'
  ];
  const away = [
    '.o.....m.',
    '.lo...om.',
    '.lololoo.',
    '.llooolom',
    'cloolooom',
    '.clmmmoom',
    '..coooom.',
    '...ooom..'
  ];
  const back = [
    '.o.....m.',
    '.lo...om.',
    '.lololoo.',
    'llloooool',
    'looomooom',
    'ooomoomom',
    '.oooooom.',
    '..oooom..'
  ];

  // Seated and half-standing silhouettes. The head is placed separately
  // so the chin can lift as the weight rolls back onto the haunches.
  const seated = [
    '..cwwwcl....',
    '..cwwwclo...',
    '..cwwwcllo..',
    '..cwwlcoool.',
    '..cwwcooooom',
    '...cwcloooom',
    '...cwcooolom',
    '...cwsoomoob',
    '..wwcsccoomm',
    '..sscssmmbb.'
  ];
  // Hind legs folded underneath, with the forepaws tucked under the chin.
  const curled = [
    '........lll....',
    '......llomolo..',
    '....llooolomol.',
    '...looloooooom.',
    '..cwolloolooomm',
    '.cwwwcccooooomm',
    'cwwcccssmmmmmb.',
    '.sssssssssssb..'
  ];
  // Chin tucked into the white paws, tail folded around the near flank.
  // Keep the outline still once the cat has settled.
  const asleep = [
    '.o.....m.........',
    '.lo...po.lllll...',
    '.lplllpolomooll..',
    '.llowlooloomolol.',
    'olbbwcbbooloooom.',
    'cwwwnwwcoooooomol',
    '.cwwwwcslommoolom',
    'cwwscwwcmmoolomm.',
    '.sss.ssssmbbmm...'
  ];
  const seatedChest = [
    '..ocwwwco..',
    '..lcwwwcl..',
    '..lcwwwcl..',
    '.olcwwwclo.',
    '.oocwwwcoo.',
    'omocwwwcomo',
    'omocwcwcomo',
    'omocwcwcomo',
    '.ocwwswwco.',
    '..sss.sss..'
  ];
  // Seen from the front corner, the bib and forepaws stay under the
  // chin while the near haunch folds down beside them.
  const seatedToward = [
    '..cwwwcl...',
    '..cwwwclo..',
    '..cwwwclo..',
    '..cwwwcoom.',
    '.ocwwwcoom.',
    '.ocwccwooom',
    '.ocwccwomom',
    '.mcwscwooom',
    '.cwwswwcom.',
    '.sss.ssmm..'
  ];
  const risingToward = [
    '.cwwwcllo..',
    '.cwwwcloom.',
    '.cwwwcooom.',
    '.cwwwcoooom',
    '.ocwwclooom',
    '.ocwccoocom',
    '.ocw.cw.oo.',
    '.ccw.cw.co.',
    '.ww..ww.ss.',
    '.ss..ss....'
  ];
  const seatedBack = [
    '...loobo...',
    '...loboo...',
    '..llooobo..',
    '..looboob..',
    '..looooob..',
    '..lboooob..',
    '.loobooobb.',
    '.lobooooob.',
    '.booooooob.',
    '..bbbbbbb..'
  ];
  // In a rear three-quarter sit the near shoulder is under the ear,
  // and the far haunch carries the weight of the turned torso.
  const seatedAway = [
    '..llooo....',
    '..clomob...',
    '..clmoom...',
    '..clooomb..',
    '..cloooom..',
    '..clolomob.',
    '...cloooom.',
    '..cclomoom.',
    '..wclooomm.',
    '..ssmmmbb..'
  ];
  const risingAway = [
    '.llooo.....',
    '.clomob....',
    '.clmooom...',
    '..clooomb..',
    '..clooooom.',
    '...clomoom.',
    '...cloooom.',
    '..ccoo.oom.',
    '..wwc..com.',
    '..sss..smm.'
  ];
  const crouch = [
    '...ll........',
    '..cllolll....',
    '..cwwlooollo.',
    '..cwwcooooool',
    '..cwwcoooooom',
    '..cwwcoolooom',
    '..swwc.coooom',
    '..cww..coooom',
    '.cwwc..cwooom',
    '.sss...ssmmb.'
  ];
  const risingChest = [
    '...loool...',
    '..looooob..',
    '..looooob..',
    '.locwwwcob.',
    '.locwwwcob.',
    '.lolcwclob.',
    '.bobololob.',
    '.bobololob.',
    '..lccblcc..',
    '..bbb.bbb..'
  ];
  const risingBack = [
    '...loooo...',
    '...loboo...',
    '..looooob..',
    '..lobobob..',
    '..looooob..',
    '.looboboob.',
    '.looooooob.',
    '..bob.obob.',
    '..loo.oob..',
    '..bbl.bbb..'
  ];

  // Draw the tabby as a single silhouette at each viewing angle. The
  // shoulder blades and paws can move without stretching the rib cage.
  const sideBody = [
    '..ll.........',
    '.loollllolol.',
    'cwoooooolooom',
    'cwwcoooooooom',
    'cwwcllooooomm',
    '.cwwwccccooc.',
    '..ccccc..cc..'
  ];
  // Intermediate walking angles. The hips rotate behind the shoulders
  // as the cat turns from a profile to a head-on stride.
  const turnSide = [
    '....lllllll..',
    '..lloooolool.',
    '.clooooooooom',
    'cwwcoooooooom',
    'cwwclloooolom',
    'cwwwccoooomm.',
    '.cwwccccocc..',
    '..ccccc......'
  ];
  const towardBody = [
    '....llllll..',
    '..lloololoo.',
    '.cllooooooom',
    '.cwwloooooom',
    'cwwwclooooom',
    'cwwwcooooomm',
    'cwwwccollom.',
    '.cwwccwcc...',
    '..ccccc.....'
  ];
  // The rear legs tuck higher in the air than in a grounded stride.
  const towardLeap = [
    '......llll..',
    '....llloloo.',
    '...lloooloom',
    '..llooooooom',
    '.ccwooooooom',
    '.cwwclooooom',
    'cwwwcooooomm',
    'cwwwccollom.',
    '.cwwccwcc...',
    '..ccccc.....'
  ];
  const uphill = [
    '..lll.......',
    '..loooll....',
    '.clooooll...',
    '.cclooolll..',
    '.ccloooooom.',
    '..ccloooooom',
    '...cloooooom',
    '....cloooomm',
    '......ccowm.',
    '.......cwc..'
  ];
  const turnFront = [
    '....lllll..',
    '...looollo.',
    '..lloooooom',
    '..looooooom',
    '.clooooooom',
    '.cwwcloooom',
    '.cwwwcooom.',
    '.cwwwccom..',
    '.ccwwcc....',
    '..ccwc.....'
  ];
  const chest = [
    '..llll..',
    '.loooob.',
    '.loooob.',
    'loooooob',
    'loooooob',
    'loooooob',
    'locwwcob',
    'lcwwwwcb',
    '.cwwwwc.',
    '.cwwwwc.',
    '..lwwb..'
  ];
  const haunches = [
    '..loobo..',
    '..loboo..',
    '..loobo..',
    '..looob..',
    '..loboo..',
    '..loooo..',
    '.lobooob.',
    '.looooob.',
    '..looob..',
    '..loobb..',
    '...lob...'
  ];
  const lookingUp = [
    '..o....m.',
    '..lo..po.',
    '.lkllloo.',
    '.nwwoooom',
    '.cwwcmoom',
    '..cwwcoo.',
    '...cwwco.',
    '....sco..'
  ];
  const perched = [
    '..cwl..lll..',
    '..cwwlloool.',
    '.cwwwclooool',
    '.cwwwcooooom',
    '.cwwcoooooom',
    '.cwwccloomm.',
    '.swwcmmmmm..',
    '..ss........'
  ];
  // At the far end of the lift a full-size face would fill the seat.
  // Preserve the ginger ears and white bib at whole-pixel sizes.
  const distantRiders = [
    ['o.o.', 'lowo', '.wom'],
    ['o.o..', 'lol..', 'cwloo', '.womm'],
    ['o..o..', 'olol..', 'ckcol.', '.wwloo', '.swomm'],
    ['o..o...', 'lool...', 'ckcl...', 'cwwclo.', '..wlooo', '..swomm'],
    ['o..o....', 'lool....', 'ckcol...', 'cwwwl...', '..wwlooo', '..wcooom', '..swomm.'],
    ['.o..o....', '.lool....', '.lcol....', 'ckwkol...', '.wwwcloo.', '...wclooo', '...wcooom', '...ssomm.']
  ];

  // At a distance the ears, eyes and pale muzzle still need their own
  // pixels. Give each view a smaller drawing instead of resampling it.
  const smallFaces = new Map([
    [profile, [
      '.o....m.',
      '.lo..mo.',
      '.lloloo.',
      '.lklooom',
      '.nwwclom',
      '..cwwco.',
      '...sco..'
    ]],
    [front, [
      'o.....m',
      'lp...po',
      'llololo',
      'olkwklo',
      'ocwnwco',
      '.cwwwc.',
      '..scs..'
    ]],
    [toward, [
      '.o....m.',
      '.lo..pm.',
      '.lololo.',
      'okcwklom',
      'cwwnwcom',
      '.cwwwco.',
      '..scco..'
    ]],
    [away, [
      '.o....m.',
      '.lo..om.',
      '.lololo.',
      '.lloooom',
      'clooomom',
      '.coooom.',
      '..ooom..'
    ]],
    [back, [
      'o.....m',
      'lo...om',
      'llooloo',
      'looloom',
      'oooomom',
      '.oooom.',
      '..ooo..'
    ]],
    [lookingUp, [
      '..o...m.',
      '.llo.po.',
      '.kclooo.',
      '.nwwooom',
      '.cwwclo.',
      '..cwwco.',
      '...sco..'
    ]]
  ]);

  // Trim only specific rows of coat, preserving paws and markings. The
  // first and third steps shorten the body, the middle one the head.
  function trim(rows, omitRows, omitCols) {
    return rows.filter((_, j) => !omitRows.includes(j))
      .map(row => [...row].filter((_, i) => !omitCols.includes(i)).join(''));
  }
  const bodies = new Map();
  function sizes(rows, mid, small) {
    bodies.set(rows, [rows, mid, mid, small]);
  }
  sizes(seated, trim(seated, [4], [2]), [
    '..cwwlo...',
    '..cwcllo..',
    '..cwwolo..',
    '..cwcooom.',
    '..cwcoolom',
    '..cwsoooom',
    '.ccwcsooom',
    '.sscssmmm.'
  ]);
  sizes(seatedChest, trim(seatedChest, [5], [5]), trim(seatedChest, [4, 6], [3, 7]));
  sizes(curled, trim(curled, [4], [5]), trim(curled, [3, 5], [4, 7, 10]));
  sizes(asleep, trim(asleep, [3], [10]), [
    '.o....m.lll...',
    '.lo..poloool..',
    '.lplwloolomol.',
    'obbwcbboooooml',
    'cwwnwwcooomolm',
    '.cwwwcsmmlomm.',
    'cwscwwsmbmm...'
  ]);
  sizes(seatedToward, trim(seatedToward, [3], [4]), trim(seatedToward, [3, 6], [4, 8]));
  sizes(risingToward, trim(risingToward, [3], [4]), trim(risingToward, [3, 6], [4, 8]));
  sizes(seatedBack, trim(seatedBack, [3], [5]), trim(seatedBack, [3, 6], [3, 7]));
  sizes(seatedAway, trim(seatedAway, [3], [5]), trim(seatedAway, [3, 6], [3, 7]));
  sizes(risingAway, trim(risingAway, [3], [5]), trim(risingAway, [3, 6], [3, 7]));
  sizes(risingChest, trim(risingChest, [2], [5]), trim(risingChest, [2, 6], [3, 7]));
  sizes(risingBack, trim(risingBack, [2], [5]), trim(risingBack, [2, 6], [3, 7]));
  sizes(crouch, trim(crouch, [4], [8]), trim(crouch, [4, 7], [3, 8]));
  sizes(sideBody, trim(sideBody, [], [8]), trim(sideBody, [4], [3, 8]));
  sizes(turnSide, trim(turnSide, [4], [7]), trim(turnSide, [4], [5, 8]));
  sizes(towardBody, trim(towardBody, [4], [5]), trim(towardBody, [4, 6], [4, 7]));
  sizes(turnFront, trim(turnFront, [4], [5]), trim(turnFront, [4, 7], [4, 7]));
  sizes(towardLeap, trim(towardLeap, [4], [5]), trim(towardLeap, [4, 6], [4, 7]));
  sizes(uphill, trim(uphill, [4], [5]), trim(uphill, [2, 5], [3, 6]));
  sizes(chest, trim(chest, [4], [4]), trim(chest, [4, 8], [2, 5]));
  sizes(haunches, trim(haunches, [4], [4]), trim(haunches, [3, 7], [3, 5]));
  sizes(perched, trim(perched, [], [7]), trim(perched, [3], [5, 8]));

  const position = () => [round(x), round(y)];
  const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  const mix = (a, b, t) => a + (b - a) * t;
  // The direction and stride are measured on the foreshortened snow plane.
  const pace = 25, perspective = 1.6;
  // A 16-pixel profile represents 44 cm from nose to rump. The snow
  // plane projects its depth by 1/perspective, so verticals shorten too.
  const bodyLength = 16;
  // The seated silhouette spans 16 intervals from ear to ground. Use a
  // continuous projection for moving joints and four whole-pixel poses.
  const range = max(1, nearY - farY);
  const scaleAt = py => 1 - 3 / 16 * smooth((nearY - py) / range);
  let scale = 1, sizeStep = 0;
  const leapLength = 1.16 * bodyLength;
  const gravity = 9.81 * (bodyLength / .44) * Math.sqrt(1 - 1 / perspective ** 2);
  const printLifetimeMs = 16000;
  let x = startX, y = startY, facing = 1;
  let next = 0, path = [], previousTime, carry = 0;
  let stride = 0, dx = -1, dy = 0, standing = 0, view = 0;
  let running = false, trot = 0;
  let runUp = 0, flight = 0, height = 0, jump, redirect, landed = -Infinity;
  let treeGoal, climb, ride;
  // Only the trail can leave the walkable snow. A progress of one
  // means the cat is out of sight, waiting for a return destination.
  let departing = false, lakeProgress = null;
  // Gear travels from the snow (-1) to the paws (0) and up to the mouth (1).
  let skis = false, pickupGoal = false, dropped = false;
  let skiing = null, gear = -1, glide = 0, edge = 0, brake = 0;
  let pivot = false;
  const wedge = () => .125 * brake;
  const terrainChanges = [];
  const legEnd = () => terrainChanges[0]?.at ?? path.length;
  const blades = [], grooves = [];
  const silhouette = new Set();
  const lastGroove = [];
  const riding = () => skis && skiing !== 'up' && !climb && !ride && !pivot;
  const skisPlanted = () => !skis && gear === -1;
  const gearTarget = () => !skis ? -1 : skiing === 'up' || pivot ? 1 : 0;
  let compression = 0, push = 0;
  let lookUntil = -Infinity, lookSide = 0;
  const prints = [];
  const powder = [];
  let still = false, onShelf = false, tap = 0, reachUp = 0;
  let idle, nextIdle = 0;
  let wakeUntil = -Infinity;
  let followingName = false;
  const walkingOnSnow = () => standing >= .72 && !running && !jump && !skis && !onShelf && lakeProgress === null;
  // Side is anatomical. It stays with the paw even if the cat turns around.
  const paws = [-1, 1].map(side => ({
    front: { side, joint: 4.25, offset: side < 0 ? .2 : .7 },
    hind: { side, joint: -4.25, offset: side < 0 ? .5 : 0 }
  }));

  function stamp(px, py, time, depth = 1) {
    const ix = round(px), iy = round(py);
    if (!snow(ix, iy)) return;
    if (prints.length >= 256) prints.shift();
    const mark = [ix, iy, time, depth];
    prints.push(mark);
    return mark;
  }

  // Fade each impression into the actual snow beneath it, even while seated.
  function tracks(nowMs) {
    while (prints.length && nowMs - prints[0][2] >= printLifetimeMs) prints.shift();
    for (const mark of prints) {
      const [px, py] = mark;
      mark[2] ??= nowMs;
      const age = min(1, max(0, (nowMs - mark[2]) / printLifetimeMs));
      const opacity = mark[3] * (1 - age) ** 2 * (1 + 2 * age);
      ground(px, py, blue, opacity);
      ground(px + 1, py, shade, opacity);
      ground(px, py - 1, shade, opacity);
    }
    // Keep the two narrow lines softer than the deeper paw prints.
    let faded = 0;
    for (const [px, py, time] of grooves) {
      const fade = 1 - smooth((nowMs - time) / printLifetimeMs);
      if (!fade) faded++;
      else {
        ground(px, py, blue, .53 * fade);
        ground(px, py + 1, white, .8 * fade);
      }
    }
    if (faded) grooves.splice(0, faded);
  }

  function cutSnow(seconds, distance, cx = x, cy = y) {
    const turning = skiing === 'down' ? abs(edge) : 0;
    for (const side of [-1, 1]) {
      const [u, v] = project(0, side);
      const px = round(cx + u * facing * scale), py = round(cy + v * scale);
      const prior = lastGroove[side + 1];
      if (!prior || prior[0] !== px || prior[1] !== py) {
        const mark = [px, py, round(seconds * 1000)];
        grooves.push(mark);
        lastGroove[side + 1] = mark;
      }
      if (Math.random() < distance * (.06 + .55 * turning)) {
        scatter([px - 8 * dx * scale, py - 8 * dy * scale], seconds, turning > .45 ? 4 : 1,
          -13 - 10 * turning, 14 + 18 * turning, 24 + 15 * turning);
      }
    }
  }

  // Powder leaves the contact point in a fan, independent of the cat's
  // subsequent motion. Tiny foot scuffs share the gravity of a larger puff.
  function scatter(mark, time, count, kick, spread, lift, foreground = false) {
    if (still || !mark) return;
    for (let i = 0; i < count; i++) {
      const along = kick * (.38 + .86 * Math.random());
      const across = spread * (2 * (i + Math.random()) / count - 1);
      powder.push({
        x: mark[0], y: mark[1], time, scale,
        vx: dx * along + dy * perspective * across,
        vy: dy * along - dx * across / perspective,
        vz: lift * (.5 + .55 * Math.random()),
        clump: count > 4 && i % 3 === 0, foreground
      });
    }
  }

  function spray(seconds, foreground) {
    for (let i = powder.length - 1; i >= 0; i--) {
      const p = powder[i];
      if (p.foreground !== foreground) continue;
      const age = max(0, seconds - p.time);
      const fall = gravity * age / 2;
      if (fall >= p.vz) {
        powder.splice(i, 1);
        continue;
      }
      const u = round(p.x + p.vx * age * p.scale);
      const v = round(p.y + (p.vy - p.vz + fall) * age * p.scale);
      const opacity = 1 - smooth((fall / p.vz - .42) / .58);
      ground(u, v, shade, opacity);
      if (p.clump) {
        ground(u + 1, v, shade, .74 * opacity);
        ground(u, v + 1, blue, .55 * opacity);
        ground(u, v - 1, white, opacity);
      }
    }
  }

  // Walkers wander a little. A cross-country skier makes a long, shallow
  // S on the snow plane, tapering back onto the route at either end.
  function followSegment(ax, ay, bx, by, mode) {
    const vx = bx - ax, vy = by - ay, length = hypot(vx, vy);
    if (!length) return;
    const steps = Math.ceil(2 * length);
    const flat = mode === 'flat';
    const projection = flat ? perspective : 1;
    const span = hypot(vx, vy * projection);
    const waves = flat ? 2 * max(1, round(span / 220)) : length > 105 ? 2 : 1;
    const bends = [];
    if (flat) {
      const width = min(10, .092 * span / waves) * smooth(span / 42);
      if (width >= .65) {
        bends.push([width], [-width], [width / 2], [-width / 2]);
        // Beside the crest both arcs may need to fall on the snow side.
        bends.push([width, true], [-width, true]);
      }
    } else if (mode !== 'down') {
      const width = min(length * .14 / waves, 19) * (.65 + Math.random() * .35);
      const arc = Math.random() < .5 ? -width : width;
      bends.push([arc], [-arc], [arc * .45], [-arc * .45]);
    }
    bends.push([0]);
    const start = path.length;
    for (const [width, inset] of bends) {
      path.length = start;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const wave = sin(t * PI * waves);
        const bend = width * (inset ? wave * wave : wave) * sin(t * PI);
        const px = ax + vx * t - vy * bend / span * projection;
        const py = ay + vy * t + vx * bend / span / projection;
        // Only wander off the planned line on open snow.
        if (!safe(round(px), round(py), width ? 2 : 1)) {
          if (width) break;
          // A grid route may graze the corner of a blocked cell.
          continue;
        }
        path.push([px, py]);
      }
      if (path.length === start + steps) break;
    }
  }

  // Match the tangent at each end to ease into a new heading over
  // about two body lengths without interrupting the glide.
  function roundGlide(first, last, ax, ay, ux, uy) {
    const count = last - first + 1;
    if (count < 6) return;
    const [bx, by] = path[last];
    const [px, py] = path[last - 1];
    const step = hypot(bx - px, (by - py) * perspective);
    if (!step) return;
    const vx = (bx - px) / step, vy = (by - py) / step;
    const length = hypot(bx - ax, (by - ay) * perspective);
    const curve = [];
    for (let i = 1; i < count; i++) {
      const t = i / count, reach = length * t * (1 - t);
      const cx = mix(ax, bx, smooth(t)) + reach * mix(ux, -vx, t);
      const cy = mix(ay, by, smooth(t)) + reach * mix(uy, -vy, t);
      if (!safe(round(cx), round(cy), 2)) return;
      curve.push([cx, cy]);
    }
    path.splice(first, curve.length, ...curve);
  }

  function goToLake(seconds, fast) {
    return moveTo(...lakeTrail[0], seconds, fast, undefined, false, true);
  }

  function moveTo(tx, ty, seconds, fast = false, tree, pickup = false, lake = false) {
    followingName = false;
    if (idle?.action === nap && seconds != null) {
      // Uncurl from the current pose before stepping off, even on a
      // double click. A second destination doesn't restart the wake-up.
      const age = seconds - idle.start;
      wakeUntil = seconds + min(1.65, age, (idle.duration - age) * 1.32) / 7;
    }
    idle = null;
    if (ride) {
      // Keep the latest destination while the cat finishes its jump.
      // A double click on an equipped rider drops the skis after landing.
      redirect = [tx, ty, fast, tree, pickup, lake];
      return true;
    }
    if (lakeProgress !== null) {
      // Reversing in the pass retraces the same path. Keep the latest
      // click for normal navigation once the cat reaches open snow.
      if (departing !== lake) previousTime = seconds;
      departing = lake;
      redirect = lake ? null : [tx, ty, fast, tree, pickup];
      running = fast;
      return true;
    }
    if (pickup) {
      if (skis) {
        if (!fast) return true;
        if (jump) {
          redirect = [tx, ty, true, undefined, true];
          return true;
        }
        // Set them back in powder beside the cat, even in mid-run.
        const [ax, ay] = climb?.tree.approach || position();
        skiSpot = placeSkis?.(ax + (ax < w / 2 ? 13 : -13), ay) || nearest(ax, ay);
        dropped = true;
        if (climb) gear = -1;
        skis = running = departing = pivot = false;
        skiing = treeGoal = null;
        terrainChanges.length = 0;
        next = carry = glide = edge = brake = runUp = 0;
        path = [];
        return true;
      }
      if (!skiSpot) return false;
      [tx, ty] = skiSpot;
    }
    // Finish a leap or back down the trunk before following the latest click.
    // Choosing the current perch again reverses a descent.
    if (jump || climb) {
      const same = tree && climb && tree.id === climb.tree.id &&
        tree.seatX === climb.tree.seatX && tree.seatY === climb.tree.seatY;
      redirect = same ? null : [tx, ty, fast, tree, pickup, lake];
      return true;
    }
    const [ax, ay] = position();
    const walking = next < path.length;
    const goal = path[path.length - 1];
    // A double-click speeds up the walk already begun by its first click.
    if (goal && round(goal[0]) === tx && round(goal[1]) === ty) {
      departing = lake;
      treeGoal = tree;
      pickupGoal = pickup;
      running = fast;
      return true;
    }
    const stops = skis ? skiStops(ax, ay, tx, ty) : [];
    stops.push([tx, ty]);
    let fromX = x, fromY = y;
    const legs = [];
    for (const [endX, endY] of stops) {
      const corners = route(round(fromX), round(fromY), endX, endY);
      if (!corners.length && (round(fromX) !== endX || round(fromY) !== endY)) return false;
      const mode = skis ? skiMode(fromX, fromY, endX, endY) : null;
      legs.push({ fromX, fromY, endX, endY, corners, mode });
      fromX = endX;
      fromY = endY;
    }
    departing = lake;
    treeGoal = tree;
    pickupGoal = pickup;
    running = fast;
    const gliding = walking && riding() && glide > .1;
    pivot = false;
    skiing = legs[0].mode;
    terrainChanges.length = 0;
    path = [];
    next = 0;
    if (!walking) {
      carry = 0;
      previousTime = seconds;
    }
    for (const { fromX, fromY, endX, endY, corners, mode } of legs) {
      if (path.length) terrainChanges.push({ at: path.length, mode });
      const turns = mode === 'down' && skiRoute(fromX, fromY, endX, endY, corners);
      if (turns?.length) path.push(...turns);
      else {
        let px = fromX, py = fromY;
        let previous = 0;
        for (const [bx, by] of corners) {
          const start = path.length;
          followSegment(px, py, bx, by, mode);
          const count = path.length - start;
          if (mode === 'flat' && !start && gliding) {
            roundGlide(0, min(63, count - 1), x, y, dx, dy);
          } else if (mode === 'flat' && previous) {
            const span = min(28, Math.floor(min(previous, count) / 2));
            if (span >= 3) {
              const [ax, ay] = path[start - span - 1];
              const length = hypot(px - ax, (py - ay) * perspective);
              if (length) roundGlide(start - span, start + span - 1, ax, ay, (px - ax) / length, (py - ay) / length);
            }
          }
          previous = count;
          px = bx;
          py = by;
        }
      }
    }
    if (path.length && seconds != null) {
      lookSide = Math.sign(tx - x);
      lookUntil = seconds + .22;
    }
    return true;
  }

  function followRedirect(seconds) {
    const [tx, ty, fast, tree, pickup, lake] = redirect;
    redirect = null;
    moveTo(tx, ty, seconds, fast, tree, pickup, lake);
  }

  // Turn into bends and slow down to change direction on a new click.
  function faceForward(dt) {
    const [nx, ny] = path[min(next + 9, legEnd() - 1)];
    return turnToward(nx, ny, dt);
  }

  function turnToward(nx, ny, dt) {
    const target = atan2((ny - y) * perspective, nx - x);
    const current = atan2(dy * perspective, dx);
    const delta = atan2(sin(target - current), cos(target - current));
    // Give a walking turn enough time to pass through the intermediate
    // poses, even when a new click changes the heading in one step.
    const walkingDown = walkingOnSnow() && (dy > 0 || ny > y);
    const maxTurn = (skiing === 'flat' || walkingDown ? 4.5 : 10) * dt;
    const turn = min(maxTurn, max(-maxTurn, delta));
    if (skiing === 'down' && dt) {
      edge = mix(edge, max(-1, min(1, turn / (dt * 4))), min(1, dt * 10));
    }
    dx = cos(current + turn);
    dy = sin(current + turn) / perspective;
    // Leave a margin between views so shallow turns do not flicker.
    const slope = abs(dy);
    if (slope < (view === 0 ? .37 : .26)) view = 0;
    else if (slope > (view === 2 ? .53 : .59)) view = 2;
    else view = 1;
    if (view !== 2) facing = dx < 0 ? 1 : -1;
    return max(.12, cos(delta - turn));
  }

  // Use the very same projection for a leg and for its impression. Convert
  // back to local sprite coordinates only when drawing the leg.
  function project(distance, side, height = 0) {
    // Both sets of paws share a baseline on a shelf viewed straight on.
    if (onShelf) return [-distance, -height];
    const stanceWidth = mix(2.56, 1.38, smooth(abs(gear)));
    const lateral = side * (stanceWidth - distance * wedge() + abs(dy));
    return [(dx * distance + dy * perspective * lateral) * facing,
      dy * distance - dx * lateral / perspective - 4 * abs(dy) - height];
  }

  // In a trot the diagonal paws move together and spend less time grounded.
  const cycle = speed => 13 + 3.5 * speed;
  const stance = speed => .62 - .10 * speed;
  const timing = (paw, speed) => paw.offset - (paw.joint > 0 ? .2 * speed : 0);

  function plant(paw, fore, cx, cy, time) {
    const [tx, ty] = path[legEnd() - 1] || [cx, cy];
    const reach = min(cycle(trot) * stance(trot) / 2, hypot(tx - cx, (ty - cy) * perspective));
    const [u, v] = project(paw.joint + reach, paw.side);
    let px = round(cx + u * facing * scale), py = round(cy + v * scale);
    // A hind paw normally steps into the print on its own side. On a
    // sharp bend the earlier print can be too far away to reach.
    const index = fore ? prints.indexOf(fore) : -1;
    if (index >= 0 && hypot(px - fore[0], py - fore[1]) <= 2) {
      [px, py] = fore;
      prints.splice(index, 1);
    }
    paw.contact = stamp(px, py, time, paw.joint > 0 ? .68 : 1);
  }

  // Aim just over a body length down the existing route. There must
  // be a clear straight line to it and enough snow left to slow down.
  function launch(speed, seconds) {
    let end = next, distance = 0;
    const limit = legEnd() - 15;
    while (end < limit) {
      const [tx, ty] = path[end];
      distance = hypot(tx - x, (ty - y) * perspective);
      if (distance >= leapLength * scale) break;
      end++;
    }
    if (end >= limit || distance > leapLength * scale + 1) return;
    const [tx, ty] = path[end];
    const ux = (tx - x) / distance, uy = (ty - y) / distance;
    if (ux * dx + uy * dy * perspective ** 2 < .96) return;
    for (let s = 0; s < distance; s += .5) {
      const ix = round(x + ux * s), iy = round(y + uy * s);
      if (!safe(ix, iy) || !safe(ix - 1, iy) || !safe(ix + 1, iy) ||
          !safe(ix, iy - 1) || !safe(ix, iy + 1)) return;
    }
    dx = ux;
    dy = uy;
    const duration = distance / speed;
    jump = { x, y, tx, ty, end, duration, elapsed: 0 };
    runUp = carry = 0;
    for (const { front, hind } of paws) {
      const [u, v] = project(-7, hind.side);
      const mark = stamp(x + u * facing * scale, y + v * scale, round(seconds * 1000));
      scatter(mark, seconds, 6, -32, 21, 44);
      front.contact = hind.contact = null;
    }
  }

  function fly(dt, seconds) {
    jump.elapsed += dt;
    const { tx, ty, duration, elapsed } = jump;
    flight = min(1, elapsed / duration);
    x = mix(jump.x, tx, flight);
    y = mix(jump.y, ty, flight);
    // Equal takeoff and landing elevations give v_z = g * duration / 2.
    height = .5 * gravity * elapsed * (duration - elapsed);
    if (flight < 1) return 0;
    next = jump.end + 1;
    jump = null;
    height = flight = 0;
    const remaining = elapsed - duration;
    landed = seconds - remaining;
    runUp = -1.5 * cycle(trot);
    const { front } = paws[facing === 1 ? 1 : 0];
    stride = Math.ceil(stride) - timing(front, trot);
    plant(front, null, x, y, round(landed * 1000));
    scatter(front.contact, landed, 10, 39, 42, 49);
    scatter(front.contact, landed, 7, -18, 35, 35, true);
    if (redirect) followRedirect(landed);
    return remaining;
  }

  function travelTrail(dt, seconds) {
    const last = lakeTrail.length - 1;
    const index = round(lakeProgress * last);
    [x, y] = lakeTrail[index];
    if (departing && lakeProgress === 1) return;
    const direction = departing ? 1 : -1;
    skiing = skis ? (departing ? 'down' : 'up') : null;
    standing = 1;
    if (still || lakeProgress === 1) gear = gearTarget();
    const change = gearTarget() - gear;
    if (change) {
      gear += Math.sign(change) * min(abs(change), dt * 2.35);
      glide = trot = 0;
      return;
    }
    const ahead = min(last, max(0, index + direction * 7));
    const alignment = turnToward(...lakeTrail[ahead], still ? 1 : dt);
    const sliding = riding();
    glide = sliding ? min(1, glide + 3 * dt) : 0;
    trot = sliding ? glide : running ? 1 : 0;
    // Shorter projected strides slow the final approach to the trees.
    const paceHere = sliding ? 30 + glide * 40 : pace * (running ? 2.15 : 1);
    const distance = paceHere * scale * alignment * dt;
    const before = stride;
    lakeProgress = still ? (departing ? 1 : 0)
      : min(1, max(0, lakeProgress + direction * 2 * distance / last));
    const nextIndex = round(lakeProgress * last);
    [x, y] = lakeTrail[nextIndex];
    stride += distance / (scale * (sliding ? 24 : cycle(trot)));
    if (!still && scale > .58 && snow(round(x), round(y))) {
      if (sliding) {
        for (let i = index + 1; i <= nextIndex; i++) cutSnow(seconds, .5, ...lakeTrail[i]);
      } else if (Math.floor(before * 2) !== Math.floor(stride * 2)) {
        const [u, v] = project(0, stride % 1 < .5 ? -1 : 1);
        stamp(x + u * facing * scale, y + v * scale, round(seconds * 1000), .65);
      }
    }
    if (!departing && lakeProgress === 0) {
      lakeProgress = null;
      scale = scaleAt(y);
      glide = edge = carry = runUp = 0;
      followRedirect(seconds);
    }
  }

  // Measure the approach along the actual turns. Samples are farther
  // apart on a vertical traverse than on a horizontal one.
  function brakePressure(downhill) {
    const change = terrainChanges[0];
    // Coast between skiing modes and through the trail entrance.
    if (change ? change.mode !== 'up' : departing) return 0;
    const end = legEnd();
    const coast = scale * (downhill ? 38 : 20);
    let distance = -carry, ax = x, ay = y;
    for (let i = next; i < end; i++) {
      const [bx, by] = path[i];
      distance += hypot(bx - ax, (by - ay) * perspective);
      if (distance >= coast) return 0;
      ax = bx;
      ay = by;
    }
    return 1 - max(0, distance) / coast;
  }

  // Take short steps in place, still holding the skis. Follow the
  // steepest descent of the same snow surface that chose the uphill leg.
  function turnDownhill(dt) {
    const u = elevation(x - 2, y) - elevation(x + 2, y);
    const v = (elevation(x, y - 2) - elevation(x, y + 2)) / (perspective ** 2);
    const angle = atan2(v * perspective, u) - atan2(dy * perspective, dx);
    const remaining = abs(atan2(sin(angle), cos(angle)));
    const step = min(remaining, dt * min(6, 1.4 + 5 * remaining));
    turnToward(x + u, y + v, step / 10);
    stride += step / PI;
    pivot = step < remaining;
  }

  function advance(seconds, reducedMotion) {
    let dt = previousTime == null ? 0 : max(0, min(.15, seconds - previousTime));
    previousTime = seconds;
    if (ride) {
      advanceRide(seconds);
      if (ride) return;
      dt = 0;
    }
    // Relax the wedge and rise on the bindings after the blades stop.
    if (reducedMotion || !riding()) brake = 0;
    else if (next >= path.length) brake = max(0, brake - dt * 2.8);
    if (lakeProgress !== null) {
      travelTrail(dt, seconds);
      if (lakeProgress !== null) return;
      dt = 0;
    }
    if (climb) {
      climbStep(dt, seconds);
      if (climb) return;
      dt = 0;
    }
    if (reducedMotion) {
      jump = null;
      powder.length = runUp = flight = height = 0;
      if (redirect) followRedirect(seconds);
    } else if (jump) {
      dt = fly(dt, seconds);
      if (jump) return;
    }
    if (pivot) {
      turnDownhill(reducedMotion ? 1 : dt);
      if (pivot) return;
      dt = 0;
    }
    if (gear !== gearTarget()) {
      // Finish the transfer before setting off. Reversing mid-transfer
      // works from its current angle without snapping a blade to the snow.
      const target = gearTarget();
      const step = reducedMotion ? 2 : dt * 2.35;
      gear += max(-step, min(step, target - gear));
      standing = 1;
      trot = glide = edge = 0;
      if (gear !== target) return;
      dt = 0;
    }
    if (!running) runUp = 0;
    if (next >= path.length) {
      if (skis) {
        standing = 1;
        return;
      }
      if (followingName) {
        turnToward(x - 8, y, reducedMotion ? 1 : dt);
        if (dx < -.99) followingName = false;
      }
      if (standing) {
        standing = reducedMotion ? 0 : max(0, standing - dt * 1.72);
        if (standing < .72) {
          trot = 0;
          for (const { front, hind } of paws) front.contact = hind.contact = null;
        }
      }
      return;
    }
    // Ears lead the turn. A new click reverses a sit from its current pose.
    if (!reducedMotion && seconds < max(wakeUntil, lookUntil - .14) && !standing) return;
    if (!standing && !reducedMotion && !skis && dt > 0) {
      // The two places the paws pressed into the snow while sitting
      // connect the incoming trail to the first stride away from it.
      stamp(x + 3 * facing * scale, y, round(seconds * 1000), .8);
      stamp(x - 2 * facing * scale, y - 1, round(seconds * 1000), .65);
    }
    const alignment = faceForward(reducedMotion ? 1 : dt);
    standing = min(1, standing + dt * (followingName ? 5.5 : 3.1));
    const sliding = riding();
    const downhill = skiing === 'down';
    let ease = alignment * smooth((standing - .65) / .35);
    let speed;
    if (sliding) {
      const pressure = reducedMotion ? 0 : brakePressure(downhill);
      const previous = brake;
      brake = min(pressure, brake + dt * 4);
      if (previous < .62 && brake >= .62 && glide > .25) {
        scatter([x - 6 * dx * scale, y - 6 * dy * scale], seconds, downhill ? 8 : 4, -9, 25, 29);
      }
      // Coast through the last stride, with a gentle onset of drag.
      // Leave just enough speed to finish the last subpixel of a step.
      const coast = Math.sqrt(max(.01, 1 - pressure * pressure));
      glide = min(1 - smooth(pressure), glide + dt * 2.2);
      const change = terrainChanges[0];
      if (change?.mode === 'flat') glide = min(glide, (change.at - next) / 45);
      speed = scale * coast * (downhill ? 38 + 32 * glide : 38 + 4 * glide * sin(4 * PI * stride));
      trot = downhill ? glide : .3 * glide;
    } else {
      // A double-click requests a run for the stretches on foot only.
      ease = min(ease, alignment * (.32 + (legEnd() - next) / 35));
      speed = scale * pace * (running ? 2.15 : followingName ? 1.55 : 1) * (1 + .115 * sin(stride * 1.3));
    }
    if (!sliding && !reducedMotion && running && runUp >= 10 && trot > .9 && ease > .96) {
      launch(speed, seconds - dt);
      if (jump) {
        fly(dt, seconds);
        return;
      }
    }
    let budget = reducedMotion ? Infinity : carry + speed * dt * ease;

    while (next < path.length) {
      const [nx, ny] = path[next];
      const step = hypot(nx - x, (ny - y) * perspective);
      if (step > budget) break;
      if (reducedMotion) faceForward(1);
      if (riding()) {
        stride += step / (24 * scale);
        if (!reducedMotion) cutSnow(seconds, step, nx, ny);
      } else stepPaws(nx, ny, step, seconds);
      next++;
      budget -= step;
      x = nx;
      y = ny;
      if (next === terrainChanges[0]?.at) {
        skiing = terrainChanges.shift().mode;
        edge = glide = trot = carry = runUp = 0;
        for (const { front, hind } of paws) front.contact = hind.contact = null;
        if (!reducedMotion) return;
      }
    }
    carry = next < path.length ? budget : 0;
    if (next === path.length) {
      if (!departing) running = false;
      if (skis && skiing === 'up' && !treeGoal && !departing) {
        for (const { front, hind } of paws) front.contact = hind.contact = null;
        pivot = true;
        if (reducedMotion) turnDownhill(1);
      }
      skiing = null;
      glide = edge = 0;
      lastGroove.length = 0;
      if (skis) trot = 0;
      if (reducedMotion) {
        if (followingName) {
          turnToward(x - 8, y, 1);
          followingName = false;
        }
        standing = skis ? 1 : 0;
        trot = 0;
        for (const { front, hind } of paws) front.contact = hind.contact = null;
      }
      path = [];
      next = 0;
    }
  }

  function stepPaws(nx, ny, step, seconds) {
    const nextTrot = running && legEnd() - next > 12
      ? min(1, trot + step / 7) : max(0, trot - step / 7);
    const nextStride = stride + step / (cycle(nextTrot) * scale);
    // Integrate contacts along each short segment, including any
    // touchdowns between frames on a slow display.
    for (const { front, hind } of paws) {
      for (const paw of [front, hind]) {
        const phase = stride + timing(paw, trot);
        const end = nextStride + timing(paw, nextTrot);
        const release = Math.floor(phase) + stance(trot);
        if (paw === hind && phase < release && end >= release) {
          scatter(paw.contact, seconds, running ? 4 : 3, running ? -24 : -18, 13, running ? 35 : 30);
        }
        const landing = Math.floor(phase) + 1;
        if (end < landing) continue;
        const t = (landing - phase) / (end - phase);
        plant(paw, paw === hind && front.contact, mix(x, nx, t), mix(y, ny, t), round(seconds * 1000));
      }
    }
    if (running) runUp += step / scale;
    stride = nextStride;
    trot = nextTrot;
  }

  function ground(px, py, color, opacity) {
    if (snow(px, py)) paint(px, py, color, opacity);
  }

  function shadow(moving) {
    const width = round((moving ? 4 + abs(dx) * 3 : 4) * scale);
    const length = width + round(17 * scale);
    for (let i = 0; i < length; i++) {
      const thick = (1 - i / length) * 2.6 * scale;
      for (let j = 0; j < thick; j++) {
        ground(round(x) - width + i, round(y) + 1 + round(i * .22) - j, shade, 1 - height * .065);
      }
    }
  }

  function block(px, py, color) {
    pixel(px * scale, py * scale, color);
  }

  function pixel(px, py, color) {
    // Round only after the local pose has been placed on the slope.
    const u = round(x + px * facing), v = round(y + py - height * scale);
    // Track the actual pose, including the head and tail, separately
    // from the skis, shadow and powder.
    if (skis) silhouette.add(v * w + u);
    paint(u, v, color);
  }

  function sprite(rows, left, top, mirror = false) {
    const pose = bodies.get(rows)[sizeStep];
    const ratio = min(1, scale * 16 / 13);
    const horizontal = mirror ? -ratio : ratio;
    left += Math.ceil((rows[0].length - pose[0].length) / 2);
    top = round(top * (1 - sizeStep / 16));
    rows = pose;
    for (let row = 0; row < rows.length; row++) {
      for (let col = 0; col < rows[row].length; col++) {
        const c = rows[row][col];
        if (c !== '.') pixel((left + col) * horizontal, (top + row) * ratio, fur[c]);
      }
    }
  }

  function stroke(a, b, color, width = 1) {
    const n = max(1, Math.ceil(max(abs(a[0] - b[0]), abs(a[1] - b[1]))));
    for (let i = 0; i <= n; i++) {
      const px = a[0] + (b[0] - a[0]) * i / n;
      const py = a[1] + (b[1] - a[1]) * i / n;
      for (let j = 0; j < width; j++) block(px + j - (width - 1) / 2, py, color);
    }
  }

  function equippedCatAt(px, py) {
    return skis && silhouette.has(py * w + px);
  }

  // Only the pair standing in the snow is a pickup target.
  function skisAt(px, py) {
    return skisPlanted() && blades.some(([u, v]) => (u - px) ** 2 + (v - py) ** 2 <= 25);
  }

  function kick(side) {
    // Both feet on one ski travel together; the other pair glides back.
    return skiing === 'flat' ? side * 2.7 * glide * sin(stride * 2 * PI) : 0;
  }

  function followText({ startX, startY }, seconds) {
    moveTo(startX, startY, seconds);
    followingName = next < path.length;
    lookUntil = -Infinity;
  }

  function drawSkis(mouth) {
    const planted = smooth(-gear), lifted = smooth(gear);
    const [sx, sy] = skiSpot;
    const lengthScale = mix(scale, scaleAt(sy), planted);
    const [ax, ay] = climb?.tree.approach || [x, y];
    if (planted > .5) {
      for (let i = -round(6 * lengthScale); i <= round(18 * lengthScale); i++) {
        ground(sx + i, sy + round(max(0, i) * .23), shade, planted * .87);
        if (i < 7) ground(sx + i, sy + 1, frost, planted);
      }
    }
    for (const side of [-facing, facing]) {
      const bright = side > 0;
      const top = bright ? skiLight : blue, base = bright ? skiRed : slate;
      const [u, v] = project(kick(side), side);
      let cx = ax + u * facing * scale, cy = ay + v * scale + 1;
      let vx = dx, vy = dy;
      if (brake) {
        // The tips draw in as the tails push out, pivoting under the paws.
        vx -= side * wedge() * dy * perspective;
        vy += side * wedge() * dx / perspective;
      }
      if (planted) {
        cx = mix(cx, sx + 3.5 * side * lengthScale, planted);
        cy = mix(cy, sy - 11 * lengthScale, planted);
      } else if (lifted && mouth) {
        // Grip the pair crosswise just below the muzzle. Foreshorten
        // the ends in profile, revealing their length as the head turns.
        cx = mix(cx, x + mouth[0] * facing * scale, lifted);
        cy = mix(cy, y + (mouth[1] + side * .5 - height) * scale, lifted);
      }
      // Rotate rigidly in the image plane so that a downhill-facing pair
      // doesn't shrink to a point halfway through planting it vertically.
      if (planted || lifted) {
        const ux = planted ? side * .13 : -facing * (1 - .52 * dx * dx);
        const uy = planted ? -.93 : -.18 * abs(dx);
        const a = atan2(vy, vx), b = atan2(uy, ux);
        // Choose the same direction for both skis as they rise upright.
        const turn = (planted ? -PI / 2 : b) - a;
        const t = planted || lifted;
        const angle = a + t * (atan2(sin(turn), cos(turn)) + (planted ? b + PI / 2 : 0));
        const length = mix(hypot(vx, vy), hypot(ux, uy), t);
        vx = cos(angle) * length;
        vy = sin(angle) * length;
      }
      const upright = abs(vy) > abs(vx), bundled = lifted > .74;
      // The curled shovel can rise by more than one pixel per sample.
      for (let i = -11; i <= 13; i += .5) {
        const curl = smooth((i - 9) / 4);
        const px = round(cx + (i * vx + side * curl * planted) * lengthScale);
        const py = round(cy + (i * vy - 2 * abs(vx) * curl * (1 - planted)) * lengthScale);
        const band = abs(round(i));
        const binding = band === 4 || band === 5;
        let color = bundled ? base : top;
        if (binding || band === 13) color = ink;
        else if (band === 8) color = bundled ? top : white;
        paint(px, py, color);
        if (!bundled) paint(px + (upright ? 1 : 0), py + (upright ? 0 : 1), base);
        if (binding && planted > .65) paint(px - 1, py, slate);
        if (skisPlanted() && Number.isInteger(i)) blades.push([px, py]);
      }
      if (planted > .85) {
        const foot = sx + side * 2;
        for (let i = -2; i <= 2; i++) {
          paint(foot + i, sy, white);
          paint(foot + i, sy - 1, abs(i) < 2 ? shade : frost);
        }
      }
    }
  }

  function head(rows, left, top, seconds, eyesClosed = false, earFlick = 0) {
    const bothEyes = rows === toward || rows === front;
    if (sizeStep >= 2) rows = smallFaces.get(rows);
    const ratio = min(1, scale * 16 / 13);
    left = round((left + 4) * scale) - Math.floor(rows[0].length / 2) * ratio;
    top = round(top * (1 - sizeStep / 16));
    const alert = seconds < lookUntil;
    const blink = eyesClosed || (!standing && seconds % 6.7 > 6.55);
    for (let row = 0; row < rows.length; row++) {
      for (let col = 0; col < rows[row].length; col++) {
        const c = rows[row][col];
        if (c === '.') continue;
        const ear = row === 0 && alert;
        const tilt = ear ? lookSide * facing : row === 0 && col < 4 ? earFlick : 0;
        // Extend a sleeping eyelid away from the nose, even on the small face.
        const inner = bothEyes && col < 4 ? col + 1 : col - 1;
        const lid = (blink && c === 'k') || (eyesClosed && rows[row][inner] === 'k');
        pixel(left + col * ratio + (ear && !tilt ? Math.sign(4 - col) : tilt), (top + row) * ratio,
          lid ? gingerDark : fur[c]);
      }
    }
    if (sizeStep === 0 && (rows === front || rows === toward || rows === profile)) {
      // Pale whiskers fan out from the short white cheeks.
      const start = rows === profile ? 5 : 6;
      const right = rows === profile ? 5 : rows === toward ? 7 : 8;
      pixel(left + right + 1, top + start, furShadow);
      pixel(left + right + 2, top + start - 1, cream);
      if (rows !== profile) {
        pixel(left, top + start, furShadow);
        pixel(left - 1, top + start - 1, cream);
      }
    }
  }

  // A planted paw stays in world coordinates. During swing the wrist folds
  // and the paw comes forward while the shoulder rises above the rib cage.
  function leg(paw, near, phase, weight) {
    const front = paw.joint > 0;
    const t = (phase + timing(paw, trot)) % 1;
    const contact = stance(trot);
    const swing = max(0, (t - contact) / (1 - contact));
    let reach = weight * cycle(trot) * (contact / 2 - t + smooth(swing));
    let lift = weight * (1.85 + trot) * sin(PI * swing);
    if (jump) {
      const open = smooth((flight - .12) / .61);
      const lead = near ? 0 : 1.3;
      reach = front ? mix(-1, 4.3 - lead, open) : mix(-3 + lead, 2.5, open);
      lift = front ? 3.3 * (1 - open) : 2.8 * sin(PI * flight) + flight;
    } else if (tap && near && front) {
      reach = mix(reach, 3.9, tap);
      lift = mix(lift, -4.1, tap);
    } else if (push) {
      reach = mix(reach, front ? -1 : -2.75, push);
      lift = mix(lift, front ? 2 : 0, push);
    }
    const joint = paw.joint;
    // Tuck the upper legs under the narrower back. The feet keep
    // their original projection so each step still meets its print.
    const rear = dy < 0 && view !== 0;
    const side = rear && view === 2 ? paw.side * .86 : paw.side;
    const coat = near || view === 2 ? ginger : gingerDark;
    const hip = project(joint + reach * .18, side, (front ? 6 : 5.7) + lift * .4 - compression);
    const knee = project(joint + reach * .26 + (front ? -.7 : 1.18), side, 3.6 + lift * .47 - .5 * compression);
    const ankle = project(joint + reach * .76 - (front ? .26 : 1.28), paw.side, 1.48 + lift * .84);
    const foot = project(joint + reach, paw.side, lift);
    if (reachUp && front) {
      // Turn the elbow first, then uncurl the wrist past the muzzle.
      // The far paw stays folded under the chin.
      const extend = (point, x, y, amount) => {
        point[0] = mix(point[0], x, amount);
        point[1] = mix(point[1], y, amount);
      };
      extend(knee, near ? -8 : -6, -5, smooth(reachUp * 1.4));
      extend(ankle, near ? -12 : -8, near ? -8 : -3, reachUp);
      extend(foot, near ? -13 : -9, near ? -11 : -3, reachUp ** 1.25);
    }
    if (paw.contact && !swing && !push) {
      const [px, py] = paw.contact;
      const u = (px - x) * facing / scale, v = (py - y) / scale;
      // Release a foot if a sudden reversal would twist the leg across the body.
      if (hypot(u - foot[0], v - foot[1]) > 3.5) paw.contact = null;
      else {
        foot[0] = mix(foot[0], u, weight);
        foot[1] = mix(foot[1], v, weight);
      }
    }
    stroke(hip, knee, coat, front || rear ? 2 : 3);
    stroke(knee, ankle, coat, 2);
    stroke(ankle, foot, near || view === 2 ? ivory : furShadow, 2);
    block(foot[0], foot[1], near || view === 2 ? cream : furShadow);
  }

  // The tail settles last. Leave a quiet stretch between short tip flicks.
  function tail(seconds, phase, walkingToward = false) {
    const up = smooth(standing / .67);
    const rise = smooth((standing - .28) / .68);
    const [hx, hy] = project(-4, 0, 7 - compression);
    const root = [mix(view ? 1 : 3, hx, rise), mix(-1.5, hy, rise)];
    const tailDrop = view === 1 && dy < 0 ? -7 * dy * trot : 0;
    const sway = sin(seconds * 2.7 + .45 * sin(2 * PI * phase));
    const flick = sin(PI * min(1, (seconds % 5.4) / 1.32)) ** 2;
    // As the cat passes through head-on, sweep the tail behind it before
    // it comes into view on the opposite side.
    const spread = walkingToward ? max(-1, min(1, -dx * facing / .74)) : 1;
    const drift = (1 - abs(spread)) * facing * sway * 2;
    const under = p => [p[0] + up, p[1] + 1 - up];
    let last = root;
    for (let i = 1; i <= 12; i++) {
      const t = i / 12;
      const curl = (4.25 * t + (2.4 + .4 * sway) * sin(2.8 * t) - 1.5 * t ** 5) * spread + drift * t * t;
      const tip = t ** 3;
      const point = [
        root[0] + mix(9.6 * t - (.75 + .5 * flick) * tip, mix(curl, 10.8 * t, trot), up),
        root[1] + mix(1.15 * sin(t * PI) - (1.1 + .85 * flick) * tip * t,
          (9 * trot + tailDrop - 10) * t + 1.25 * sin(PI * t) - sin(t * 4 + seconds * 2) * t * .65 + height * (.5 - flight) * t, up)
      ];
      stroke(under(last), under(point), i > 10 ? gingerDark : russet);
      stroke(last, point, i > 10 || i === 7 ? russet : ginger);
      last = point;
    }
  }

  // The bindings turn with the skis. Above them the chest leads, the
  // hindquarters follow, and the tail takes longest to change direction.
  let tuck = 0, bank = 0, trail = 0, look = 0;

  function skiPose(seconds, dt) {
    const flat = skiing === 'flat' ? glide : 0;
    const downhill = skiing === 'down' ? glide : 0;
    const phase = stride * 2 * PI;
    const forwardY = dy * perspective;
    const ahead = lakeProgress !== null
      ? lakeTrail[min(lakeTrail.length - 1, round(lakeProgress * (lakeTrail.length - 1)) + 29)]
      : path[min(next + 40, legEnd() - 1)];
    let turn = 0;
    if (ahead) {
      const u = ahead[0] - x, v = (ahead[1] - y) * perspective;
      turn = (dx * v - forwardY * u) / max(4, hypot(u, v));
    }
    const follow = (a, b, tau) => still ? b : mix(a, b, 1 - Math.exp(-dt / tau));
    look = follow(look, min(1, max(-1, 3 * turn)) * glide, .056);
    bank = follow(bank, downhill * min(1, max(-1, .65 * edge + .65 * look)), .092);
    trail = follow(trail, bank, .16);
    tuck = follow(tuck, min(1, .78 * downhill + .28 * abs(bank) + .18 * flat + .56 * brake), .115);

    // Shift onto the ski moving back relative to the body. The unloaded
    // ski slides forward with both paws on its own pair of bindings.
    const pushOff = -cos(phase - .18) * flat;
    const transfer = cos(phase * 2 - .7) * flat;
    const load = 1.05 * pushOff - 1.85 * bank;
    const shift = .62 * downhill - 1.1 * brake + .24 * transfer;
    // Bend through the transfer so the muzzle meets the rising skis.
    const dip = sin(PI * abs(gear));
    const flex = 1.62 * tuck + .42 * transfer + 1.4 * dip;
    const point = (along, across, lift) => [
      (dx * along + forwardY * across) * facing,
      dy * along - dx * across / perspective - 4 * abs(dy) - lift
    ];
    const hip = point(-3.65 + shift, .65 * load, 6.4 - .72 * flex);
    const shoulder = point(3.55 + shift, load, 6.65 - flex);
    const headX = point(5.85 + shift + .55 * tuck, load - .85 * look, 0)[0] - 4;
    const headY = shoulder[1] + min(0, 1.75 * dy) - 6.8 + .3 * tuck - 2.6 * max(0, forwardY) ** 3 + 1.55 * dip - smooth(gear);
    const gaze = forwardY + .38 * dx * look;
    const rear = gaze < -.52;
    const face = abs(gaze) < .52 ? profile : rear
      ? (abs(gaze) > .9 ? back : away) : gaze > .9 ? front : toward;

    function tailOnSkis() {
      const flow = min(1, 1.18 * tuck + .48 * flat);
      const sway = .7 * sin(2.45 * seconds) - .7 * pushOff + 3.7 * trail;
      const root = point(-4.8 + shift, .65 * load, 7.55 - .72 * flex - max(0, forwardY));
      // Foreshortening sends the tip sideways when seen head-on.
      const depth = forwardY * forwardY;
      const spread = (forwardY < 0 ? 8.2 * depth : 1.5 * depth) * forwardY - 3.4 * forwardY * dx;
      const underside = ([u, v]) => [u + 1 - flow, v + flow];
      let last = root;
      for (let j = 1; j <= 12; j++) {
        const t = j / 12;
        const aft = (4 + 6 * flow - 4 * depth) * t + (2.2 - 2 * flow) * sin(PI * t);
        const side = sway * t * t + spread * sin(t * 2.1);
        const lift = (7.7 - 7.5 * flow - 3.3 * forwardY - 3.6 * max(0, forwardY) ** 2) * t
          + (1.8 + .65 * sin(seconds * 3.2)) * t ** 3 - 1.65 * sin(PI * t);
        const p = [root[0] + (side * forwardY - aft * dx) * facing,
          root[1] - dy * aft - dx * side / perspective - lift];
        stroke(underside(last), underside(p), j > 10 ? gingerDark : russet);
        stroke(last, p, j > 10 || j === 7 ? russet : ginger);
        last = p;
      }
    }

    // The elbows fold back and the stifles fold forward. Keeping the
    // foot in the ski's coordinate frame lets the chest bank independently.
    function limb(paw, near) {
      const { side, joint } = paw;
      const fore = joint > 0;
      const offset = kick(side);
      const foot = project(joint + offset, side);
      const root = fore ? shoulder : hip;
      const pivot = [root[0] + side * forwardY * facing * 1.6, root[1] - side * dx];
      const bend = (fore ? -1 : 1) * (1.1 + .65 * tuck + .25 * side * load);
      const knee = [mix(pivot[0], foot[0], .39) + dx * bend * facing,
        mix(pivot[1], foot[1], .39) + dy * bend];
      const ankle = project(joint + offset - (fore ? .18 : 1.35), side, 1.38);
      const coat = near ? ginger : russet;
      stroke(pivot, knee, coat, fore ? 2 : 3);
      stroke(knee, ankle, coat, 2);
      stroke(ankle, foot, near ? cream : furShadow, 2);
      stroke(foot, project(joint + offset + .9, side), near ? cream : furShadow);
    }

    function legs(near) {
      for (const pair of paws) {
        for (const paw of [pair.hind, pair.front]) {
          if ((forwardY * paw.joint - dx * paw.side * 2.56 >= 0) === near) limb(paw, near);
        }
      }
    }

    // Shade the rib cage and haunch along one continuous spine. The
    // shoulders can lead a turn without swapping out a whole silhouette.
    function torso() {
      const [hx, hy] = hip, [sx, sy] = shoulder;
      const vx = sx - hx, vy = sy - hy;
      const length2 = max(1, vx * vx + vy * vy);
      for (let v = Math.floor(min(hy, sy) - 3.5); v <= max(hy, sy) + 3; v++) {
        for (let u = Math.floor(min(hx, sx) - 3); u <= max(hx, sx) + 3; u++) {
          const along = ((u - hx) * vx + (v - hy) * vy) / length2;
          const t = min(1, max(0, along));
          const du = u - hx - vx * t;
          const dv = v - hy - vy * t + 1.65 * t * (1 - t);
          const radius = 3.15 - .52 * sin(t * PI);
          if (du * du + dv * dv > radius * radius) continue;
          let coat = ginger;
          if (dv < -1.85) coat = gingerLight;
          else if (dv > 1.15) coat = russet;
          if (along > .22 && along < .4 && dv < -.52) coat = russet;
          if (forwardY < -.42) {
            // The back of the neck hides the bib as the cat skis away.
            const light = du * forwardY - dv * abs(dx);
            coat = light > 1.65 ? gingerLight : light < -1.65 ? russet : ginger;
            if (t > .34 && t < .55 && light > .5) coat = russet;
          } else if (t > .26 && dv > .83 - smooth((along - .7) * 2) * 2) {
            coat = dv > 2.04 ? cream : ivory;
          }
          block(u, v, coat);
        }
      }
    }

    const mouth = [headX + (face === front || face === back ? 4 : face === profile ? 1.5 : 2.5), headY + 7];
    const acrossChest = gear > .54 && !rear;
    if (!skisPlanted() && !acrossChest) drawSkis(mouth);
    if (forwardY > -.48) tailOnSkis();
    legs(false);
    if (rear) head(face, headX, headY, seconds);
    torso();
    legs(true);
    if (forwardY <= -.48) tailOnSkis();
    if (!rear) head(face, headX, headY, seconds);
    if (acrossChest) drawSkis(mouth);
  }

  function pose(seconds) {
    const phase = stride % 1;
    const awayFromUs = dy < 0 && view !== 0;
    const diagonalAway = awayFromUs && view === 1;
    const diagonalToward = view === 1 && dy > 0;
    const walkingToward = dy > 0 && walkingOnSnow();
    const face = view === 0 ? profile : view === 1 ? (awayFromUs ? away : toward)
      : awayFromUs ? back : front;
    if (!awayFromUs) tail(seconds, phase, walkingToward);

    if (standing < .72) {
      const rising = standing > .34;
      const amount = smooth((standing - .24) / .53);
      if (!view) {
        if (rising) sprite(crouch, -7, -9);
        else sprite(seated, -6, -9);
        // When seated, glance out over the shoulder. Turn into the stride as the cat rises.
        head(rising ? profile : toward, -6 - round(3 * amount), -16 + round(2 * amount), seconds);
      } else if (diagonalToward) {
        const offset = 1 + round(2 * amount);
        const top = -17 + round(2 * amount);
        stroke([-offset, top + 6], [-1, -7], cream, 4);
        sprite(rising ? risingToward : seatedToward, -5, -9);
        head(face, -4 - offset, top, seconds);
      } else if (diagonalAway) {
        const offset = 1 + round(2 * amount);
        const top = -17 - round(amount);
        stroke([-offset, top + 6], [-1, -8], ginger, 4);
        head(face, -4 - offset, top, seconds);
        sprite(rising ? risingAway : seatedAway, -5, -9);
      } else {
        const offset = view === 1 ? 2 + round(1.5 * amount) : 0;
        const top = -16 + round((awayFromUs ? -3 : 2) * amount);
        if (awayFromUs) {
          stroke([-offset, top + 6], [0, -8], ginger, 5);
          head(face, -4 - offset, top, seconds);
          sprite(rising ? risingBack : seatedBack, -5, -9);
        } else {
          stroke([-offset, top + 6], [0, -7], cream, 4);
          sprite(rising ? risingChest : seatedChest, -5, -9);
          head(face, -4 - offset, top, seconds);
        }
      }
      if (awayFromUs) tail(seconds, phase);
      return;
    }

    const weight = smooth((standing - .72) / .28);
    const near = paws[facing === 1 ? 1 : 0];
    const far = paws[facing === 1 ? 0 : 1];
    const swing = (phase + timing(near.front, trot)) % 1;
    const contact = stance(trot);
    const lift = swing > contact ? weight * sin(PI * (swing - contact) / (1 - contact)) : 0;
    const jumpingToward = jump && diagonalToward;
    // Straddle the face changes with two intermediate silhouettes so
    // the shoulders, hips and face don't all turn on the same frame.
    const nearSide = walkingToward && dy > .16 && dy < .4;
    const nearFront = walkingToward && abs(dx) < .59 && abs(dx) > .17;
    const extendNeck = view === 1 && !jumpingToward;
    const bob = jump ? round(cos(PI * flight)) : round(.68 * lift);
    const reach = extendNeck ? trot * (jump ? 1 + sin(PI * flight) : .8) : 0;
    // Track the actual heading through the turn. The ears and nose can
    // keep moving while the body holds a single pixel pose.
    const headX = walkingToward ? -4 - round(-5.5 * dx * facing)
      : view === 2 ? -4 : -4 - round(5.5 * abs(dx) + reach);
    const nod = gear > 0 ? -1 : 0;
    const dip = extendNeck ? 0 : 1.5 * trot;
    const headTop = walkingToward
      ? -13 - round(3 * smooth((dy - .085) / .35)) + round(2 * smooth((.58 - abs(dx)) / .51))
      : view === 0 ? -13 : diagonalToward && !jump ? -16 : -14;
    const headY = headTop + round(8 * min(0, dy) + dip + nod) - bob + compression;
    const mouth = [headX + (view === 2 ? 4 : view ? 2.5 : 1.5), headY + 7];
    const inFront = gear > .54 && !awayFromUs;
    if (!skisPlanted() && !inFront) drawSkis(mouth);
    leg(far.front, false, phase, weight);
    leg(far.hind, false, phase, weight);
    const profileBody = !view && !nearSide;
    if (!profileBody) leg(awayFromUs ? near.front : near.hind, true, phase, weight);
    if (profileBody) {
      const spine = -10 - round(3 * abs(dy)) + compression;
      sprite(sideBody, -6, spine);
      const shoulder = -4 - round(sin(swing * 2 * PI));
      block(shoulder, spine - bob, gingerLight);
      block(shoulder + 1, spine - bob, gingerLight);
      leg(near.hind, true, phase, weight);
      leg(near.front, true, phase, weight);
      head(face, headX, headY, seconds);
    } else {
      if (awayFromUs) {
        stroke([headX + 4, headY + 6], [view === 2 ? 0 : -2, -10], ginger, 4);
        head(face, headX, headY, seconds);
      }
      if (nearSide) sprite(turnSide, -6, -11 + compression);
      else if (nearFront) sprite(turnFront, -5, -13 + compression, dx * facing > 0);
      else if (diagonalAway) sprite(uphill, -6, -13 + compression);
      else if (jumpingToward) sprite(towardLeap, -6, -13 + compression);
      else if (view === 1) sprite(towardBody, -6, -12 + compression);
      else sprite(awayFromUs ? haunches : chest, -4, -14 + compression);
      leg(awayFromUs ? near.hind : near.front, true, phase, weight);
      if (awayFromUs) tail(seconds, phase);
      else head(face, headX, headY, seconds);
    }
    if (inFront) drawSkis(mouth);
  }

  // Ease into a gesture, hold, and ease out. Times are in seconds, so
  // these poses have the same cadence on the snow and on a book.
  function gesture(t, start, peak, hold, end) {
    return smooth((t - start) / (peak - start)) * (1 - smooth((t - hold) / (end - hold)));
  }

  function pawTo(u, v, reach = 0) {
    const elbow = [-2.5 - 2 * reach, -4.2 - reach];
    stroke([-2, -7], elbow, gingerLight, 3);
    stroke([elbow[0] + 1, elbow[1]], [u + 1, v], furShadow, 2);
    stroke(elbow, [u, v], cream, 2);
    stroke([u, v], [u - 1, v], ivory, 2);
    block(u, v - 1, ivory);
    block(u, v + 1, furShadow);
  }

  function wash(seconds, t) {
    const lift = gesture(t, .22, .65, 2.96, 3.4);
    const lick = gesture(t, .64, .86, .92, 1.07) + gesture(t, 1.12, 1.34, 1.39, 1.55);
    const rub = gesture(t, 1.58, 1.94, 2.03, 2.34) + gesture(t, 2.35, 2.63, 2.72, 3.04);
    tail(seconds, 0);
    sprite(seated, -6, -9);
    const turn = gesture(t, .16, .54, 1.47, 1.74);
    head(turn > .54 ? profile : toward, -6 - 2 * turn, -16 + lift + lick + rub, seconds, lick > .4 || rub > .2);
    if (lift > .06) {
      const u = -3 - 3.5 * lift + 1.7 * rub, v = -1 - 5.4 * lift - 5.5 * rub;
      pawTo(u, v);
      if (lick > .55) block(-6, -7, innerEar);
    }
  }

  function catchFlake(seconds, t, snowing) {
    const look = gesture(t, .1, .48, 1.45, 1.95);
    const spring = gesture(t, 1.18, 1.46, 1.52, 1.9);
    const reach = gesture(t, .8, 1.06, 1.72, 2.05);
    const follow = gesture(t, 1.64, 2.1, 2.42, 2.82);
    tail(seconds, 0);
    sprite(seated, -6, -9);
    head(look > .65 && t < 1.5 ? lookingUp : look + follow > .35 ? profile : toward,
      -6 - look - spring - follow, -16 - look + 2 * follow, seconds);
    if (reach > .04) pawTo(-3 - 3 * reach - 4 * spring, -1 - 4 * reach - 5 * spring, reach + spring);

    // A near flake drifts within reach, then glances off the leading paw.
    if (!snowing || t > 2.35) return;
    const after = max(0, t - 1.46);
    const u = -11 - 1.8 * sin(t * PI / 1.46) - 7 * after;
    const v = -10 + (after ? -9 * after + 26 * after * after : (t - 1.46) * 12);
    const opacity = gesture(t, 0, .3, 1.94, 2.35);
    const px = round(x + u * facing * scale), py = round(y + v * scale);
    ground(px, py, white, opacity);
    ground(px - facing, py, shade, .8 * opacity);
    ground(px, py + 1, blue, .85 * opacity);
  }

  function shake(seconds, t, snowing) {
    const intensity = gesture(t, .27, .42, 1.02, 1.35);
    const swing = intensity * sin((t - .27) * PI * 8);
    tail(seconds, 0);
    sprite(seated, -6, -9);
    const ear = round(swing + gesture(t, 1.41, 1.46, 1.53, 1.63));
    head(toward, -6 + 1.7 * swing, -16 + intensity, seconds, intensity > .3, ear);
    if (!snowing) return;
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? -1 : 1;
      const dt = t - .38 - .1 * Math.floor(i / 2);
      if (dt < 0 || dt > .55) continue;
      const u = -2 + side * (3 + (12 + i) * dt);
      const v = -15 - (10 + i % 3 * 6) * dt + gravity * dt * dt / 2;
      if (v > 0) continue;
      const px = round(x + u * facing * scale), py = round(y + v * scale);
      const opacity = 1 - smooth((dt - .15) / .4);
      ground(px, py, white, opacity);
      ground(px, py + 1, shade, opacity);
    }
  }

  // Keep the rear paws planted while the shoulders sink and the front
  // paws slide forward. The lifted tail follows the hips.
  function stretch(seconds, t) {
    const rise = gesture(t, 0, .68, 2.36, 3.22);
    const bow = gesture(t, .43, 1.24, 1.89, 2.73);
    const lift = gesture(t, .22, 1.09, 2.22, 3.13);
    if (rise < .52) {
      tail(seconds, 0);
      if (rise < .24) sprite(seated, -6, -9);
      else sprite(crouch, -7, -9);
    } else {
      const hip = -4 - 4 * rise, shoulder = -6 - 1.5 * rise + 4 * bow;
      const reach = -4 - 3 * bow;
      for (let i = 0; i <= 20; i++) {
        const f = i / 20;
        const u = 4 + 9 * f - lift * (7 * f ** 3 - 2 * sin(PI * f));
        const v = mix(-2 + sin(PI * f) - 1.4 * f ** 3, hip - 10 * f + .8 * sin(PI * f) - sin(2 * seconds) * f ** 3, lift);
        block(u + lift, v + 1 - lift, f > .8 ? gingerDark : russet);
        block(u, v, f > .8 || (f > .43 && f < .55) ? russet : ginger);
      }
      for (const side of [1, -1]) {
        const back = 3 + side * 1.4;
        stroke([back, hip], [back - 1, -3], side > 0 ? gingerDark : ginger, 3);
        stroke([back - 1, -3], [back, 0], side > 0 ? russet : gingerLight, 2);
        stroke([back - 1, 0], [back, 0], furShadow);
        const paw = [-4 - 7 * bow + side, 0];
        stroke([reach, shoulder], [reach + .7, -2], side > 0 ? furShadow : cream, 2);
        stroke([reach + .7, -2], paw, side > 0 ? cream : ivory, 2);
        stroke([paw[0] - 1, 0], paw, furShadow);
      }
      for (let u = round(reach) - 1; u <= 5; u++) {
        const f = (u - reach + 1) / (6 - reach);
        const spine = mix(shoulder, hip, smooth(f)) + .8 * bow * sin(PI * f);
        const depth = 2.55 + 1.1 * sin(1.5 * PI * f) ** 2;
        const top = round(spine - depth + (u === 5 ? 1.3 : 0)), bottom = min(-1, round(spine + depth));
        for (let v = top; v <= bottom; v++) {
          const color = u === 5 || v === bottom && f > .6 ? russet : v === top ? gingerLight :
            v === bottom ? cream : f < .19 ? ivory : f < .25 ? cream :
            (u === 3 || u === 0) && v < top + 3 ? russet : ginger;
          block(u, v, color);
        }
      }
    }
    head(rise > .32 ? profile : toward, -6 - 2 * rise - 3 * bow, -16 + 2 * rise + 6 * bow, seconds, bow > .8);
  }

  function nap(seconds, t, duration) {
    const settle = gesture(t, 0, 1.65, duration - 1.25, duration);
    const curl = gesture(t, .68, 1.74, duration - 1.32, duration - .42);
    if (curl > .94) {
      sprite(asleep, -8, -8);
      return;
    }
    if (settle < .54) {
      tail(seconds, 0);
      if (settle < .28) sprite(seated, -6, -9);
      else sprite(crouch, -7, -9);
    } else {
      sprite(curled, -7, -7);
      // Bring the tip around the haunch while the chin sinks to the paws.
      for (let i = 0; i <= 20; i++) {
        const f = i / 20;
        const u = 5 + mix(7, -5, curl) * f + 3 * sin(f * PI) * curl;
        const v = mix(-2 + sin(PI * f) - f ** 4, -3 + 2.3 * sin(PI * f * .78), curl);
        block(u, min(0, v + 1), f > .75 ? gingerDark : russet);
        block(u, v, f > .75 || (f > .42 && f < .55) ? russet : ginger);
      }
    }
    head(toward, -6 - 2 * settle, -16 + 8 * settle, seconds, settle > .74);
  }

  function glance(seconds, t) {
    const turn = gesture(t, .16, .69, 1.82, 2.42);
    tail(seconds, 0);
    sprite(seated, -6, -9);
    head(turn > .55 ? profile : toward, -6 - turn, -16 - turn, seconds,
      false, round(gesture(t, .9, 1, 1.07, 1.19)));
  }

  // Keep the sequence across walks, but wait for quiet before each gesture.
  function idlePose(seconds, dt, snowing, roomy = true) {
    if (!idle) idle = { start: seconds + 4.5 };
    if (seconds < idle.start) return false;
    if (view) {
      turnToward(x - facing * 8, y, dt);
      idle.start = seconds;
      return false;
    }
    if (!idle.action) {
      const actions = [[wash, 3.6], snowing ? [catchFlake, 3.25] : [glance, 2.5]];
      if (roomy) actions.push([stretch, 3.25]);
      if (snowing) actions.push([shake, 1.7]);
      if (roomy) actions.push([nap, 18 + Math.random() * 12]);
      [idle.action, idle.duration] = actions[nextIdle++ % actions.length];
    }
    const t = seconds - idle.start;
    if (t >= idle.duration) {
      idle = { start: seconds + 4.5 + Math.random() * 4 };
      return false;
    }
    if (idle.action === nap) nap(seconds, t, idle.duration);
    else idle.action(seconds, t, snowing);
    return true;
  }

  // The launch feeds directly into a continuous climb. Only the paws
  // stop on the bark. The spine keeps travelling while weight shifts.
  const gather = .22, launchTime = .26, gripTime = gather + launchTime;
  const climbSpeed = 44, gripStride = 12, mantleTime = .6;

  // Use the same gravity as a running leap. Choose a small clearance
  // above the higher endpoint, then solve the ascent and fall separately.
  function liftJump(tx, ty, start, down) {
    const g = gravity * (down ? (scale + scaleAt(ty)) / 2 : scale);
    const apex = min(y, ty) - scale * (down ? 3 : 5);
    const duration = Math.sqrt(2 * (y - apex) / g) + Math.sqrt(2 * (ty - apex) / g);
    return { x, y, tx, ty, start, down, duration, g, scale, t: 0 };
  }

  function boardingPlan(key, seconds) {
    if (ride || jump || isClimbing() || lakeProgress !== null || departing || !seats?.at) return;
    // Lead the moving seat by the crouch and flight time. Recheck it
    // at touchdown so we never jump for a chair about to leave the view.
    const start = seconds + gather;
    let target = seats.at(key, start);
    if (!target) return;
    const estimate = liftJump(target.x, target.y, start, false);
    target = seats.at(key, start + estimate.duration);
    if (!target || target.size < 3.5 || target.x < 11) return;
    // A high spring leaves less horizontal reach. Measure in body lengths
    // so a distant cat cannot jump as far across the screen as a near one.
    const body = bodyLength * scale;
    if (hypot((target.x - x) / (2.6 * body), (target.y - y) / (4.65 * body)) > 1) return;
    const leg = liftJump(target.x, target.y, start, false);
    leg.touchdownScale = target.riderScale;
    return leg;
  }

  function board({ side, index }, seconds) {
    const key = { side, index };
    const leg = boardingPlan(key, seconds);
    if (!leg) return false;
    ride = { key, leg, fromBranch: !!climb, size: scale, unit: max(1, leg.touchdownScale) };
    path = [];
    terrainChanges.length = lastGroove.length = 0;
    next = carry = runUp = glide = edge = brake = trot = height = flight = 0;
    pickupGoal = running = pivot = followingName = false;
    redirect = treeGoal = climb = skiing = idle = null;
    gear = skis ? 0 : -1;
    wakeUntil = lookUntil = -Infinity;
    for (const { front, hind } of paws) front.contact = hind.contact = null;
    facing = leg.tx < x ? 1 : -1;
    dx = -facing;
    dy = view = 0;
    previousTime = seconds;
    return true;
  }

  function stepOff(seconds) {
    // Land on open snow under the chair. Let the normal route planner
    // handle distant clicks, trees and gear from there.
    const aim = redirect && !(redirect[4] && skis) ? redirect[0] - x : 12;
    const [tx, ty] = nearest(round(x + max(-18, min(18, aim))), round(y + 12));
    facing = tx < x ? 1 : -1;
    ride.leg = liftJump(tx, ty, seconds + .13, true);
  }

  function advanceRide(seconds) {
    const seat = seats.at(ride.key, seconds);
    const leg = ride.leg;
    if (leg) {
      const t = leg.t = still ? 1 : min(1, max(0, (seconds - leg.start) / leg.duration));
      // During the crouch the paws still travel with the bench.
      if (leg.down && !t && seat) {
        leg.x = seat.x;
        leg.y = seat.y;
        leg.scale = seat.riderScale / ride.unit;
      }
      if (t > 0 && !leg.launched) {
        if (!leg.down && !ride.fromBranch) {
          scatter([leg.x, leg.y], seconds, 10, -18, 34, 36);
          stamp(leg.x, leg.y, round(seconds * 1000));
        }
        leg.launched = true;
      }
      x = mix(leg.x, leg.tx, t);
      y = mix(leg.y, leg.ty, t) - .5 * leg.g * leg.duration ** 2 * t * (1 - t);
      const endScale = leg.down ? scaleAt(leg.ty) : leg.touchdownScale / ride.unit;
      ride.size = mix(leg.scale, endScale, smooth(t));
      if (t < 1) return;
      if (leg.down) {
        ride = null;
        standing = 1;
        dx = -facing;
        dy = view = 0;
        scale = scaleAt(y);
        landed = seconds;
        scatter([x, y], seconds, 12, -9, 37, 36);
        stamp(x, y, round(seconds * 1000));
        if (redirect) followRedirect(seconds);
        return;
      }
      ride.leg = null;
      ride.landed = seconds;
    }

    if (seat && seat.x >= 5 && seat.size > 2.6) {
      x = seat.x;
      y = seat.y;
      ride.size = seat.riderScale / ride.unit;
    }
    const ahead = seats.at(ride.key, seconds + .8);
    if ((redirect && (still || seconds - ride.landed > .17)) ||
        !ahead || ahead.x < 9 || ahead.size < 3.15) {
      stepOff(seconds);
      if (still) advanceRide(seconds);
    }
  }

  function climbPlan(tree, firstGrip = 18) {
    const rise = tree.approach[1] - tree.forkY;
    const hook = min(10, rise);
    const spring = min(firstGrip, rise - hook);
    const distance = rise - hook - spring;
    const traverse = abs(tree.seatX - tree.x) - 3;
    const mount = gripTime + distance / climbSpeed;
    const settle = mount + mantleTime + traverse / 24;
    return { tree, hook, spring, distance, mount, traverse, settle,
      duration: settle + .4, time: 0 };
  }

  function beginClimb(tree, progress = 0, firstGrip) {
    climb = climbPlan(tree, firstGrip);
    climb.time = progress * climb.duration;
    treeGoal = null;
    skiing = null;
    gear = skis ? 0 : -1;
    glide = edge = 0;
    running = false;
    trot = runUp = view = dy = 0;
    facing = tree.side;
    dx = -facing;
    lookUntil = -Infinity;
    for (const { front, hind } of paws) front.contact = hind.contact = null;
  }

  function climbStep(dt, seconds) {
    const before = climb.time;
    const elapsed = still ? climb.duration : dt;
    const nextTree = redirect?.[3];
    if (nextTree?.id === climb.tree.id) {
      // Work back only to the fork shared by these two paths. A low bough
      // can be below the original jump, so extend the climb down to it.
      const plan = climbPlan(nextTree, climb.spring);
      if (!still && before >= gather && plan.spring < climb.spring) {
        if (before < gripTime) {
          climb.time = min(gripTime, before + elapsed);
          return;
        }
        const extended = climbPlan(climb.tree, plan.spring);
        extended.time = before + (extended.mount - climb.mount);
        climb = extended;
      }
      const shared = min(climb.mount, plan.mount);
      if (!still && climb.time > shared) {
        climb.time = max(shared, climb.time - elapsed);
        if (climb.time > shared) return;
      }
      plan.time = still ? plan.duration : climb.time;
      climb = plan;
      redirect = null;
      return;
    }
    climb.time = min(climb.duration, before + (redirect ? -elapsed : elapsed));
    if (before < gather && climb.time >= gather) scatter(climb.tree.approach, seconds, 8, -25, 32, 32);
    if (before >= gather && climb.time < gather) scatter(climb.tree.approach, seconds, 9, -12, 36, 36);
    if (!redirect || climb.time > 0) return;
    [x, y] = climb.tree.approach;
    climb = null;
    followRedirect(seconds);
  }

  // Both ends of the spine have their own timing. The shoulders reach
  // first, then the hindquarters fold underneath for the next launch.
  function treeBody(shoulder, hip) {
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const u = mix(shoulder[0], hip[0], t);
      const v = mix(shoulder[1], hip[1], t) - sin(t * PI) * .8;
      for (let j = -2; j <= 2; j++) {
        const r = abs(j) === 2 ? 1 : 2;
        for (let k = -r; k <= r; k++) {
          const c = j === -2 ? gingerLight : j === 2 && i < 4 ? cream : ginger;
          block(u + k, v + j, c);
        }
      }
    }
    const upright = abs(shoulder[1] - hip[1]) > abs(shoulder[0] - hip[0]);
    for (const t of [.22, .57, .89]) {
      const u = mix(shoulder[0], hip[0], t);
      const v = mix(shoulder[1], hip[1], t) - sin(t * PI) * .8;
      if (upright) stroke([u + 2, v - 1], [u + 1, v], gingerDark);
      else stroke([u, v - 2], [u - 1, v - 1], gingerDark);
    }
  }

  function treeTail(hip, angle, bend, seconds) {
    let last = hip;
    for (let i = 1; i <= 12; i++) {
      const t = i / 12;
      const a = angle + t * bend + .32 * t * sin(2.1 * seconds - 2 * t);
      const next = [last[0] + cos(a), last[1] + sin(a)];
      const edge = p => [p[0] + round(sin(a)), p[1] + round(abs(cos(a)))];
      stroke(edge(last), edge(next), i > 10 ? gingerDark : russet);
      stroke(last, next, i > 10 || i === 7 ? russet : ginger);
      last = next;
    }
  }

  // The tips rise with the front paws, keeping both bindings in contact.
  function liftSkis(fore = [-4, 0], hind = [4, 0]) {
    const angle = atan2(hind[1] - fore[1], hind[0] - fore[0]);
    const u = cos(angle), v = sin(angle);
    const px = (fore[0] + hind[0]) / 2, py = (fore[1] + hind[1]) / 2;
    const at = (a, b) => [px + a * u - b * v, py + a * v + b * u];
    for (const [i, color] of [blue, skiRed].entries()) {
      stroke(at(-11, i + 1), at(11, i + 1), color);
      stroke(at(-13, i - 1), at(-11, i + 1), color);
      stroke(at(-9, i + 1), at(-7, i + 1), white);
    }
    silhouette.clear();
  }

  function liftPose(seconds) {
    const { leg, landed } = ride;
    const t = leg?.t ?? 1;
    const settle = leg || still ? 1 : smooth((seconds - landed) / .23);
    if (skis && (!leg || !t)) liftSkis();
    if (!leg) {
      standing = 0;
      const curl = 1.5 + .17 * sin(seconds * 1.8);
      treeTail([4, -3], .52, curl, seconds);
      if (scale < .71) {
        const rows = distantRiders[max(0, min(distantRiders.length - 1, round(scale * 12) - 3))];
        const center = Math.floor(rows[0].length / 2);
        for (let j = 0; j < rows.length; j++) {
          for (let i = 0; i < rows[j].length; i++) {
            const color = fur[rows[j][i]];
            if (color) pixel(i - center, j + 1 - rows.length, color);
          }
        }
        return;
      }
      sprite(perched, -6, -6);
      head(seconds % 8 > 6 ? profile : toward, -8, -9 - settle, seconds);
      return;
    }

    standing = 1;
    if (!t) {
      const load = smooth(1 + (seconds - leg.start) / gather);
      treeTail([4, -5], .18, -1.4, seconds);
      sprite(crouch, -7, -9 + round(load));
      head(leg.down ? profile : lookingUp, -9, -14 + load, seconds);
      return;
    }
    // The forepaws lead up to the cushion. The hips follow, folding
    // the hind legs underneath before the paws take the weight.
    const stretch = sin(PI * t);
    const reach = sin(PI * smooth(t / .86)) * (leg.down ? -.8 : 1);
    const hip = [3.5 - stretch, -4.5 - stretch + 1.5 * reach];
    const shoulder = [-3 - stretch, -5 - 4 * reach];
    const fore = [-4 - 3 * stretch, -9 * reach - 3 * stretch];
    const hind = [4 + 3 * stretch, -3 * stretch + 3 * reach];
    if (skis) liftSkis(fore, hind);
    treeTail(hip, .25 + reach, .9 * stretch - .8, seconds);
    treeBody(shoulder, hip);
    stroke(hip, [hip[0] - 2, hip[1] + 1], ginger, 3);
    stroke([hip[0] - 2, hip[1] + 1], hind, ginger, 2);
    stroke(shoulder, fore, gingerLight, 2);
    for (const foot of [fore, hind]) stroke(foot, [foot[0] - 1, foot[1]], ivory);
    head(reach > .3 ? lookingUp : profile, shoulder[0] - 5, shoulder[1] - 7, seconds);
  }

  function treePose(seconds) {
    const { tree, time, spring, distance, mount } = climb;
    if (time >= mount) return branchPose(seconds);
    const [ax, ay] = tree.approach;
    facing = tree.side;
    standing = 1;
    if (time < gather) {
      x = ax;
      y = ay;
      const load = smooth(time / gather);
      shadow(true);
      treeTail([4, -6 + 2 * load], mix(-.6, .35, load), -1.4, seconds);
      sprite(crouch, -7, -9 + round(load));
      head(load < .45 ? profile : lookingUp, -9 + round(load), -14, seconds);
      return;
    }

    const leap = min(1, (time - gather) / launchTime);
    const open = smooth(leap / .72);
    const travel = max(0, time - gripTime) * climbSpeed;
    const cycle = travel / gripStride;
    const weight = smooth(travel / 5) * smooth((distance - travel) / 5);
    const stretch = (.5 - .5 * cos(2 * PI * cycle)) * weight;
    const reach = (.5 - .5 * cos(2 * PI * cycle + .9)) * weight;
    x = mix(ax, tree.x + facing * 4, leap);
    y = ay - spring * leap - .5 * gravity * launchTime ** 2 * leap * (1 - leap) - travel;

    const hip = [mix(4, 3 - 1.65 * stretch, open), -4 + .8 * stretch];
    const shoulder = [mix(-3, -.8 + .8 * reach, open), mix(-6, -9 - .9 * reach, open)];
    const bark = (tree.x - x) * facing / scale;
    function legs(near) {
      // During contact the paw's world position stays fixed while the
      // body rises. Hind paws release later and follow a tighter arc.
      function grip(offset, height) {
        const phase = cycle + offset;
        const lift = smooth((phase % 1 - .5) * 2);
        const anchor = gripStride * (Math.floor(phase) + lift - offset + .25);
        const hold = max(0, min(distance, anchor));
        return [bark + (near ? 2 : 0) + 1.7 * sin(PI * lift) * weight,
          height + (travel - hold) / scale];
      }
      const fore = grip(near ? .42 : .92, near ? -10 : -9);
      const hind = grip(near ? .03 : .53, -1);
      const tuck = smooth((leap - .32) / .68);
      fore[0] = mix(-4, fore[0], open);
      fore[1] = mix(0, fore[1], open);
      hind[0] = mix(4, hind[0], tuck);
      hind[1] = mix(1, hind[1], tuck);
      const knee = [hip[0] - 3, hip[1] - 1 + stretch];
      const heel = [mix(hip[0], hind[0], .32), hind[1] - 1];
      const elbow = [shoulder[0] + 1, mix(shoulder[1], fore[1], .55) + 2];
      const coat = near ? ginger : gingerDark;
      stroke(hip, knee, coat, 3);
      stroke(knee, heel, coat, 2);
      stroke(heel, hind, coat, 2);
      stroke([heel[0], heel[1] - 1], [hind[0], hind[1] - 1], coat);
      stroke(shoulder, elbow, coat, 3);
      stroke(elbow, fore, near ? gingerLight : coat, 2);
      stroke([elbow[0], elbow[1] + 1], [fore[0], fore[1] + 1], coat);
      for (const paw of [fore, hind]) stroke(paw, [paw[0] - 1, paw[1]], near ? ivory : furShadow);
    }
    treeTail(hip, mix(.35, .93 + .25 * stretch, open), mix(-1.4, 1.05, open), seconds);
    legs(false);
    treeBody(shoulder, hip);
    legs(true);
    head(lookingUp, shoulder[0] - 5, shoulder[1] - 8, seconds);
  }

  // Hook the leading paw, roll the shoulders over the branch and bring
  // the hind feet up. Only then walk out along the bough and settle low.
  function branchPose(seconds) {
    const { tree, time, mount, settle, traverse, hook } = climb;
    const { x: trunk, side, seatX, seatY, forkY } = tree;
    const dir = Math.sign(seatX - trunk);
    const turn = dir === side;
    const rise = min(1, (time - mount) / mantleTime);
    const chestUp = smooth(rise / .73);
    const hipUp = smooth((rise - .27) / .68);
    const across = traverse ? smooth((time - mount - mantleTime) / (settle - mount - mantleTime)) : 0;
    const rest = smooth((time - settle) / .4);
    const origin = mix(trunk + 4 * side, trunk + dir * 3, smooth(rise));
    x = mix(origin, seatX, across);
    y = mix(forkY + hook * (1 - hipUp), seatY, across);
    facing = -dir;
    standing = rest < .7 ? 1 : 0;

    const hip = [mix(turn ? -3 : 3, 3, hipUp), mix(-4, -6, hipUp) + rest * 3];
    const shoulder = [mix(turn ? .8 : -.8, -3, chestUp), forkY - y +
      mix(hook - 9, -6, chestUp) + across * (seatY - forkY) + rest * 2];
    const planted = (trunk + 2 * side - x) * facing / scale;
    const stride = traverse * across / 11;
    const coat = (near, fore) => near ? (fore ? gingerLight : ginger) : gingerDark;

    function step(near, fore) {
      const joint = fore ? shoulder : hip;
      const swing = (stride + (near ? 0 : .5) + (fore ? .25 : 0)) % 1;
      const phase = smooth((swing - .58) / .42);
      const weight = sin(PI * across);
      const lifted = 2 * sin(PI * phase) * weight;
      const footX = (fore ? -2 : 3) + (near ? -.5 : .5) + 10 * (swing - phase - .29) * weight;
      const t = smooth((rise - (fore ? .13 : .48) - (near ? .14 : 0)) / .36);
      const u = mix(planted + (near ? 0 : 1), footX, t);
      const v = mix((forkY - y + (fore ? 0 : hook - 1)) / scale, -lifted, t) - 2 * sin(PI * t);
      const knee = [joint[0] + (fore ? .5 : -1), (joint[1] + v) * .5];
      stroke(joint, knee, coat(near, fore), fore ? 2 : 3);
      stroke(knee, [u, v], coat(near, fore), 2);
      stroke([u - 1, v], [u, v], near ? ivory : furShadow);
    }

    // Follow the hindquarters through the turn so the tail never flips.
    const angle = turn ? PI - .93 : .93;
    treeTail(hip, mix(angle, .76, hipUp) + .17 * rest, mix(turn ? -1.05 : 1.05, 1.55, hipUp), seconds);
    if (rest > .82) {
      sprite(perched, -6, -6);
    } else {
      step(false, true);
      step(false, false);
      treeBody(shoulder, hip);
      step(true, true);
      step(true, false);
    }

    const chin = -8 + chestUp + rest;
    if (turn && rise < .27) {
      facing = side;
      head(rise < .14 ? lookingUp : toward, -shoulder[0] - 5, shoulder[1] + chin, seconds);
    } else {
      const glance = rest === 1 && seconds % 8.8 > 7.5;
      const face = turn && rise < .46 ? front : rise < .7 || rest === 1 && !glance ? toward : profile;
      head(face, shoulder[0] - 4 - round(chestUp), shoulder[1] + chin, seconds);
    }
  }

  // Depth follows the paws on the snow. On the trunk it stays fixed
  // at that tree's base, so nearer firs can still hide the cat.
  function depth() {
    // Match the chair's side of the tower as the paws reach the seat.
    if (ride) {
      const leg = ride.leg;
      const nearSeat = !leg || (leg.down ? leg.t < .6 : leg.t > .4);
      if (nearSeat) return ride.key.side > 0 ? h + 1 : 0;
    }
    if (!climb) return y;
    const base = climb.tree.approach[1];
    const leap = smooth((climb.time - gather) / launchTime);
    return mix(base, climb.tree.y, leap);
  }

  if (restore) {
    const rescale = ([px, py]) => restore.reflow ? [px, py] :
      [round(px * w / restore.w), round(py * h / restore.h)];
    function findSeat(id, seat) {
      const fir = perches.find(p => p.id === id);
      return fir && perchAt(fir, ...rescale(seat));
    }
    const tree = findSeat(restore.tree, restore.seat);
    [x, y] = tree?.approach || nearest(...rescale(restore.approach || restore.position));
    for (const print of restore.prints) stamp(...rescale(print), print[2], print[3]);
    ({ facing, stride, standing, dx, dy, view, trot, runUp } = restore);
    if (skiSpot && restore.skiSpot) {
      ({ skis, skiing, gear, glide, edge, dropped, pivot } = restore);
      if (restore.reflow) skiSpot = restore.skiSpot;
      else if (dropped) skiSpot = placeSkis?.(...rescale(restore.skiSpot)) || skiSpot;
      for (const mark of restore.grooves) grooves.push([...rescale(mark), mark[2]]);
    }
    if (tree) beginClimb(tree, restore.progress, restore.firstGrip);
    if (restore.ride && seats?.at) {
      const target = seats.at(restore.ride, performance.now() / 1000);
      if (target && target.size >= 3 && target.x > 5) {
        ride = { key: restore.ride, landed: -Infinity, size: scale, unit: restore.rideUnit ?? 1 };
      }
    }
    if (restore.lakeProgress != null) lakeProgress = restore.lakeProgress;
    if (restore.departing) {
      goToLake(undefined, restore.running);
    } else if (restore.destination) {
      const goal = findSeat(restore.treeGoal, restore.goalSeat);
      const point = goal?.approach || nearest(...rescale(restore.destination));
      moveTo(...point, undefined, restore.running, goal, restore.pickup);
    }
  } else {
    for (let i = 1; i < 24; i++) {
      stamp(x + 6 + i * 3.5, y - 2 + sin(i * .35) * 3 + (i % 2) * 1.6);
    }
  }

  function save() {
    const goal = redirect ? redirect[3] : treeGoal;
    return { w, h, position: position(), facing, stride, standing, dx, dy, view, trot,
      departing: redirect ? !!redirect[5] : departing, lakeProgress, ride: ride?.key, rideUnit: ride?.unit,
      skis, skiing, skiSpot, gear, glide, edge, dropped, pivot, grooves: grooves.slice(),
      removing: !skis && gear > -1,
      pickup: redirect ? redirect[4] : pickupGoal,
      tree: climb?.tree.id, approach: climb?.tree.approach, progress: climb && climb.time / climb.duration,
      seat: climb?.tree.click, firstGrip: climb?.spring,
      treeGoal: goal?.id, goalSeat: goal?.click,
      running: redirect ? redirect[2] : running,
      runUp, flight, duration: jump?.duration || 0,
      prints: prints.slice(), destination: redirect ? redirect.slice(0, 2) : path.length ? path[path.length - 1] : null };
  }

  function draw(seconds, reducedMotion = false, hide = false, snowing = false) {
    const poseDt = previousTime == null ? 0 : min(.15, max(0, seconds - previousTime));
    still = reducedMotion;
    advance(seconds, reducedMotion);
    if (pickupGoal && !climb && !jump && next >= path.length) {
      pickupGoal = false;
      skis = true;
      standing = 1;
      trot = runUp = 0;
      for (const { front, hind } of paws) front.contact = hind.contact = null;
      scatter(skiSpot, seconds, 9, -12, 28, 27);
    }
    if (reducedMotion) gear = gearTarget();
    if (treeGoal && !jump && next >= path.length && gear === gearTarget()) beginClimb(treeGoal, still ? 1 : 0);
    if (departing && lakeProgress === null && !climb && !jump && next >= path.length) {
      lakeProgress = 0;
      for (const { front, hind } of paws) front.contact = hind.contact = null;
      travelTrail(0, seconds);
    }
    // Ground depth stays fixed on the trunk. A small overlap between
    // sizes prevents a winding path from toggling at the same boundary.
    scale = ride?.size ?? scaleAt(climb?.tree.approach[1] ?? y);
    const target = max(0, min(3, (1 - scale) * 16));
    if (still || abs(target - sizeStep) > .58) sizeStep = round(target);
    // Hold a legible six-pixel cat at the far turn. The forest takes
    // it out of sight instead of collapsing the sprite to a dot.
    if (lakeProgress !== null) {
      scale = mix(scale, 6 / 16, smooth(lakeProgress));
      // At this size a fractional shift can erase a whole ear. Anchor
      // the pose to one pixel while motion accumulates along the trail.
      x = round(x);
      y = round(y);
    }
    push = !riding() && running && !jump && legEnd() - next > 50 && runUp < 12
      ? smooth((runUp - 6) / 4) : 0;
    compression = !still && !jump && (push > .24 || seconds - landed < .085) ? 1 : 0;
    if (!hide && !ride && !climb && scale > .5) shadow(standing >= .72);
    tracks(round(seconds * 1000));
    blades.length = 0;
    silhouette.clear();
    if (skiSpot && (climb || skisPlanted())) drawSkis();
    const resting = !hide && !still && !ride && !climb && !jump && skisPlanted() &&
      !standing && next >= path.length && lakeProgress === null;
    if (!resting) idle = null;
    if (hide) return;
    if (reducedMotion) lookUntil = wakeUntil = -Infinity;
    else spray(seconds, false);
    const balancing = !climb && (riding() || gear !== gearTarget());
    if (!balancing || lakeProgress === 1) tuck = bank = trail = look = 0;
    if (lakeProgress === 1) return;
    const time = reducedMotion ? 0 : seconds;
    if (ride) liftPose(time);
    else if (balancing) skiPose(time, poseDt);
    else if (climb) treePose(time);
    else if (time < wakeUntil) nap(time, (wakeUntil - time) * 7, 24);
    else if (!resting || !idlePose(time, poseDt, snowing)) pose(time);
    if (!reducedMotion) spray(seconds, true);
  }

  // A side-on walk across the books uses the same gait and poses as the
  // snowfield. Its footing and flight path are supplied by the room.
  function drawShelf(seconds, state) {
    onShelf = true;
    facing = -state.direction;
    view = state.view;
    dx = state.direction;
    dy = 0;
    standing = state.stand;
    stride = state.stride;
    trot = state.trot;
    flight = state.flight;
    jump = state.airborne;
    tap = state.tap || 0;
    reachUp = state.reachUp || 0;
    compression = state.landing ? 1 : 0;
    if (!state.resting) idle = null;
    if (!state.resting || !idlePose(seconds, 0, false, state.roomy)) pose(seconds);
  }

  function isClimbing() {
    return !!ride?.leg || !!climb && (!!redirect || climb.time < climb.duration);
  }

  function jumpToLink(paint) {
    const actor = window.createSnowCat({ startX: 0, startY: 0, colors,
      paint: (u, v, color) => paint(u, v, tint(color)) });
    return { x, y: y - height * scale, scale, draw: actor.drawShelf };
  }

  return { moveTo, goToLake, draw, drawShelf, jumpToLink, position, save, depth, skisAt, equippedCatAt, followText,
    board, canBoard: (seat, seconds) => !!boardingPlan(seat, seconds),
    pause(seconds) { previousTime = seconds; idle = null; },
    trailRemaining: () => lakeProgress === null ? Infinity : (1 - lakeProgress) * (lakeTrail.length - 1) / 2,
    away: () => departing || lakeProgress !== null || !!redirect?.[5],
    isClimbing,
    isWalking: () => ride ? !!ride.leg || !!redirect : lakeProgress !== null ? !departing || lakeProgress < 1 : climb ? isClimbing()
      : pivot || !!treeGoal || pickupGoal || next < path.length || gear !== gearTarget() || (!skis && standing > 0),
    hasTracks: () => prints.length > 0 || grooves.length > 0 };
};
