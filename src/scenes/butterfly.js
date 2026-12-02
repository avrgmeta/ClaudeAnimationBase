// butterfly.js: "Der Schmetterling". Clawd tries to catch a butterfly, misses twice, gives up, and then the butterfly
// lands on Clawd by itself and steps onto Clawd's arm. See STORYBOARD.md for the shots and their reads.
// Painted with flat washes (few watercolour fills) so it renders quickly without a GPU.
(() => {
  const MEADOW = [PAL.sap, mixCol(PAL.sap, PAL.cream, .45)];   // wipe colours
  const WING = '#8E6CC8', WING_DK = '#5E4596', SPOT = PAL.cream;

  // ---------- local → world for a point on Clawd's body (front view), matching clawd()'s transform ----------
  function bodyPt(x, G, u, o, bx, by) {
    const sq = (o.sq || 0) + (o.take || 0), sxs = (o.flip ? -1 : 1) * (1 + sq * .6), sys = 1 - sq;
    const px = bx * u * sxs, py = by * u * sys, r = o.rot || 0, c = Math.cos(r), s = Math.sin(r);
    return [x + (o.dx || 0) * u + px * c - py * s, G + (o.dy || 0) * u + px * s + py * c];
  }
  function armTip(x, G, u, o) {
    const a = o.aR ?? .2, px = 4.9 + .55 * clamp((Math.abs(a) - .7) / .9);
    return bodyPt(x, G, u, o, px + 2.3 * Math.cos(a), -4.5 - 2.3 * Math.sin(a));
  }

  // ---------- set pieces ----------
  function sky(t, warm = 0) {
    boilSeed('sky');
    paint(rectPts(-700, -900, W + 1400, H + 1400), { wash: mixCol(PAL.sky, '#F7B98A', warm * .7), ink: null });
    paint(ellPts(W * .5, H * .95, W * .8, H * .5, 30, 10), { wash: mixCol(mixCol(PAL.sky, PAL.cream, .45), '#FBE3B4', warm), washOp: 160, ink: null });
    boilSeed('sun');
    const sx = lerp(1560, 1450, warm), sy = lerp(170, 330, warm);
    glow(sx, sy, 230 + 20 * Math.sin(t * 2), '#FFE3A0', .5 + .3 * warm);
    paint(ellPts(sx, sy, 78, 78, 24, 1.5), { wash: mixCol('#FFF1C8', '#FFD27A', warm), ink: PAL.ink, sw: .8 });
    for (let i = 0; i < 3; i++) {   // drifting clouds
      boilSeed('cloud' + i);
      const cx = ((hash(i + 7) * W + t * (12 + 8 * i)) % (W + 600)) - 300, cy = 120 + 130 * hash(i + 11);
      const col = mixCol(PAL.cream, '#FFD9B0', warm);
      for (let k = 0; k < 3; k++) paint(ellPts(cx + (k - 1) * 70, cy - (k === 1 ? 26 : 0), 80 + 10 * k, 40 + 8 * (k % 2), 18, 3), { wash: col, ink: null });
    }
  }
  function hill(cx, cy, rx, ry, col, key) {
    boilSeed('hill' + key);
    paint(ellPts(cx, cy, rx, ry, 40, 2), { wash: col, ink: PAL.ink, sw: .9 });
  }
  function ground(G, warm) {
    boilSeed('ground');
    const col = mixCol(mixCol(PAL.sap, PAL.cream, .1), '#B9A548', warm * .5);
    paint(rectPts(-700, G - 22, W + 1400, 700, 3), { wash: col, ink: null });
    inkLine([[-200, G - 20], [W / 2, G - 26], [W + 200, G - 18]], 1, PAL.ink, 'ink', .5);
  }
  function tufts(G, t, n, key, warm = 0) {   // grass tufts along the ground line, swaying
    const col = mixCol(mixCol(PAL.sap, PAL.ink, .25), '#8A7A2E', warm * .4);
    for (let i = 0; i < n; i++) {
      boilSeed(key + i);
      const x = -100 + (W + 200) * hash(i * 3 + 1), y = G - 20 + 30 * hash(i * 5 + 2), sw = wob(t, .6, hash(i) * 6) * 6;
      for (const k of [-1, 0, 1]) inkLine([[x + k * 6, y], [x + k * 10 + sw, y - 20 - 10 * hash(i + k + 9)]], .7, col, 'inkfine', .4);
    }
  }
  // A flower: stem from (x, gy) up h px, head with petals. bend: extra sway (e.g. after a hit).
  function flower(x, gy, h, col, t, key, bend = 0, s0 = 1) {
    const s = s0 * 1.35; h *= 1.2;
    boilSeed('flower' + key);
    const sway = 10 * Math.sin(t * 1.6 + hash(key.length + x) * 6) * s + bend;
    const hx = x + sway, hy = gy - h;
    inkLine([[x, gy], [x + sway * .3, gy - h * .5], [hx, hy]], 1.1 * s, mixCol(PAL.sap, PAL.ink, .35), 'ink', .5);
    paint(ellPts(x + sway * .25 + 14 * s, gy - h * .45, 16 * s, 7 * s, 10, 0, -.5), { wash: mixCol(PAL.sap, PAL.ink, .1), ink: PAL.ink, sw: .6 });
    paint(starPts(hx, hy, 34 * s, .55, 6, sway * .01), { wash: col, ink: PAL.ink, sw: .8 });
    paint(ellPts(hx, hy, 11 * s, 11 * s, 12), { wash: PAL.ochre, ink: PAL.ink, sw: .6 });
    return [hx, hy];
  }

  // The butterfly, drawn flat: two pairs of wings that "flap" by narrowing (flap 0 = edge-on, 1 = open).
  function butterfly(x, y, s, flap, rot = 0) {
    boilSeed('butterfly');
    push(); translate(x, y); rotate(rot);
    const f = .12 + .88 * clamp(flap), sw = clamp(s / 40, .45, .9);
    for (const side of [-1, 1]) {
      const sc = P => P.map(([px, py]) => [px * f * side, py]);
      paint(sc(ellPts(s * .55, -s * .32, s * .6, s * .45, 16, 0, -.45)), { wash: WING, ink: PAL.ink, sw });
      paint(sc(ellPts(s * .4, s * .32, s * .38, s * .3, 14, 0, .55)), { wash: WING_DK, ink: PAL.ink, sw });
      if (f > .35) paint(sc(ellPts(s * .72, -s * .4, s * .14, s * .12, 8)), { wash: SPOT, ink: null });
    }
    paint(ellPts(0, 0, s * .1, s * .42, 10), { wash: PAL.ink, ink: null });
    for (const side of [-1, 1]) inkLine([[0, -s * .38], [side * s * .12, -s * .62], [side * s * .28, -s * .74]], sw * .9, PAL.ink, 'inkfine', .6);
    pop();
  }
  // a fluttering path: keyframed base + bobbing; returns [x, y, flap, rot]
  function flutter(t, keys, bob = 1, speed = 5.5) {
    const [x, y] = kf(t, keys);
    const by = bob * 16 * Math.sin(t * 6.3), bx = bob * 9 * Math.sin(t * 3.1 + 1);
    return [x + bx, y + by, Math.abs(Math.cos(t * Math.PI * speed)), bob * .18 * Math.cos(t * 6.3)];
  }

  // ---------- shot A: the first grab ----------
  function shotMeadow(t, lt, dur) {
    const G = 880, u = 24, x0 = 880;
    const Z = 1.24 + .015 * lt;
    camBegin(960 + 18 * Math.sin(lt * .7), G - 320 / Z, Z);
    sky(t, 0);
    hill(400, 1060, 900, 330, mixCol(PAL.teal, PAL.sap, .5), 'a1');
    hill(1600, 1040, 800, 260, mixCol(PAL.sap, PAL.cream, .2), 'a2');
    ground(G, 0);
    flower(300, G - 10, 120, PAL.rose, t, 'a1');
    flower(1550, G - 10, 150, PAL.ochre, t, 'a2');
    flower(1700, G, 100, PAL.rose, t, 'a3', 0, .8);
    tufts(G, t, 14, 'ta');

    const B = flutter(lt, [[.4, [-120, 540]], [1.35, [820, 660]], [1.75, [1150, 560]], [2.2, [1040, 460]], [2.6, [925, 470]],
                           [2.95, [950, 505]], [3.2, [1010, 300]], [3.7, [1180, 290]], [4.6, [2050, 230]]], lt < 2.95 || lt > 3.6 ? 1 : .4, lt > 2.95 && lt < 3.25 ? 8 : 5.5);

    // Clawd: bored → eyes follow the butterfly → surprised → excited → jump (miss!) → confused → turn and follow
    const mood = emotions(lt, [[0, 'bored'], [1.75, 'surprised', { lookY: -.5 }], [2.25, 'excited'], [3.6, 'confused']]);
    const hop = jump(lt, 2.8, 3.45, 4.6);
    const walk = stroll(lt, 4.15, 4.9, x0, 1150, u);
    const cl = { ...mood, dy: (mood.dy || 0) * (lt > 2.6 && lt < 3.5 ? 0 : 1) + hop.dy, sq: (mood.sq || 0) + hop.sq };
    const head = [x0, G - 6 * u];
    if (lt > .6) { cl.lookX = clamp((B[0] - head[0]) / 350, -1, 1); cl.lookY = clamp((B[1] - head[1]) / 300, -1, 1); }
    if (lt > 2.62 && lt < 3.6) {   // reaching up for it: the right arm leads, the left follows a beat later
      const k = ease(seg(lt, 2.62, 2.85)), k2 = ease(seg(lt, 2.72, 2.95)), down = ease(seg(lt, 3.4, 3.6));
      cl.aR = lerp(lerp(cl.aR ?? .2, 1.15, k), mood.aR ?? .2, down); cl.aL = lerp(lerp(cl.aL ?? .2, .95, k2), mood.aL ?? .2, down);
    }
    let x = x0;
    if (lt > 4.0) {
      Object.assign(cl, lt < 4.15 ? turn(lt, 4.0, 4.15, 0, .25) : { view: 'side', walk: walk.walk });
      if (lt >= 4.15) { x = walk.x; cl.dy = (cl.dy || 0) * .3 + walk.dy; }
    }
    clawd(x, G, u, cl);
    butterfly(B[0], B[1], 50, B[2], B[3]);
    const eye = toScreen(x0, G - 4 * u);
    camEnd();
    boilSeed('transition');
    if (lt < .5) iris(...eye, lerp(0, 1500, easeIn(lt / .5)));
    if (lt > dur - .3) brushWipe((lt - (dur - .3)) / .6, MEADOW);
  }

  // ---------- shot B: the pounce ----------
  function shotFlowers(t, lt, dur) {
    const G = 900, u = 22, FX = 1330, tLand = 1.0, tStop = 1.2, tSneak0 = 1.75, tSneak1 = 2.85, tPounce = 2.95, tHit = 3.4;
    const camY = kf(lt, [[0, G - 320 / 1.2], [3.55, G - 320 / 1.2], [dur, 170]], easeIn);
    camBegin(980 + 14 * Math.sin(lt * .8), camY, 1.2);
    sky(t, .25);
    hill(1200, 1080, 1100, 300, mixCol(PAL.teal, PAL.sap, .55), 'b1');
    ground(G, .2);
    flower(500, G - 6, 110, PAL.ochre, t, 'b1', 0, .8);
    flower(1560, G - 4, 130, PAL.rose, t, 'b2', 18 * spring(lt, tHit + .05, 5, 14), .9);
    tufts(G, t, 16, 'tb', .2);

    // Clawd: trots in (excited) → stops (determined) → tiptoes → pounces → lands in the flowers, dizzy
    const trot = stroll(lt, 0, tStop, -120, 640, u), sneak = stroll(lt, tSneak0, tSneak1, 640, 930, u);
    const mood = emotions(lt, [[0, 'excited', { lookX: .8 }], [tStop + .1, 'determined', { lookX: .9 }], [tHit + .1, 'dizzy']]);
    let x, cl = { ...mood };
    if (lt < tStop) { x = trot.x; Object.assign(cl, { view: 'side', walk: trot.walk, dy: (mood.dy || 0) * .3 + trot.dy }); }
    else if (lt < tSneak0) { x = 640; Object.assign(cl, { view: 'side', sq: (mood.sq || 0) + .12 * ease(seg(lt, tStop, tStop + .3)) }); }
    else if (lt < tPounce) {   // tiptoe: tall, slow high steps
      x = sneak.x; const st = Math.abs(Math.sin(sneak.walk * Math.PI));
      Object.assign(cl, { view: 'side', walk: sneak.walk, sq: lt > tSneak1 ? .22 * ease(seg(lt, tSneak1, tPounce)) : -.08, dy: -.6 * st, aL: .9 });
    } else if (lt < tHit) {   // the pounce: an arc, stretched, arm forward
      const k = seg(lt, tPounce, tHit), p = arcPt([930, G], [FX - 40, G], 150, easeOut(k));
      x = p[0]; Object.assign(cl, { view: 'side', dy: (p[1] - G) / u, sq: -.22 * Math.sin(k * Math.PI), rot: lerp(-.25, .35, k), aL: .4 });
    } else {   // splat, then the dizzy wobble
      const a = lt - tHit;
      x = FX - 40; Object.assign(cl, { sq: (mood.sq || 0) + .35 * Math.exp(-a * 6) * Math.cos(a * 16), rot: (mood.rot || 0) + .12 * Math.exp(-a * 3) });
    }
    clawd(x, G, u, cl);
    const fl = flower(FX, G + 8, 170, '#F2D25C', t, 'b3', lt > tHit ? 40 * spring(lt, tHit, 4, 12) : 0);

    // the butterfly: arrives, rests on the big flower (slow wing fans), lifts off right before the pounce lands
    let B;
    if (lt < tLand) B = flutter(lt, [[0, [-60, 330]], [tLand, [fl[0], fl[1] - 34]]], 1 - seg(lt, .7, tLand));
    else if (lt < tPounce + .12) B = [fl[0], fl[1] - 26, .5 + .5 * Math.cos((lt - tLand) * 3.4), Math.sin(lt * 1.6) * .05];
    else B = flutter(lt, [[tPounce + .12, [fl[0], fl[1] - 34]], [3.45, [fl[0] + 60, 520]], [dur, [1250, -60]]], seg(lt, tPounce + .12, 3.4), 7);
    butterfly(B[0], B[1], 46, B[2], B[3]);
    camEnd();
    boilSeed('transition');
    if (lt < .3) brushWipe(.5 + lt / .6, MEADOW);
  }

  // ---------- shot C: the butterfly comes to Clawd ----------
  function shotGolden(t, lt, dur) {
    const G = 900, u = 26, x = 830, tHead = 1.9, tNotice = 2.4, tHop = 3.0, tArm = 3.35, tLove = 3.65, tIris = 4.0;
    const Z = kf(lt, [[0, 1.15], [tNotice, 1.2], [dur, 1.3]]);
    camBegin(kf(lt, [[0, 900], [tNotice, 900], [dur, 930]]), G - 320 / Z, Z);
    sky(t, 1);
    hill(500, 1080, 1000, 320, mixCol(mixCol(PAL.teal, PAL.sap, .5), '#C9A04A', .35), 'c1');
    ground(G, 1);
    flower(1350, G - 8, 140, PAL.rose, t, 'c1', 0, .9);
    flower(1520, G - 4, 110, PAL.ochre, t, 'c2', 0, .8);
    flower(330, G - 6, 120, '#F2D25C', t, 'c3', 0, .85);
    tufts(G, t, 14, 'tc', 1);

    // Clawd: sad → notices the weight on its head → lifts its arm → the butterfly steps onto it → love
    const mood = emotions(lt, [[0, 'sad', { lookY: .6, emote: null }], [tNotice, 'surprised', { lookY: -1, lookX: .2 }], [tHop + .1, 'hopeful', { lookY: -.6, lookX: .9 }], [tLove, 'love']], { take: .6 });
    const cl = { ...mood, sq: (mood.sq || 0) + .08, rot: lt > tNotice ? (mood.rot || 0) * .4 : mood.rot || 0 };
    if (lt > tNotice) {   // the right arm rises slowly, offered like a perch, and stays up
      const k = ease(seg(lt, tNotice + .25, tHop));
      cl.aR = lerp(mood.aR ?? -.6, 1.05, k);
      if (lt > tLove) cl.aR = 1.05 + .05 * Math.sin((lt - tLove) * 2);
      cl.dy = (mood.dy || 0) * .4;
    }
    clawd(x, G, u, cl);

    // the butterfly: drifts down from the top (continuing shot B's flight) → lands on Clawd's head → hops to the arm
    const top = bodyPt(x, G, u, cl, .6, -8), tip = armTip(x, G, u, cl);
    const perchHead = [top[0], top[1] - 30], perchArm = [tip[0], tip[1] - 32];
    let B;
    if (lt < tHead) B = flutter(lt, [[0, [1180, 380]], [.35, [1200, 340]], [1.0, [1110, 460]], [1.5, [980, 540]], [tHead, perchHead]], 1 - seg(lt, 1.5, tHead));
    else if (lt < tHop) B = [perchHead[0], perchHead[1], .55 + .45 * Math.cos((lt - tHead) * 3), 0];
    else if (lt < tArm) { const k = ease(seg(lt, tHop, tArm)), p = arcPt(perchHead, perchArm, 70, k); B = [p[0], p[1], Math.abs(Math.cos(lt * Math.PI * 6)), .2 * Math.sin(k * Math.PI)]; }
    else B = [perchArm[0], perchArm[1], .55 + .45 * Math.cos((lt - tArm) * 2.6), 0];
    butterfly(B[0], B[1], 40, B[2], B[3]);
    const eye = toScreen(x + 3 * u, G - 5 * u);
    camEnd();
    boilSeed('transition');
    if (lt > tIris) {   // iris onto Clawd and the butterfly, hold, shut
      const r = lt < tIris + .5 ? lerp(1500, 330, ease(seg(lt, tIris, tIris + .5))) : lt < dur - .35 ? lerp(330, 310, seg(lt, tIris + .5, dur - .35)) : lerp(310, 0, easeIn(seg(lt, dur - .35, dur - .05)));
      iris(...eye, r);
    }
  }

  shots([[0, shotMeadow], [4.6, shotFlowers], [8.8, shotGolden]]);
})();
