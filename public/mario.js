(() => {
  const canvas=document.getElementById("mario-canvas"),ctx=canvas.getContext("2d");
  const overlay=document.getElementById("mario-overlay"),startBtn=document.getElementById("mario-start");
  const stateEl=document.getElementById("mario-state"),scoreEl=document.getElementById("mario-score"),coinsEl=document.getElementById("mario-coins"),livesEl=document.getElementById("mario-lives");
  const W=480,H=270,worldWidth=1900,ground=230,keys={left:false,right:false};
  let running=false,paused=false,raf=0,last=0,camera=0,score=0,coins=0,lives=3,won=false;
  const player={x:28,y:170,w:18,h:26,vx:0,vy:0,onGround:false,invuln:0,face:1};
  const platforms=[{x:190,y:190,w:70},{x:330,y:165,w:76},{x:520,y:190,w:90},{x:700,y:165,w:75},{x:900,y:185,w:100},{x:1110,y:160,w:85},{x:1330,y:185,w:100},{x:1540,y:165,w:90}];
  const enemies=[{x:280,y:211,alive:true,min:260,max:315,dir:1},{x:610,y:211,alive:true,min:570,max:660,dir:-1},{x:1000,y:211,alive:true,min:960,max:1060,dir:1},{x:1450,y:211,alive:true,min:1400,max:1500,dir:-1}];
  const coinSpots=[90,145,220,365,390,555,590,735,760,940,980,1145,1170,1365,1400,1580,1610,1740].map((x,i)=>({x,y:i%3===0?150: i%3===1?178:130,taken:false}));
  const pits=[{x:430,w:55},{x:820,w:65},{x:1220,w:70}];
  const flagX=1815;
  function reset(){player.x=28;player.y=170;player.vx=player.vy=0;player.invuln=0;camera=0;score=coins=0;lives=3;won=false;enemies.forEach((e,i)=>{e.alive=true;e.x=[280,610,1000,1450][i];e.dir=i%2? -1:1});coinSpots.forEach(c=>c.taken=false);updateHud()}
  function updateHud(){scoreEl.textContent=String(score).padStart(5,"0");coinsEl.textContent=String(coins).padStart(2,"0");livesEl.textContent=String(lives).padStart(2,"0")}
  function showOverlay(title,msg,button){overlay.hidden=false;document.getElementById("mario-overlay-title").textContent=title;document.getElementById("mario-overlay-text").textContent=msg;startBtn.textContent=button}
  function start(){if(won||lives<=0)reset();overlay.hidden=true;running=true;paused=false;stateEl.textContent="JOGANDO";last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}
  function finish(win){running=false;won=win;stateEl.textContent=win?"VITÓRIA":"FIM DE JOGO";showOverlay(win?"FASE CONCLUÍDA!":"FIM DE JOGO",win?"Você alcançou a bandeira! Pontuação: "+score:"Suas vidas acabaram. Pontuação: "+score,"JOGAR NOVAMENTE →")}
  function hit(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
  function move(dt){if(!running||paused)return;
    const speed=150;player.vx=(keys.right?speed:0)-(keys.left?speed:0);if(player.vx)player.face=Math.sign(player.vx);player.x=Math.max(0,Math.min(worldWidth-player.w,player.x+player.vx*dt));
    const oldBottom=player.y+player.h;player.vy+=620*dt;player.y+=player.vy*dt;player.onGround=false;
    if(player.y+player.h>=ground){player.y=ground-player.h;player.vy=0;player.onGround=true}
    platforms.forEach(p=>{if(player.vy>=0&&oldBottom<=p.y+5&&player.y+player.h>=p.y&&player.x+player.w>p.x&&player.x<p.x+p.w){player.y=p.y-player.h;player.vy=0;player.onGround=true}});
    pits.forEach(p=>{if(player.x+player.w>p.x&&player.x<p.x+p.w&&player.y+player.h>=ground-2){player.y=H+20}});
    coinSpots.forEach(c=>{if(!c.taken&&Math.abs((player.x+9)-c.x)<17&&Math.abs((player.y+12)-c.y)<20){c.taken=true;coins++;score+=100;updateHud()}});
    enemies.forEach(e=>{if(!e.alive)return;e.x+=e.dir*42*dt;if(e.x<e.min||e.x>e.max)e.dir*=-1;if(hit(player,{x:e.x,y:e.y,w:20,h:18})){if(player.vy>80&&player.y+player.h<e.y+12){e.alive=false;player.vy=-250;score+=200;updateHud()}else if(player.invuln<=0){lives--;player.invuln=1.4;player.vy=-230;player.x=Math.max(0,player.x-25);updateHud();if(lives<=0)finish(false)}}});
    if(player.y>H){if(player.invuln<=0){lives--;updateHud();player.invuln=1;player.x=Math.max(0,player.x-90);player.y=120;player.vy=0;if(lives<=0)finish(false)}}
    if(player.invuln>0)player.invuln-=dt;
    if(player.x>flagX)finish(true);
    camera=Math.max(0,Math.min(worldWidth-W,player.x-W*.36));
  }
  function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.round(x-camera),Math.round(y),w,h)}
  function draw(){ctx.clearRect(0,0,W,H);ctx.fillStyle="#79c9e8";ctx.fillRect(0,0,W,H);
    // céu e nuvens em pixel art
    for(let i=0;i<9;i++){let x=((i*245-camera*.28)%(W+100)+W+100)%(W+100)-40;ctx.fillStyle="#e8f4d6";ctx.fillRect(x,42+(i%3)*18,34,9);ctx.fillRect(x+8,34+(i%3)*18,19,9)}
    // colinas
    for(let i=0;i<9;i++){let x=i*260-camera*.55;ctx.fillStyle="#62b66b";ctx.fillRect(x,190,110,40);ctx.fillRect(x+18,178,74,12);ctx.fillStyle="#3c9958";ctx.fillRect(x+35,190,12,12);ctx.fillRect(x+68,202,12,12)}
    // solo e plataformas
    ctx.fillStyle="#9b633b";let startGround=0;[...pits].sort((a,b)=>a.x-b.x).forEach(p=>{if(p.x>startGround){ctx.fillRect(startGround-camera,ground,p.x-startGround,H-ground);ctx.fillStyle="#5ab64d";ctx.fillRect(startGround-camera,ground,p.x-startGround,8)}startGround=p.x+p.w});if(startGround<worldWidth){ctx.fillStyle="#9b633b";ctx.fillRect(startGround-camera,ground,worldWidth-startGround,H-ground);ctx.fillStyle="#5ab64d";ctx.fillRect(startGround-camera,ground,worldWidth-startGround,8)}
    for(let x=0;x<worldWidth;x+=32){if(pits.some(p=>x+32>p.x&&x<p.x+p.w))continue;rect(x,ground+12,30,18,"#b87943");rect(x+4,ground+15,5,5,"#7b482e");rect(x+20,ground+22,6,5,"#7b482e")}
    platforms.forEach(p=>{rect(p.x,p.y,p.w,9,"#d69a42");rect(p.x,p.y+9,p.w,9,"#a96535");for(let x=p.x+5;x<p.x+p.w-3;x+=18)rect(x,p.y+3,5,3,"#f5c35d")});
    // canos
    [470,860,1260].forEach(x=>{rect(x,ground-35,34,35,"#239b49");rect(x-4,ground-39,42,9,"#37c85a");rect(x+7,ground-29,7,22,"#65db68")});
    // moedas
    coinSpots.forEach(c=>{if(c.taken)return;let x=c.x-camera;ctx.fillStyle="#f7ca36";ctx.fillRect(x-5,c.y-8,10,16);ctx.fillStyle="#fff0a1";ctx.fillRect(x-2,c.y-5,3,10)});
    // inimigos
    enemies.forEach(e=>{if(!e.alive)return;let x=e.x-camera;ctx.fillStyle="#8a4934";ctx.fillRect(x,e.y+5,20,12);ctx.fillRect(x+3,e.y,14,8);ctx.fillStyle="#fff";ctx.fillRect(x+4,e.y+5,4,5);ctx.fillRect(x+13,e.y+5,4,5);ctx.fillStyle="#222";ctx.fillRect(x+6,e.y+7,2,3);ctx.fillRect(x+14,e.y+7,2,3);ctx.fillStyle="#593329";ctx.fillRect(x+2,e.y+16,6,3);ctx.fillRect(x+13,e.y+16,6,3)});
    // bandeira
    rect(flagX,100,5,130,"#eee8ce");rect(flagX+5,104,32,22,"#e94e4e");rect(flagX+5,126,32,22,"#e9e4c9");
    // personagem original em pixels
    if(!(player.invuln>0&&Math.floor(performance.now()/90)%2===0)){let x=player.x-camera,y=player.y;ctx.fillStyle="#633c2c";ctx.fillRect(x+3,y,12,5);ctx.fillStyle="#e8b17c";ctx.fillRect(x+4,y+5,11,8);ctx.fillStyle="#273b66";ctx.fillRect(x+4,y+13,12,8);ctx.fillStyle="#c9443d";ctx.fillRect(x+2,y+12,4,7);ctx.fillRect(x+14,y+12,4,7);ctx.fillStyle="#513628";ctx.fillRect(x+3,y+21,6,5);ctx.fillRect(x+12,y+21,6,5);ctx.fillStyle="#fff";ctx.fillRect(x+(player.face>0?11:5),y+7,3,3);ctx.fillStyle="#222";ctx.fillRect(x+(player.face>0?12:5),y+8,2,2)}
    // progresso
    ctx.fillStyle="#173321";ctx.font="bold 9px monospace";ctx.fillText("FASE 1-1",8,14);
  }
  function loop(now){if(!running)return;const dt=Math.min((now-last)/1000,.04);last=now;move(dt);draw();if(running)raf=requestAnimationFrame(loop)}
  function jump(){if(running&&!paused&&player.onGround){player.vy=-285;player.onGround=false}}
  function setKey(k,v){if(k==="left"||k==="right")keys[k]=v;if(k==="jump"&&v)jump()}
  window.addEventListener("keydown",e=>{const k=e.key.toLowerCase();if(["arrowleft","arrowright","arrowup"," ","a","d","p"].includes(k))e.preventDefault();if(k==="arrowleft"||k==="a")setKey("left",true);if(k==="arrowright"||k==="d")setKey("right",true);if(k==="arrowup"||k===" ")jump();if(k==="p")togglePause()});
  window.addEventListener("keyup",e=>{if(e.key==="ArrowLeft"||e.key.toLowerCase()==="a")setKey("left",false);if(e.key==="ArrowRight"||e.key.toLowerCase()==="d")setKey("right",false)});
  document.querySelectorAll("[data-move]").forEach(btn=>{const k=btn.dataset.move;btn.addEventListener("pointerdown",e=>{e.preventDefault();btn.setPointerCapture?.(e.pointerId);setKey(k,true)});["pointerup","pointercancel","lostpointercapture"].forEach(ev=>btn.addEventListener(ev,()=>setKey(k,false)))});
  function togglePause(){if(!running)return;paused=!paused;stateEl.textContent=paused?"PAUSADO":"JOGANDO";document.getElementById("mario-pause").textContent=paused?"▶ CONTINUAR":"Ⅱ PAUSAR";if(!paused){last=performance.now();raf=requestAnimationFrame(loop)}}
  startBtn.addEventListener("click",start);document.getElementById("mario-pause").addEventListener("click",togglePause);
  reset();draw();
})();