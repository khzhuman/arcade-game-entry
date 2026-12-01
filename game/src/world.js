// NOVA LOOP — world.js
// The whole game state and its rules: Nova's flight, the rings of light,
// the void wisps and asteroids, waves, score, chain, lives and death.
// Rendering lives in render.js; this file only decides what happens.
window.NL = window.NL || {};

NL.createWorld = function (rng) {
  const C = NL.CONFIG;
  const W = C.W, H = C.H;

  const world = {
    state: 'title',       // title | playing | paused | gameover
    frozen: false,        // true for staged ?shot= states: render only, no updates
    time: 0,              // seconds of game time (frozen for screenshots)
    score: 0,
    chain: C.CHAIN_START,
    bestChain: C.CHAIN_START,
    lives: C.LIVES,
    wave: 1,
    ringsThisWave: 0,
    ringsTarget: NL.waveTarget(1),
    ringsTotal: 0,
    highScore: 0,
    finalScore: 0,
    deathReason: '',
    deathT: 0,            // seconds the death banner stays up
    waveClearT: 0,        // seconds the wave-clear banner stays up
    waveClearBonus: 0,
    invulnT: 0,
    shake: 0,
    flash: 0,
    newHigh: false,
    nova: null,           // set by resetNova()
    rings: [],
    wisps: [],
    asteroids: [],
    particles: [],
    popups: [],
    stars: [],
    trail: []             // recent Nova positions, for the comet tail
  };

  // ---- helpers -------------------------------------------------------
  function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }

  function loadHighScore() {
    try {
      const v = window.localStorage && window.localStorage.getItem('nova-loop-high');
      world.highScore = v ? parseInt(v, 10) || 0 : 0;
    } catch (err) { world.highScore = 0; }
  }
  function saveHighScore() {
    try {
      if (window.localStorage) window.localStorage.setItem('nova-loop-high', String(world.highScore));
    } catch (err) { /* storage is optional */ }
  }
  loadHighScore();

  // The starfield is fixed per seed so screenshots are reproducible.
  (function makeStars() {
    for (let i = 0; i < 150; i++) {
      world.stars.push({
        x: rng.range(0, W), y: rng.range(0, H),
        r: rng.range(0.5, 2.1),
        tw: rng.range(0.4, 2.2),       // twinkle speed
        ph: rng.range(0, Math.PI * 2)  // twinkle phase
      });
    }
  })();

  function resetNova() {
    world.nova = {
      x: W / 2, y: H / 2, vx: 0, vy: 0, angle: 0,
      diving: false, diveT: 0, diveCooldown: 0, diveX: 1, diveY: 0,
      alive: true
    };
    world.trail = [];
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = rng.range(0, Math.PI * 2);
      const s = rng.range(speed * 0.3, speed);
      world.particles.push({
        x: x, y: y,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: rng.range(0.35, 0.8), max: 0.8,
        size: rng.range(2, 5), color: color
      });
    }
  }

  function popup(x, y, text, color, size) {
    world.popups.push({ x: x, y: y, text: text, life: 1.1, max: 1.1, color: color, size: size || 22 });
  }

  // ---- spawning ------------------------------------------------------
  function spawnRing() {
    // Keep rings away from Nova so the player always has room to aim.
    let x = 0, y = 0, tries = 0;
    do {
      x = rng.range(90, W - 90);
      y = rng.range(90, H - 90);
      tries++;
    } while (tries < 12 && dist(x, y, world.nova.x, world.nova.y) < 220);
    world.rings.push({
      x: x, y: y, r: C.RING_RADIUS,
      hue: world.ringsTotal % 2 === 0 ? 'A' : 'B',
      age: 0, passed: false
    });
  }

  function spawnWisp(edge) {
    // Wisps drift across the arena, wobbling as they go.
    const fromLeft = edge === undefined ? rng.next() < 0.5 : edge;
    const y = rng.range(60, H - 60);
    const speed = (C.WISP_BASE_SPEED + C.WISP_SPEED_PER_WAVE * (world.wave - 1)) * rng.range(0.8, 1.25);
    world.wisps.push({
      x: fromLeft ? -40 : W + 40,
      y: y, baseY: y,
      vx: fromLeft ? speed : -speed,
      wob: rng.range(0.6, 1.6),      // wobble speed
      ph: rng.range(0, Math.PI * 2), // wobble phase
      amp: rng.range(24, 70),        // wobble amplitude
      grazed: false
    });
  }

  function spawnAsteroid() {
    const r = rng.range(C.ASTEROID_MIN_R, C.ASTEROID_MAX_R);
    const points = [];
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      points.push({ a: a, d: rng.range(0.75, 1.1) });
    }
    world.asteroids.push({
      x: rng.range(60, W - 60), y: rng.range(60, H - 60),
      vx: rng.range(-1, 1) * C.ASTEROID_SPEED,
      vy: rng.range(-1, 1) * C.ASTEROID_SPEED,
      r: r, rot: rng.range(0, Math.PI * 2),
      spin: rng.range(-0.6, 0.6),
      points: points
    });
  }

  function wispTargetCount() { return Math.min(3 + world.wave, C.WISP_MAX_COUNT); }
  function asteroidTargetCount() { return Math.min(2 + Math.floor(world.wave / 2), 8); }

  // ---- state changes -------------------------------------------------
  world.toTitle = function () {
    world.state = 'title';
    world.score = 0;
    world.chain = C.CHAIN_START;
    world.bestChain = C.CHAIN_START;
    world.lives = C.LIVES;
    world.wave = 1;
    world.ringsThisWave = 0;
    world.ringsTarget = NL.waveTarget(1);
    world.ringsTotal = 0;
    world.rings = [];
    world.wisps = [];
    world.asteroids = [];
    world.particles = [];
    world.popups = [];
    world.deathT = 0;
    world.waveClearT = 0;
    resetNova();
    world.nova.x = W * 0.32;
    world.nova.y = H * 0.55;
    // A quiet demo sky behind the title: rings kept to the corners, clear
    // of the logo and the PRESS ENTER prompt.
    world.rings.push({ x: 180, y: 150, r: C.RING_RADIUS, hue: 'A', age: 0, passed: false });
    world.rings.push({ x: 1140, y: 150, r: C.RING_RADIUS, hue: 'B', age: 0, passed: false });
    world.rings.push({ x: 1140, y: 610, r: C.RING_RADIUS, hue: 'A', age: 0, passed: false });
    spawnWisp(true);
    spawnWisp(false);
    spawnAsteroid();
    spawnAsteroid();
  };

  world.startRun = function () {
    world.state = 'playing';
    world.frozen = false;
    world.score = 0;
    world.chain = C.CHAIN_START;
    world.bestChain = C.CHAIN_START;
    world.lives = C.LIVES;
    world.wave = 1;
    world.ringsThisWave = 0;
    world.ringsTarget = NL.waveTarget(1);
    world.ringsTotal = 0;
    world.deathReason = '';
    world.deathT = 0;
    world.waveClearT = 0;
    world.invulnT = 0;
    world.shake = 0;
    world.flash = 0;
    world.newHigh = false;
    world.rings = [];
    world.wisps = [];
    world.asteroids = [];
    world.particles = [];
    world.popups = [];
    resetNova();
    for (let i = 0; i < C.RING_TARGET_COUNT; i++) spawnRing();
    for (let i = 0; i < wispTargetCount(); i++) spawnWisp();
    for (let i = 0; i < asteroidTargetCount(); i++) spawnAsteroid();
  };

  world.nextWave = function (audio) {
    const bonus = C.WAVE_CLEAR_BONUS * world.wave;
    world.score += bonus;
    world.waveClearBonus = bonus;
    world.waveClearT = 1.6;
    popup(W / 2, H * 0.4, 'WAVE ' + world.wave + ' CLEAR  +' + bonus, C.COLORS.ok, 30);
    if (audio) audio.waveClear();
    world.wave++;
    world.ringsThisWave = 0;
    world.ringsTarget = NL.waveTarget(world.wave);
    world.rings = [];
    for (let i = 0; i < C.RING_TARGET_COUNT; i++) spawnRing();
    while (world.wisps.length < wispTargetCount()) spawnWisp();
    while (world.asteroids.length < asteroidTargetCount()) spawnAsteroid();
  };

  // One hit: lose a life, lose the chain, say why, and either keep flying
  // (briefly invulnerable) or end the run.
  world.hit = function (reason, audio) {
    const n = world.nova;
    world.lives--;
    world.chain = C.CHAIN_START;
    world.deathReason = reason;
    world.deathT = C.DEATH_BANNER_TIME;
    world.shake = 16;
    world.flash = 1;
    burst(n.x, n.y, C.COLORS.novaMid, 26, 320);
    burst(n.x, n.y, C.COLORS.wispGlow, 18, 240);
    if (audio) audio.death();
    if (world.lives <= 0) {
      n.alive = false;
      world.finalScore = world.score;
      world.state = 'gameover';
      if (world.score > world.highScore) {
        world.highScore = world.score;
        world.newHigh = true;
        saveHighScore();
      }
      return;
    }
    // Shove Nova away from the threat and give a moment of safety.
    world.invulnT = C.INVULN_TIME;
    const away = Math.atan2(n.y - H / 2, n.x - W / 2);
    n.vx = Math.cos(away) * 320;
    n.vy = Math.sin(away) * 320;
  };

  // ---- per-frame update ----------------------------------------------
  world.update = function (dt, input, audio) {
    world.time += dt;
    if (world.deathT > 0) world.deathT -= dt;
    if (world.waveClearT > 0) world.waveClearT -= dt;
    if (world.invulnT > 0) world.invulnT -= dt;
    if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 40);
    if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 2.2);

    updateParticles(dt);
    updatePopups(dt);

    const n = world.nova;
    if (!n.alive) return;

    // --- steering: keys win; otherwise the mouse leads ---
    const steer = input.keySteer();
    let ax = 0, ay = 0;
    if (steer) {
      ax = steer.x; ay = steer.y;
    } else if (input.mouseActive && world.time - input.mouseMovedAt < 2.5) {
      const dx = input.mouseX - n.x, dy = input.mouseY - n.y;
      const d = Math.hypot(dx, dy);
      if (d > 12) { ax = dx / d; ay = dy / d; }
    }

    // --- dive: a fast burst in the current direction, no steering ---
    if (input.diveQueued) {
      input.diveQueued = false;
      if (!n.diving && n.diveCooldown <= 0) {
        const sp = Math.hypot(n.vx, n.vy);
        if (sp > 60) { n.diveX = n.vx / sp; n.diveY = n.vy / sp; }
        else if (ax !== 0 || ay !== 0) { n.diveX = ax; n.diveY = ay; }
        else { n.diveX = Math.cos(n.angle); n.diveY = Math.sin(n.angle); }
        n.diving = true;
        n.diveT = C.DIVE_TIME;
        n.diveCooldown = C.DIVE_COOLDOWN + C.DIVE_TIME;
        burst(n.x, n.y, C.COLORS.novaTail, 10, 200);
      }
    }
    if (n.diveCooldown > 0) n.diveCooldown -= dt;

    if (n.diving) {
      n.diveT -= dt;
      n.vx = n.diveX * C.DIVE_SPEED;
      n.vy = n.diveY * C.DIVE_SPEED;
      world.trail.push({ x: n.x, y: n.y, life: 0.35 });
      if (n.diveT <= 0) n.diving = false;
    } else {
      n.vx += ax * C.NOVA_ACCEL * dt;
      n.vy += ay * C.NOVA_ACCEL * dt;
      const damp = Math.exp(-C.NOVA_DAMPING * dt);
      n.vx *= damp;
      n.vy *= damp;
      const sp = Math.hypot(n.vx, n.vy);
      if (sp > C.NOVA_MAX_SPEED) {
        n.vx = (n.vx / sp) * C.NOVA_MAX_SPEED;
        n.vy = (n.vy / sp) * C.NOVA_MAX_SPEED;
      }
      if (sp > 40) world.trail.push({ x: n.x, y: n.y, life: 0.3 });
    }
    if (Math.hypot(n.vx, n.vy) > 20) n.angle = Math.atan2(n.vy, n.vx);

    n.x += n.vx * dt;
    n.y += n.vy * dt;
    // Soft walls: bounce, don't wrap, so the player never gets lost.
    if (n.x < 20) { n.x = 20; n.vx = Math.abs(n.vx) * 0.5; }
    if (n.x > W - 20) { n.x = W - 20; n.vx = -Math.abs(n.vx) * 0.5; }
    if (n.y < 20) { n.y = 20; n.vy = Math.abs(n.vy) * 0.5; }
    if (n.y > H - 20) { n.y = H - 20; n.vy = -Math.abs(n.vy) * 0.5; }

    // Trail fades.
    for (let i = world.trail.length - 1; i >= 0; i--) {
      world.trail[i].life -= dt;
      if (world.trail[i].life <= 0) world.trail.splice(i, 1);
    }
    if (world.trail.length > 40) world.trail.splice(0, world.trail.length - 40);

    // --- rings: fly through the hole to score ---
    for (let i = world.rings.length - 1; i >= 0; i--) {
      const r = world.rings[i];
      r.age += dt;
      if (r.passed) continue;
      if (dist(n.x, n.y, r.x, r.y) < r.r * C.RING_PASS_DIST) {
        r.passed = true;
        const mult = n.diving ? C.DIVE_SCORE_MULT : 1;
        const gained = C.RING_SCORE * world.chain * mult;
        world.score += gained;
        world.ringsThisWave++;
        world.ringsTotal++;
        popup(r.x, r.y - r.r - 8, '+' + gained, n.diving ? C.COLORS.chain : C.COLORS.ringA, n.diving ? 30 : 24);
        burst(r.x, r.y, r.hue === 'A' ? C.COLORS.ringA : C.COLORS.ringB, 22, 260);
        if (audio) audio.ring(world.chain);
        if (world.chain < C.CHAIN_MAX) world.chain++;
        world.bestChain = Math.max(world.bestChain, world.chain);
        world.rings.splice(i, 1);
        if (world.ringsThisWave >= world.ringsTarget) {
          world.nextWave(audio);
          return; // nextWave rebuilt the ring list; stop this pass
        }
      } else if (r.age > C.RING_LIFETIME) {
        world.rings.splice(i, 1); // stale ring drifts away, a fresh one comes
      }
    }
    while (world.rings.length < C.RING_TARGET_COUNT && world.ringsThisWave < world.ringsTarget) {
      spawnRing();
    }

    // --- wisps: drift, wobble, graze or kill ---
    for (let i = world.wisps.length - 1; i >= 0; i--) {
      const w = world.wisps[i];
      w.x += w.vx * dt;
      w.y = w.baseY + Math.sin(world.time * w.wob + w.ph) * w.amp;
      if (w.x < -70 || w.x > W + 70) { world.wisps.splice(i, 1); spawnWisp(); continue; }
      const d = dist(n.x, n.y, w.x, w.y);
      if (world.invulnT <= 0 && d < C.WISP_RADIUS + C.NOVA_RADIUS - 2) {
        world.hit('HIT BY VOID WISP', audio);
        return;
      }
      if (!w.grazed && d < C.WISP_RADIUS + C.GRAZE_DIST && d > C.WISP_RADIUS + C.NOVA_RADIUS + 2) {
        const sp = Math.hypot(n.vx, n.vy);
        if (sp > C.GRAZE_MIN_SPEED) {
          w.grazed = true;
          world.score += C.GRAZE_SCORE;
          popup(n.x, n.y - 30, '+' + C.GRAZE_SCORE + ' GRAZE', C.COLORS.chain, 20);
          burst(n.x, n.y, C.COLORS.chain, 8, 160);
          if (audio) audio.graze();
        }
      } else if (w.grazed && d > C.GRAZE_RESET_DIST) {
        w.grazed = false;
      }
    }
    while (world.wisps.length < wispTargetCount()) spawnWisp();

    // --- asteroids: slow, solid, deadly ---
    for (let i = 0; i < world.asteroids.length; i++) {
      const a = world.asteroids[i];
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.rot += a.spin * dt;
      if (a.x < -50) a.x = W + 40; else if (a.x > W + 50) a.x = -40;
      if (a.y < -50) a.y = H + 40; else if (a.y > H + 50) a.y = -40;
      if (world.invulnT <= 0 && dist(n.x, n.y, a.x, a.y) < a.r + C.NOVA_RADIUS - 2) {
        world.hit('ASTEROID IMPACT', audio);
        return;
      }
    }
    while (world.asteroids.length < asteroidTargetCount()) spawnAsteroid();
  };

  // Title / game-over ambience: particles and popups keep drifting, and
  // the demo wisps keep crossing the sky. No scoring, no death.
  world.updateAmbient = function (dt) {
    world.time += dt;
    updateParticles(dt);
    updatePopups(dt);
    for (let i = 0; i < world.wisps.length; i++) {
      const w = world.wisps[i];
      w.x += w.vx * dt * 0.5;
      w.y = w.baseY + Math.sin(world.time * w.wob + w.ph) * w.amp;
      if (w.x < -70) w.x = W + 60;
      if (w.x > W + 70) w.x = -60;
    }
    for (let i = 0; i < world.asteroids.length; i++) {
      const a = world.asteroids[i];
      a.x += a.vx * dt * 0.5;
      a.y += a.vy * dt * 0.5;
      a.rot += a.spin * dt * 0.5;
      if (a.x < -50) a.x = W + 40; else if (a.x > W + 50) a.x = -40;
      if (a.y < -50) a.y = H + 40; else if (a.y > H + 50) a.y = -40;
    }
  };

  function updateParticles(dt) {
    for (let i = world.particles.length - 1; i >= 0; i--) {
      const p = world.particles[i];
      p.life -= dt;
      if (p.life <= 0) { world.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
      p.vy *= 0.98;
    }
  }

  function updatePopups(dt) {
    for (let i = world.popups.length - 1; i >= 0; i--) {
      const p = world.popups[i];
      p.life -= dt;
      p.y -= 34 * dt;
      if (p.life <= 0) world.popups.splice(i, 1);
    }
  }

  world.toTitle();
  return world;
};
