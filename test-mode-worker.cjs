const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),S=require('./solver-engine');
const cases=require('./tests/dealer-turns.json'),grid=cases[2].board.map(r=>[...r].map(c=>c==='#'));
const js=fs.readFileSync('solver-engine.js','utf8'),worker=fs.readFileSync('solver-worker.js','utf8'),html=fs.readFileSync('index.html','utf8');
function test(code,blob){
 const replies=[],self={postMessage:m=>replies.push(m)},ctx=vm.createContext({self,importScripts:()=>vm.runInContext(js,ctx)});
 if(blob)vm.runInContext(js,ctx);
 vm.runInContext(code,ctx);
 for(const mode of ['route','anti-trap','route']){
  self.onmessage({data:{id:3,forecast:[grid],run:true,mode}});
  const msg=replies.pop();assert.equal(msg.type,'forecast',JSON.stringify(msg));
  assert.equal(msg.result.points,mode==='route'?28053/200:28053/21);
 }
}
test(worker,false);
const start=html.indexOf('function solverWorkerMain()'),end=html.indexOf('function newSolverWorker()',start);
assert(start>=0&&end>start);
test(html.substring(start,end)+';solverWorkerMain();',true);
assert(html.includes("job.run?'run:'+mode+':'"));
console.log('MODE WORKER / BLOB / CACHE PASS');
