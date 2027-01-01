const assert=require('node:assert/strict'),S=require('./solver-engine');
const B=['10001101','10001001','10001101','00000101','00000101','00110100','00001110','00001111'].map(r=>[...r].map(v=>v==='1'));
const P=['#|#|#','###|###|###','###|###|###'].map(s=>s.split('|').flatMap((r,i)=>[...r].flatMap((v,j)=>v==='#'?[[i,j]]:[])));
const win={score:26079,target:30000,aids:{single:0,bomb:1,delete:1}};
const rows=['00000000','00000000','00000000','00000001','00000001','00110000','00000010','00000011'];
const check=(o,mode)=>{assert(o.found);assert.equal(o.points,1121);assert.equal(Math.round((o.points+o.routeRun.points)/100)*100,2500);assert.deepEqual(o.routeRun,{turns:3.595,two:.935,points:1403.53,...(mode==="anti-trap"?{openGames:200,games:200}:{})});assert.deepEqual(o.result.final_board.map(r=>r.map(Number).join('')),rows);};
for(const mode of ['route','anti-trap']){
 const run=s=>S.adviseOption(B,P,mode,'bomb',s,win);
 check(run('accurate'),mode);check(run('exhaustive-total'),mode);check(S.adviseMerge([0,1,2].map(i=>run('part:'+i+':3'))),mode);console.log(mode,'score tie regression PASS');
}
// Cross-aid regression: the shared merge comparator must see floating-point noise as equality,
// yet preserve a real chance difference, and preserve the rounded-score priority before chance.
function candidate(aid,id,open,turns,points,expected,anti=false){
 return {aid,found:true,points,routeRun:{turns,points:expected,two:0.8},result:{route:{order:id,open,wins:false,search:{eligible:1,estimated:1,played:1,simulated:1,limited:false,antiChecked:1,antiRanked:1},...(anti?{anti:{tier:0,hardBand:0,openBand:20}}:{})}}};
}
for(const aid of ['none','single','bomb','delete'])for(const anti of [false,true]){
 const low=()=>candidate(aid,0,1,2.815,621,1845.035,anti);
 const high=()=>candidate(aid,1,0.9999999999999999,3.595,1121,1403.53,anti);
 assert.equal(S.adviseMerge([low(),high()]).result.route.order,1);
 assert.equal(S.adviseMerge([high(),low()]).result.route.order,1);
 const realLower=candidate(aid,1,.999,3.595,1121,1403.53,anti);
 assert.equal(S.adviseMerge([low(),realLower]).result.route.order,0);
 const highTotal=candidate(aid,2,.99,4,1121,1550,anti);
 assert.equal(S.adviseMerge([low(),highTotal]).result.route.order,2);
 console.log(aid,anti?'anti-trap':'route','shared rank PASS');
}
