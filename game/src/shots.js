// NOVA LOOP — shots.js
// Staged states for the screenshots (?shot=cover|start|play|end&seed=1).
// Every position and number here is a fixed literal, so the same URL
// always renders the same frame. Staged states are frozen: the world
// renders but never updates, so a screenshot cannot catch a mid-flight
// frame it was not meant to show.
window.NL = window.NL || {};

NL.stageShot = function (kind, world) {
  const C = NL.CONFIG;
  world.frozen = true;
  world.time = 1.25; // fixed clock: identical twinkle and orbit every run

  function ringAt(x, y, hue) {
    return { x: x, y: y, r: C.RING_RADIUS, hue: hue, age: 0, passed: false };
  }
  function wispAt(x, y, vx) {
    return {
      x: x, y: y, baseY: y, vx: vx,
      wob: 1.1, ph: 0.6, amp: 40, grazed: false
    };
  }
  function rockAt(x, y, r) {
    const points = [];
    for (let i = 0; i < 8; i++) {
      points.push({ a: (i / 8) * Math.PI * 2, d: 0.8 + ((i * 37) % 10) / 40 });
    }
    return { x: x, y: y, vx: -18, vy: 10, r: r, rot: 0.4, spin: 0.2, points: points };
  }
  function sparks(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      world.particles.push({
        x: x + Math.cos(a) * 14, y: y + Math.sin(a) * 14,
        vx: Math.cos(a) * 120, vy: Math.sin(a) * 120,
        life: 0.6, max: 0.8, size: 3.5, color: color
      });
    }
  }

  if (kind === 'start') {
    world.toTitle();
    world.highScore = 48250;
    world.frozen = true;
    world.time = 1.25;
    return;
  }

  if (kind === 'play') {
    // Mid-game: wave 3, chain x4, Nova flying through a ring, a graze
    // just paid +25.
    world.startRun();
    world.score = 3240;
    world.highScore = 48250;
    world.wave = 3;
    world.chain = 4;
    world.bestChain = 4;
    world.lives = 3;
    world.ringsThisWave = 3;
    world.ringsTarget = NL.waveTarget(3);
    world.ringsTotal = 9;
    world.nova.x = 560;
    world.nova.y = 360;
    world.nova.vx = 380;
    world.nova.vy = 0;
    world.nova.angle = 0;
    world.trail = [
      { x: 470, y: 360, life: 0.12 }, { x: 495, y: 360, life: 0.2 },
      { x: 520, y: 360, life: 0.28 }
    ];
    world.rings = [ringAt(660, 360, 'A'), ringAt(890, 290, 'B'), ringAt(990, 500, 'A')];
    world.wisps = [wispAt(980, 180, -110), wispAt(240, 520, 100), wispAt(1120, 560, -90)];
    world.asteroids = [rockAt(300, 180, 22), rockAt(1050, 120, 18)];
    world.popups = [
      { x: 620, y: 300, text: '+25 GRAZE', life: 0.9, max: 1.1, color: C.COLORS.chain, size: 20 }
    ];
    sparks(560, 330, C.COLORS.chain, 8);
    world.frozen = true;
    world.time = 1.25;
    return;
  }

  if (kind === 'cover') {
    // The densest moment: wave 7, score 48250, chain x12, one life left,
    // Nova diving through a double ring while wisps close in.
    world.startRun();
    world.score = 48250;
    world.highScore = 48250;
    world.wave = 7;
    world.chain = 12;
    world.bestChain = 12;
    world.lives = 1;
    world.ringsThisWave = 12;
    world.ringsTarget = NL.waveTarget(7);
    world.ringsTotal = 41;
    world.nova.x = 590;
    world.nova.y = 390;
    world.nova.vx = 880;
    world.nova.vy = 0;
    world.nova.angle = 0;
    world.nova.diving = true;
    world.nova.diveT = 0.3;
    world.nova.diveX = 1;
    world.nova.diveY = 0;
    world.trail = [
      { x: 420, y: 392, life: 0.1 }, { x: 460, y: 391, life: 0.16 },
      { x: 500, y: 390, life: 0.24 }, { x: 540, y: 390, life: 0.32 }
    ];
    world.rings = [ringAt(770, 390, 'A'), ringAt(900, 330, 'B'), ringAt(1060, 500, 'A')];
    world.wisps = [
      wispAt(700, 230, -130), wispAt(860, 520, 120), wispAt(1020, 210, -120),
      wispAt(420, 180, 110), wispAt(1130, 430, -100), wispAt(300, 560, 90)
    ];
    world.asteroids = [rockAt(250, 300, 24), rockAt(1180, 620, 20), rockAt(640, 120, 18)];
    world.popups = [
      { x: 660, y: 300, text: '+1200', life: 0.9, max: 1.1, color: C.COLORS.chain, size: 30 },
      { x: 520, y: 320, text: '+25 GRAZE', life: 0.8, max: 1.1, color: C.COLORS.chain, size: 20 }
    ];
    sparks(590, 360, C.COLORS.chain, 10);
    sparks(770, 390, C.COLORS.ringA, 10);
    world.frozen = true;
    world.time = 1.25;
    return;
  }

  if (kind === 'end') {
    // Game over: final score 52340, wave 7, best chain x12, 41 rings.
    world.startRun();
    world.score = 52340;
    world.highScore = 52340;
    world.newHigh = true;
    world.wave = 7;
    world.chain = 1;
    world.bestChain = 12;
    world.lives = 0;
    world.ringsThisWave = 12;
    world.ringsTarget = NL.waveTarget(7);
    world.ringsTotal = 41;
    world.finalScore = 52340;
    world.deathReason = 'HIT BY VOID WISP';
    world.nova.alive = false;
    world.nova.x = 560;
    world.nova.y = 360;
    sparks(560, 360, C.COLORS.novaMid, 14);
    sparks(560, 360, C.COLORS.wispGlow, 10);
    world.wisps = [wispAt(640, 300, -100), wispAt(980, 200, -110), wispAt(300, 520, 100)];
    world.rings = [ringAt(900, 420, 'B'), ringAt(1080, 220, 'A')];
    world.asteroids = [rockAt(240, 200, 22)];
    world.state = 'gameover';
    world.frozen = true;
    world.time = 1.25;
    return;
  }

  // Unknown ?shot= value: fall back to the title screen.
  world.toTitle();
  world.frozen = true;
  world.time = 1.25;
};
