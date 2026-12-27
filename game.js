/* SHADOW QUEST — complete canvas RPG */
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d'),ui=document.getElementById('ui');
const W=960,H=540,T=32;
ctx.imageSmoothingEnabled=false;
let mode='menu',last=0,keys={},touch={x:0,y:0},menuCursor=0,dialogue=null,shop=false,inv=false,paused=false,muted=false,victory=false,credits=false;
const SAVE='shadowQuestSaveV1';
const names={village:'Eldoria Village',forest:'Whispering Forest',dungeon:'Forgotten Dungeon',castle:'The Dark Castle'};
const p={x:280,y:380,w:22,h:26,face:'down',hp:100,maxHp:100,atk:12,def:2,spd:170,lv:1,xp:0,xpNext:80,coins:35,potions:2,mana:2,weapon:'Iron Sword',armor:'Leather Vest',keys:0,shield:false,attackCd:0,spinCd:0,shieldCd:0,invuln:0,anim:0,dead:false};
let area='village', enemies=[],projectiles=[],effects=[],chests=[],npcs=[],walls=[],decor=[],doors=[],switches=[],resources=[],quest='',boss=null;
const questState={main:0,slime:false,supply:false,artifact:false,rescue:false,kill:false};
const state={kills:0,defeatedGuardian:false,defeatedKing:false,forestMini:false,toast:'',toastTime:0};
const locked={dungeon:true,castle:true};

function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function text(s,x,y,size=18,c='#fff',align='left'){ctx.fillStyle=c;ctx.font=`bold ${size}px monospace`;ctx.textAlign=align;ctx.fillText(s,x,y)}
function coll(a,b){return a.x<a.w+b.x&&a.x+a.w>b.x&&a.y<a.h+b.y&&a.y+a.h>b.y}
function solid(x,y,w,h){for(const r of walls)if(x+r.x&&false)return true; // handled separately
}
function blocked(x,y,w=p.w,h=p.h){
  if(x<16||y<16||x+w>W-16||y+h>H-16)return true;
  for(const r of walls)if(x+w>r.x&&x<r.x+r.w&&y+h>r.y&&y<r.y+r.h)return true;
  return false;
}
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function save(auto=false){try{localStorage.setItem(SAVE,JSON.stringify({p,area,questState,state,locked}));if(auto)return true;toast('Game saved',true)}catch(e){toast('Storage unavailable',true)}}
function load(){try{const d=JSON.parse(localStorage.getItem(SAVE));if(!d)return false;Object.assign(p,d.p);Object.assign(questState,d.questState);Object.assign(state,d.state);Object.assign(locked,d.locked);area=d.area||'village';buildArea();mode='play';toast('Adventure continued');return true}catch(e){return false}}
function newGame(){Object.assign(p,{x:280,y:380,w:22,h:26,face:'down',hp:100,maxHp:100,atk:12,def:2,spd:170,lv:1,xp:0,xpNext:80,coins:35,potions:2,mana:2,weapon:'Iron Sword',armor:'Leather Vest',keys:0,shield:false,attackCd:0,spinCd:0,shieldCd:0,invuln:0,anim:0,dead:false});area='village';Object.assign(questState,{main:0,slime:false,supply:false,artifact:false,rescue:false,kill:false});Object.assign(state,{kills:0,defeatedGuardian:false,defeatedKing:false,forestMini:false,toast:'',toastTime:0});Object.assign(locked,{dungeon:true,castle:true});buildArea();mode='play';dialogue={speaker:'Queen Elara',lines:['Adventurer, the Heart of Light has fallen silent.','Find the Sage beyond the village and begin the pilgrimage.','The forest road lies north.'],i:0}}

function wall(x,y,w,h,c='#38403c'){walls.push({x,y,w,h,c})}
function npc(id,x,y,name,color,lines,questId){npcs.push({id,x,y,w:20,h:24,name,color,lines,questId})}
function chest(x,y,item,amount=1,hidden=false){chests.push({x,y,w:26,h:22,item,amount,open:false,hidden})}
function enemy(type,x,y,boss=false){const data={slime:{name:'Forest Slime',hp:28,atk:5,spd:52,color:'#75c95b',xp:18,coin:8,r:12},wolf:{name:'Wild Wolf',hp:38,atk:7,spd:88,color:'#b9a58a',xp:24,coin:10,r:13},skeleton:{name:'Skeleton Warrior',hp:62,atk:10,spd:55,color:'#d9d2b4',xp:35,coin:16,r:14},mage:{name:'Dark Mage',hp:48,atk:9,spd:44,color:'#9e62cf',xp:40,coin:18,r:14},knight:{name:'Shadow Knight',hp:110,atk:15,spd:48,color:'#5e5272',xp:55,coin:28,r:16},guardian:{name:'Corrupted Guardian',hp:260,atk:15,spd:58,color:'#4d8c73',xp:220,coin:100,r:28},king:{name:'Shadow King',hp:420,atk:18,spd:62,color:'#33284d',xp:500,coin:250,r:30}}[type];enemies.push({type,x,y,w:data.r*2,h:data.r*2,hp:data.hp,maxHp:data.hp,atk:data.atk,spd:data.spd,color:data.color,name:data.name,xp:data.xp,coin:data.coin,r:data.r,boss,cool:0,phase:1,angle:0,dead:false,death:0})}

function buildArea(){walls=[];npcs=[];chests=[];doors=[];switches=[];resources=[];projectiles=[];effects=[];enemies=[];decor=[];
 if(area==='village'){tileArea('#8eb66d');
  for(let i=0;i<12;i++)decor.push({type:'house',x:[50,120,650,720,780,50,820][i%7],y:[70,70,70,70,160,280,320][i%7]});
  wall(40,40,180,95,'#8b5a3c');wall(225,40,105,95,'#8b5a3c');wall(650,40,230,95,'#8b5a3c');wall(50,230,150,80,'#8b5a3c');wall(760,230,150,95,'#8b5a3c');
  wall(420,35,120,12);wall(420,493,120,12);wall(15,180,12,180);wall(935,180,12,180);
  npc('elder',445,150,'Sage Rowan','#d9a441',['Rowan: The Heart was corrupted by the Shadow King.','Rowan: Travel north, seek the artifact in the forest.','Rowan: Three seal keys will open the castle.'], 'main');
  npc('queen',515,150,'Queen Elara','#c88bca',['Elara: Eldoria remembers your courage.','Elara: Bring supplies back from the forest.'], 'supply');
  npc('merchant',700,150,'Merchant Brann','#e6c06c',['Brann: Iron and herbs—fair trades for heroes.']);
  npc('guard',380,400,'Captain Vale','#77a9d8',['Vale: Wolves gather near the old bridge.','Vale: Defeat the mini-boss in the forest.'],'kill');
  npc('healer',160,325,'Mira','#f1b0a8',['Mira: Rest, and let the light mend you.']);
  chest(130,130,'coin',20,true);chest(850,430,'potion',1,true);
  doors.push({x:470,y:505,w:40,h:20,to:'forest',name:'North Forest Road'});
 } else if(area==='forest'){tileArea('#477d46');
  // river and bridges
  wall(390,0,90,H,'#315f78');for(let y=0;y<H;y+=32)decor.push({type:'reeds',x:405+((y*7)%60),y});
  for(let x=375;x<495;x+=32)for(let y of [155,300])decor.push({type:'bridge',x,y});
  for(let i=0;i<32;i++){if(i%5!==0)wall((i%8)*110+15,Math.floor(i/8)*125+25,58,58,'#2d5532')}
  doors.push({x:470,y:0,w:40,h:24,to:'village',name:'Eldoria'});doors.push({x:470,y:516,w:40,h:24,to:'dungeon',name:'Dungeon Gate'});
  enemy('slime',620,160);enemy('slime',770,220);enemy('wolf',650,390);enemy('wolf',820,430);enemy('wolf',230,330);
  if(!state.forestMini)enemy('wolf',530,80,true);
  chest(155,100,'potion',2);chest(820,90,'coin',40,true);chest(230,450,'supplies',1,true);
  resources.push({x:300,y:190,item:'herb'});resources.push({x:760,y:350,item:'herb'});
  npc('ranger',250,180,'Forest Ranger','#82c8a1',['Ranger: The guardian has cursed this grove.','Ranger: Defeat the corrupted beast west of the bridge.'],'artifact');
 } else if(area==='dungeon'){tileArea('#62616d');
  wall(0,0,W,25,'#383842');wall(0,H-25,W,25,'#383842');wall(0,0,25,H,'#383842');wall(935,0,25,H,'#383842');
  wall(260,25,25,180);wall(260,205,150,25);wall(520,25,25,150);wall(520,175,180,25);wall(520,175,25,150);wall(320,360,25,155);
  switches.push({x:620,y:390,on:false});chests.push({x:820,y:80,w:26,h:22,item:'ancient key',open:false,amount:1,hidden:false});
  doors.push({x:470,y:516,w:40,h:24,to:'forest',name:'Forest'});doors.push({x:470,y:0,w:40,h:24,to:'castle',name:'Dark Castle',locked:true});
  enemy('skeleton',700,120);enemy('skeleton',800,300);enemy('mage',620,270);enemy('skeleton',180,380);
  enemy('guardian',700,420,true);
  chest(100,90,'coin',60);chest(850,430,'armor',1);
 } else {tileArea('#4b435d');
  wall(0,0,W,25,'#292338');wall(0,H-25,W,25,'#292338');wall(0,0,25,H,'#292338');wall(935,0,25,H,'#292338');
  wall(220,25,25,220);wall(220,245,220,25);wall(440,245,25,180);wall(680,25,25,220);wall(680,245,180,25);
  doors.push({x:470,y:516,w:40,h:24,to:'dungeon',name:'Dungeon'});
  enemy('knight',330,380);enemy('knight',550,130);enemy('mage',760,390);enemy('skeleton',750,150);enemy('skeleton',420,330);
  enemy('king',480,120,true);chest(90,90,'weapon',1);chest(850,420,'potion',3);
 }
 p.x=Math.max(30,Math.min(W-60,p.x));p.y=Math.max(30,Math.min(H-60,p.y));
}
function tileArea(base){rect(0,0,W,H,base);ctx.globalAlpha=.12;for(let y=0;y<H;y+=32)for(let x=0;x<W;x+=32){rect(x+(y/32%2)*8,y,18,18,(x+y)%64?'#fff':'#000')}ctx.globalAlpha=1}

function toast(s,saveNow=false){state.toast=s;state.toastTime=3;if(saveNow)setTimeout(save,0)}
function levelUp(){p.lv++;p.maxHp+=18;p.hp=p.maxHp;p.atk+=4;p.def+=1;p.xp-=p.xpNext;p.xpNext=Math.floor(p.xpNext*1.35);toast(`Level ${p.lv}!`)}
function reward(e){p.xp+=e.xp;p.coins+=e.coin;state.kills++;toast(`${e.name} defeated · +${e.xp} XP · +${e.coin} coins`);if(p.xp>=p.xpNext)levelUp();if(e.type==='guardian'){state.defeatedGuardian=true;p.keys++;locked.castle=false;toast('Ancient Key obtained — the castle is open');questState.main=2}if(e.type==='king'){state.defeatedKing=true;mode='victory'}}

function update(dt){if(mode!=='play'||paused||dialogue||shop||inv)return;
 p.attackCd=Math.max(0,p.attackCd-dt);p.spinCd=Math.max(0,p.spinCd-dt);p.shieldCd=Math.max(0,p.shieldCd-dt);p.invuln=Math.max(0,p.invuln-dt);state.toastTime-=dt;
 let dx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0)+(touch.x||0),dy=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0)+(touch.y||0);let l=Math.hypot(dx,dy);if(l){dx/=l;dy/=l;if(Math.abs(dx)>Math.abs(dy))p.face=dx>0?'right':'left';else p.face=dy>0?'down':'up';let nx=p.x+dx*p.spd*dt,ny=p.y+dy*p.spd*dt;if(!blocked(nx,p.y))p.x=nx;if(!blocked(p.x,ny))p.y=ny;p.anim+=dt*10}
 p.shield=false;
 for(const d of doors){if(coll(p,{x:d.x,y:d.y,w:d.w,h:d.h})){if(d.locked&&!d.unlocked&&locked[d.name==='Dark Castle'?'castle':'castle']){toast('The castle seal requires the Guardian’s key');continue}transition(d.to)}}
 for(const c of chests){if(!c.hidden||dist(p,c)<70){if(!c.open&&dist(p,c)<42&&keys.e)openChest(c)}}
 for(const r of resources)if(dist(p,r)<28&&keys.e){r.got=true;p.potions++;toast('Moon herb gathered');save(true)}
 for(const s of switches)if(dist(p,s)<35&&keys.e&&!s.on){s.on=true;toast('Rune switch activated');for(const w of walls)if(w.door)w.hidden=true}
 for(const n of npcs)if(dist(p,n)<42&&keys.e)talk(n);
 for(const e of enemies){if(e.dead){e.death-=dt;continue}let d=dist(p,e);if(d<260){let ex=(p.x-e.x)/Math.max(d,1),ey=(p.y-e.y)/Math.max(d,1);if(d>35||e.type==='mage'||e.boss){if(!e.boss||d>55){let nx=e.x+ex*e.spd*dt,ny=e.y+ey*e.spd*dt;if(!blocked(nx,e.y,e.w,e.h))e.x=nx;if(!blocked(e.x,ny,e.w,e.h))e.y=ny}}e.cool-=dt;if(d< (e.type==='mage'?260:38)&&e.cool<=0){if(e.type==='mage'){projectiles.push({x:e.x,y:e.y,vx:ex*150,vy:ey*150,r:5,life:3,atk:e.atk});e.cool=1.8}else meleeEnemy(e);}}
 }
 for(let i=projectiles.length-1;i>=0;i--){let q=projectiles[i];q.x+=q.vx*dt;q.y+=q.vy*dt;q.life-=dt;if(q.life<0||blocked(q.x,q.y,10,10)){projectiles.splice(i,1);continue}if(dist(p,q)<18){hurt(q.atk);projectiles.splice(i,1)}}
 if(keys[' ']&&p.attackCd<=0)attack();if(keys.q&&p.spinCd<=0)spin();if(keys.f&&p.shieldCd<=0)shield();keys.e=false;keys[' ']=false;keys.q=false;keys.f=false;
}
function transition(to){area=to;if(to==='dungeon'&&p.keys<1&&locked.dungeon){}p.x=to==='village'?470:470;p.y=to==='forest'||to==='dungeon'||to==='castle'?500:70;buildArea();save(true)}

function talk(n){let line=n.lines[0];if(n.questId==='main'){if(questState.main===0){dialogue={speaker:n.name,lines:['Sage Rowan: Recover the ancient forest artifact.','Quest accepted: The Broken Seal','Ranger will guide you near the northern road.'],i:0};questState.main=1}else if(state.defeatedGuardian){dialogue={speaker:n.name,lines:['The Guardian’s key carries the crown seal.','Return to the castle and confront the Shadow King.'],i:0}}else dialogue={speaker:n.name,lines:n.lines,i:0}}
 else if(n.questId==='supply'&&questState.main>=1){dialogue={speaker:n.name,lines:['Elara: A forager dropped supplies near the forest’s eastern chest.','Quest: Missing Supplies — find the small herb satchel.'],i:0};quest='Missing Supplies'}
 else if(n.questId==='kill'){dialogue={speaker:n.name,lines:['Vale: Thin the forest packs. Defeat 6 creatures.'],i:0};quest='Monster Hunt'}
 else if(n.questId==='artifact'){dialogue={speaker:n.name,lines:['Ranger: The mini-boss guards the old artifact.','Defeat it, then return to the Sage.'],i:0}}
 else dialogue={speaker:n.name,lines:n.lines,i:0};
}
function openChest(c){c.open=true;if(c.item==='coin')p.coins+=c.amount;if(c.item==='potion')p.potions+=c.amount;if(c.item==='supplies'){questState.supply=true;quest='Missing Supplies complete!'}if(c.item==='ancient key'){p.keys++;locked.castle=false}if(c.item==='weapon'){p.weapon='Moon Blade';p.atk+=8}if(c.item==='armor'){p.armor='Rune Plate';p.def+=4}toast(c.item==='coin'?`Opened · +${c.amount} coins`:`Obtained ${c.item}`);save(true)}

function attack(){p.attackCd=.38;effects.push({x:p.x,y:p.y,type:'slash',life:.18});let x=p.x+(p.face==='right'?28:p.face==='left'?-28:0),y=p.y+(p.face==='down'?28:p.face==='up'?-28:0);for(const e of enemies){if(!e.dead&&coll({x:x-20,y:y-20,w:40,h:40},e)){e.hp-=p.atk+Math.floor(Math.random()*5);effects.push({x:e.x,y:e.y,type:'hit',life:.25});if(e.hp<=0)defeat(e)}}}
function spin(){p.spinCd=5;effects.push({x:p.x,y:p.y,type:'spin',life:.35});for(const e of enemies){if(!e.dead&&dist(p,e)<70){e.hp-=p.atk*1.5;effects.push({x:e.x,y:e.y,type:'hit',life:.25});if(e.hp<=0)defeat(e)}}toast('Spinning Strike')}
function shield(){p.shieldCd=8;p.shield=true;p.shieldTime=.8;toast('Shield active')}
function meleeEnemy(e){let dmg=Math.max(1,e.atk-p.def*(p.shield?.5:1));hurt(dmg)}
function hurt(dmg){if(p.invuln>0)return;p.hp-=Math.max(1,Math.round(dmg));p.invuln=.55;effects.push({x:p.x,y:p.y,type:'hit',life:.25});if(p.hp<=0){p.dead=true;mode='gameover'}}
function defeat(e){if(e.dead)return;e.dead=true;e.death=.45;reward(e)}

function draw(){ctx.clearRect(0,0,W,H);ctx.save();if(area==='village')drawVillage();else if(area==='forest')drawForest();else if(area==='dungeon')drawDungeon();else drawCastle();drawObjects();drawPlayer();drawEnemies();drawEffects();drawHUD();ctx.restore();if(mode==='menu')drawMenu();else if(mode==='gameover')drawOverlay('THE LIGHT FADES','Try Again','New Game');else if(mode==='victory')drawVictory();else if(credits)drawCredits();if(paused&&!dialogue&&!shop&&!inv)drawOverlay('PAUSED','Resume','Main Menu');if(dialogue)drawDialogue();if(shop)drawShop();if(inv)drawInventory();}
function drawVillage(){tileArea('#8eb66d');for(const r of walls)wallDraw(r);drawHouse(40,40,180,95,'#8b5a3c','#4e392c');drawHouse(225,40,105,95,'#5f6f45','#33472a');drawHouse(650,40,230,95,'#9a6745','#5a3b2a');drawHouse(50,230,150,80,'#6f7650','#3e4632');drawHouse(760,230,150,95,'#80546c','#4d3445');rect(430,290,100,75,'#b79a66');rect(455,290,50,75,'#d5c18a');rect(470,320,20,45,'#7ba4a8');}
function drawForest(){tileArea('#477d46');rect(390,0,90,H,'#315f78');for(let y=0;y<H;y+=32){ctx.fillStyle='#77a85d';ctx.fillRect(395,y+10,8,18);ctx.fillRect(470,y+5,10,22)}for(let x=375;x<495;x+=32)for(let y of [155,300]){rect(x,y,32,64,'#9c7450');for(let i=0;i<32;i+=8)rect(x+i,y,3,64,'#604a32')}for(const r of walls)if(r.w===58)drawTree(r.x,r.y,r.w,r.h);for(const r of walls)if(r.w!==58&&r.w!==90)wallDraw(r)}
function drawDungeon(){tileArea('#62616d');for(const r of walls)wallDraw(r);for(let y=50;y<H;y+=64)for(let x=40;x<W;x+=64){ctx.fillStyle='#73737e';ctx.fillRect(x,y,28,28);ctx.fillStyle='#555561';ctx.fillRect(x+28,y+28,28,28)}for(const s of switches){rect(s.x,s.y,24,24,s.on?'#66e69a':'#5b4e43');ctx.fillStyle=s.on?'#aaffcc':'#d69f55';ctx.fillRect(s.x+7,s.y+7,10,10)}}
function drawCastle(){tileArea('#4b435d');for(const r of walls)wallDraw(r);rect(430,40,100,180,'#332e42');for(let y=40;y<220;y+=40){rect(440,y,80,28,'#625a78');ctx.fillStyle='#201d2d';ctx.fillRect(455,y+8,50,12)}for(const r of walls)if(r.w===25||r.h===25)ctx.fillStyle='#292338';}
function wallDraw(r){rect(r.x,r.y,r.w,r.h,r.c||'#383842')}
function drawHouse(x,y,w,h,c,roof){rect(x,y,w,h,c);rect(x,y,w,14,roof);rect(x+w/2-12,y+45,24,38,'#4a3024');rect(x+10,y+25,24,20,'#7bb8b2');rect(x+10,y+25,2,20,'#bfe9df')}
function drawTree(x,y,w,h){rect(x+w/2-5,y+h/2-5,10,35,'#4d3425');ctx.fillStyle='#2f6a38';ctx.beginPath();ctx.arc(x+w/2,y+h/3,w*.55,0,7);ctx.fill();ctx.fillStyle='#519d51';ctx.beginPath();ctx.arc(x+w*.35,y+h*.35,12,0,7);ctx.fill()}
function drawObjects(){for(const d of doors){rect(d.x,d.y,d.w,d.h,d.locked&&locked.castle&&area==='dungeon'?'#5d443d':'#cfaa66');text(d.name,d.x+d.w/2,d.y-5,11,'#eee','center')}for(const c of chests){rect(c.x,c.y,c.w,c.h,c.open?'#60462f':'#a86f38');ctx.fillStyle=c.open?'#3e2d22':'#d9ae52';ctx.fillRect(c.x+3,c.y+4,c.w-6,5)}for(const r of resources)if(!r.got){rect(r.x,r.y,16,18,'#77b58b');ctx.fillStyle='#b9e7a1';ctx.fillRect(r.x+5,r.y-6,6,12)}for(const n of npcs){ctx.fillStyle=n.color;ctx.fillRect(n.x,n.y,n.w,n.h);ctx.fillStyle='#f2c69a';ctx.fillRect(n.x+5,n.y-6,10,8);ctx.fillStyle='#25202a';ctx.fillRect(n.x+(n.x%2?2:12),n.y-3,3,3);if(dist(p,n)<42){ctx.fillStyle='#fff6a5';ctx.fillRect(n.x+7,n.y-18,8,8);text('E',n.x+11,n.y-10,11,'#333','center')}}}
function drawPlayer(){let x=p.x,y=p.y;if(p.dead)return;ctx.fillStyle=p.shield?'#68bfe0':'#d9ae76';ctx.fillRect(x,y+8,p.w,p.h-8);ctx.fillStyle='#3b7d60';ctx.fillRect(x+2,y+12,p.w-4,14);ctx.fillStyle='#e2b98e';ctx.fillRect(x+5,y,p.w-10,10);ctx.fillStyle='#5d3d2e';ctx.fillRect(x+3,y,p.w-6,4);ctx.fillStyle='#1d1d25';ctx.fillRect(x+(p.face==='left'?3:p.face==='right'?13:7),y+4,3,3);ctx.fillStyle='#f2e8c9';ctx.fillRect(p.face==='right'?x+p.w:x-6,y+14,6,18);}
function drawEnemies(){for(const e of enemies){if(e.dead&&e.death<=0)continue;if(e.dead)e.death-=.016;ctx.globalAlpha=e.dead?Math.max(0,e.death/.45):1;ctx.fillStyle=e.color;ctx.beginPath();ctx.arc(e.x+e.w/2,e.y+e.h/2,e.r,0,7);ctx.fill();ctx.fillStyle='#201828';ctx.fillRect(e.x+e.w/2-7,e.y+e.h/2-5,4,4);ctx.fillRect(e.x+e.w/2+3,e.y+e.h/2-5,4,4);if(e.boss){ctx.fillStyle='#7b2c38';ctx.fillRect(e.x-15,e.y-e.r-16,e.r*2+30,7);ctx.fillStyle='#e4a05d';ctx.fillRect(e.x-15,e.y-e.r-16,(e.r*2+30)*e.hp/e.maxHp,7)}else if(dist(p,e)<220){ctx.fillStyle='#4a2028';ctx.fillRect(e.x,e.y-10,e.w,5);ctx.fillStyle='#dd6654';ctx.fillRect(e.x,e.y-10,e.w*e.hp/e.maxHp,5)}ctx.globalAlpha=1}}
function drawEffects(){for(let i=effects.length-1;i>=0;i--){const f=effects[i];f.life-=.016;ctx.strokeStyle=f.type==='hit'?'#ffe6a4':'#f2f0a0';ctx.lineWidth=4;if(f.type==='slash')ctx.strokeRect(f.x-24,f.y-24,48,48);else if(f.type==='spin'){ctx.beginPath();ctx.arc(f.x+11,f.y+13,55*(1-f.life/.35),0,7);ctx.stroke()}else {ctx.fillStyle='#fff';ctx.fillRect(f.x-5,f.y-5,10,10)}if(f.life<=0)effects.splice(i,1)}}

function drawHUD(){rect(12,12,230,92,'rgba(20,22,32,.9)');text(`LV ${p.lv}  ${p.weapon}`,24,34,14,'#f1d58a');ctx.fillStyle='#42202a';ctx.fillRect(24,44,180,12);ctx.fillStyle='#d95e54';ctx.fillRect(24,44,180*p.hp/p.maxHp,12);text(`${Math.ceil(p.hp)} / ${p.maxHp}`,24,70,12,'#fff');ctx.fillStyle='#263b55';ctx.fillRect(24,74,180,9);ctx.fillStyle='#6da5d5';ctx.fillRect(24,74,180*p.xp/p.xpNext,9);text(`Q Spin ${p.spinCd.toFixed(1)}s`,24,99,11,'#e8d8ff');text(`F Shield ${p.shieldCd.toFixed(1)}s`,128,99,11,'#bdeaff');rect(W-180,12,168,48,'rgba(20,22,32,.9)');text(`◉ ${p.coins}  ◇ ${p.potions}`,W-168,34,14,'#f1d58a');text(names[area],W-168,50,12,'#bde8c7');rect(W-210,68,198,36,'rgba(20,22,32,.86)');text(quest||mainQuest(),W-198,91,11,'#fff','left');if(state.toastTime>0){rect(W/2-180,8,360,38,'rgba(25,22,29,.92)');text(state.toast,W/2,32,12,'#fff','center')}}
function mainQuest(){if(questState.main===0)return 'Main: Speak with Sage Rowan';if(questState.main===1)return 'Main: Defeat the Forest Guardian';if(questState.main===2)return 'Main: Enter the Dark Castle';if(state.defeatedKing)return 'Victory: The kingdom is saved';return 'Main: Defeat the Shadow King'}

function drawMenu(){rect(0,0,W,H,'#171a28');ctx.globalAlpha=.25;for(let i=0;i<18;i++){rect(i*61,80+(i%5)*75,40,40,i%2?'#5a6d82':'#4d3f66')}ctx.globalAlpha=1;rect(250,80,460,380,'rgba(11,13,24,.92)');text('SHADOW QUEST',480,150,44,'#e4ca75','center');text('THE LOST KINGDOM',480,180,20,'#99bfb2','center');const choices=['NEW GAME',localStorage.getItem(SAVE)?'CONTINUE GAME':'CONTINUE — NONE','AUDIO: '+(muted?'MUTE':'ON'),'CONTROLS'];choices.forEach((s,i)=>{text(s,480,260+i*48,18,i===menuCursor?'#ffe58a':'#ddd','center')});text('WASD/Arrows Move · Space Attack · Q Spin · F Shield · E Interact',480,430,11,'#9da5b5','center')}
function drawOverlay(title,a,b){rect(0,0,W,H,'rgba(10,10,18,.82)');text(title,480,190,34,'#e5cf82','center');text(a,480,300,20,menuCursor===0?'#ffe58a':'#ddd','center');text(b,480,350,20,menuCursor===1?'#ffe58a':'#ddd','center')}
function drawVictory(){rect(0,0,W,H,'#171a28');text('THE SHADOW IS BROKEN',480,150,38,'#e7ce72','center');text('Eldoria begins to shine again.',480,210,20,'#d8efe3','center');text('Your name will be sung through the kingdom.',480,245,16,'#bfcdd0','center');text('ENTER — View Credits',480,330,18,'#ffe58a','center')}
function drawCredits(){rect(0,0,W,H,'#11131e');text('SHADOW QUEST',480,120,36,'#e7ce72','center');text('The Lost Kingdom',480,150,18,'#9bb4aa','center');['Design & Code — Adventurer Studio','Art — Pixel & Crystal Workshop','Story — The Eldorian Scribes','QA — The Night Watch','Music — The Silent Hearth','Thank you for playing','Press Escape to return to menu'].forEach((s,i)=>text(s,480,210+i*38,14,i===6?'#ffe58a':'#ddd','center'))}
function drawDialogue(){rect(130,380,700,130,'rgba(18,18,30,.97)');text(dialogue.speaker,155,410,16,'#e7cf82');text(dialogue.lines[dialogue.i]||'',155,445,15,'#fff');text('E / Enter — continue',730,490,11,'#9da9b5','right')}
function drawShop(){rect(180,80,600,390,'rgba(15,17,28,.98)');text('BRANN’S MERCHANT',480,115,24,'#e5ca79','center');text(`Coins: ${p.coins}`,480,145,14,'#fff','center');const items=[['Health Potion',30,'potion'],['Moon Sword',180,'sword'],['Rune Armor',220,'armor']];items.forEach((q,i)=>{text(`${q[0]} — ${q[1]} coins`,220,200+i*55,16,i===menuCursor?'#ffe58a':'#ddd');text(i===0?'Restores 50 HP':i===1?'+8 attack':'+5 defense',650,200+i*55,12,'#9db0a9','right')});text('Escape / I — close',480,430,12,'#9da9b5','center')}
function drawInventory(){rect(180,55,600,430,'rgba(15,17,28,.98)');text('ADVENTURER',480,88,24,'#e5ca79','center');text(`Level ${p.lv}  HP ${p.hp}/${p.maxHp}  ATK ${p.atk+p.weapon==='Moon Blade'*8}  DEF ${p.def}`,480,120,13,'#fff','center');text(`Weapon: ${p.weapon}`,210,160,15,'#ddd');text(`Armor: ${p.armor}`,210,185,15,'#ddd');text(`Potions: ${p.potions}`,210,220,15,'#b7e6aa');text(`Mana Potions: ${p.mana}`,210,245,15,'#91bde2');text(`Ancient Keys: ${p.keys}`,210,270,15,'#e7ca72');text('Items',210,320,16,'#e5ca79');text('1  Use Health Potion',210,350,15,'#fff');text('Escape / I — close',480,455,12,'#9da9b5','center')}

function inputKey(e,down){let k=e.key.length===1?e.key.toLowerCase():e.key;if(down)keys[k]=true;if(!down)keys[k]=false;if(!down)return;if(mode==='menu'){if(k==='arrowdown'||k==='s')menuCursor=(menuCursor+1)%4;if(k==='arrowup'||k==='w')menuCursor=(menuCursor+3)%4;if(k==='enter'||k===' ')selectMenu();return}if(k==='escape'||k==='i'){if(credits){credits=false;mode='menu'}else if(dialogue){}else if(shop)shop=false;else if(inv)inv=false;else if(k==='i')inv=!inv;else paused=!paused;return}if(dialogue&&(k==='e'||k==='enter'||k===' ')){dialogue.i++;if(dialogue.i>=dialogue.lines.length)dialogue=null;return}if(shop){if(k==='arrowdown'||k==='s')menuCursor=(menuCursor+1)%3;if(k==='arrowup'||k==='w')menuCursor=(menuCursor+3)%3;if(k==='enter'||k===' '){buy(menuCursor)}return}if(inv&&k==='1'){if(p.potions>0&&p.hp<p.maxHp){p.potions--;p.hp=Math.min(p.maxHp,p.hp+50);toast('Potion used')}return}if(mode==='gameover'||mode==='victory'){if(k==='enter')mode==='victory'?(credits=true):(newGame());return}if(k==='m')muted=!muted;if(k==='p')save(true)}
function selectMenu(){if(menuCursor===0)newGame();if(menuCursor===1&&load()){}if(menuCursor===2)muted=!muted;if(menuCursor===3)toast('Controls on screen')}
function buy(i){const a=[[30,'potion'],[180,'sword'],[220,'armor']][i];if(p.coins<a[0])return toast('Not enough coins');p.coins-=a[0];if(i===0)p.potions++;if(i===1){p.weapon='Moon Sword';p.atk+=8}if(i===2){p.armor='Rune Armor';p.def+=5};toast('Purchase complete');save(true)}

window.addEventListener('keydown',e=>inputKey(e,true));window.addEventListener('keyup',e=>inputKey(e,false));
function makeMobile(){const el=document.createElement('div');el.id='mobile';el.innerHTML=`<div id=joy><i></i></div><div id=actions><button data-a=attack>A</button><button data-a=spin>Q</button><button data-a=shield>F</button><button data-a=interact>E</button><button data-a=inv>I</button></div>`;document.body.appendChild(el);const joy=el.querySelector('#joy'),knob=joy.querySelector('i');let joyId=null,center={x:0,y:0};joy.addEventListener('pointerdown',e=>{joyId=e.pointerId;let r=joy.getBoundingRect();center={x:r.left+r.width/2,y:r.top+r.height/2};joy.setPointerCapture(e.pointerId)});joy.addEventListener('pointermove',e=>{if(e.pointerId!==joyId)return;let dx=e.clientX-center.x,dy=e.clientY-center.y,l=Math.hypot(dx,dy);if(l>35){dx=dx/l*35;dy=dy/l*35}knob.style.transform=`translate(${dx}px,${dy}px)`;touch.x=dx/35;touch.y=dy/35});joy.addEventListener('pointerup',()=>{joyId=null;touch.x=0;touch.y=0;knob.style.transform=''});el.querySelectorAll('button').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();let a=b.dataset.a;if(a==='attack')keys[' ']=true;if(a==='spin')keys.q=true;if(a==='shield')keys.f=true;if(a==='interact')keys.e=true;if(a==='inv')inputKey({key:'i'},true)}));}
makeMobile();
function loop(t){let dt=Math.min(.033,(t-last)/1000||0);last=t;update(dt);draw();requestAnimationFrame(loop)}buildArea();requestAnimationFrame(loop);
