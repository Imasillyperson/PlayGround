'use strict';

/* Mortal Kombat fan tribute — lightweight controller for the existing canvas modules. */
(() => {
  const scripts = ['js/data.js','js/art.js','js/players.js','js/monsters.js','js/audio.js'];
  let loaded = 0;
  const loadNext = () => {
    if (loaded >= scripts.length) { init(); return; }
    const s = document.createElement('script');
    s.src = scripts[loaded++];
    s.onload = loadNext;
    s.onerror = () => { console.error('Failed to load', s.src); loadNext(); };
    document.head.appendChild(s);
  };

  function init() {
    const $ = id => document.getElementById(id);
    const canvas = $('stage'), ctx = canvas.getContext('2d');
    let dpr = 1, scale = 1, offX = 0, offY = 0;
    let selected = 'scorpion', state = 'title', chamber = 0, wave = 0;
    let player, enemies = [], projectiles = [], slashes = [], particles = [];
    let keys = {}, mouse = {x:0,y:0,down:false,right:false};
    let running = false, last = performance.now(), time = 0, rewardChosen = false;
    let mods = newMods(), kills = 0, score = 0, combo = 0, comboTimer = 0;
    let finishCandidate = null, finishTimer = 0, finishPhase = 0;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
      canvas.style.width = innerWidth+'px'; canvas.style.height = innerHeight+'px';
      scale = Math.min(innerWidth/WORLD.w, innerHeight/WORLD.h);
      offX = (innerWidth-WORLD.w*scale)/2; offY = (innerHeight-WORLD.h*scale)/2;
      ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    addEventListener('resize', resize); resize();

    function setScreen(id) { document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden')); if(id) $(id).classList.remove('hidden'); }
    function showTitle() {
      state='title'; running=false;
      $('hud').classList.add('hidden'); $('touchUI').setAttribute('aria-hidden','true');
      setScreen('titleScreen');
      try { const best=+localStorage.getItem(STORAGE_KEY)||0; $('bestTitle').textContent=best?best.toLocaleString(): 'NO RUN YET'; $('bestHud').textContent=best.toLocaleString(); } catch(e){}
    }

    function portrait(id, target) {
      const c = target || document.querySelector('.fighter-portrait[data-fighter="'+id+'"]');
      if(!c) return;
      const x=c.getContext('2d'), p={id, x:230,y:292,face:1,seed:0,state:'menu',moveAmt:0,walkPhase:0};
      x.clearRect(0,0,c.width,c.height); drawPlayer(x,p,performance.now()/1000);
    }
    function drawPortraits(){ document.querySelectorAll('.fighter-portrait').forEach(c=>portrait(c.dataset.fighter,c)); }
    function selectFighter(id){ selected=id; document.querySelectorAll('.fighter-card').forEach(c=>{const on=c.dataset.fighter===id;c.classList.toggle('selected',on);c.setAttribute('aria-checked',on?'true':'false');}); }

    document.querySelectorAll('.fighter-card').forEach(c=>c.addEventListener('click',()=>selectFighter(c.dataset.fighter)));
    $('howBtn').onclick=()=>setScreen('howModal'); $('howClose').onclick=()=>setScreen('titleScreen'); $('howOk').onclick=()=>setScreen('titleScreen');

    function newPlayer(){
      const d=FIGHTERS[selected];
      player={id:selected,def:d,x:600,y:520,face:1,seed:rand(9),state:'idle',moveAmt:0,walkPhase:0,
        hp:d.hp,maxHp:d.hp,wrath:mods.startWrath||0,attackT:0,attackDur:0.32,attackKind:'slash',attackResolved:false,combo:0,
        inv:0,dashCd:0,dashT:0,specialCd:0};
      player.wrath=mods.startWrath||0;
    }

    function startRun(){
      Sound.init(); Sound.startMusic(0); mods=newMods(); kills=0; score=0; combo=0; chamber=0; wave=0;
      newPlayer(); state='game'; running=true;
      $('titleScreen').classList.add('hidden'); $('hud').classList.remove('hidden');
      $('touchUI').setAttribute('aria-hidden','false');
      setupChamber(true);
    }
    $('playBtn').onclick=startRun;

    function setupChamber(first=false){
      enemies=[]; projectiles=[]; slashes=[]; particles=[]; wave=0; finishCandidate=null;
      player.x=600; player.y=520; player.hp=Math.min(player.maxHp,player.hp+(first?0:35)); player.inv=1.2;
      const ch=CHAMBERS[chamber];
      $('chamberRoman').textContent='CHAMBER '+ch.roman; $('chamberName').textContent=ch.name;
      $('bannerKicker').textContent='CHAMBER '+ch.roman; $('bannerTitle').textContent=ch.name; $('bannerSub').textContent=ch.sub;
      $('banner').classList.add('show'); setTimeout(()=> $('banner').classList.remove('show'),2200);
      updateWavePips(); spawnWave(); updateHUD();
    }
    function spawnWave(){
      const types=CHAMBERS[chamber].waves[wave]||[];
      types.forEach((kind,i)=>{ const sp=SPAWN_POINTS[(i*3+wave*2)%SPAWN_POINTS.length];
        const d=ENEMY_DEFS[kind];
        enemies.push({id:kind,def:d,x:sp[0]+rand(-25,25),y:sp[1]+rand(-20,20),face:-1,seed:rand(99),
          hp:d.hp*(1+chamber*.08),maxHp:d.hp*(1+chamber*.08),state:'idle',stateT:0,windDur:d.windup,recDur:d.recover,
          cd:rand(.5,1),hitFlash:0,frozen:0,dying:false,finishT:0,pullT:0,moveAmt:0,walkPhase:rand(TAU)});
      });
      updateWavePips();
    }
    function updateWavePips(){ const ch=CHAMBERS[chamber]; $('wavePips').innerHTML=''; for(let i=0;i<ch.waves.length;i++){const b=document.createElement('b');b.className=i===wave?'current':i<wave?'done':'';$('wavePips').appendChild(b);} }

    function attack(kind){
      if(!running||state!=='game'||player.state==='dash'||player.state==='cinematic') return;
      if(kind==='heavy'&&player.state==='attack') return;
      player.state='attack'; player.attackKind=kind; player.attackT=0; player.attackResolved=false;
      player.attackDur=(kind==='heavy'?0.48:0.28)/mods.atkSpeed;
      player.combo=(kind==='heavy'?1:((player.combo||0)%3)+1);
      Sound.init(); Sound.play(kind==='heavy'?'heavy':'slash');
    }

    function dash(){
      if(!running||state!=='game'||player.dashT>0||player.dashCd>0) return;
      player.dashT=.18; player.dashCd=player.def.dashCd*mods.dashCd; player.state='dash'; player.inv=.24;
      const ang=mouseAim(); player.vx=Math.cos(ang)*(player.def.speed*2.2*mods.speed); player.vy=Math.sin(ang)*(player.def.speed*2.2*mods.speed);
      Sound.play('dash');
    }

    function mouseAim(){
      const sx=(mouse.x-offX)/scale, sy=(mouse.y-offY)/scale;
      if(!mouse.x&&!mouse.y) return enemies[0]?Math.atan2(enemies[0].y-player.y,enemies[0].x-player.x):0;
      return Math.atan2(sy-player.y,sx-player.x);
    }

    function special(){
      if(!running||state!=='game'||player.wrath<(player.def.cost-mods.costCut)) return;
      player.wrath-=player.def.cost-mods.costCut; player.state='special'; player.attackKind='special'; player.attackT=0; player.attackDur=.55;
      const ang=mouseAim(), spd=520;
      if(selected==='kitana') for(let i=-1;i<=1;i++) projectiles.push({kind:'fan',x:player.x,y:player.y,vx:Math.cos(ang+i*.38)*spd,vy:Math.sin(ang+i*.38)*spd,life:1.1,damage:24*mods.dmg,ox:player.x,oy:player.y,seed:rand(9),spin:0});
      else projectiles.push({kind:selected==='subzero'?'ice':'spear',x:player.x,y:player.y,vx:Math.cos(ang)*spd,vy:Math.sin(ang)*spd,life:1.25,damage:(selected==='subzero'?30:34)*mods.dmg,ox:player.x,oy:player.y,seed:rand(9)});
      Sound.play(selected==='subzero'?'freeze':selected==='kitana'?'fan':'fire');
    }

    function playerDamage(){
      if(!player||player.inv>0||player.state==='dash') return;
      let e=null, best=999; enemies.forEach(x=>{const d=dist(player.x,player.y,x.x,x.y);if(d<best){best=d;e=x;}});
      if(e&&best<e.def.range*.85) return;
    }

    function damageEnemy(e, damage, knock=0, ang=0){
      if(e.dying) return;
      let dmg=damage*(e.frozen>0?1.55:1);
      e.hp-=dmg; e.hitFlash=.12; player.wrath=Math.min(100,player.wrath+4+mods.wrathOnHit);
      if(e.frozen>0&&selected==='subzero') dmg*=1.2;
      if(knock){e.x+=Math.cos(ang)*knock;e.y+=Math.sin(ang)*knock*.55;}
      spawnHits(e.x,e.y,player.def.accent); combo++; comboTimer=1.25; if(combo>1) $('combo').classList.add('show');
      if(e.hp<=0) killEnemy(e);
      updateHUD();
    }
    function spawnHits(x,y,col){for(let i=0;i<7;i++)particles.push({x,y:y-35,vx:rand(-120,120),vy:rand(-160,30),life:rand(.25,.55),life0:.55,col});}

    function killEnemy(e){
      e.dying=true; e.state='finisher'; e.finishT=5; kills++; score+=e.def.score;
      player.hp=Math.min(player.maxHp,player.hp+player.maxHp*mods.killHeal); player.wrath=Math.min(100,player.wrath+6);
      if(!finishCandidate&&enemies.filter(x=>x!==e&&!x.dying).length===0){ finishCandidate=e; finishTimer=5.5; $('finishCallout').classList.add('show'); }
      else enemies= enemies.filter(x=>x!==e);
      Sound.play('ko');
    }

    function tryFinish(){
      if(!finishCandidate||dist(player.x,player.y,finishCandidate.x,finishCandidate.y)>150||finishTimer<=0) return;
      const e=finishCandidate; finishCandidate=null; finishPhase=.0; player.state='cinematic'; player.attackKind='cinematic'; player.inv=99;
      e.dying=true; e.finishT=0; $('finishCallout').classList.remove('show'); $('fatalitySplash').classList.add('show'); $('fatalityQuote').textContent=player.def.quote;
      player.hp=Math.min(player.maxHp,player.hp+player.maxHp*(.14+mods.finisherHeal)); score+=500+mods.finisherScore;
      Sound.play('fatality'); setTimeout(()=>{$('fatalitySplash').classList.remove('show'); enemies=enemies.filter(x=>x!==e); player.state='idle';player.inv=1;checkWaveClear(true);},1800);
    }

    function enemyUpdate(e,dt){
      e.hitFlash=Math.max(0,e.hitFlash-dt); if(e.dying){e.finishT-=dt; return;}
      e.frozen=Math.max(0,(e.frozen||0)-dt); const dx=player.x-e.x,dy=player.y-e.y,d=Math.hypot(dx,dy); e.face=dx>=0?1:-1;
      e.cd-=dt;
      if(e.id==='acolyte'&&d<520){
        if(e.cd<=0&&d>70){e.state='windup';e.stateT=e.windDur=e.def.windup;e.cd=rand(e.def.cdMin,e.def.cdMax);}
      } else if(d>e.def.range&&e.frozen<=0){ const sp=e.def.speed*(1-chamber*.015);e.x+=dx/d*sp*dt;e.y+=dy/d*sp*dt*.72;e.state='idle';e.moveAmt=Math.min(1,1); }
      if(e.state==='windup'){
        e.stateT-=dt;
        if(e.stateT<=0){
          e.state='recover'; e.stateT=e.recDur=e.def.recover;
          if(e.id==='acolyte'){
            const a=Math.atan2(dy,dx);
            projectiles.push({kind:'orb',x:e.x,y:e.y,vx:Math.cos(a)*210,vy:Math.sin(a)*210,life:3,damage:e.def.dmg,color:'#bd76ff',seed:rand(9)});
          } else if(d<=e.def.range&&player.inv<=0){
            const damage=e.def.dmg*mods.dmgTaken; player.hp-=damage; player.inv=.55;
            $('hurtFlash').classList.add('show'); setTimeout(()=>$('hurtFlash').classList.remove('show'),150); Sound.play('hurt');
            if(player.hp<=0)gameOver();
          }
        }
      }
      if(e.state==='recover'){e.stateT-=dt;if(e.stateT<=0)e.state='idle';}
      if(e.cd<=0&&d<=e.def.range&&e.frozen<=0&&e.state==='idle'){e.state='windup';e.stateT=e.windDur=e.def.windup;e.cd=rand(e.def.cdMin,e.def.cdMax);}
      e.moveAmt=e.state==='idle'&&d>e.def.range?.7:0; e.walkPhase+=dt*e.def.speed*.05;
    }

    function checkWaveClear(fromFinish=false){
      if(enemies.length===0){
        if(wave<CHAMBERS[chamber].waves.length-1){wave++;spawnWave();}
        else showReward();
      }
    }
    function showReward(){
      if(state==='reward') return; state='reward';running=false; Sound.setIntensity(0);
      setScreen('rewardScreen'); $('rewardKicker').textContent='CHAMBER '+CHAMBERS[chamber].roman+' CLEARED';
      $('rewardStats').innerHTML='<span>SCORE <b>'+score.toLocaleString()+'</b></span><span>KILLS <b>'+kills+'</b></span>'; 
      const cards=BOON_POOL.sort(()=>Math.random()<.5?-1:1).slice(0,3); $('boonCards').innerHTML=''; rewardChosen=false;$('descendBtn').disabled=true;
      cards.forEach(b=>{const el=document.createElement('button');el.className='boon-card';el.innerHTML='<span class="boon-icon"><i class="ic" style="--icon:url(\''+b.icon+'\')"></i></span><span class="boon-rarity">'+b.rarity+'</span><b>'+b.name+'</b><span>'+b.desc+'</span>';el.onclick=()=>{b.apply(player,mods);rewardChosen=true;$('descendBtn').disabled=false;document.querySelectorAll('.boon-card').forEach(x=>x.classList.remove('selected'));el.classList.add('selected');Sound.play('ui');};$('boonCards').appendChild(el);});
    }
    $('descendBtn').onclick=()=>{if(!rewardChosen)return; if(chamber<CHAMBERS.length-1){chamber++;state='game';running=true;setScreen(null);setupChamber();}else victory();};

    function gameOver(){running=false;state='gameover';$('hud').classList.add('hidden');setScreen('gameOverScreen');Sound.stopMusic();}
    function victory(){running=false;state='victory';$('hud').classList.add('hidden');setScreen('victoryScreen');try{localStorage.setItem(STORAGE_KEY,Math.max(+localStorage.getItem(STORAGE_KEY)||0,score));}catch(e){}Sound.stopMusic();}

    function update(dt){
      if(!running||state!=='game') return; time+=dt; player.inv=Math.max(0,player.inv-dt);player.dashCd=Math.max(0,player.dashCd-dt);player.dashT=Math.max(0,player.dashT-dt);
      let mx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0),my=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
      if(touchMove){mx=touchMove.x;my=touchMove.y;}
      const ml=Math.hypot(mx,my); if(ml>1){mx/=ml;my/=ml;}
      if(player.dashT>0){player.x+=player.vx*dt;player.y+=player.vy*dt*.72;}else if(player.state!=='cinematic'){player.x+=mx*player.def.speed*mods.speed*dt;player.y+=my*player.def.speed*.72*mods.speed*dt;player.moveAmt=ml?1:0;if(ml){player.face=mx>=0?1:-1;player.walkPhase+=dt*8;}}
      player.x=clamp(player.x,WORLD.minX,WORLD.maxX); player.y=clamp(player.y,WORLD.minY,WORLD.maxY);
      if(player.state==='attack'||player.state==='special'){
        player.attackT+=dt;
        const hitAt=player.attackKind==='heavy' ? 0.55 : 0.35;
        if((player.attackKind==='slash'||player.attackKind==='heavy')&&!player.attackResolved&&player.attackT>=player.attackDur*hitAt){
          resolveAttack(player.attackKind); player.attackResolved=true;
        }
        if(player.attackT>=player.attackDur)player.state='idle';
      }
      if(player.state==='dash'&&player.dashT<=0)player.state='idle';
      enemies.forEach(e=>enemyUpdate(e,dt));
      projectiles.forEach(pr=>{pr.x+=pr.vx*dt;pr.y+=pr.vy*dt;pr.life-=dt;if(pr.spin!=null)pr.spin+=dt*18;enemies.forEach(e=>{if(pr.life>0&&!e.dying&&dist(pr.x,pr.y,e.x,e.y)<e.def.radius+28){damageEnemy(e,pr.damage,pr.kind==='spear'?18:8,Math.atan2(pr.vy,pr.vx));pr.life=0;if(pr.kind==='ice')e.frozen=2.8;if(pr.kind==='spear')e.x+=Math.cos(Math.atan2(pr.vy,pr.vx))*18;}});});
      projectiles=projectiles.filter(p=>p.life>0&&p.x>-50&&p.x<WORLD.w+50&&p.y>-50&&p.y<WORLD.h+50);
      projectiles.forEach(pr=>{if(pr.kind==='orb'||pr.kind==='soul'){if(dist(pr.x,pr.y,player.x,player.y)<22&&player.inv<=0){player.hp-=pr.damage*mods.dmgTaken;player.inv=.6;pr.life=0;if(player.hp<=0)gameOver();}}});
      slashes.forEach(s=>s.t+=dt);slashes=slashes.filter(s=>s.t<s.dur);particles.forEach(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=260*dt;});particles=particles.filter(p=>p.life>0);
      if(finishCandidate){finishTimer-=dt;if(finishTimer<=0){enemies=enemies.filter(x=>x!==finishCandidate);finishCandidate=null;$('finishCallout').classList.remove('show');checkWaveClear(true);}}
      comboTimer-=dt;if(comboTimer<=0){combo=0;$('combo').classList.remove('show');}
      updateHUD();
    }

    function resolveAttack(kind){
      const ang=mouseAim(), heavy=kind==='heavy', reach=heavy?118:82;
      slashes.push({x:player.x,y:player.y,t:0,dur:.22,angle:ang,arc:heavy?2.2:1.75,radius:reach,dir:player.face>=0?1:-1,height:38,color:heavy?'#ffc24c':player.def.accent,color2:player.def.accent2,width:heavy?18:13,squash:.78});
      enemies.forEach(e=>{const d=dist(player.x,player.y,e.x,e.y),a=Math.atan2(e.y-player.y,e.x-player.x);if(d<reach+e.def.radius&&Math.abs(angleDiff(a,ang))<(heavy?1.15:.85)){damageEnemy(e,(heavy?34:20)*player.def.dmgMul*mods.dmg,heavy?55:20,a);if(selected==='subzero'&&heavy)e.frozen=2.2;}});
    }

    function updateHUD(){
      if(!player)return;const def=player.def;
      $('hpFill').style.width=(100*player.hp/player.maxHp)+'%';$('hpLag').style.width=(100*player.hp/player.maxHp)+'%';$('hpText').textContent=Math.ceil(player.hp)+' / '+player.maxHp;
      $('wrathFill').style.width=player.wrath+'%';$('wrathText').textContent=Math.floor(player.wrath);
      $('hudName').textContent=def.name;$('hudRole').textContent=def.role;$('scoreVal').textContent=score.toLocaleString();$('killsVal').textContent=kills;
      $('specialName').textContent=def.specialName;$('specialIcon').style.setProperty('--icon','url('+def.specialIcon+')');$('tSpecialName').textContent=def.specialShort;$('tSpecialIcon').style.setProperty('--icon','url('+def.specialIcon+')');
      const boss=enemies.find(e=>e.def.boss);$('bossBar').classList.toggle('hidden',!boss);if(boss){$('bossName').textContent=boss.def.name;$('bossHpText').textContent=Math.ceil(boss.hp)+' / '+boss.maxHp;$('bossFill').style.width=(100*boss.hp/boss.maxHp)+'%';}
      $('lowHp').style.opacity=player.hp/player.maxHp<.25?1:0;
      $('comboNum').textContent=combo;
      const t=$('actSpecial');t.classList.toggle('disabled',player.wrath<def.cost-mods.costCut);
    }

    function draw(){
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,innerWidth,innerHeight);
      ctx.save();ctx.translate(offX,offY);ctx.scale(scale,scale);
      const ch=CHAMBERS[chamber]||CHAMBERS[0];
      ctx.fillStyle=ch.theme.floor[0];ctx.fillRect(0,0,WORLD.w,WORLD.h);
      ctx.fillStyle=ch.theme.floor[1];ctx.beginPath();ctx.moveTo(70,190);ctx.lineTo(1130,190);ctx.lineTo(1080,650);ctx.lineTo(120,650);ctx.closePath();ctx.fill();
      ctx.strokeStyle='rgba(255,255,255,.025)';ctx.lineWidth=2;for(let y=220;y<620;y+=44){ctx.beginPath();ctx.moveTo(100,y);ctx.lineTo(1100,y);ctx.stroke();}
      ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillRect(0,0,WORLD.w,150);
      ctx.font='28px Georgia';ctx.fillStyle=ch.theme.accent;ctx.globalAlpha=.08;ctx.fillText(ch.name,80,95);ctx.globalAlpha=1;
      particles.forEach(p=>{ctx.fillStyle=p.col;ctx.globalAlpha=clamp(p.life/p.life0,0,1);ctx.beginPath();ctx.arc(p.x,p.y,rand(1,3),0,TAU);ctx.fill();ctx.globalAlpha=1;});
      slashes.forEach(s=>drawSlash(ctx,s));
      if(player) drawActorShadow(ctx,player.x,player.y,32,10,.45);
      enemies.slice().sort((a,b)=>a.y-b.y).forEach(e=>{drawEnemy(ctx,e,time);if(!e.dying)drawEnemyHealthBar(ctx,e,time);});
      if(player)drawPlayer(ctx,player,time);
      projectiles.forEach(p=>drawProjectile(ctx,p,time));
      ctx.restore();
    }

    function loop(now){const dt=Math.min(.033,(now-last)/1000||0);last=now;if(running)update(dt);if(state==='title'||state==='game'||state==='reward')draw();requestAnimationFrame(loop);}

    addEventListener('keydown',e=>{const k=e.key.toLowerCase();keys[k]=true;if(['arrowleft','arrowright','arrowup','arrowdown',' ','escape'].includes(k))e.preventDefault();
      if(k==='escape'&&state==='game'){pause(true);}else if(k==='escape'&&state==='pause')pause(false);
      if(state==='game'){if(k==='j'||k==='l')attack('slash');if(k==='k')attack('heavy');if(k==='q')special();if(k===' ')dash();if(k==='e')tryFinish();}if(k==='m')Sound.toggleMute();
      if(state==='title'&&(k==='arrowleft'||k==='arrowright')){const i=FIGHTER_ORDER.indexOf(selected);selectFighter(FIGHTER_ORDER[(i+(k==='arrowright'?1:-1)+3)%3]);}if(state==='title'&&k==='enter')startRun();
    });
    addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
    canvas.addEventListener('mousemove',e=>{const r=canvas.getBoundingClientRect();mouse.x=e.clientX-r.left;mouse.y=e.clientY-r.top;});
    canvas.addEventListener('mousedown',e=>{if(e.button===0)attack('slash');if(e.button===2)attack('heavy');});canvas.addEventListener('contextmenu',e=>e.preventDefault());

    let touchMove=null, joyId=null;
    const stick=$('stickKnob'), joy=$('joystick');
    joy.addEventListener('pointerdown',e=>{joyId=e.pointerId;joy.setPointerCapture(e.pointerId);touchJoy(e);});
    joy.addEventListener('pointermove',e=>{if(e.pointerId===joyId)touchJoy(e);});joy.addEventListener('pointerup',()=>{joyId=null;touchMove=null;stick.style.transform='translate(-50%, -50%)';});
    function touchJoy(e){const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const m=Math.hypot(dx,dy),lim=r.width*.35;if(m>lim){dx=dx/m*lim;dy=dy/m*lim;}stick.style.transform='translate(calc(-50% + '+dx+'px), calc(-50% + '+dy+'px))';touchMove={x:dx/lim,y:dy/lim};}
    [['tAttack','slash','attack'],['tHeavy','heavy','heavy'],['tSpecial','special','special'],['tDash','dash','dash'],['tFinish','finish','finish']].forEach(([id,_,act])=>{$(id).onpointerdown=e=>{e.preventDefault();if(act==='attack')attack('slash');if(act==='heavy')attack('heavy');if(act==='special')special();if(act==='dash')dash();if(act==='finish')tryFinish();};});

    function pause(on){if(on&&state==='game'){state='pause';running=false;setScreen('pauseScreen');}else if(!on&&state==='pause'){state='game';running=true;setScreen(null);}}
    $('pauseBtn').onclick=()=>pause(true);$('resumeBtn').onclick=()=>pause(false);$('restartChamberBtn').onclick=()=>{setScreen(null);newPlayer();state='game';running=true;setupChamber(true);};$('quitBtn').onclick=()=>showTitle();$('retryBtn').onclick=startRun;$('deathQuitBtn').onclick=()=>showTitle();$('againBtn').onclick=startRun;$('victoryQuitBtn').onclick=()=>showTitle();
    $('muteBtn').onclick=$('titleMuteBtn').onclick=()=>Sound.toggleMute();Sound.syncUI();

    drawPortraits(); showTitle(); requestAnimationFrame(loop);
  }
  loadNext();
})();
