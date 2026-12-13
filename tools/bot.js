const D=require('../data.js');const {Game}=require('../game.js');
function clear(g){while(g.pendingDiscard.length){const i=g.pendingDiscard[0];const pl=g.players[i];
  const ev=pl.hand.find(c=>c.kind==='event');
  if(ev){const tg=g.eventTargets(ev.event);const city=tg.sort((a,b)=>g.enemyCubes(b)-g.enemyCubes(a))[0];const r=g.playEvent(i,ev.uid,{city,cards:g.eDiscard.slice(0,2).map(b=>b.uid)});if(r.ok)continue;}
  const cnt={};pl.hand.forEach(c=>{if(c.kind==='city'){const k=g.region(c.city);cnt[k]=(cnt[k]||0)+1;}});
  const c=pl.hand.filter(c=>c.kind==='city').sort((a,b)=>cnt[g.region(a.city)]-cnt[g.region(b.city)])[0]||pl.hand[0];g.resolveDiscard(i,c.uid);}}
function thr(g,c){let s=0;for(const f of g.enemyIds){const n=g.cubes[c][f];s+=n===3?12:n===2?4:n;}return s;}
function goal(g){const p=g.cur,c=p.city,dist=g.bfs(c);
  if(g.side==='allies'){ // objective with cards
    for(const o of g.S.objectives){if(g.secured.includes(o))continue;const have=p.hand.filter(k=>k.kind==='city'&&g.region(k.city)===g.region(o)).length;if(have>=g.secureCost())return o;}
    // give cards: if another commander in the same city, plot toward whoever has more of a colour
    if(!g.canLiaison()){const o=g.liaisonOptions()[0];if(o){g.liaison(o.other,o.card.uid,o.dir);}}
  }
  let best=null,bs=-1e9;for(const x of g.S.CITY_IDS){let s=thr(g,x)*1.2-dist[x]*2;if(g.side==='axis'&&x===g.S.capital)s+=2;if(g.side==='allies'&&g.S.objectives.includes(x)&&!g.secured.includes(x))s+=3-dist[x]*0.5;if(s>bs){bs=s;best=x;}}return best;}
function turn(g){let guard=0;
  while(g.phase==='actions'&&g.actions>0&&!g.over&&guard++<20){const p=g.cur,c=p.city;clear(g);
    if(!g.canBig()){g.big();continue;}
    if(g.enemyCubes(c)>0){ if(g.divs[c]===0&&!g.canReinforce()){g.reinforce();continue;} if(!g.canBattle()){g.battle();continue;} }
    if(!g.canRail()&&g.railSupply>6&&Math.random()<.25){g.buildRail(g.railTargets()[0]);continue;}
    const tgt=goal(g);
    if(tgt===c){ if(!g.canHq()&&g.hqs.length<6){g.buildHq();continue;} if(!g.canReinforce()&&g.divs[c]<3){g.reinforce();continue;} break;}
    if(!g.canReinforce()&&g.divs[c]<2){g.reinforce();continue;}
    const tt=g.trainTargets();const dist=g.bfs(tgt);
    if(tt.length){const best=tt.sort((a,b)=>dist[a]-dist[b])[0];if(dist[best]<dist[c]-1){g.train(best,3);continue;}}
    if(!g.canSail()){const st=g.sailTargets().sort((a,b)=>dist[a]-dist[b]);if(st.length&&dist[st[0]]+1<dist[c]){g.sail(st[0],null,3);continue;}}
    const mt=g.moveTargets().sort((a,b)=>dist[a]-dist[b]);
    const keep=(g.enemyCubes(c)>0||g.hasHq(c))?1:0;
    g.move(mt[0],Math.max(0,Math.min(3,g.divs[c]-keep)));
  }
  if(g.over)return;g.endActions();g.drawOne();if(g.over)return;g.drawOne();if(g.over)return;g.finishDraw();clear(g);g.startInvasion();while(g.invadeOne());g.endTurn();}
const N=+process.argv[2]||100;let crash=0;
for(const scen of ['italy','france'])for(const side of ['allies','axis'])for(const lvl of ['recluta','veterano','eroico'])for(const np of [2,4]){
  let w=0,turns=0,R={};
  for(let s=0;s<N;s++){try{const g=new Game({side,scenario:scen,level:lvl,players:np,seed:s*31+np});let t=0;while(!g.over&&t<200){turn(g);t++;}
    let dv=g.divSupply;for(const c of g.S.CITY_IDS)dv+=g.divs[c];if(dv!==20)throw new Error('div leak '+dv);
    for(const f of g.enemyIds){let n=g.supply[f];for(const c of g.S.CITY_IDS){n+=g.cubes[c][f];if(g.cubes[c][f]>3)throw new Error('>3');}if(n!==30)throw new Error('cube leak');}
    if(g.over&&g.over.win)w++;turns+=t;const k=g.over?g.over.key:'timeout';R[k]=(R[k]||0)+1;}catch(e){crash++;if(crash<4)console.log(e.stack.split('\n').slice(0,3).join('|'));}}
  console.log(scen,side,lvl,np,'win%',(w/N*100).toFixed(0),'turns',(turns/N).toFixed(1),JSON.stringify(R));}
console.log('crash',crash);
if(process.argv[3]==='sec'){for(const scen of ['italy','france']){let tot=0,hist={};for(let s=0;s<80;s++){const g=new Game({side:'allies',scenario:scen,level:'recluta',players:4,seed:s});let t=0;while(!g.over&&t<200){turn(g);t++;}tot+=g.secured.length;g.secured.forEach(x=>hist[x]=(hist[x]||0)+1);}console.log(scen,'avg secured',tot/80,hist);}}
