const assert=require('node:assert/strict'),S=require('./solver-engine'),cases=require('./tests/dealer-turns.json');
const b=i=>cases[i].board.map(r=>[...r].map(c=>c==='#'));
const anti=g=>S.openRun(g,200,10,null,'anti-trap');
const same=(x,y)=>assert(Math.abs(x-y)<1e-8,String(x)+' != '+String(y));
// Known deterministic V70 simulation: 28,053 points over 200 attempts, 21 open starts.
// The conditional score excludes the 179 immediate failures, but risk metrics do not.
const a=anti(b(2));assert.equal(a.games,200);assert.equal(a.openGames,21);
same(a.points,28053/21);same(a.points*a.openGames/a.games,28053/200);
assert.equal(a.turns,.23);assert.equal(a.two,.095);
const blocked=anti(b(3));assert.equal(blocked.openGames,0);assert.equal(blocked.points,0);
const open=anti(b(0));assert.equal(open.openGames,200);assert.equal(open.points,1137.815);
assert.deepEqual(anti(b(2)),a);
const normal=S.openRun(b(2));same(normal.points,28053/200);assert.equal(normal.turns,a.turns);assert.equal(normal.two,a.two);assert.equal(S.openRun(b(3)).points,0);assert.equal(S.openRun(b(0)).points,open.points);assert.deepEqual(anti(b(2)),a);
console.log('CONDITIONAL POINTS PASS',a,blocked,open);