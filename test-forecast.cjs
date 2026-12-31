const assert=require('node:assert/strict'),S=require('./solver-engine.js'),fs=require('fs');
const g=['01111001','00111110','01111110','01101010','11101110','10101000','10100011','01000001'].map(r=>[...r].map(v=>v==='1'));
const f=S.trayForecast(g);assert.equal(S.version,'12.50.68');assert.equal(f.exact,true);assert.equal(f.method,'lietke');assert.equal(f.total,2);
assert.deepEqual(f.trays.map(t=>t.pieces.slice().sort().join('/')).sort(),['###|..#|..#/ #.|##/#|#|#'.replace('/ ','/'),'##|.#|##/#.|#.|##/#|#|#'].sort());
assert(f.trays.every(t=>Math.abs(t.chance-.5)<1e-9));assert.equal(f.difficulty,'Impossible');assert.equal(f.excluded.length,44);
console.log('Example: 2 exact conditional trays, 50/50');
const probe=["11001100", "01101101", "11111101", "11111000", "11111000", "00000000", "11111101", "00011101"].map(r=>[...r].map(v=>v==='1'));
const a=S.trayForecast(probe,8),b=S.trayForecast(probe,400);assert(b.total>a.total);assert.equal(b.exact,true);assert.equal(b.samples,0);assert.equal(b.total,77);console.log('Cache: sample sizes 8 vs 400 give',a.total,b.total);
