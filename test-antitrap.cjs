const assert=require('node:assert/strict'),S=require('./solver-engine.js');
const g=['11000000','01010010','10010111','00000000','00000000','00000000','11100001','11100111'].map(r=>[...r].map(v=>v==='1')),t=['###|###|###','###|.#.','..#|###'].map(s=>s.split('|').flatMap((r,i)=>[...r].flatMap((v,j)=>v==='#'?[[i,j]]:[])));
const win={score:28803,target:30000,aids:{single:1,bomb:0,delete:0}};
const o=S.adviseOption(g,t,'anti-trap','single','accurate',win);assert(o.found);assert(o.keepsChain);assert(o.result.route.anti);const f=S.trayForecast(o.result.final_board);assert.equal(o.result.route.anti.total,f.total);assert(Math.abs(o.result.route.anti.open-f.chance.ok)<1e-8);assert(o.result.route.search.antiChecked>0);
const advice=S.adviseCombine(g,[o],'anti-trap',win.aids,win);assert.equal(advice.mode,'anti-trap');assert.equal(advice.recommended,'single');assert(Number.isFinite(o.totalExpected));console.log('ANTI TRAP PASS',o.points,o.result.route.anti,o.result.route.search);
