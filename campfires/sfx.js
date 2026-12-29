// Short, procedural effects. Only create an audio device after the sound toggle.
export const createLaserSound = function createLaserSound(button) {
  let ctx, noise, echo, master, mix, playing = false, enabled = false;
  let elapsed = 0, next = 0;

  function init() {
    ctx = new AudioContext({latencyHint: 'interactive'});
    const rate = ctx.sampleRate;
    noise = ctx.createBuffer(1, rate * 2, rate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

    // A short stereo response gives the distant impacts a tail in the valley.
    echo = ctx.createBuffer(2, Math.ceil(rate * .74), rate);
    for (let ear = 0; ear < 2; ear++) {
      const channel = echo.getChannelData(ear);
      for (let i = Math.floor(rate * (.044 + ear * .011)); i < channel.length; i++) {
        channel[i] = (Math.random() * 2 - 1) * Math.exp(-i / (rate * .13));
      }
    }
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -15;
    limiter.ratio.value = 8;
    limiter.knee.value = 10;
    limiter.attack.value = .004;
    limiter.release.value = .16;
    const level = ctx.createGain();
    level.gain.value = .4;
    limiter.connect(level).connect(ctx.destination);
    master = limiter;
  }

  function connect() {
    if (mix) return;
    mix = ctx.createGain();
    mix.connect(master);
    const space = ctx.createConvolver(), wet = ctx.createGain();
    space.buffer = echo;
    wet.gain.value = .23;
    mix.connect(space).connect(wet).connect(master);
  }

  function fade() {
    if (!mix) return;
    const old = mix;
    mix = null;
    old.gain.setTargetAtTime(0, ctx.currentTime, .006);
    setTimeout(() => old.disconnect(), 55);
  }

  // Noise through a moving bandpass for snow and air, pitch glides for plasma.
  function voice(at, length, from, to, peak, attack, pan, endPan, q = 0) {
    const gain = ctx.createGain(), position = ctx.createStereoPanner();
    const src = q ? ctx.createBufferSource() : ctx.createOscillator();
    const end = at + length;
    let frequency;
    if (q) {
      const filter = ctx.createBiquadFilter();
      src.buffer = noise;
      src.loop = true;
      filter.type = 'bandpass';
      filter.Q.value = q;
      src.connect(filter).connect(gain);
      frequency = filter.frequency;
    } else {
      src.connect(gain);
      frequency = src.frequency;
    }
    frequency.setValueAtTime(from, at);
    frequency.exponentialRampToValueAtTime(to, end);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(.0001, end);
    position.pan.setValueAtTime(pan, at);
    position.pan.linearRampToValueAtTime(endPan, end);
    gain.connect(position).connect(mix);
    if (q) src.start(at, Math.random() * noise.duration);
    else src.start(at);
    src.stop(end);
  }

  function charge(at, length, pan) {
    voice(at, length, 210, 1860, .071, length * .89, pan, 0);
    voice(at, length, 94, 590, .1, length * .76, pan, 0);
    voice(at, length, 350, 5900, .55, length * .93, pan, 0, 2.4);
  }

  function whip(at, length, pan) {
    voice(at, length, 3100, 320, .7, length * .36, pan, -pan, .85);
    voice(at, length, 690, 76, .12, length * .38, pan, -pan);
  }

  function blast(at, pan, size) {
    voice(at, .18 * size, 1800 / size, 68, .18, .008, pan, -pan * .55);
    voice(at, .35 * size, 6900, 620, .54, .007, pan, 0, .7);
    voice(at + .033, .7 * size, 124, 31, .53, .014, pan * .3, 0);
    voice(at + .039, .96 * size, 890, 85, 1.3, .032, pan, 0, .81);
  }

  function snow(at, pan) {
    voice(at, .26, 150, 45, .27, .007, pan, pan);
    voice(at, .34, 2600, 480, .6, .013, pan, pan, .65);
    voice(at + .045, .43, 5100, 1400, .21, .032, pan, -pan, 1.7);
  }

  function lock(at) {
    voice(at, .085, 720, 2160, .09, .008, 0, 0);
    voice(at, .11, 5100, 880, .22, .002, 0, 0, 1.8);
  }

  // Fast hydraulic travel, two impacts, then a short inharmonic steel ring.
  function piston(at, pan, weight) {
    voice(at, .115, 510, 2800, .31 * weight, .077, pan * .6, pan, 2.7);
    const hit = at + .086;
    voice(hit, .094, 4100, 630, .46 * weight, .002, pan, pan, .86);
    voice(hit, .24, 389, 365, .12 * weight, .002, pan, pan);
    voice(hit + .007, .17, 986, 967, .078 * weight, .002, pan, pan);
    voice(hit + .043, .133, 1200, 330, .43 * weight, .003, pan, pan, 1.2);
  }

  function leg(at, pan) {
    piston(at, pan, .78);
    voice(at + .087, .41, 109, 34, .39, .009, pan * .55, 0);
    voice(at + .088, .36, 490, 99, .86, .014, pan, pan, .62);
  }

  // Pan out as the wings separate and follow the arms back toward the core.
  function split(at) {
    for (const side of [-1, 1]) {
      voice(at, .43, 420, 2550, .43, .23, 0, side, 2.9);
      voice(at, .47, 276, 95, .105, .21, 0, side);
      piston(at + .32 + side * .024, side * .87, .74);
    }
  }

  function pivot(at, pan) {
    voice(at, .41, 782, 191, .086, .27, pan, pan * .47);
    voice(at, .44, 3030, 770, .35, .26, pan, pan * .47, 1.7);
    piston(at + .3, pan * .47, 1.1);
  }

  function helmet(at) {
    voice(at, .23, 460, 1500, .29, .15, 0, 0, 3);
    piston(at + .095, 0, .94);
    voice(at + .214, .2, 628, 2510, .094, .064, 0, 0);
    voice(at + .218, .21, 981, 656, .079, .051, 0, 0);
  }

  function shock(at) {
    voice(at, .59, 179, 32, .53, .019, 0, 0);
    for (const side of [-1, 1]) {
      voice(at, .45, 2400, 123, .73, .064, 0, side, .66);
      voice(at + .034, .39, 390, 68, .14, .12, 0, side);
    }
  }

  // A pitch-bending motor with an independently accelerating gear whine.
  function engine(at, length, pan, power) {
    const motor = ctx.createOscillator(), gear = ctx.createOscillator();
    const depth = ctx.createGain(), level = ctx.createGain();
    const position = ctx.createStereoPanner();
    const turn = at + length * .51, end = at + length;
    motor.frequency.setValueAtTime(76, at);
    motor.frequency.exponentialRampToValueAtTime(154, turn);
    motor.frequency.exponentialRampToValueAtTime(49, end);
    gear.frequency.setValueAtTime(33, at);
    gear.frequency.exponentialRampToValueAtTime(119, end);
    depth.gain.setValueAtTime(118, at);
    depth.gain.linearRampToValueAtTime(415, turn);
    depth.gain.linearRampToValueAtTime(38, end);
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(power, at + .055);
    level.gain.linearRampToValueAtTime(power * .78, turn);
    level.gain.exponentialRampToValueAtTime(.0001, end);
    position.pan.value = pan;
    gear.connect(depth).connect(motor.frequency);
    motor.connect(level).connect(position).connect(mix);
    motor.start(at); gear.start(at);
    motor.stop(end); gear.stop(end);
  }

  function collapse(at) {
    voice(at, .78, 110, 43, .24, .46, 0, 0);
    voice(at, .73, 850, 2600, .28, .62, -.8, .8, 1.4);
    voice(at, .71, 180, 1300, .09, .61, .8, -.8);
  }

  function breach(at) {
    blast(at, 0, 1.65);
    for (const side of [-1, 1]) {
      voice(at + .015, .25, 670, 52, .24, .012, 0, side);
      voice(at + .084, .81, 4100, 540, .53, .093, 0, side, 1.2);
      voice(at + .21, .95, 620, 74, 1.1, .33, side, -side, .78);
    }
  }

  // Water has a deep initial displacement followed by a fan of finer spray.
  function splash(at, pan, size) {
    voice(at, .46 * size, 245, 62, .91, .025, pan, pan, .7);
    for (const side of [-1, 1]) {
      voice(at + .034, .58 * size, 620, 3750, .61, .106, pan, side, .91);
      voice(at + .112, .67 * size, 5300, 780, .29, .124, pan, side, .77);
    }
  }

  function bubbles(at) {
    for (const [dt, hz, pan] of [[0, 246, -.3], [.065, 518, .18], [.16, 319, -.15], [.213, 837, .31]]) {
      voice(at + dt, .114, hz, hz * 2.4, .112, .008, pan, pan);
    }
  }

  // A low whale-like sweep with a brighter, bending overtone. The short
  // response at the end of the fight comes from the same voice.
  function call(at, pan, small) {
    const length = small ? .4 : .93;
    const pitch = small ? 415 : 98;
    for (const factor of [1, 2.04, 3.12]) {
      const osc = ctx.createOscillator(), gain = ctx.createGain(), pos = ctx.createStereoPanner();
      const base = pitch * factor, peak = (small ? .107 : .24) / factor;
      const end = at + length;
      osc.frequency.setValueAtTime(base * .62, at);
      osc.frequency.exponentialRampToValueAtTime(base * 1.87, at + length * .25);
      osc.frequency.exponentialRampToValueAtTime(base * 1.42, at + length * .51);
      osc.frequency.exponentialRampToValueAtTime(base * (small ? 2.74 : .57), end);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(peak, at + length * .12);
      gain.gain.linearRampToValueAtTime(peak * .67, at + length * .65);
      gain.gain.exponentialRampToValueAtTime(.0001, end);
      pos.pan.value = pan;
      osc.connect(gain).connect(pos).connect(mix);
      osc.start(at); osc.stop(end);
    }
    if (!small) voice(at, length, 770, 171, .61, .28, pan, 0, 2.3);
  }

  function slam(at, pan) {
    voice(at, .61, 119, 27, .53, .009, pan, 0);
    voice(at, .51, 1390, 120, 1.26, .016, pan, pan, .75);
    for (const side of [-1, 1]) {
      voice(at + .038, .31, 5600, 2620, .285, .007, pan, side, 1.9);
      voice(at + .078, .41, 270, 61, .56, .057, pan, side, .75);
    }
  }

  function shield(at, pan) {
    voice(at, .12, 2550, 980, .29, .003, pan, pan, .77);
    voice(at, .32, 1140, 1340, .105, .004, pan, 0);
    voice(at + .017, .35, 1637, 1910, .076, .003, pan, -pan);
  }

  function punch(at, pan) {
    voice(at, .34, 219, 52, .44, .004, pan, pan);
    voice(at, .27, 2940, 173, .83, .003, pan, 0, .94);
    piston(at + .004, pan, .72);
  }

  function clash(at) {
    shock(at);
    // The beam contact point slides across the sound field as each side pushes.
    for (const [i, pan] of [-.43, .31, -.22, .56, -.35, .44].entries()) {
      const t = at + i * .254;
      voice(t, .48, 198, 414 + 49 * i, .12, .168, -pan, pan);
      voice(t, .51, 1500 + 370 * i, 311, .52, .138, -pan, pan, 1.1);
      voice(t, .43, 94, 48, .22, .187, pan, -pan);
    }
  }

  // Cues use the same elapsed clock as the camera cuts. The last quarter
  // second before the breach is deliberately quiet.
  const original = [
    [0, lock], [.09, lock], [.17, charge, .45, -.25],
    [.59, whip, .28, -.94], [1.03, whip, .52, .92],
    [1.18, engine, 1.24, -.53, .122], [2.44, engine, 1.11, -.38, .145],
    [1.18, piston, -.51, .7], [1.75, piston, -.46, .65],
    [2.32, piston, -.4, .68], [2.8, piston, -.34, .7],
    ...[1.45, 2.04, 2.62].flatMap((t, i) => [
      [t - .19, charge, .18, .58], [t, blast, -.47, 1 + i * .07]
    ]),
    [2.98, whip, .41, -.98], [3.05, blast, .7, .68],
    [3.48, whip, .33, .79],
    ...[3.88, 4.19, 4.50, 4.81, 5.12, 5.44].map((t, i) =>
      [t, blast, i % 2 ? .72 : -.72, .57 + i * .039]),
    [5.64, whip, .34, -.95],
    [5.75, engine, 1.24, 0, .2], [5.85, split],
    [6.18, voice, .47, 820, 160, .46, .22, -.15, .15, 1.56],
    [6.36, leg, -.32], [6.605, leg, .32],
    [6.56, pivot, -.96], [6.76, pivot, .96],
    [7.18, helmet], [7.22, charge, .42, 0], [7.65, shock],
    [7.95, engine, .83, 0, .19], [8.98, engine, .75, 0, .17],
    [8.42, blast, -.31, .92], [8.81, blast, .39, 1], [9.22, blast, 0, 1.17],
    [9.75, collapse], [10.75, breach],
    [11.87, whip, .36, .74], [12.25, snow, .12],

    // The goldfish pod surfaces. Start each servo early so its latch lands
    // on the frame where the joint reaches its stop.
    [12.6, bubbles], [12.79, splash, -.14, .72], [13.045, piston, -.13, .52],
    [13.44, whip, .35, .44], [13.892, piston, 0, .4], [13.98, lock],
    [14.154, leg, 0], [14.54, engine, 1.46, 0, .19], [14.61, charge, .38, 0],
    [14.964, leg, -.4], [15.374, leg, .4], [15.524, pivot, -.97],
    [15.72, engine, 1.62, -.16, .16], [15.914, pivot, .97],
    [16.305, split], [16.614, split], [17.24, whip, .48, .37],
    [17.55, slam, 0], [17.75, call, -.12, false],

    // The duel. All horizontal cues mirror with the shot.
    [18.25, whip, .32, -.55],
    ...[18.70, 19.11, 19.54].flatMap(t => [
      [t, blast, .66, .6], [t + .077, shield, -.48]
    ]),
    [19.9, engine, .52, -.53, .206], [19.9, whip, .55, -.97],
    [20.36, punch, .44], [20.81, whip, .27, .71], [20.94, punch, -.49],
    [21.25, whip, .42, -.88], [21.44, punch, .38], [21.5, whip, .63, -.96],
    [21.96, slam, .68], [22.36, charge, .76, -.9],
    [22.36, engine, .75, .84, .216], [23.13, clash],
    [24.78, charge, .46, -.7], [25.32, breach], [25.88, splash, .62, 1.26],
    [26.37, call, -.22, true], [26.92, snow, .12],
    [27.3, at => {
      voice(at, .18, 425, 960, .1, .086, 0, 0);
      voice(at + .086, .29, 950, 570, .097, .018, 0, 0);
    }]
  ].sort((a, b) => a[0] - b[0]);

  const panIndex = new Map([
    [blast, 0], [engine, 1], [whip, 1], [charge, 1], [piston, 0], [leg, 0],
    [pivot, 0], [shield, 0], [punch, 0], [slam, 0], [splash, 0], [call, 0]
  ]);
  let cues = original;
  function update(t) {
    elapsed = t;
    if (!playing || !enabled || !mix) return;
    // Look ahead a few frames. A long stall skips old cues instead of
    // firing the entire missed burst on one frame when the tab wakes up.
    while (next < cues.length && cues[next][0] <= t + .065) {
      const [time, effect, ...args] = cues[next++];
      if (time >= t - .08) effect(ctx.currentTime + Math.max(0, time - t), ...args);
    }
  }

  button.addEventListener('click', () => {
    if (!window.AudioContext) return;
    if (!ctx) init();
    enabled = !enabled;
    button.setAttribute('aria-pressed', String(enabled));
    button.title = enabled ? 'Mute sound effects' : 'Enable sound effects';
    if (!enabled) return fade();
    ctx.resume();
    connect();
    lock(ctx.currentTime);
    update(elapsed);
  });

  return {
    play(run, offset = 0) {
      cues = original.map(([time, effect, ...args]) => {
        if (effect === blast && time >= 3.88 && time < 5.6) {
          args[0] = run.lanes[Math.round((time - 3.88) / .31)] * .72;
        }
        if (effect === blast && time >= 8 && time < 9) args[0] *= run.direction;
        if (run.mirror && panIndex.has(effect)) args[panIndex.get(effect)] *= -1;
        return [run.toSound(time), effect, ...args];
      });
      playing = true;
      next = 0;
      if (enabled) {
        ctx.resume();
        connect();
      }
      update(offset);
    },
    update,
    stop() {
      playing = false;
      fade();
    }
  };
};
