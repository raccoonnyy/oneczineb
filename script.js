(function(){
  // --- SOUND EFFECTS SYNTHESIZER ---
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let audioCtx;

  function initAudio() {
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  }

  // Piano Sound
  function playPianoSound(freq) {
    initAudio();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

    gain.gain.setValueAtTime(0.8, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1.2);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + 1.2);
  }

  // Tennis Sound
  function playTennisSound(type) {
    initAudio();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    if (type === 'paddle') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(110, audioCtx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.9, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.08);
    } else {
      osc.type = 'square';
      osc.frequency.setValueAtTime(150, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);
    }

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + 0.08);
  }

  // SCREENS LOGIC
  const screens = {
    intro: document.getElementById('introScreen'),
    game: document.getElementById('gameScreen'),
    trap: document.getElementById('trapScreen'),
    final: document.getElementById('finalScreen'),
  };

  function show(name){
    Object.values(screens).forEach(s => s.classList.remove('active'));
    screens[name].classList.add('active');
  }

  // INTRO & MODALS LOGIC
  const modalOverlay = document.getElementById('modalOverlay');
  const taskRulesOverlay = document.getElementById('taskRulesOverlay');

  document.getElementById('introNo').addEventListener('click', () => { modalOverlay.classList.add('active'); });
  document.getElementById('modalOk').addEventListener('click', () => { modalOverlay.classList.remove('active'); });

  // When clicking "OUI, RÉVISER", open the instruction popup first
  document.getElementById('introYes').addEventListener('click', () => {
    initAudio();
    taskRulesOverlay.classList.add('active');
  });

  // When clicking "OK" in instructions, hide modal and start tasks
  document.getElementById('startTasksBtn').addEventListener('click', () => {
    taskRulesOverlay.classList.remove('active');
    show('game');
    startTasks();
  });

  // GAME MANAGER
  const taskTitle = document.getElementById('taskTitle');
  const gameTimer = document.getElementById('gameTimer');
  const gameProgress = document.getElementById('gameProgress');
  const pianoTask = document.getElementById('pianoTask');
  const tennisTask = document.getElementById('tennisTask');
  const gameHint = document.getElementById('gameHint');

  let currentTask = 1;

  function startTasks() {
    currentTask = 1;
    startPianoTask();
  }

  // --- TASK 1: PIANO (GOAL: 15 NOTES IN 10s) ---
  let pianoProgress = 0;
  let pianoTimeLeft = 10;
  let pianoTimer = null;
  let activeKeyIndex = 0;
  const pianoKeys = document.querySelectorAll('.piano-key');

  function startPianoTask() {
    taskTitle.textContent = "Task 1: Piano (10s)";
    pianoTask.classList.add('active');
    tennisTask.classList.remove('active');
    gameHint.textContent = "👉 Clique vite sur les touches dorées !";
    
    pianoProgress = 0;
    pianoTimeLeft = 10;
    gameProgress.textContent = `PROGRESS: ${pianoProgress}/15`;
    gameTimer.textContent = `⏳ TIME: ${pianoTimeLeft}s`;

    highlightRandomKey();

    if (pianoTimer) clearInterval(pianoTimer);
    pianoTimer = setInterval(() => {
      pianoTimeLeft--;
      gameTimer.textContent = `⏳ TIME: ${pianoTimeLeft}s`;
      if (pianoTimeLeft <= 0) {
        clearInterval(pianoTimer);
        if (pianoProgress >= 15) {
          startTennisTask();
        } else {
          startPianoTask(); // Restart if failed
        }
      }
    }, 1000);
  }

  function highlightRandomKey() {
    pianoKeys.forEach(k => k.classList.remove('active-key'));
    activeKeyIndex = Math.floor(Math.random() * pianoKeys.length);
    pianoKeys[activeKeyIndex].classList.add('active-key');
  }

  pianoKeys.forEach((key, index) => {
    key.addEventListener('click', () => {
      if (currentTask !== 1) return;
      
      const freq = parseFloat(key.getAttribute('data-note'));
      playPianoSound(freq);

      if (index === activeKeyIndex) {
        pianoProgress++;
        gameProgress.textContent = `PROGRESS: ${pianoProgress}/15`;
        if (pianoProgress >= 15) {
          clearInterval(pianoTimer);
          startTennisTask();
        } else {
          highlightRandomKey();
        }
      }
    });
  });

  // --- TASK 2: TENNIS VOLLEY (GOAL: 10 VOLLEYS) ---
  const canvas = document.getElementById('tennisCanvas');
  const ctx = canvas.getContext('2d');
  let W, H;
  let paddle, ball, tennisVolleys, tennisActive;

  function resizeCanvas(){
    const rect = canvas.getBoundingClientRect();
    W = rect.width || canvas.parentElement.clientWidth;
    H = 250;
    canvas.width = W;
    canvas.height = H;
  }
  window.addEventListener('resize', resizeCanvas);

  function startTennisTask() {
    currentTask = 2;
    taskTitle.textContent = "Task 2: Tennis Volley";
    pianoTask.classList.remove('active');
    tennisTask.classList.add('active');
    gameHint.textContent = "👉 Renvoie la balle 10 fois !";

    resizeCanvas();
    tennisVolleys = 0;
    gameTimer.textContent = "🎾 COURT";
    gameProgress.textContent = `VOLLEYS: ${tennisVolleys}/10`;

    paddle = { w: 75, h: 12, x: W/2 - 37.5, y: H - 25 };
    ball = { x: W/2, y: 40, vx: 3, vy: 3.5, r: 9 };
    tennisActive = true;

    updateTennis();
  }

  function drawCourt() {
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.beginPath();
    ctx.moveTo(10, H / 2);
    ctx.lineTo(W - 10, H / 2);
    ctx.stroke();
  }

  function updateTennis() {
    if (!tennisActive || currentTask !== 2) return;

    drawCourt();

    // Ball movement
    ball.x += ball.vx;
    ball.y += ball.vy;

    // Walls
    if (ball.x - ball.r < 10 || ball.x + ball.r > W - 10) {
      ball.vx *= -1;
      playTennisSound('wall');
    }
    if (ball.y - ball.r < 10) {
      ball.vy *= -1;
      playTennisSound('wall');
    }

    // Paddle hit
    if (ball.y + ball.r >= paddle.y && ball.x >= paddle.x && ball.x <= paddle.x + paddle.w) {
      ball.vy = -Math.abs(ball.vy);
      playTennisSound('paddle');
      tennisVolleys++;
      gameProgress.textContent = `VOLLEYS: ${tennisVolleys}/10`;

      if (tennisVolleys >= 10) {
        tennisActive = false;
        setTimeout(() => { show('trap'); resetTrap(); }, 400);
        return;
      }
    }

    // Missed ball reset
    if (ball.y > H) {
      ball.x = W/2;
      ball.y = 40;
      ball.vy = 3.5;
    }

    // Paddle
    ctx.fillStyle = '#f8fafc';
    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.roundRect(paddle.x, paddle.y, paddle.w, paddle.h, 6);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Ball
    ctx.fillStyle = '#ccff00';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();

    requestAnimationFrame(updateTennis);
  }

  canvas.addEventListener('mousemove', e => {
    if (currentTask !== 2) return;
    const rect = canvas.getBoundingClientRect();
    paddle.x = (e.clientX - rect.left) * (W / rect.width) - paddle.w/2;
  });

  canvas.addEventListener('touchmove', e => {
    if (currentTask !== 2) return;
    const rect = canvas.getBoundingClientRect();
    paddle.x = (e.touches[0].clientX - rect.left) * (W / rect.width) - paddle.w/2;
  }, { passive: true });

  // TRAP LOGIC
  const trapYes = document.getElementById('trapYes');
  const trapNo = document.getElementById('trapNo');
  const trapSub = document.getElementById('trapSub');
  let trapClicks = 0;
  const yesMsgs = [
    "Confirmez votre choix ci-dessous.",
    "Hmm, êtes-vous vraiment sûre ?",
    "Le bouton NON prend de l'ampleur...",
    "Il grandit encore... 👀",
    "Dernière chance d'être raisonnable !",
    "À ce stade, cliquez juste sur NON 😭"
  ];

  function resetTrap(){
    trapClicks = 0;
    trapYes.style.fontSize = '14px';
    trapYes.style.padding = '12px 24px';
    trapNo.style.fontSize = '14px';
    trapNo.style.padding = '12px 24px';
    trapSub.textContent = yesMsgs[0];
  }

  trapYes.addEventListener('click', () => {
    trapClicks++;
    const growth = Math.min(trapClicks, 6);
    trapNo.style.fontSize = (14 + growth * 9) + 'px';
    trapNo.style.padding = (12 + growth * 6) + 'px ' + (24 + growth * 10) + 'px';
    const shrink = Math.max(14 - growth * 1.5, 8);
    trapYes.style.fontSize = shrink + 'px';
    trapYes.style.padding = Math.max(12 - growth * 1.5, 4) + 'px ' + Math.max(24 - growth * 4, 8) + 'px';
    trapSub.textContent = yesMsgs[Math.min(trapClicks, yesMsgs.length - 1)];
  });

  trapNo.addEventListener('click', () => { show('final'); });

  // RESTART LOGIC
  document.getElementById('restartBtn').addEventListener('click', () => { show('intro'); });

  // Polyfill for roundRect
  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r) {
      this.beginPath();
      this.moveTo(x + r, y);
      this.arcTo(x + w, y, x + w, y + h, r);
      this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r);
      this.arcTo(x, y, x + w, y, r);
      this.closePath();
      return this;
    };
  }
})();