const assert=require('node:assert/strict');
const S=require('../solver-engine'),cases=require('./dealer-turns.json');
const B=a=>a.map(r=>[...r].map(c=>c==='#')),P=t=>t.split('|').flatMap((r,i)=>[...r].flatMap((c,j)=>c==='#'?[[i,j]]:[]));
const run=(i,aid,mode='accurate')=>{const d=cases[i],b=B(d.board),p=d.tray.map(P),w={score:20000,target:30000,aids:{single:3,bomb:3,delete:3}};
 const o=S.adviseOption(b,p,'route',aid,mode,w),q=o.result.route.search,f=S.allFinals(b,p,aid);
 assert(o.found);assert.equal(q.total,f.total);assert.equal(q.eligible,f.kept||f.total);assert.equal(q.estimated,q.eligible);assert(q.simulated>=q.bands);
 return {o,q,f};
};
// Every one of the 76 chain-preserving Nhét end boards is simulated at the same 200-game budget.
const a=run(0,'single');assert.equal(a.q.simulated,76);assert(a.q.exactAll);
assert(a.o.points<Math.max(...a.f.boards.map(b=>b.points)),'total search can select a lower immediate-score board');
console.log('FULL 76 NHET BOARDS PASS',a.o.points,a.o.routeRun.points);
// More than the automatic threshold: explicit full mode must not shortlist.
const b=run(4,'single','exhaustive-total');assert(b.q.exactAll&&b.q.simulated===113&&b.q.eligible===113);
console.log('EXPLICIT FULL MODE 113 BOARDS PASS',b.o.points,b.o.routeRun.points);
// Hybrid mode must still score ALL eligible and cover every score band.
const c=run(0,'bomb');assert(!c.q.exactAll&&c.q.previewed>=c.q.bands&&c.q.simulated>=c.q.bands);
assert.equal(c.q.eligible,255);console.log('ALL-BOARD SCREEN + FINALISTS PASS',c.q);


// Regression: the 8x8 board below has 1418 Nhét outcomes. V55 quick search missed 300-point
// candidate with 1500 total; full analysis is the default UI path in V56.
{
 const rows=['10001101','00001110','01111110','00000000','10001110','11111110','11100001','11100000'];
 const b=rows.map(r=>[...r].map(c=>c==='1')),p=['##','###|.#.|.#.','#.|##'].map(P);
 const w={score:19000,target:30000,aids:{single:3,bomb:3,delete:3}};
 const o=S.adviseOption(b,p,'route','single','exhaustive-total',w),q=o.result.route.search;
 assert(q.exactAll&&q.eligible===1418&&q.simulated===1418);
 assert.equal(o.points,311,'identical exhaustive winner');
 assert.deepEqual(o.routeRun,{turns:1.71,two:0.52,points:1145.98});
 assert(Math.abs(o.result.route.open-0.7222222222222224)<1e-12);
 assert.equal(Math.round((o.points+Math.round(o.routeRun.points))/100)*100,1500);
 console.log('REGRESSION 1418 NHET BOARDS PASS',o.points,o.routeRun.points,o.result.route.open);
}

