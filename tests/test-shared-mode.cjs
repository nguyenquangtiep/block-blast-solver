const assert=require('node:assert/strict'),S=require('../solver-engine');
const B=['00000000','11011000','11001000','11010011','00000011','00000011','00010010','10010000'].map(r=>[...r].map(c=>c==='1'));
const P=['##|##','#..|###|#..','###|###|###'].map(s=>s.split('|').flatMap((r,i)=>[...r].flatMap((v,j)=>v==='#'?[[i,j]]:[])));
const win={score:24599,target:30000,aids:{single:1,bomb:1,delete:1}};
const out={};for(const mode of ['route','anti-trap']){
 const a=S.adviseAids(B,P,mode,win.aids,'accurate',win);out[mode]=a;
 assert.equal(a.recommended,'bomb');assert(a.options.every(o=>o.found));
}
for(let i=0;i<4;i++){
 const a=out.route.options[i],b=out['anti-trap'].options[i];
 for(const k of ['antiChecked','antiRanked'])assert.equal(a.result.route.search[k],b.result.route.search[k]);
 for(const k of ['tier','hardBand','openBand'])assert.equal(a.result.route.anti[k],b.result.route.anti[k]);
 const m=S.openRun(a.result.final_board,200,10,null,'anti-trap');
 assert(Math.abs(a.routeRun.points-m.points*m.openGames/m.games)<1e-7);
 assert.equal(a.routeRun.turns,m.turns);
}
assert.deepEqual(out['anti-trap'].options.map(o=>o.totalHundreds),[0,1400,2400,1200]);
assert.deepEqual(out.route.options.map(o=>o.totalHundreds),[0,1300,2400,500]);
console.log('SHARED ANTI-RISK / DIFFERENT MEAN PASS');
