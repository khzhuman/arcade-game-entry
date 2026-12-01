// NOVA LOOP — main.js
// The game loop and the state machine: title -> playing -> paused /
// gameover, with instant restart on R from anywhere. A ?shot= query
// stages a frozen, deterministic frame for screenshots instead of play.
(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seed = parseInt(params.get('seed') || '1', 10) || 1;

  const rng = NL.makeRng(seed);
  const input = NL.createInput(canvas);
  const audio = NL.createAudio();
  const world = NL.createWorld(rng);

  // Debug/testing hooks: the play-test drives the game through these.
  window.NL.world = world;
  window.NL.input = input;
  window.NL.audio = audio;

  const shot = params.get('shot');
  if (shot) {
    NL.stageShot(shot, world);
  }

  let last = performance.now();

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.033);
    last = now;

    // Global keys, answered in the same frame they are pressed.
    if (input.consume('KeyR')) {
      audio.ensure();
      audio.start();
      world.startRun();
    }
    if (input.consume('KeyM')) {
      audio.toggleMute();
    }
    if (world.state === 'title' && input.consume('Enter')) {
      audio.ensure();
      audio.start();
      world.startRun();
    } else if (world.state === 'gameover' && input.consume('Enter')) {
      audio.ensure();
      audio.start();
      world.startRun();
    }
    if (world.state === 'playing' && input.consume('KeyP')) {
      world.state = 'paused';
    } else if (world.state === 'paused' && input.consume('KeyP')) {
      world.state = 'playing';
    }

    if (!world.frozen) {
      if (world.state === 'playing') {
        world.update(dt, input, audio);
      } else {
        world.updateAmbient(dt);
      }
    }
    // Frozen ?shot= frames render at a fixed clock so they are identical
    // every time; live play renders at the real clock.
    NL.render(ctx, world, world.frozen ? world.time : now / 1000);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
