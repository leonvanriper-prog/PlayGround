
(() => {
'use strict';
const canvas=document.getElementById('scene'),ctx=canvas.getContext('2d');
const $=id=>document.getElementById(id);
const world={w:1600,h:1100};
let vw=innerWidth,vh=innerHeight,dpr=Math.min(devicePixelRatio||1,2),cam={x:0,y:0};
let started=false,won=false,score=0,ammo=8,reloading=false,phoneOpen=false,last=performance.now(),time=0,toastTimer=0;
const keys=new Set(),pointer={x:vw/2,y:vh/2,down:false},shots=[],puffs=[];
const player={x:375,y:570,dx:1,dy:0,speed:210,walk:0};
const bots=[{x:1040,y:335,active:true,color:'#f56d63',phase:0},{x:1250,y:415,active:true,color:'#f1ba52',phase:1.2},{x:1100,y:570,active:true,color:'#68a8f3',phase:2.4},{x:1360,y:650,active:true,color:'#bd87e9',phase:3.1},{x:1195,y:815,active:true,color:'#6acaa2',phase:4.3}];
const pals=[{x:490,y:430,dx:1,dy:.3,color:'#ffca68',name:'Pip',phase:0,rest:0},{x:770,y:750,dx:-.4,dy:1,color:'#f18caa',name:'Mochi',phase:1.7,rest:0},{x:570,y:865,dx:.7,dy:-.6,color:'#8ec9f4',name:'Bean',phase:3.3,rest:0}];
const trees=[[160,180],[340,170],[580,180],[900,170],[1500,190],[170,910],[440,980],[790,940],[970,990],[1490,950],[740,480],[890,720],[600,640],[330,690],[1510,480]];
const buildings=[{x:80,y:270,w:220,h:150,c:'#f5ca83',roof:'#de986a',label:'SNACK SHACK'},{x:660,y:120,w:200,h:150,c:'#b8d7ba',roof:'#7da995',label:'PARK RESTROOMS'},{x:1320,y:100,w:190,h:150,c:'#f0b5a2',roof:'#cb8279',label:'RANGER HQ'}];
const rand=(a,b)=>a+Math.random()*(b-a),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function resize(){vw=innerWidth;vh=innerHeight;dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(vw*dpr);canvas.height=Math.round(vh*dpr);canvas.style.width=vw+'px';canvas.style.height=vh+'px';ctx.setTransform(dpr,0,0,dpr,0,0)}
addEventListener('resize',resize);resize();
function toast(msg){const el=$('toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),1900)}
function updateHud(){$('score').textContent=String(score).padStart(4,'0');$('ammo').textContent=reloading?'…':`${ammo} / 8`;let done=bots.filter(b=>!b.active).length;$('targets').textContent=`${done} / ${bots.length}`;$('progress').style.width=`${done/bots.length*100}%`;$('phone-progress').textContent=done===bots.length?'Range clear! Nice work, rookie.':`${bots.length-done} bots still active. You got this!`;if(done===bots.length&&!won){won=true;setTimeout(showEnd,450)}}
function showEnd(){const overlay=$('overlay');overlay.innerHTML=`<section class="modal"><div class="modal-tag">Blocktown arcade · drill complete</div><h1>Range<br><em>cleared!</em></h1><p>You tagged every training bot and kept the park pals safe. That was some top-tier foam-aim, rookie.</p><div class="warning"><span class="warn-icon">🏆</span><div><strong>Neighborhood hero</strong>Final score: ${score.toLocaleString()} points. Take a breather, check your BlockPhone, or run the drill again.</div></div><div class="start-row"><button class="start-btn" id="againBtn">PLAY AGAIN ↻</button><div class="small-note">All effects are colorful paint puffs.<br>You're a star, rookie!</div></div></section>`;overlay.classList.remove('hidden');$('againBtn').onclick=()=>location.reload()}
function start(){if(started)return;started=true;$('overlay').classList.add('hidden');toast('Tag only the little bots! Keep the pals safe.')}
$('startBtn').addEventListener('click',start);
function togglePhone(){phoneOpen=!phoneOpen;$('phone').classList.toggle('open',phoneOpen);if(phoneOpen)toast('BlockPhone opened · neighborhood app')}
$('phoneBtn').onclick=togglePhone;$('reloadBtn').onclick=reload;
function reload(){if(reloading||ammo===8)return;reloading=true;updateHud();setTimeout(()=>{ammo=8;reloading=false;updateHud();toast('Fresh foam loaded!')},900)}
function worldToScreen(x,y){return{x:x-cam.x,y:y-cam.y}}
function fireAt(sx,sy){if(!started||reloading)return;if(ammo<1){toast('Out of foam! Press R to reload.');return}ammo--;updateHud();const wx=sx+cam.x,wy=sy+cam.y,dx=wx-player.x,dy=wy-player.y,angle=Math.atan2(dy,dx),range=Math.hypot(dx,dy);player.dx=Math.cos(angle);player.dy=Math.sin(angle);shots.push({x:player.x+player.dx*20,y:player.y+player.dy*20,dx:player.dx,dy:player.dy,t:0});let best=null,bestD=1e9;for(const b of bots){if(!b.active)continue;const bx=b.x-player.x,by=b.y-player.y,d=Math.hypot(bx,by),diff=Math.abs(Math.atan2(Math.sin(Math.atan2(by,bx)-angle),Math.cos(Math.atan2(by,bx)-angle)));if(diff<.12&&d<Math.min(range+30,600)&&d<bestD){best=b;bestD=d}}if(best){best.active=false;score+=100+Math.max(0,Math.round((600-bestD)/10));for(let i=0;i<13;i++)puffs.push({x:best.x+rand(-14,14),y:best.y+rand(-16,13),vx:rand(-90,90),vy:rand(-100,55),t:rand(.35,.8),c:['#ffdd72','#8be3c2','#f58a86','#83bfff'][i%4]});toast('POP! Nice bot tag +100');updateHud()}else if(range>620)toast('A little closer to the range!');else{for(let i=0;i<5;i++)puffs.push({x:wx+rand(-5,5),y:wy+rand(-5,5),vx:rand(-30,30),vy:rand(-30,30),t:.35,c:'#fff09a'})}}
function setAimFromEvent(e){const r=canvas.getBoundingClientRect();pointer.x=e.clientX-r.left;pointer.y=e.clientY-r.top}
canvas.addEventListener('pointermove',e=>{setAimFromEvent(e);if(e.pointerType==='mouse'){$('crosshair').style.display='block';$('crosshair').style.left=pointer.x+'px';$('crosshair').style.top=pointer.y+'px'}});
canvas.addEventListener('pointerdown',e=>{if(e.button!==undefined&&e.button!==0)return;setAimFromEvent(e);pointer.down=true;if(started)fireAt(pointer.x,pointer.y)});addEventListener('pointerup',()=>pointer.down=false);canvas.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{const key=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(key))e.preventDefault();keys.add(key);if(key==='q'&&!e.repeat)togglePhone();if(key==='r'&&!e.repeat)reload();if((key==='enter'||key===' ')&&!started)start()});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
document.querySelectorAll('[data-dir]').forEach(btn=>{const k={up:'arrowup',down:'arrowdown',left:'arrowleft',right:'arrowright'}[btn.dataset.dir];btn.addEventListener('pointerdown',e=>{e.preventDefault();keys.add(k)});['pointerup','pointercancel','pointerleave'].forEach(ev=>btn.addEventListener(ev,()=>keys.delete(k)))});
$('fireBtn').addEventListener('pointerdown',e=>{e.preventDefault();if(!started)return;const alive=bots.filter(b=>b.active);if(!alive.length)return;alive.sort((a,b)=>dist(player,a)-dist(player,b));const p=worldToScreen(alive[0].x,alive[0].y);fireAt(p.x,p.y)});
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function update(dt){time+=dt;if(!started)return;let mx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),my=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);if(mx||my){const l=Math.hypot(mx,my);mx/=l;my/=l;player.x=clamp(player.x+mx*player.speed*dt,35,world.w-35);player.y=clamp(player.y+my*player.speed*dt,45,world.h-40);player.dx=mx;player.dy=my;player.walk+=dt*12}cam.x=clamp(player.x-vw*.5,0,Math.max(0,world.w-vw));cam.y=clamp(player.y-vh*.5,0,Math.max(0,world.h-vh));for(const p of pals){p.phase+=dt;if(p.rest>0){p.rest-=dt;continue}if(Math.random()<dt*.55){const a=rand(0,Math.PI*2);p.dx=Math.cos(a);p.dy=Math.sin(a)}p.x+=p.dx*dt*24;p.y+=p.dy*dt*24;p.x=clamp(p.x,330,880);p.y=clamp(p.y,460,900);if(Math.random()<dt*.018){p.rest=rand(5,9);p.x=clamp(p.x,760,810);p.y=clamp(p.y,270,300)}}for(const s of shots)s.t+=dt;for(let i=shots.length-1;i>=0;i--)if(shots[i].t>.25)shots.splice(i,1);for(const p of puffs){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=90*dt}for(let i=puffs.length-1;i>=0;i--)if(puffs[i].t<=0)puffs.splice(i,1);$('clock').textContent=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}
function drawGround(){
 ctx.fillStyle='#a8d7b6';ctx.fillRect(0,0,world.w,world.h);
 // soft checkerboard lawns
 for(let y=0;y<world.h;y+=96)for(let x=0;x<world.w;x+=96){if((x/96+y/96)%2===0){ctx.fillStyle='#9fd0ad';ctx.fillRect(x,y,96,96)}}
 // paths through the park
 ctx.fillStyle='#e7d9b8';ctx.fillRect(0,500,world.w,96);ctx.fillRect(540,0,95,world.h);ctx.fillRect(845,215,95,690);
 ctx.fillStyle='#d5c9aa';ctx.fillRect(0,500,world.w,7);ctx.fillRect(0,589,world.w,7);ctx.fillRect(540,0,7,world.h);ctx.fillRect(629,0,7,world.h);
 // lower road with dashed center, away from play area
 ctx.fillStyle='#697f86';ctx.fillRect(0,1020,world.w,80);ctx.fillStyle='#f8eab9';for(let x=20;x<world.w;x+=76)ctx.fillRect(x,1057,38,4);
 // quiet park pond
 ctx.fillStyle='#81cad0';ctx.beginPath();ctx.ellipse(340,815,145,86,-.18,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#c9f0dc';ctx.lineWidth=7;ctx.stroke();
 for(let i=0;i<8;i++){const x=245+i*24,y=798+Math.sin(i*1.6)*35;ctx.fillStyle='#b8e4d7';ctx.beginPath();ctx.ellipse(x,y,11,3,-.25,0,Math.PI*2);ctx.fill()}
 // range painted floor
 ctx.fillStyle='#d8d2ae';ctx.fillRect(985,270,500,630);ctx.fillStyle='#ded9b8';for(let y=292;y<895;y+=34)ctx.fillRect(990,y,490,1);
 ctx.fillStyle='#b8c5a5';ctx.fillRect(1000,295,4,577);ctx.fillRect(1465,295,4,577);
 for(let y=295;y<880;y+=28){ctx.fillStyle='#faf1cc';ctx.fillRect(1000,y,4,14);ctx.fillRect(1465,y,4,14)}
 ctx.fillStyle='#476b70';ctx.fillRect(1080,282,308,27);ctx.fillStyle='#f7f0d7';ctx.font='900 12px Nunito';ctx.textAlign='center';ctx.fillText('FOAM TAG RANGE  ·  BOTS ONLY',1234,300);
 // stylized target lane markings
 for(let x=1035;x<1450;x+=103){ctx.strokeStyle='#c1c6a9';ctx.lineWidth=2;ctx.setLineDash([6,8]);ctx.beginPath();ctx.moveTo(x,320);ctx.lineTo(x,865);ctx.stroke();ctx.setLineDash([])}
 // scattered stepping stones and flower tufts
 for(let i=0;i<46;i++){const x=(i*173+91)%world.w,y=(i*251+117)%(world.h-120);if((x>980&&x<1490&&y>250&&y<910)||(x>235&&x<480&&y>730&&y<900))continue;ctx.fillStyle=i%3?'#dce4b5':'#f6dda0';ctx.beginPath();ctx.arc(x,y,1.5+(i%3),0,Math.PI*2);ctx.fill()}
}
function drawBuilding(b){ctx.save();ctx.translate(b.x,b.y);ctx.fillStyle='#314b55';ctx.globalAlpha=.22;ctx.fillRect(7,b.h+7,b.w,8);ctx.globalAlpha=1;ctx.fillStyle=b.c;ctx.fillRect(0,19,b.w,b.h-19);ctx.fillStyle=b.roof;ctx.beginPath();ctx.moveTo(-8,26);ctx.lineTo(b.w/2,-8);ctx.lineTo(b.w+8,26);ctx.closePath();ctx.fill();ctx.fillStyle='#fff9de';ctx.fillRect(14,32,b.w-28,8);ctx.fillStyle='#75969a';ctx.fillRect(22,61,34,32);ctx.fillRect(b.w-56,61,34,32);ctx.fillStyle='#8c7564';ctx.fillRect(b.w/2-18,b.h-49,36,49);ctx.fillStyle='#f7eebd';ctx.fillRect(b.w/2-5,b.h-26,3,3);ctx.textAlign='center';ctx.fillStyle='#304d58';ctx.font='900 9px Nunito';ctx.fillText(b.label,b.w/2,18);if(b.label.includes('RESTROOMS')){ctx.fillStyle='#62a58e';ctx.font='900 16px Nunito';ctx.fillText('🚻',b.w/2,b.h-62)}ctx.restore()}
function drawTree(x,y){ctx.fillStyle='#426452';ctx.beginPath();ctx.ellipse(x+3,y+10,25,11,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#9a7850';ctx.fillRect(x-5,y-7,10,26);ctx.fillStyle='#4b9b70';ctx.beginPath();ctx.arc(x,y-11,23,0,Math.PI*2);ctx.fill();ctx.fillStyle='#63b982';ctx.beginPath();ctx.arc(x-8,y-18,12,0,Math.PI*2);ctx.fill();ctx.fillStyle='#a8d98d';ctx.beginPath();ctx.arc(x+8,y-21,6,0,Math.PI*2);ctx.fill()}
function drawBot(b){if(!b.active)return;ctx.save();ctx.translate(b.x,b.y+Math.sin(time*3+b.phase)*2);ctx.fillStyle='#39525a40';ctx.beginPath();ctx.ellipse(0,14,19,7,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=b.color;ctx.fillRect(-13,-12,26,25);ctx.fillStyle='#fff7da';ctx.fillRect(-12,-34,24,20);ctx.fillStyle='#3a4a50';ctx.fillRect(-7,-27,4,4);ctx.fillRect(3,-27,4,4);ctx.fillStyle='#667b7c';ctx.fillRect(-11,13,8,7);ctx.fillRect(3,13,8,7);ctx.fillStyle='#fff3c9';ctx.fillRect(-7,-9,14,3);ctx.font='900 8px Nunito';ctx.textAlign='center';ctx.fillStyle='#334a52';ctx.fillText('BOT',0,1);ctx.restore()}
function drawPerson(p,isPlayer=false,isBot=false){if(isBot){drawBot(p);return}ctx.save();ctx.translate(p.x,p.y+Math.sin(time*5+p.phase)*1.3);let face=Math.atan2(p.dy||0,p.dx||1);ctx.fillStyle='#304b5540';ctx.beginPath();ctx.ellipse(0,13,14,7,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=isPlayer?'#efbd59':p.color;ctx.fillRect(-10,-8,20,20);ctx.fillStyle=isPlayer?'#f6d29a':'#f6c99c';ctx.fillRect(-8,-27,16,17);ctx.fillStyle=isPlayer?'#765540':'#735b4d';ctx.fillRect(-9,-29,18,6);ctx.fillStyle='#293c48';ctx.fillRect(-5,-21,2.5,2.5);ctx.fillRect(3,-21,2.5,2.5);ctx.fillStyle=isPlayer?'#f8eab4':'#fff3df';ctx.fillRect(-8,12,7,5);ctx.fillRect(2,12,7,5);
 if(isPlayer){ctx.rotate(face);ctx.fillStyle='#384c5a';ctx.fillRect(6,-2,18,5);ctx.fillStyle='#f4dd82';ctx.fillRect(19,-1,7,3);ctx.fillStyle='#fff';ctx.fillRect(-4,-9,8,3)}else if(p.rest>0){ctx.restore();ctx.save();ctx.translate(p.x,p.y-40);ctx.fillStyle='#ffffffdd';ctx.beginPath();ctx.roundRect(-22,-17,44,22,8);ctx.fill();ctx.fillStyle='#528673';ctx.font='900 13px Nunito';ctx.textAlign='center';ctx.fillText('Z z',0,-2);ctx.restore();ctx.restore();return}
 ctx.restore()}
function draw(){ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,vw,vh);ctx.save();ctx.translate(-cam.x,-cam.y);drawGround();for(const b of buildings)drawBuilding(b);for(const [x,y]of trees)drawTree(x,y);
 // benches, picnic tables, and restroom privacy cues
 for(const [x,y] of [[420,480],[735,620],[905,430],[750,890]]){ctx.fillStyle='#516e70';ctx.fillRect(x-23,y,46,6);ctx.fillRect(x-19,y+6,4,7);ctx.fillRect(x+15,y+6,4,7);ctx.fillStyle='#b77f53';ctx.fillRect(x-23,y-5,46,6)}
 // restroom entry and privacy sign
 ctx.fillStyle='#e7f2db';ctx.fillRect(714,273,91,36);ctx.fillStyle='#477c6c';ctx.font='900 9px Nunito';ctx.textAlign='center';ctx.fillText('PRIVATE RESTROOM',759,288);ctx.font='14px Nunito';ctx.fillText('🚻',759,304);
 // bots are targets; friendly residents wander safely outside their fenced range
 for(const b of bots)drawPerson(b,false,true);for(const p of pals)drawPerson(p);drawPerson(player,true);
 for(const s of shots){ctx.strokeStyle='#fff4ae';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(s.x,s.y);ctx.lineTo(s.x+s.dx*75,s.y+s.dy*75);ctx.stroke();ctx.strokeStyle='#ffffffaa';ctx.lineWidth=1;ctx.stroke()}
 for(const p of puffs){ctx.globalAlpha=clamp(p.t*2,0,1);ctx.fillStyle=p.c;ctx.beginPath();ctx.arc(p.x,p.y,3+p.t*5,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}
 // range gate waypoint sparkle and bottom edge trim
 if(bots.some(b=>b.active)){ctx.fillStyle='#fff6d8';ctx.font='900 10px Nunito';ctx.textAlign='center';ctx.fillText('← PARK PATH',952,552)}
 ctx.restore();
 // ambient edge shade
 const grad=ctx.createRadialGradient(vw/2,vh/2,Math.min(vw,vh)*.25,vw/2,vh/2,Math.max(vw,vh)*.75);grad.addColorStop(0,'#142d3500');grad.addColorStop(1,'#1930432d');ctx.fillStyle=grad;ctx.fillRect(0,0,vw,vh);
 if(!started){ctx.fillStyle='#d9efdf';ctx.font='700 11px Nunito';ctx.textAlign='center';ctx.fillText('A sunny little neighborhood awaits…',vw/2,vh-38)}
}
function frame(now){const dt=Math.min(.04,(now-last)/1000);last=now;update(dt);draw();requestAnimationFrame(frame)}
updateHud();requestAnimationFrame(frame);
})();
