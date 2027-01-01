// The race must pick the same end board as 200 games for every board, alone and split between workers.
// node tests/test-all-boards.js [shard] [shards]
const assert=require('node:assert/strict');
const S=require('../solver-engine'),cases=require('./dealer-turns.json');
const [shard,shards]=[Number(process.argv[2]||0),Number(process.argv[3]||1)];
const P=t=>t.split('|').flatMap((r,i)=>[...r].flatMap((c,j)=>c==='#'?[[i,j]]:[])),B=(a,on='#')=>a.map(r=>[...r].map(c=>c===on));
const win={score:19000,target:30000,aids:{single:3,bomb:3,delete:3}};
const key=o=>[o.points,o.routeRun,o.result.route.open,o.result.route.order,o.result.final_board];
const check=(name,b,p,aid)=>{
 const run=search=>S.adviseOption(b,p,'route',aid,search,win),full=run('exhaustive-total'),race=run('accurate');
 const f=S.allFinals(b,p,aid),q=race.result.route.search;
 assert(!q.limited);assert.equal(q.eligible,f.kept||f.total);assert.equal(q.estimated,q.eligible);
 assert.equal(full.result.route.search.simulated,q.eligible);
 assert.deepEqual(key(race),key(full),name+' same pick');
 const split=S.adviseMerge([0,1,2].map(i=>run('part:'+i+':3')));
 assert.deepEqual(key(split),key(full),name+' same pick in parts');assert.equal(split.result.route.search.eligible,q.eligible);
 console.log('SAME PICK',name,q.eligible+' boards',q.simulated+' played in full',race.points,race.routeRun.points);
 return race;
};
const jobs=[
 // 1,418 Nhét boards: a 300-point move wins on total (V55 missed it)
 ()=>{const o=check('1418 nhét',B(['10001101','00001110','01111110','00000000','10001110','11111110','11100001','11100000'],'1'),['##','###|.#.|.#.','#.|##'].map(P),'single');
  assert.equal(o.points,611);assert.equal(o.routeRun.points,1617);assert.equal(o.result.route.value,2200);},
 ...[[0,'single'],[4,'single'],[0,'none'],[2,'delete'],[0,'bomb'],[6,'single']].map(([i,aid])=>()=>{const d=cases[i];check('turn '+i+' '+aid,B(d.board),d.tray.map(P),aid);})];
jobs.forEach((job,i)=>{if(i%shards===shard)job();});
console.log('ALL BOARDS PASS');
