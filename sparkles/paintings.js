// Miniatures of the eight photographs. Draw at the final resolution of the
// wall, with the same stepped silhouettes and broken highlights as Heavenly.
window.paintMiniature = function paintMiniature(canvas, name) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  const { round, floor, ceil, min, max, abs, sin } = Math;
  const sx = width / (width > height ? 64 : 48);
  const sy = height / (width > height ? 48 : 64);
  let seed = 3;
  function rand(n) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return floor(seed * n / 4294967296);
  }
  function box(color, x, y, w, h) {
    const l = round(x * sx), t = round(y * sy);
    ctx.fillStyle = color;
    ctx.fillRect(l, t, max(1, round((x + w) * sx) - l), max(1, round((y + h) * sy) - t));
  }
  function dot(color, x, y) {
    ctx.fillStyle = color;
    ctx.fillRect(round(x * sx), round(y * sy), 1, 1);
  }
  function line(color, ax, ay, bx, by) {
    const n = max(1, ceil(max(abs(bx - ax) * sx, abs(by - ay) * sy)));
    for (let i = 0; i <= n; i++) dot(color, ax + (bx - ax) * i / n, ay + (by - ay) * i / n);
  }
  function shape(color, ...xy) {
    ctx.fillStyle = color;
    for (let row = 0; row < height; row++) {
      const y = (row + .5) / sy;
      const edges = [];
      for (let i = 0, j = xy.length - 2; i < xy.length; j = i, i += 2) {
        const a = xy[i + 1], b = xy[j + 1];
        if ((y < a) === (y < b)) continue;
        edges.push(round(sx * (xy[i] + (xy[j] - xy[i]) * (y - a) / (b - a))));
      }
      edges.sort((a, b) => a - b);
      for (let i = 0; i < edges.length; i += 2) ctx.fillRect(edges[i], row, edges[i + 1] - edges[i], 1);
    }
  }
  function glints(colors, count, x, y, w, h, length) {
    for (let i = 0; i < count; i++) {
      const u = x + rand(w);
      box(colors[rand(colors.length)], u, y + rand(h), min(1 + rand(length), x + w - u), 1);
    }
  }

  const ink = '#18273e', pine = '#284e60', blue = '#4c728d', haze = '#80adcc';
  const ice = '#d9ecf8', milk = '#fff4d9', gold = '#ffcb72', amber = '#df904d';
  const plum = '#432d3c', bark = '#713e34', brick = '#aa4c39', coral = '#ec7861';

  function sunset() {
    const dusk = '#7575a2', lilac = '#a49abb', pink = '#e8a0a4', peach = '#ffb785';
    box('#666e98', 0, 0, 48, 64);
    shape('#9197be', 0,15, 10,9, 14,0, 38,0, 20,14, 48,6, 48,51, 0,51);
    shape(lilac, 0,18, 13,11, 9,17, 38,10, 27,21, 48,14, 48,51, 0,51);
    shape(pink, 0,29, 15,30, 10,33, 48,16, 48,51, 0,51);
    shape(peach, 0,39, 48,34, 48,51, 0,51);
    shape('#ffe6a3', 0,42, 19,44, 38,43, 24,47, 0,51);
    // The long, upturned edge of the pink cloud in the bay photo.
    shape(dusk, 0,34, 12,33, 19,29, 31,26, 23,34, 10,38, 0,37);
    shape(dusk, 8,45, 20,39, 25,36, 30,34, 34,24, 48,15, 48,33, 35,37, 43,37, 24,42);
    shape('#c37891', 12,44, 25,36, 32,31, 39,24, 35,32, 28,37, 39,35, 26,40);
    shape(coral, 10,44, 21,37, 29,34, 32,24, 43,18, 35,26, 33,34, 25,38, 22,42);
    shape('#ffb88d', 15,43, 23,38, 31,34, 33,24, 33,34, 28,37, 25,37, 20,42);
    shape('#ffd8ad', 0,31, 9,34, 19,32, 13,35, 5,35);
    glints([pink, lilac], 10, 2, 13, 12, 5, 6);
    glints([peach, pink, milk], 20, 0, 40, 48, 6, 7);
    shape('#58577c', 12,51, 31,48, 37,49, 42,47, 48,49, 48,52);
    shape(ink, 0,46, 5,48, 8,47, 14,48, 22,51, 0,52);
    box('#655c7d', 0,51,48,13);
    box('#a47987', 0,52,48,5);
    glints([peach, pink, '#f4ce9e'], 27, 2,51,22,7,8);
    glints(['#6e5c80', lilac], 24, 0,52,48,7,7);
    shape(plum, 0,61, 19,60, 36,61, 48,59, 48,64, 0,64);
    glints(['#ffdec6', lilac], 14, 0,59,48,2,10);
  }

  function beach() {
    const deep = '#10192f', slate = '#303f60', violet = '#746187';
    box(deep, 0,0,64,48);
    shape('#1c2948', 0,8, 19,12, 53,9, 64,11, 64,45, 0,45);
    shape(slate, 0,22, 24,19, 40,23, 64,20, 64,35, 0,35);
    for (let i = 0; i < 12; i++) dot(i % 4 ? blue : ice, rand(64), rand(19));
    box('#131f38', 0,35,64,13);
    glints([blue, slate], 44, 0,36,64,10,7);
    // Yellow apartment windows and their broken columns of light.
    for (const [x, y, w] of [[0,28,4],[4,24,6],[10,27,3],[13,21,6],[19,24,4],[23,26,5],[28,23,4]]) {
      box(deep,x,y,w,35-y);
      box('#414964',x+1,y+1,w-2,32-y);
      box(violet,x+1,y-1,w-2,1);
      for (let v = y + 1; v < 35; v += 2) {
        for (let u = x + 1; u < x + w; u += 2) if (rand(4)) dot([milk, gold, amber, ice][rand(4)],u,v);
      }
      glints([amber, gold, violet, '#a38989'], 8,x,36,w,10,3);
    }
    line('#a99399',33,33,64,32);
    box(deep,51,25,2,11);
    line(gold,52,25,52,32);
    for (let x = 36; x < 64; x++) {
      const y = 25 + 7 * (1 - (1 - abs(x - 52) / 16) ** 2);
      dot('#e5bb9a',x,y);
      if (x % 4 === 0) line('#b1938a',x,y,x,32);
    }
    glints([gold, violet],9,49,36,7,6,3);
    shape('#0e1829', 0,39, 10,42, 20,46, 42,48, 0,48);
    for (const [x,y] of [[3,37],[5,36],[27,37]]) {
      dot(deep,x,y);
      box(deep,x-1,y+2,2,5);
      line(deep,x,y+4,x+1,y+8);
    }
  }

  function stars() {
    const night = '#101933', cobalt = '#25385e';
    box(night, 0,0,64,48);
    shape('#1b294b', 0,27, 19,5, 43,0, 64,0, 64,33, 53,48, 0,48);
    shape(cobalt, 0,36, 16,26, 19,19, 38,13, 47,0, 60,0, 48,21, 44,21, 37,31, 9,41);
    glints(['#334a6f', '#263960'],22,12,27,25,8,4);
    for (let i = 0; i < 72 * sx * sy; i++) dot(i % 4 ? blue : haze,rand(64),rand(37));
    for (const [x,y] of [[3,23],[9,10],[14,16],[25,6],[31,13],[35,5],[40,26],[51,20],[59,34],[49,35],[18,30]]) {
      dot(milk,x,y);
    }
    for (const [x,y] of [[30,23],[55,8]]) {
      box(haze,x-2,y,5,1);
      box(haze,x,y-2,1,5);
      dot(milk,x,y);
    }
    shape('#582f38', 0,36, 7,38, 13,37, 17,40, 28,39, 38,42, 45,48, 0,48);
    shape(brick, 0,37, 9,40, 13,38, 17,41, 26,40, 37,43, 29,43, 36,47, 24,44, 15,45, 0,42);
    shape(amber, 0,38, 13,41, 6,41, 17,44, 4,42);
    line(coral,20,41,30,42);
    shape(ink, 0,46, 10,43, 17,47, 23,46, 27,48, 0,48);
  }

  function reading() {
    box('#9ecae3',0,0,64,48);
    glints([ice,'#bfdfef'],9,0,2,64,5,13);
    shape(haze, 0,8, 7,6, 15,8, 19,7, 27,10, 39,8, 47,9, 58,6, 64,8, 64,13, 0,13);
    shape(blue, 0,10, 8,8, 22,11, 45,10, 58,8, 64,9, 64,12, 0,12);
    box('#4183a9',0,11,64,37);
    glints([haze, '#92c9d9', ice], 50, 0,11,64,10,9);
    glints([blue, '#27577a', haze], 58, 0,19,64,13,12);
    shape(milk, 36,8, 36,12, 33,12);
    line(ice,34,13,39,13);
    // A pair of fanned pages, following the angle of the spine.
    shape(plum, 0,30, 5,21, 28,32, 51,18, 64,34, 64,48, 0,48);
    shape('#d3b692', 0,32, 5,23, 28,33, 52,20, 64,36, 64,48, 0,48);
    shape('#ffedc4', 0,32, 6,22, 23,28, 28,33, 31,48, 0,48);
    shape(milk, 29,33, 34,28, 51,19, 64,37, 64,48, 32,48);
    shape('#b88462', 23,29, 29,33, 34,28, 31,34, 32,48, 30,48);
    for (let i = 0; i < 6; i++) {
      const y = 26 + 3 * i, x = 6 - i;
      line(i % 3 ? '#95786b' : bark,x,y,24,y+6);
      line('#988678',34,y+6,51+i*2,y-2);
    }
  }

  function mural() {
    const green = '#38705a', leaf = '#6e904c', moss = '#b6b449';
    box(ice,0,0,48,64);
    box(blue,0,4,48,1);
    for (const x of [6,44]) box(pine,x,0,2,28);
    shape(pine, 0,6, 9,12, 14,22, 29,20, 42,10, 48,9, 48,29, 0,29);
    for (let i = 0; i < 55; i++) {
      const x = rand(48), y = 9 + min(x,48-x) * .44 + rand(11);
      box([pine,green,leaf][rand(3)],x,y,2+rand(4),1+rand(3));
    }
    shape(ink, 13,0, 20,5, 19,0, 28,0, 26,9, 36,0, 40,0, 27,13, 29,28, 20,28, 21,10);
    box('#f8e9c9',0,27,48,37);
    box('#cfbb99',0,27,48,1);
    for (const y of [33,39,45]) box('#e8d5b4',0,y,48,1);
    box(moss,0,47,48,10);
    glints(['#e6cd66',leaf],10,0,48,48,8,6);
    box(ink,0,57,48,7);
    glints([pine,blue],12,0,58,48,6,5);
    for (const [x,y] of [[3,32],[8,36],[15,29],[30,32],[41,34],[37,29],[44,40]]) {
      box(amber,x-1,y,3,1);
      box('#eab243',x,y-1,1,3);
    }
    // Two figures on the grass, seen from behind.
    shape(green, 15,47, 16,41, 19,38, 22,37, 26,40, 27,47);
    box(pine,17,43,8,1);
    shape(amber, 17,37, 18,33, 20,34, 22,31, 23,33, 26,32, 25,38, 19,39);
    box('#f5bd37',18,34,6,3);
    shape('#b43641', 11,41, 15,38, 25,38, 25,40, 17,40, 15,43, 13,43, 15,40);
    line(green,11,44,11,47);
    box('#aa3348',10,42,2,2);
    shape(bark, 29,47, 30,42, 28,41, 30,37, 32,39, 35,37, 35,41,
      33,42, 35,45, 38,42, 40,42, 37,46, 34,46, 34,47);
    box('#ba6432',31,40,3,5);
    dot(milk,39,42);
  }

  function nineStories() {
    const navy = '#23376e', blueCloth = '#34589e', taupe = '#907373', linen = '#d4b99d';
    box('#975f46',0,0,48,64);
    shape('#c48a59', 47,0, 48,0, 48,64, 0,64, 0,41);
    glints(['#daa56c','#805241'],28,0,15,48,49,11);
    shape(plum,0,0,35,0,0,20);
    shape(bark, 0,59, 8,21, 30,19, 44,62, 33,64, 0,64);
    shape(milk, 3,58, 39,56, 39,60, 3,62);
    shape(navy, 8,22, 30,20, 41,59, 1,62);
    shape(blueCloth, 10,23, 29,21, 33,36, 7,37);
    shape('#d75736', 6,37, 34,35, 40,58, 2,60);
    shape('#f17743', 8,37, 32,36, 36,51, 5,52);
    line('#ffb26b',6,52,36,50);
    for (const [x,y,n] of [[10,31,6],[19,30,10],[11,42,5],[18,41,12]]) {
      const color = y < 35 ? milk : bark;
      line(color,x,y,x+n,y);
      if (sx > .65) for (let i = 0; i < n; i += 3) dot(color,x+i,y-1);
    }
    // The stuffed dog's back paws, floppy ears and cream muzzle.
    shape(plum, 16,19, 22,12, 28,10, 33,12, 39,9, 43,10, 45,14, 48,15, 48,26, 37,26, 36,33, 31,29, 26,24, 19,31);
    shape(linen, 26,14, 35,13, 39,9, 43,10, 42,13, 48,16, 48,22, 41,24, 34,21, 36,29, 33,30, 29,23);
    shape(milk, 30,14, 38,12, 40,10, 42,11, 39,13, 48,17, 48,20, 41,17);
    shape('#bc9886', 13,16, 22,11, 29,12, 31,17, 28,23, 22,28, 17,29, 16,24, 19,18);
    shape('#ebd2af', 19,16, 21,12, 28,13, 26,18, 19,20);
    shape(taupe, 14,16, 20,13, 18,21, 12,19);
    shape(taupe, 27,14, 32,13, 36,17, 34,20, 30,20);
    shape(milk, 17,25, 20,21, 25,21, 24,25, 20,28, 17,28);
    box(ink,24,19,2,2);
    box(ink,17,26,4,3);
  }

  function portraits() {
    const sepia = '#915342', skin = '#e8a079', light = '#ffcf9d', wine = '#8e3641';
    const hair = '#2b2029', shadow = '#bc7058', blush = '#ec9177';
    box('#d9a566',0,0,48,64);
    glints(['#eebf77','#b78251'],28,0,39,48,25,16);
    shape('#f0ca89', 5,53, 18,47, 35,48, 32,55, 13,58);
    glints(['#ffe1ac'],8,10,49,17,5,11);
    // A little reflected light on the bevel and glass of the wooden frame.
    shape('#b67b4e', 0,29, 32,36, 47,43, 32,50, 24,39, 0,35);
    shape('#552c2b', 0,0, 35,2, 34,38, 3,36);
    shape(bark, 0,0, 34,3, 33,36, 4,34);
    shape(sepia, 0,0, 30,2, 29,8, 6,7, 8,30, 4,34);
    shape(plum, 6,7, 32,9, 31,31, 8,30);
    shape('#604246', 7,9, 13,11, 17,29, 9,29);
    line('#bb7351',8,30,28,31);
    // Side-lit cheeks, a wispy fringe and a small open mouth.
    shape(wine, 13,30, 14,26, 26,22, 29,31);
    shape('#c24b45', 15,30, 16,26, 22,28, 28,24, 28,30);
    shape(hair, 11,18, 12,13, 16,10, 23,10, 27,13, 28,19, 25,24, 13,24);
    shape(shadow, 12,20, 16,15, 25,15, 27,22, 24,26, 21,28, 17,27, 14,25);
    shape(skin, 14,18, 19,15, 24,15, 26,20, 25,24, 22,27, 18,27, 15,24);
    shape(light, 16,19, 22,15, 24,17, 25,22, 23,25, 20,26, 17,23);
    shape(hair, 12,16, 19,12, 26,13, 27,20, 23,16, 22,18, 21,15, 18,19, 18,16, 14,19);
    line('#69474a',21,12,19,16);
    line('#bf986e',24,15,27,15);
    box(blush,15,22,2,1);
    box(blush,23,22,2,1);
    // Keep a row of skin between features in the smallest frames.
    dot(hair,16.5,20);
    dot(hair,22,20);
    if (height >= 44) dot(skin,19,22);
    if (height >= 30) box('#984945',18.5,24,2,1);
    // The graduation print leans against the frame. The collar and sleeve
    // follow the turned shoulder, while the face looks back at the camera.
    shape('#f9e6bf', 26,5, 48,2, 48,43, 33,48);
    shape('#e7ca9f', 29,24, 46,20, 48,30, 33,47);
    shape(blue, 31,36, 35,34, 36,39, 32,41);
    shape(plum, 34,29, 39,24, 45,23, 48,26, 48,43, 39,46);
    shape(wine, 34,30, 34,27, 38,23, 44,23, 48,25, 48,37, 41,39, 38,31);
    shape('#bf5050', 34,28, 35,26, 38,24, 46,31, 48,30, 48,32, 44,33, 37,28);
    shape('#b97866', 34,31, 36,27, 39,31, 42,45, 39,46);
    shape('#efb88c', 34,31, 36,27, 37,34, 40,46, 39,46);
    shape(milk, 37,23, 43,21, 48,25, 48,27, 44,25, 45,29);
    shape(sepia, 38,21, 44,20, 44,24, 42,25, 38,23);

    // Soft shadow under the brim, with light along the ear and cheek.
    shape(hair, 34,15, 38,11, 44,11, 46,16, 44,22, 36,20);
    shape(shadow, 34,18, 36,17, 37,13, 44,12, 46,15, 46,20, 44,23, 40,24, 37,21, 35,21);
    shape(skin, 36,18, 38,14, 44,13, 45,16, 45,20, 43,22, 40,23, 37,20);
    shape(light, 36,18, 38,15, 40,15, 39,18, 40,21, 37,20);
    dot(blush,37,19);
    dot(blush,44,18);
    dot(hair,37.8,16.6);
    dot(hair,42.6,15.8);
    if (height >= 30) box('#974747',39.5,20,3,1);
    if (height >= 43) {
      // Place the corners exactly one pixel above the smile.
      const lip = 20 - 1 / sy;
      dot(shadow,39.5 - 1 / sx,lip);
      dot(sepia,42.5,lip);
      dot(light,40,lip);
    }

    // A soft crown above a curved band of gold embroidery.
    shape('#60617b', 32,15, 35,12, 38,7, 42,8, 46,11, 45,13, 35,17);
    shape('#394361', 33,15, 38,12, 40,9, 46,11, 46,13, 41,12, 35,17);
    shape(ink, 34,14, 39,11, 44,10, 46,11, 46,14, 43,13, 39,14, 35,17);
    if (width >= 31) dot(gold,36,13);
    dot(gold,40,11);
    dot(gold,43,11);
  }

  function wishes() {
    const paper = '#e9ae59', red = '#bd4a45', jade = '#487c77';
    box('#583744',0,0,64,48);
    // Rows of ribbed paper lanterns behind the handwritten heart tags.
    const lanterns = [red, jade, '#42669c', amber, '#a45b7c', '#eabb65'];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 6; col++) {
        const x = 13 * col - 5 + (row % 2) * 6, y = row * 17 - 4 + rand(6);
        const c = lanterns[(col + row * 3) % lanterns.length];
        box(c,x+3,y,8,15);
        box(c,x+1,y+3,12,9);
        for (let i = 3; i <= 12; i += 3) box('#ffd38d',x+3,y+i,6,1);
        box(plum,x+5,y+14,4,2);
      }
    }
    for (const [x,y,r] of [[6,9,7],[26,6,8],[47,4,7],[60,13,8],[2,29,7],[34,21,6],[46,33,11],[21,37,10],[10,20,9],[39,10,8],[25,18,10]]) {
      line(bark,x,y-r-3,x,y);
      // Two lobes, a fold, and a couple of dark ink strokes.
      shape(bark, x-r-1,y, x-r+1,y-r*.55, x-3,y-r*.55, x,y-2, x+4,y-r*.55,
        x+r-1,y-r*.55, x+r+1,y, x+r,y+4, x,y+r+4, x-r,y+4);
      shape(paper, x-r,y, x-r+2,y-r*.5, x-3,y-r*.5, x,y, x+3,y-r*.5, x+r-2,y-r*.5,
        x+r,y, x+r-1,y+3, x,y+r+2, x-r+1,y+3);
      line(gold,x-r+1,y,x-r+3,y-3);
      box(bark,x-r/2,y+1,r,1);
      box(bark,x-r/2+1,y+4,r*.64,1);
    }
  }

  const paintings = { sunset, prince: mural, 'night-beach': beach, ninestories: nineStories,
    childhood: portraits, stars, reading, hearts: wishes };
  paintings[name]();
};
