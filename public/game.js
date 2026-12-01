(() => {
  const appShell = document.querySelector(".app-shell");
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("overlay");
  const phaseCountdown = document.getElementById("phase-countdown");
  const overlayCard = overlay.querySelector(".overlay-card");
  const gameLayout = document.querySelector(".game-layout");
  const submitPanel = document.getElementById("submit-panel");
  const overlayTitle = document.getElementById("overlay-title");
  const overlayText = document.getElementById("overlay-text");
  const startButton = document.getElementById("start-button");
  const gameoverExitButton = document.getElementById("gameover-exit");
  const pauseGameButton = document.getElementById("pause-game");
  const scoreEl = document.getElementById("score");
  const rankingBestEl = document.getElementById("ranking-best");
  const stateEl = document.getElementById("game-state");
  const modeLabel = document.getElementById("mode-label");
  const soundButton = document.getElementById("sound-toggle");
  const submitButton = document.getElementById("submit-score");
  const submitStatus = document.getElementById("submit-status");
  const nameInput = document.getElementById("player-name");
  const leaderboardEl = document.getElementById("leaderboard");
  const rankingNote = document.getElementById("ranking-note");
  const monetization = document.getElementById("monetization");
  const showWorldRankingButton = document.getElementById("show-world-ranking");
  const gameoverRanking = document.getElementById("gameover-ranking");
  const gameoverLeaderboard = document.getElementById("gameover-leaderboard");
  const gameoverRankingNote = document.getElementById("gameover-ranking-note");
  const pixKeyEl = document.getElementById("pix-key");
  const copyPixButton = document.getElementById("copy-pix");
  const pixStatus = document.getElementById("pix-status");

  // Cadastre a chave PIX aqui antes de publicar a monetização.
  const PIX_KEY = "53c3f6ec-93e4-4287-983f-ea927c897f61";

  const MINI_COLS = 24;
  const MINI_ROWS = 14;
  let CELLS_X = MINI_COLS;
  let CELLS_Y = MINI_ROWS;
  let CELL = canvas.width / MINI_COLS;
  const screenBezel = document.querySelector(".screen-bezel");
  let boardOffset = 0;
  const STORAGE_KEY = "snake-hybrid-best-v1";
  let snake, food, direction, nextDirection, score, best = Number(localStorage.getItem(STORAGE_KEY) || 0);
  let running = false, paused = false, gameOver = false, phaseTransition = false, countdownActive = false, phase = 1, timer = null, countdownTimer = null, soundOn = true;
  let audioContext = null, lastScore = 0, touchStart = null;

  rankingBestEl.textContent = "---";
  draw();

  function formatScore(value) { return String(value).padStart(3, "0"); }
  function configureBoard() {
    CELLS_X = MINI_COLS;
    CELLS_Y = MINI_ROWS;
    CELL = canvas.width / CELLS_X;
    canvas.height = CELLS_Y * CELL;
    boardOffset = 0;
    screenBezel.classList.add("is-mini");
    modeLabel.textContent = "SNAKE 3310";
  }
  function randomFood() {
    let point;
    do { point = { x: Math.floor(Math.random() * CELLS_X), y: Math.floor(Math.random() * CELLS_Y) }; }
    while (snake.some(part => part.x === point.x && part.y === point.y));
    return point;
  }
  function reset() {
    configureBoard();
    const centerX = Math.floor(CELLS_X / 2);
    const centerY = Math.floor(CELLS_Y / 2);
    snake = [{x:centerX,y:centerY},{x:centerX-1,y:centerY},{x:centerX-2,y:centerY},{x:centerX-3,y:centerY}];
    direction = {x:1,y:0}; nextDirection = {x:1,y:0};
    score = 0; phase = 1; phaseTransition = false; scoreEl.textContent = formatScore(score);
    food = randomFood(); gameOver = false; paused = false;
    lastScore = 0; submitButton.disabled = true;
    submitStatus.textContent = "Faça uma partida para enviar sua pontuação.";
    draw();
  }
  function start() {
    if (submitPanel.parentElement === overlayCard) appShell.insertBefore(submitPanel, gameLayout);
    appShell.classList.add("is-playing");
    gameoverExitButton.hidden = true;
    if (phaseTransition) {
      phaseTransition = false;
      overlay.classList.add("hidden");
      monetization.classList.add("hidden");
      startPhaseCountdown();
      return;
    }
    if (gameOver || !snake) reset();
    monetization.classList.add("hidden");
    overlay.classList.add("hidden");
    running = true; paused = false; stateEl.textContent = "EM JOGO";
    schedule();
  }
  function startPhaseCountdown() {
    clearInterval(countdownTimer);
    countdownActive = true;
    running = false;
    paused = false;
    let remaining = 3;
    phaseCountdown.textContent = String(remaining);
    phaseCountdown.classList.remove("hidden");
    stateEl.textContent = "PREPARE-SE";
    countdownTimer = setInterval(() => {
      remaining -= 1;
      if (remaining > 0) {
        phaseCountdown.textContent = String(remaining);
        return;
      }
      clearInterval(countdownTimer);
      countdownTimer = null;
      countdownActive = false;
      phaseCountdown.classList.add("hidden");
      running = true;
      stateEl.textContent = "EM JOGO";
      schedule();
    }, 1000);
  }
  function schedule() {
    clearTimeout(timer);
    if (!running || paused) return;
    timer = setTimeout(tick, Math.max(65, 145 - Math.floor(score / 5) * 7));
  }
  function tick() {
    if (!running || paused) return;
    direction = nextDirection;
    const head = {x:snake[0].x + direction.x, y:snake[0].y + direction.y};
    const eating = head.x === food.x && head.y === food.y;
    const body = eating ? snake : snake.slice(0, -1);
    if (head.x < 0 || head.x >= CELLS_X || head.y < 0 || head.y >= CELLS_Y ||
        body.some(part => part.x === head.x && part.y === head.y)) {
      endGame(); return;
    }
    snake.unshift(head);
    if (eating) {
      score += 1; scoreEl.textContent = formatScore(score); sound("eat");
      food = randomFood();
      if (score > best) {
        best = score; localStorage.setItem(STORAGE_KEY, String(best));

      }
      if (score % 10 === 0) {
        phase = Math.floor(score / 10) + 1;
        showPhaseTransition();
        draw();
        return;
      }
    } else snake.pop();
    draw(); schedule();
  }
  function endGame() {
    appShell.classList.remove("is-playing");
    running = false; gameOver = true; clearTimeout(timer); clearInterval(countdownTimer); countdownTimer = null; countdownActive = false; phaseCountdown.classList.add("hidden"); stateEl.textContent = "FIM DE JOGO";
    sound("over");
    overlayTitle.textContent = "Fim de jogo!";
    overlayText.textContent = `Você fez ${score} ponto${score === 1 ? "" : "s"}. Tente bater seu recorde!`;
    startButton.textContent = "JOGAR NOVAMENTE →";
    overlayCard.insertBefore(submitPanel, monetization);
    showWorldRankingButton.hidden = false;
    gameoverRanking.classList.add("hidden");
    overlay.classList.remove("hidden");
    monetization.classList.remove("hidden");
    gameoverExitButton.hidden = false;
    lastScore = score;
    if (score > 0) {
      submitButton.disabled = false;
      submitStatus.textContent = "Boa! Informe seu nome e envie sua pontuação.";
    }
  }

  function showPhaseTransition() {
    appShell.classList.remove("is-playing");
    running = false; phaseTransition = true; clearTimeout(timer);
    stateEl.textContent = "FASE CONCLUÍDA";
    sound("eat");
    overlayTitle.textContent = "Fase concluída!";
    overlayText.textContent = `Você chegou à fase ${phase}. Prepare-se para o próximo desafio!`;
    startButton.textContent = "CONTINUAR →";
    gameoverExitButton.hidden = true;
    if (submitPanel.parentElement === overlayCard) appShell.insertBefore(submitPanel, gameLayout);
    monetization.classList.add("hidden");
    showWorldRankingButton.hidden = true;
    gameoverRanking.classList.add("hidden");
    overlay.classList.remove("hidden");
  }
  function pause() {
    if (!running || gameOver) return;
    paused = !paused;
    if (paused) {
      clearTimeout(timer); stateEl.textContent = "PAUSADO";
      overlayTitle.textContent = "Pausa";
      overlayText.textContent = "Respire. Sua partida está esperando.";
      startButton.textContent = "CONTINUAR →";
      gameoverExitButton.hidden = true;
      overlay.classList.remove("hidden");
    } else {
      overlay.classList.add("hidden"); stateEl.textContent = "EM JOGO"; schedule();
    }
  }
  function setDirection(dir) {
    const map = {up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
    const candidate = map[dir]; if (!candidate) return;
    if (candidate.x === -direction.x && candidate.y === -direction.y) return;
    nextDirection = candidate;
    if (!running && !gameOver && !countdownActive) start();
  }
  function draw() {
    ctx.fillStyle = "#b5c99a";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    const boardWidth = CELLS_X * CELL;
    const boardHeight = CELLS_Y * CELL;
    ctx.fillStyle = "#a9c08d";
    ctx.fillRect(0,0,boardWidth,boardHeight);
    ctx.strokeStyle = "rgba(39,60,39,.12)"; ctx.lineWidth = 1;
    for (let x=0;x<=CELLS_X;x++) {
      const pos = x*CELL;
      ctx.beginPath(); ctx.moveTo(pos,0); ctx.lineTo(pos,boardHeight); ctx.stroke();
    }
    for (let y=0;y<=CELLS_Y;y++) {
      const pos = y*CELL;
      ctx.beginPath(); ctx.moveTo(0,pos); ctx.lineTo(boardWidth,pos); ctx.stroke();
    }
    ctx.strokeStyle = "#273c27";
    ctx.lineWidth = 2;
    ctx.strokeRect(1,1,boardWidth-2,boardHeight-2);
    if (food) {
      const fx = food.x*CELL, fy = food.y*CELL;
      ctx.fillStyle = "#263d28"; ctx.fillRect(fx+4,fy+4,CELL-8,CELL-8);
      ctx.fillStyle = "#5b7b48"; ctx.fillRect(fx+7,fy+7,5,5);
    }
    if (snake) snake.forEach((part,index) => {
      const x = part.x*CELL, y = part.y*CELL;
      const pad = index === 0 ? 2 : 3;
      ctx.fillStyle = index === 0 ? "#1e3521" : "#304d30";
      ctx.fillRect(x+pad,y+pad,CELL-pad*2,CELL-pad*2);
      if (index === 0) {
        ctx.fillStyle = "#b5c99a";
        if (direction.x !== 0) {
          ctx.fillRect(x+(direction.x>0?CELL-7:4),y+6,2,2);
          ctx.fillRect(x+(direction.x>0?CELL-7:4),y+14,2,2);
        } else {
          ctx.fillRect(x+6,y+(direction.y>0?CELL-7:4),2,2);
          ctx.fillRect(x+14,y+(direction.y>0?CELL-7:4),2,2);
        }
      }
    });
  }
  function sound(type) {
    if (!soundOn) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === "suspended") audioContext.resume();
      const now = audioContext.currentTime;
      const notes = type === "eat" ? [620,880] : type === "over" ? [330,220,150] : [440];
      notes.forEach((freq,i) => {
        const osc = audioContext.createOscillator(), gain = audioContext.createGain();
        osc.type = "square"; osc.frequency.value = freq;
        gain.gain.setValueAtTime(.045,now+i*.09);
        gain.gain.exponentialRampToValueAtTime(.001,now+i*.09+.075);
        osc.connect(gain); gain.connect(audioContext.destination);
        osc.start(now+i*.09); osc.stop(now+i*.09+.08);
      });
    } catch (_) { /* áudio opcional */ }
  }
  async function loadLeaderboard() {
    rankingNote.textContent = "Buscando pontuações...";
    gameoverRankingNote.textContent = "Buscando pontuações...";
    try {
      const response = await fetch("/api/leaderboard");
      if (!response.ok) throw new Error("API indisponível");
      const data = await response.json();
      rankingBestEl.textContent = data.scores?.length ? formatScore(Number(data.scores[0].score) || 0) : "---";
      const lists = [leaderboardEl, gameoverLeaderboard];
      lists.forEach(list => {
        list.replaceChildren();
        if (!data.scores?.length) {
          const li = document.createElement("li");
          li.className = "ranking-empty";
          li.textContent = "Ainda não há pontuações. Seja o primeiro!";
          list.append(li);
        } else {
          data.scores.forEach((entry,index) => {
            const li = document.createElement("li");
            const rank = document.createElement("span"); rank.className="rank-number"; rank.textContent=String(index+1).padStart(2,"0");
            const name = document.createElement("span"); name.className="rank-name"; name.textContent=entry.name;
            const points = document.createElement("strong"); points.className="rank-score"; points.textContent=entry.score;
            li.append(rank,name,points); list.append(li);
          });
        }
      });
      rankingNote.textContent = "Ranking global atualizado.";
      gameoverRankingNote.textContent = "Ranking mundial atualizado.";
    } catch (_) {
      rankingBestEl.textContent = "---";
      [leaderboardEl, gameoverLeaderboard].forEach(list => {
        list.replaceChildren();
        const li = document.createElement("li");
        li.className = "ranking-empty";
        li.textContent = "Não foi possível carregar o ranking online.";
        list.append(li);
      });
      rankingNote.textContent = "Verifique a conexão e tente novamente.";
      gameoverRankingNote.textContent = "Verifique a conexão e tente novamente.";
    }
  }
  async function submitScore() {
    const name = nameInput.value.trim().replace(/\s+/g," ").slice(0,16);
    if (!name || !lastScore) { submitStatus.textContent = "Digite um nome válido."; return; }
    submitButton.disabled = true; submitStatus.textContent = "Enviando pontuação...";
    try {
      const response = await fetch("/api/scores", {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({name,score:lastScore})
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Não foi possível enviar.");
      submitStatus.textContent = "Pontuação enviada ao ranking! ✦";
      loadLeaderboard();
    } catch (error) {
      submitStatus.textContent = "Não foi possível enviar. Verifique se o ranking está configurado.";
      submitButton.disabled = false;
    }
  }

  document.addEventListener("keydown", event => {
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
    const keys = {ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",w:"up",s:"down",a:"left",d:"right"};
    if (keys[event.key]) { event.preventDefault(); setDirection(keys[event.key]); }
    if (event.code === "Space") { event.preventDefault(); if (running) pause(); }
    if (event.key === "Enter" && !running) start();
  });
  document.querySelectorAll(".dir").forEach(button => {
    button.addEventListener("pointerdown", event => { event.preventDefault(); setDirection(button.dataset.dir); });
  });
  canvas.addEventListener("pointerdown", event => { touchStart = {x:event.clientX,y:event.clientY}; });
  canvas.addEventListener("pointerup", event => {
    if (!touchStart) return;
    const dx=event.clientX-touchStart.x, dy=event.clientY-touchStart.y;
    if (Math.max(Math.abs(dx),Math.abs(dy))>18) setDirection(Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up"));
    touchStart=null;
  });
  startButton.addEventListener("click", () => { if (paused) pause(); else if (!countdownActive) start(); });
  gameoverExitButton.addEventListener("click", () => {
    overlay.classList.remove("hidden");
    monetization.classList.add("hidden");
    gameoverRanking.classList.add("hidden");
    showWorldRankingButton.hidden = true;
    gameoverExitButton.hidden = true;
    if (submitPanel.parentElement === overlayCard) appShell.insertBefore(submitPanel, gameLayout);
    overlayTitle.textContent = "Snake 3310";
    overlayText.textContent = "A versão retrô inspirada no Nokia 3310. Pegue a comida, cresça e evite as paredes e seu próprio corpo.";
    startButton.textContent = "JOGAR AGORA →";
    stateEl.textContent = "PRONTO";
    appShell.classList.remove("is-playing");
    clearInterval(countdownTimer); countdownTimer = null; countdownActive = false; phaseCountdown.classList.add("hidden");
  });
  pauseGameButton.addEventListener("click", () => {
    if (running && !paused) pause();
  });
  soundButton.addEventListener("click", () => {
    soundOn=!soundOn; soundButton.setAttribute("aria-pressed",String(soundOn));
    soundButton.innerHTML = soundOn ? '♫ <span>SOM ON</span>' : '♫ <span>SOM OFF</span>';
    if (soundOn) sound("tap");
  });
  submitButton.addEventListener("click", submitScore);
  showWorldRankingButton.addEventListener("click", () => {
    gameoverRanking.classList.remove("hidden");
    loadLeaderboard();
  });
  document.getElementById("close-world-ranking").addEventListener("click", () => {
    gameoverRanking.classList.add("hidden");
  });
  if (PIX_KEY.trim()) {
    pixKeyEl.textContent = PIX_KEY.trim();
    copyPixButton.disabled = false;
    pixStatus.textContent = "Copie a chave e faça o pagamento pelo aplicativo do seu banco.";
  }
  copyPixButton.addEventListener("click", async () => {
    if (!PIX_KEY.trim()) return;
    try {
      await navigator.clipboard.writeText(PIX_KEY.trim());
      pixStatus.textContent = "Chave PIX copiada! Obrigado por apoiar o projeto. ❤️";
    } catch (_) {
      pixStatus.textContent = "Não foi possível copiar automaticamente. Selecione e copie a chave acima.";
    }
  });
  document.getElementById("refresh-ranking").addEventListener("click",loadLeaderboard);
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/service-worker.js").catch(() => {
        console.warn("Não foi possível ativar o modo offline neste navegador.");
      });
    });
  }
  loadLeaderboard();
  reset();
})();
