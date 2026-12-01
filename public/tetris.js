(() => {
  const canvas = document.getElementById("tetris-board");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("tetris-overlay");
  const title = document.getElementById("tetris-overlay-title");
  const message = document.getElementById("tetris-overlay-text");
  const startButton = document.getElementById("tetris-start");
  const stateEl = document.getElementById("tetris-state");
  const scoreEl = document.getElementById("tetris-score");
  const linesEl = document.getElementById("tetris-lines");
  const levelEl = document.getElementById("tetris-level");
  const bestEl = document.getElementById("tetris-best");
  const rankName = document.getElementById("tetris-player-name");
  const submitRank = document.getElementById("tetris-submit-score");
  const submitStatus = document.getElementById("tetris-submit-status");
  const leaderboard = document.getElementById("tetris-leaderboard");
  const rankingNote = document.getElementById("tetris-ranking-note");
  const rankingPanel = document.querySelector(".tetris-ranking-panel");
  const rankingHome = rankingPanel.parentElement;
  const gameoverRanking = document.getElementById("tetris-gameover-ranking");
  const showRankingButton = document.getElementById("tetris-show-ranking");
  const exitButton = document.getElementById("tetris-exit");
  const monetization = document.getElementById("tetris-monetization");
  let lastScore = 0;
  // Efeitos sonoros retrô gerados no navegador (sem arquivos externos).
  let soundOn = localStorage.getItem("retro-tetris-sound") !== "off";
  let audioContext = null;
  const soundButton = document.getElementById("tetris-sound-toggle");
  function updateSoundButton() {
    soundButton.textContent = soundOn ? "♫ SOM ON" : "♫ SOM OFF";
    soundButton.setAttribute("aria-pressed", String(soundOn));
  }
  function playSound(kind) {
    if (!soundOn) return;
    try {
      audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === "suspended") audioContext.resume();
      const now = audioContext.currentTime;
      const patterns = {
        move: [[220, .045, .035]], rotate: [[440, .065, .055]],
        drop: [[180, .09, .07]], lock: [[260, .055, .045]],
        line: [[523, .07, .06], [659, .07, .075], [784, .12, .09]],
        start: [[392, .07, .055], [587, .1, .075]],
        over: [[392, .1, .07], [294, .13, .08], [196, .22, .09]]
      };
      (patterns[kind] || []).forEach(([frequency, duration, volume], index) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        const at = now + index * .085;
        oscillator.type = "square";
        oscillator.frequency.setValueAtTime(frequency, at);
        gain.gain.setValueAtTime(volume, at);
        gain.gain.exponentialRampToValueAtTime(.001, at + duration);
        oscillator.connect(gain); gain.connect(audioContext.destination);
        oscillator.start(at); oscillator.stop(at + duration + .01);
      });
    } catch (_) { /* áudio opcional quando o navegador não oferece Web Audio */ }
  }
  soundButton.addEventListener("click", () => {
    soundOn = !soundOn;
    localStorage.setItem("retro-tetris-sound", soundOn ? "on" : "off");
    updateSoundButton();
    if (soundOn) playSound("start");
  });
  updateSoundButton();

  const COLS = 10, ROWS = 20, SIZE = 30;
  const COLORS = { I:"#8fae70", O:"#617d48", T:"#3e6038", S:"#78935a", Z:"#526d42", J:"#9bb47c", L:"#304d30" };
  const SHAPES = {
    I:[[1,1,1,1]], O:[[1,1],[1,1]], T:[[0,1,0],[1,1,1]],
    S:[[0,1,1],[1,1,0]], Z:[[1,1,0],[0,1,1]],
    J:[[1,0,0],[1,1,1]], L:[[0,0,1],[1,1,1]]
  };
  let board, piece, score=0, lines=0, level=1, best=Number(localStorage.getItem("retro-tetris-best-v1")||0);
  let running=false, paused=false, gameOver=false, loop=0, last=0, dropCounter=0;
  bestEl.textContent = String(best).padStart(6,"0");
  function emptyBoard(){ return Array.from({length:ROWS},()=>Array(COLS).fill(null)); }
  function newPiece(){
    const keys=Object.keys(SHAPES), type=keys[Math.floor(Math.random()*keys.length)];
    const shape=SHAPES[type].map(row=>row.slice());
    return {type,shape,x:Math.floor((COLS-shape[0].length)/2),y:0};
  }
  function collide(p,dx=0,dy=0,shape=p.shape){
    for(let y=0;y<shape.length;y++) for(let x=0;x<shape[y].length;x++) if(shape[y][x]){
      const nx=p.x+x+dx, ny=p.y+y+dy;
      if(nx<0||nx>=COLS||ny>=ROWS||(ny>=0&&board[ny][nx])) return true;
    }
    return false;
  }
  function reset(){
    board=emptyBoard(); score=0; lines=0; level=1; gameOver=false; paused=false;
    lastScore=0; submitRank.disabled=true; submitStatus.textContent="Finalize uma partida para enviar seus pontos.";
    scoreEl.textContent="000000"; linesEl.textContent="00"; levelEl.textContent="01";
    piece=newPiece(); draw();
  }
  function start(){
    if(gameOver) reset();
    if(rankingPanel.parentElement!==rankingHome) rankingHome.append(rankingPanel);
    leaderboard.hidden=false;
    showRankingButton.hidden=true; exitButton.hidden=true;
    gameoverRanking.hidden=true; monetization.hidden=true;
    overlay.classList.remove("gameover-window");
    overlay.classList.add("hidden"); running=true; paused=false; stateEl.textContent="EM JOGO";
    playSound("start");
    last=performance.now(); cancelAnimationFrame(loop); loop=requestAnimationFrame(update);
  }
  function finish(){
    running=false; gameOver=true; cancelAnimationFrame(loop); stateEl.textContent="FIM DE JOGO";
    if(score>best){best=score;localStorage.setItem("retro-tetris-best-v1",String(best));bestEl.textContent=String(best).padStart(6,"0");}
    lastScore=score; submitRank.disabled=score<1;
    playSound("over");
    submitStatus.textContent=score>0?"Digite seu nome e envie sua pontuação para o ranking mundial.":"Faça uma partida com pontos para participar do ranking.";
    title.textContent="Fim de jogo!";
    message.textContent="Você fez "+score+" pontos e completou "+lines+" linhas.";
    startButton.textContent="JOGAR NOVAMENTE →";
    exitButton.hidden=false; showRankingButton.hidden=false;
    leaderboard.hidden=true;
    gameoverRanking.hidden=false;
    gameoverRanking.append(rankingPanel);
    monetization.hidden=false;
    overlay.classList.add("gameover-window");
    overlay.classList.remove("hidden");
  }
  function rotate(){
    const rotated=piece.shape[0].map((_,i)=>piece.shape.map(row=>row[i]).reverse());
    if(!collide(piece,0,0,rotated)) piece.shape=rotated;
    else if(!collide(piece,-1,0,rotated)){piece.x--;piece.shape=rotated;}
    else if(!collide(piece,1,0,rotated)){piece.x++;piece.shape=rotated;}
    draw();
  }
  function lock(){
    piece.shape.forEach((row,y)=>row.forEach((value,x)=>{if(value&&piece.y+y>=0)board[piece.y+y][piece.x+x]=COLORS[piece.type];}));
    let cleared=0;
    for(let y=ROWS-1;y>=0;y--) if(board[y].every(Boolean)){board.splice(y,1);board.unshift(Array(COLS).fill(null));cleared++;y++;}
    if(cleared){playSound("line");const points=[0,100,300,500,800][cleared]||cleared*200;score+=points*level;lines+=cleared;level=Math.floor(lines/10)+1;scoreEl.textContent=String(score).padStart(6,"0");linesEl.textContent=String(lines).padStart(2,"0");levelEl.textContent=String(level).padStart(2,"0");}
    piece=newPiece();
    if(collide(piece)) finish();
  }
  function move(dx,dy=0){if(!running||paused)return;if(!collide(piece,dx,dy)){piece.x+=dx;piece.y+=dy;if(dy===0)playSound("move");draw();return true;}if(dy===1)lock();return false;}
  function softDrop(){if(!running||paused)return;if(move(0,1)){score++;scoreEl.textContent=String(score).padStart(6,"0");}}
  function hardDrop(){if(!running||paused)return;playSound("drop");let distance=0;while(!collide(piece,0,1)){piece.y++;distance++;}score+=distance*2;scoreEl.textContent=String(score).padStart(6,"0");lock();draw();}
  let holdTimer=null;
  function stopHold(){if(holdTimer!==null){clearInterval(holdTimer);holdTimer=null;}}
  function startHoldDown(event){
    if(event.button!==undefined&&event.button!==0)return;
    event.preventDefault();
    if(!running||paused)return;
    stopHold();
    softDrop();
    holdTimer=setInterval(softDrop,75);
  }
  const downButton=document.querySelector('[data-tetris="down"]');
  downButton.addEventListener("pointerdown",startHoldDown);
  // Escuta a soltura globalmente: o ponteiro pode terminar fora do botão.
  window.addEventListener("pointerup",stopHold,true);
  window.addEventListener("pointercancel",stopHold,true);
  window.addEventListener("mouseup",stopHold,true);
  window.addEventListener("touchend",stopHold,true);
  window.addEventListener("blur",stopHold);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stopHold();});
  function update(now){
    if(!running||paused)return;
    const delta=now-last;last=now;dropCounter+=delta;
    if(dropCounter>Math.max(90,850-(level-1)*65)){move(0,1);dropCounter=0;}
    draw();loop=requestAnimationFrame(update);
  }
  function drawCell(x,y,color){
    const px=x*SIZE,py=y*SIZE;
    ctx.fillStyle=color;ctx.fillRect(px+1,py+1,SIZE-2,SIZE-2);
    ctx.fillStyle="rgba(230,244,210,.28)";ctx.fillRect(px+3,py+3,SIZE-6,3);
    ctx.strokeStyle="rgba(25,48,25,.55)";ctx.strokeRect(px+1.5,py+1.5,SIZE-3,SIZE-3);
  }
  function draw(){
    ctx.fillStyle="#b5c99a";ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle="#a9c08d";ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.strokeStyle="rgba(39,60,39,.14)";ctx.lineWidth=1;
    for(let x=0;x<=COLS;x++){ctx.beginPath();ctx.moveTo(x*SIZE,0);ctx.lineTo(x*SIZE,canvas.height);ctx.stroke();}
    for(let y=0;y<=ROWS;y++){ctx.beginPath();ctx.moveTo(0,y*SIZE);ctx.lineTo(canvas.width,y*SIZE);ctx.stroke();}
    board?.forEach((row,y)=>row.forEach((color,x)=>{if(color)drawCell(x,y,color);}));
    if(piece)piece.shape.forEach((row,y)=>row.forEach((value,x)=>{if(value&&piece.y+y>=0)drawCell(piece.x+x,piece.y+y,COLORS[piece.type]);}));
    ctx.strokeStyle="#273c27";ctx.lineWidth=3;ctx.strokeRect(1.5,1.5,canvas.width-3,canvas.height-3);
  }
  function pause(){
    if(!running&&!paused)return;
    paused=!paused;
    if(paused){running=false;cancelAnimationFrame(loop);stateEl.textContent="PAUSADO";title.textContent="Pausa";message.textContent="Sua partida está esperando.";startButton.textContent="CONTINUAR →";overlay.classList.remove("hidden");}
    else start();
  }
  function action(name){
    if(!running||paused)return;
    if(name==="left")move(-1,0);
    if(name==="right")move(1,0);
    if(name==="down")softDrop();
    if(name==="rotate")rotate();
  }
  startButton.addEventListener("click",start);
  exitButton.addEventListener("click",()=>{ window.location.href="/"; });
  showRankingButton.addEventListener("click",()=>{
    const opening=leaderboard.hidden;
    leaderboard.hidden=!opening;
    showRankingButton.textContent=opening?"OCULTAR RANKING":"VER RANKING MUNDIAL";
    if(opening) loadTetrisLeaderboard();
    gameoverRanking.scrollIntoView({block:"nearest",behavior:"smooth"});
  });
  document.getElementById("tetris-copy-pix").addEventListener("click",async()=>{
    const key=document.getElementById("tetris-pix-key").textContent.trim();
    const status=document.getElementById("tetris-pix-status");
    try{await navigator.clipboard.writeText(key);status.textContent="Chave PIX copiada! Obrigado por apoiar o projeto. ❤️";}
    catch(_){status.textContent="Não foi possível copiar automaticamente. Selecione e copie a chave acima.";}
  });
  document.querySelectorAll("[data-tetris]").forEach(button=>{if(button!==downButton)button.addEventListener("click",()=>action(button.dataset.tetris));});
  document.getElementById("tetris-pause").addEventListener("click",pause);
  document.addEventListener("keydown",event=>{
    if(event.target instanceof HTMLElement&&/^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName))return;
    const keys={ArrowLeft:"left",ArrowRight:"right",ArrowUp:"rotate"};
    if(keys[event.key]){event.preventDefault();action(keys[event.key]);}
    if(event.key==="ArrowDown"){event.preventDefault();action("down");}
    if(event.code==="Space"){event.preventDefault();hardDrop();}
    if(event.key.toLowerCase()==="p")pause();
    if(event.key==="Enter"&&!running)start();
  });
  async function loadTetrisLeaderboard(){
    rankingNote.textContent="Carregando ranking...";
    try{
      const response=await fetch("/api/leaderboard?game=tetris",{cache:"no-store"});
      if(!response.ok)throw new Error("Falha ao consultar ranking");
      const data=await response.json(); leaderboard.replaceChildren();
      if(!data.scores?.length){
        const li=document.createElement("li");li.className="ranking-empty";li.textContent="Ainda não há pontuações. Seja o primeiro!";leaderboard.append(li);
      }else data.scores.slice(0,10).forEach((entry,index)=>{
        const li=document.createElement("li");
        const rank=document.createElement("span");rank.className="rank-number";rank.textContent=String(index+1).padStart(2,"0");
        const name=document.createElement("span");name.className="rank-name";name.textContent=entry.name;
        const points=document.createElement("strong");points.className="rank-score";points.textContent=entry.score;
        li.append(rank,name,points);leaderboard.append(li);
      });
      rankingNote.textContent="Ranking mundial do Tetris atualizado.";
    }catch(_){rankingNote.textContent="Não foi possível carregar. Verifique a conexão.";}
  }
  async function submitTetrisScore(){
    const name=rankName.value.trim().replace(/\s+/g," ").slice(0,16);
    if(!name||!lastScore){submitStatus.textContent="Informe um nome válido após uma partida.";return;}
    submitRank.disabled=true;submitStatus.textContent="Enviando pontuação...";
    try{
      const response=await fetch("/api/scores",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,score:lastScore,game:"tetris"})});
      const data=await response.json();if(!response.ok)throw new Error(data.error||"Falha no envio");
      submitStatus.textContent="Pontuação enviada ao ranking mundial!";await loadTetrisLeaderboard();
    }catch(_){submitStatus.textContent="Não foi possível enviar. Tente novamente.";submitRank.disabled=false;}
  }
  submitRank.addEventListener("click",submitTetrisScore);
  document.getElementById("tetris-refresh-ranking").addEventListener("click",loadTetrisLeaderboard);
  reset();
  loadTetrisLeaderboard();
})();