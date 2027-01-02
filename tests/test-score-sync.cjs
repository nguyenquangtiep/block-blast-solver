const S=require('../solver-engine'),d=require('./dealer-turns.json'),assert=require('node:assert/strict');
const B=a=>a.map(r=>[...r].map(c=>c==='#')),P=t=>t.split('|').flatMap((r,i)=>[...r].flatMap((c,j)=>c==='#'?[[i,j]]:[]));
const win={score:19000,target:30000,aids:{single:3,bomb:3,delete:3}};
let cards=0,finals=0;
function verify(r,points,tag){assert.equal(r.total_points,points,tag);assert.equal(r.steps.reduce((n,s)=>n+(s.points||0),0),points,tag+' step sum');}
for(let i=0;i<d.length;i++){
 const b=B(d[i].board),p=d[i].tray.map(P);
 for(const aid of ['none','single','bomb','delete']){
  for(const mode of ['route','anti-trap']){
   const o=S.adviseOption(b,p,mode,aid,'accurate',win);
   if(!o.found)continue;cards++;verify(o.result,o.points,[i,aid,mode].join('/'));
  }
  const all=S.allFinals(b,p,aid),choices=all.boards.length<=20?all.boards:all.boards.filter((_,j)=>j===0||j===all.boards.length-1||j%Math.ceil(all.boards.length/20)===0);
  for(const x of choices){finals++;const r=S.describePath(b,p,aid,x.path,x.del);verify(r,x.points,[i,aid,'final'].join('/'));assert.deepEqual(x.rows,r.final_board.map(r=>r.map(Number).join('')));}
 }
}
console.log('SCORE SYNC PASS',cards,'cards',finals,'final boards');
