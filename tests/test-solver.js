const assert=require('node:assert/strict');
const s=require('../solver-engine.js');
const DEFAULT_POLICY=s.mcPolicy.kind;
// Legacy sections check exact choices of the base ranking; the lookahead is tested separately below.
s.mcPolicy.kind='off';
const board = [
'....#.##',
'.#.##...',
'.#.##...',
'.#.##.#.',
'......##',
'.##.#...',
'.##.#.##',
'.###..##',
].map(row=>[...row].map(c=>c==='#'));
const pieces=[[[0,1],[1,0],[1,1]],[[0,0],[0,1],[1,0],[2,0],[2,1]],[[0,0],[1,0]]];
// V12.50.44: the trays that can come next and the "Về 30k" choice.
{
 const g=rows=>rows.map(r=>[...r].map(c=>c==='#')),P=src=>src.split('/').flatMap((r,i)=>[...r].flatMap((c,j)=>c==='#'?[[i,j]]:[]));
 const sum=f=>f.trays.reduce((a,t)=>a+t.chance,0);
 // recorded turns: the real tray must be in the list
 const real=require('./dealer-turns.json');
 for(const d of real){const f=s.trayForecast(g(d.board));assert.equal(f.zones,d.zones);assert(Math.abs(sum(f)-1)<1e-9);
  assert.equal(f.ok+f.trap+f.cut+f.dead,f.total);assert(f.trays.some(t=>t.pieces.slice().sort().join()===d.tray.slice().sort().join()));
  assert.deepEqual(s.trayForecast(g(d.board)),f);}
 const win={score:20000,target:30000,aids:{single:3,bomb:3,delete:3}},all={single:1,bomb:1,delete:1};
 for(const d of real){const board=g(d.board),tray=d.tray.map(t=>P(t.replace(/\|/g,'/'))),a=s.adviseAids(board,tray,'route',all,'accurate',win),o=a.options.find(x=>x.aid===a.recommended);
  if(!o)continue;
  assert.deepEqual(o.result.steps[0].before_board,board);assert.deepEqual(o.result.steps.at(-1).board,o.result.final_board);
  // V12.50.54: rank total predicted points, not current points, and compare the exact forecast displayed.
  const found=a.options.filter(x=>x.found);
  for(const x of found){assert(Number.isFinite(x.routeRun.points));assert.equal(x.totalExpected,x.points+Math.round(x.routeRun.points));
   const q=x.result.route.search;assert(q.estimated===q.eligible&&q.eligible+q.excluded===q.total);assert(q.simulated>=q.bands);
   if(q.exactAll)assert.equal(q.simulated,q.eligible);
  }
  if(d===real[0]){const x=found.find(z=>z.aid==='single'),f=s.allFinals(board,tray,'single');assert.equal(x.result.route.search.eligible,f.kept);assert.equal(x.result.route.search.simulated,76);assert(x.points<Math.max(...f.boards.map(b=>b.points)),'lower immediate score can win on total');}
  for(const x of found){assert.equal(x.totalHundreds,Math.round(x.totalExpected/100)*100);assert(x.result.route.goodSaved<=x.result.route.saved+1e-9);}
  const safe=found.find(x=>x.aid==='none'&&x.keepsChain&&x.zones===3&&x.result.route.open>=.70-1e-9);
  if(safe&&!found.some(x=>x.result.route.wins))assert.equal(o.aid,'none','keep aids when no-aid is safe');
  if(found.some(x=>x.keepsChain)&&!o.result.route.wins)assert(o.keepsChain);
  const none=s.adviseAids(board,tray,'route',{single:0,bomb:0,delete:0},'accurate',win);assert.deepEqual(none.options.map(x=>x.aid),['none']);}
 // a very open board leaves over 160,000 boards with an aid
 {const o=s.adviseOption(g(['........','........','........','........','##..##..','###.####','###.####','###.####']),[P('###'),P('#/#/#'),P('##/##')],'route','single','accurate',win);assert(o.found&&o.zones===3);}
 // V12.50.46: turn 21989, the best Nhét board was 56th in the quick filter and got dropped
 {const o=s.adviseOption(g(['#######.','..#...##','..#.....','###.#.##','..#...#.','..#.....','#######.','.......#']),[P('###/###/###'),P('#./##'),P('##/#.')],'route','single','accurate',{...win,score:21989});
  assert(o.found&&o.keepsChain&&Number.isFinite(o.routeRun.points));assert.equal(o.result.route.search.estimated,o.result.route.search.eligible);}
 // V12.50.51: Bom and Nhét are never used after the last piece, because the next tray is dealt at once (user)
 for(const [rows,t] of [['10010011/11101011/00000000/01101000/00001000/00111000/01011110/01110001','###/###/### ##./.## ##/#.'],
  ['00000000/00000000/00000000/01001000/00000000/00001111/10011000/00000010','###/###/### ##/## .#/##/#.'],
  ['11001000/00001001/00101000/00000000/11101000/00000000/01111101/01000001','#./##/.# ##/## ###/###/###']]){
  const b=g(rows.replaceAll('1','#').replaceAll('0','.').split('/')),t3=t.split(' ').map(P);
  for(const aid of ['single','bomb']){for(const mode of ['route','pattern','default']){const o=s.adviseOption(b,t3,mode,aid,'accurate',win);if(o.found)assert.equal(o.result.steps.at(-1).type,'piece',mode+' '+aid);}
   for(const x of s.allFinals(b,t3,aid).boards)assert.equal(x.path.at(-1)[0],'piece');}}
 // V12.50.50: "Dùng bàn cuối" draws a tray from the forecast, by its chances
 {const b=g(['##.####.','....#.##','....##..','##..#.##','......#.','....###.','...####.','....####']),f=s.trayForecast(b),shape=p=>JSON.stringify(s.canonicalPiece(p)),n=new Map();
  const list=new Map(f.trays.map(t=>[t.pieces.map(x=>shape(P(x.replaceAll('|','/')))).join(),t]));
  for(let i=0;i<400;i++){const d=s.drawNextTray(b,()=>(i+.5)/400),k=d.pieces.map(shape).join();assert.equal(d.end,list.get(k).end);n.set(k,(n.get(k)||0)+1);}
  for(const [k,t] of list)assert(Math.abs((n.get(k)||0)/400-t.chance)<.01);}
 // V12.50.49: a move that reaches the target is returned for every aid; other moves tell how often a bad next tray can still be saved
 {const b=g(['#######.','..#...##','..#.....','###.#.##','..#...#.','..#.....','#######.','.......#']),t=[P('###/###/###'),P('#./##'),P('##/#.')];
  for(const aid of ['single','bomb','delete']){const o=s.adviseOption(b,t,'route',aid,'accurate',{...win,score:29800});assert.ok(o.found&&o.result.route.wins===(o.points>=200),aid+' target flag follows selected score');
   const q=s.adviseOption(b,t,'route',aid,'accurate',{...win,score:21989});assert.ok(q.found&&!q.result.route.wins&&q.result.route.saved>=0&&q.result.route.open+q.result.route.saved<=1.0001,aid+' saved share');}}
 // V12.50.47: turns in a row that stay open; the 21989 pick beats the older 13-tray board, a full board gives none
 {const run=r=>s.openRun(g(r)),a=run(['##.####.','....#.##','....##..','##..#.##','......#.','....###.','...####.','....####']),b=run(['##.####.','......##','........','#####.##','..#...#.','###.....','###.....','####...#']);
  assert(a.points>b.points&&a.points>a.turns*200&&a.points<a.turns*1500);assert(a.turns>b.turns&&a.turns>1.9&&a.turns<2.6&&a.two>=0&&a.two<=1);assert.deepEqual(run(['##.####.','....#.##','....##..','##..#.##','......#.','....###.','...####.','....####']),a);
  assert.equal(run(['#######.','..#...##','..#.....','###.#.##','..#...#.','..#.....','#######.','.......#']).turns,0);}
 // the finish line comes first
 const d=real.find(x=>x.zones),near=s.adviseAids(g(d.board),d.tray.map(t=>P(t.replace(/\|/g,'/'))),'route',all,'accurate',{...win,score:29995});
 const selected=near.options.find(x=>x.aid===near.recommended);
 const finish=near.options.filter(x=>x.found&&x.result.route.wins);
 if(finish.length){assert(selected.result.route.wins);assert(near.reasons.some(x=>x.startsWith('Đủ điểm')));}

}

// V12.50.58: keep the best individual board ranking, then choose whether spending an aid is justified.
{
 const g=rows=>rows.map(r=>[...r].map(c=>c==='#')),a=g(['##.####.','....#.##','....##..','##..#.##','......#.','....###.','...####.','....####']);
 const opt=(aid,points,mean,open,goodSaved=0,zones=3,chain=true,turns=1,wins=false)=>({aid,points,zones,keepsChain:chain,found:true,routeRun:{points:mean,turns,two:.5},result:{final_board:a,route:{tier:zones===3?0:1,open,saved:goodSaved,goodSaved,wins}}});
 const combine=(options,stock={single:1,bomb:1,delete:1})=>s.adviseCombine(a,options,'route',stock);
 assert.equal(combine([opt('none',310,500,.90),opt('bomb',610,1500,.99)]).recommended,'none','safe no aid beats more points');
 assert.equal(combine([opt('none',310,500,.20,.65,2),opt('bomb',610,1500,.99)]).recommended,'none','blocked next tray has good rescue');
 assert.equal(combine([opt('none',310,500,.20,.10),opt('delete',310,1200,.85),opt('bomb',610,1000,.90)]).recommended,'delete','cheap good rescue');
 assert.equal(combine([opt('none',310,500,.20,.10),opt('delete',310,1200,.85),opt('bomb',610,1290,.90)]).recommended,'delete','400 point difference saves aid');
 assert.equal(combine([opt('none',310,500,.20,.10),opt('delete',310,1200,.85),opt('bomb',610,1390,.90)]).recommended,'bomb','500 point improvement warrants stronger aid');
 assert.equal(combine([opt('none',310,500,.20),opt('delete',310,1200,.85),opt('single',610,1890,.10)]).recommended,'delete','high total alone cannot override safer board');
 assert.equal(combine([opt('none',310,500,.20),opt('delete',310,100,.10),opt('single',310,1500,.90),opt('bomb',610,1000,.90)]).recommended,'single','compare rounded total, not immediate score');
 assert.equal(combine([opt('none',310,500,.20),opt('single',310,1500,.90),opt('bomb',610,1200,.95)]).recommended,'bomb','equal rounded total: next tray chance');
 assert.equal(combine([opt('single',310,1500,.90,0,3,true,2),opt('bomb',610,1200,.90,0,3,true,1)]).recommended,'single','equal total and chance: turns');
 assert.equal(combine([opt('none',310,500,.95,0,3,false),opt('single',310,100,.10)]).recommended,'single','keep combo before target');
 assert.equal(combine([opt('none',310,500,.95,0,3,true,1,true),opt('bomb',610,1500,.99,0,3,true,1,true)]).recommended,'none','cheapest immediate finish');
 assert.equal(combine([opt('none',310,500,.95),opt('bomb',610,1500,.99,0,3,true,1,true)]).recommended,'bomb','finish immediately when possible');
 assert.equal(combine([opt('delete',310,500,.95),opt('bomb',610,1500,.99)],{delete:1,single:0,bomb:0}).recommended,'delete','respect stock');
 const rounded=combine([opt('single',910,1659,.7),opt('bomb',905,1650,.9)]);
 assert.deepEqual(rounded.options.map(o=>o.totalExpected),[2569,2555]);assert.deepEqual(rounded.options.map(o=>o.totalHundreds),[2600,2600]);assert.equal(rounded.recommended,'bomb');
 assert.equal(combine([opt('none',49,49,.5)]).options[0].totalHundreds,100);
 const real=opt('none',500,0,.5);delete real.routeRun;assert(combine([real]).options[0].routeRun.points>0);
 assert.equal(combine([{aid:'none',found:false,result:{}}]).recommended,null);
 console.log('AID CONSERVATION POLICY PASS');
}

function checkSteps(result,origin){
 assert.equal(result.complete,true);assert.equal(result.steps.filter(x=>x.type==='piece').length,3);
 assert.deepEqual(result.steps[0].before_board,origin);
 for(let k=1;k<result.steps.length;k++)assert.deepEqual(result.steps[k].before_board,result.steps[k-1].board);
 assert.deepEqual(result.steps.at(-1).board,result.final_board);
 for(const st of result.steps){assert.equal(st.board.length,8);assert.equal(st.placed_board.length,8);
  if(st.type==='piece')for(const [r,c] of st.effect_cells)assert.equal(st.placed_board[r-1][c-1],true);
 }
}
let t=performance.now();
let no=s.solve(board,pieces,'score','none','accurate');console.log('real none',no.found,'ms',Math.round(performance.now()-t));assert.equal(no.found,false);
t=performance.now();
let single=s.solve(board,pieces,'score','single','accurate');console.log('real single',single.line_points,single.total_lines,single.exact,'ms',Math.round(performance.now()-t));
assert.equal(single.found,true);assert.equal(single.assist_used,'single');assert.equal(single.line_points,700);assert.equal(single.cell_points,11);assert.equal(single.total_points,711);assert.equal(single.total_lines,3);assert.equal(single.requirements_met,true);checkSteps(single,board);
t=performance.now();let bomb=s.solve(board,pieces,'score','bomb','accurate');console.log('real bomb',bomb.line_points,bomb.total_lines,bomb.exact,'ms',Math.round(performance.now()-t));
assert.equal(bomb.found,true);assert.equal(bomb.line_points,600);assert.equal(bomb.total_points,610);checkSteps(bomb,board);
const empty=Array.from({length:8},()=>Array(8).fill(false));
const low=s.solve(empty,pieces,'score','none','fast');console.log('empty',low.total_points,low.priority_tier);
assert.equal(low.line_points,0);assert.equal(low.total_points,10);assert.equal(low.combo_kept,false);assert.equal(low.steps.length,3);checkSteps(low,empty);
const testboard=Array.from({length:8},()=>Array(8).fill(false));for(let c=0;c<7;c++)testboard[0][c]=true;
const one=s.solve(testboard,[[[0,0]]]);assert.equal(one.line_points,300);assert.equal(one.total_points,301);assert.equal(one.steps[0].row,1);assert.equal(one.steps[0].col,8);
const checker=Array.from({length:8},(_,r)=>Array.from({length:8},(_,c)=>(r+c)%2===0));
assert.equal(s.solve(checker,[[[0,0],[0,1]]]).found,false);
console.log('ALL JS SOLVER TESTS PASS');
// V10: clearing-event breakdown must distinguish singles from simultaneous clears.
const group700=single.clearing_groups;
assert.deepEqual(group700,[{lines:1,count:1,points:300},{lines:2,count:1,points:400}]);
assert.equal(group700.reduce((v,g)=>v+g.count*g.points,0),single.line_points);
const removed=s.solve(board,pieces,'score','delete','accurate');
assert.equal(removed.found,true);
assert.equal(removed.steps[0].type,'delete');
assert.ok([1,2,3].includes(removed.deleted_piece));
assert.equal(removed.steps[0].deleted_piece,removed.deleted_piece);
assert.deepEqual(removed.steps[0].board,board);
assert.equal(removed.steps.filter(st=>st.type==='piece').length,2);
assert.equal(removed.steps.some(st=>st.type==='piece'&&st.piece===removed.deleted_piece),false);
assert.equal(removed.steps.length,3); // delete before the remaining two pieces
for(let i=1;i<removed.steps.length;i++)assert.deepEqual(removed.steps[i].before_board,removed.steps[i-1].board);
assert.equal(removed.clearing_groups.reduce((v,g)=>v+g.count*g.points,0),removed.line_points);
const deleted2=s.solve(board,pieces,'score','delete','accurate',null,'1');
assert.equal(deleted2.deleted_piece,2);
assert.equal(deleted2.steps.filter(st=>st.type==='piece').length,2);
// Placing both remaining pieces without clearing a line is insufficient.
for(const choice of ['auto','0']){
 assert.equal(s.solve(empty,pieces,'score','delete','fast',null,choice).found,false);
}
const impossibleDelete=s.solve(checker,[[[0,0],[0,1]],[[0,0],[0,1]],[[0,0],[0,1]]],'score','delete','fast');
assert.equal(impossibleDelete.found,false);
console.log('ALL V10 DELETE + SCORE BREAKDOWN TESTS PASS');

// V10.2: delete illustration uses the exact canonical piece from the input.
assert.ok(Array.isArray(removed.offered_shapes));
assert.equal(removed.offered_shapes.length,3);
assert.deepEqual(removed.steps[0].deleted_shape,removed.offered_shapes[removed.deleted_piece-1]);
assert.ok(removed.steps[0].deleted_shape.length>0);
assert.equal(single.offered_shapes,null);
const emptyStats=s.assess(0,0);
assert.equal(emptyStats.count3,36);
assert.equal(emptyStats.countH,32);
assert.equal(emptyStats.countV,32);
assert.equal(emptyStats.longestH,8);
assert.equal(emptyStats.longestV,8);
assert.equal(emptyStats.empty,64);
assert.equal(-emptyStats.minusIsolated,0);
console.log('ALL V10.2 VISUAL DATA + METRIC TESTS PASS');

// V10.6 bug fixes
// (a) Bomb/Nhét are not wasted when the board does not need them.
for(const aid of ['bomb','single']){const r=s.solve(empty,pieces,'score',aid,'fast');
 assert.equal(r.assist_used,'none');assert.equal(r.assist_skipped,true);assert.equal(r.steps.some(st=>st.type===aid),false);}
// (b) User rule: every mode MUST keep the chain (clear >= 1 line) when possible, then keep the 3 open zones.
const spaceBoard=Array.from({length:8},(_,r)=>Array.from({length:8},(_,c)=>r===0&&c<7));
const spacePieces=[[[0,0]],[[0,0],[1,0],[2,0]],[[0,0],[0,1]]];
for(const mode of ['score','balanced','space','streak'])for(const hasCombo of [false,true]){
 const r=s.solve(spaceBoard,spacePieces,mode,'none','accurate',null,'auto',{hasCombo});
 assert.equal(r.combo_kept,true,mode);assert.equal(r.requirements_met,true,mode);assert.equal(r.had_combo,hasCombo);}
// (d) Aids work with fewer than 3 pieces (Nhét completes the row, then the piece is placed).
const two=s.solve(spaceBoard,[[[0,0],[0,1]]],'score','single','fast');
assert.equal(two.found,true);assert.equal(two.assist_used,'single');assert.equal(two.line_points,300);
// Next-turn fit metric is reported.
assert.equal(low.next_fit_total,s.catalog.length);assert.ok(low.next_fit_count>0&&low.next_fit_count<=low.next_fit_total);
// "Vẫn dùng": forceAid uses the aid even when the solver would keep it.
{const fd=s.solve(empty,pieces,'score','delete','fast',null,'auto',{forceAid:true});
 assert.equal(fd.found,false);
 const fb=s.solve(empty,pieces,'score','bomb','fast',null,'auto',{forceAid:true});
 assert.equal(fb.assist_used,'bomb');assert.ok(fb.steps.some(st=>st.type==='bomb'));}
console.log('ALL V10.6 TESTS PASS');

// V10.8: next-turn lookahead = chance to keep the chain (and the 3 zones) next turn
assert.equal(DEFAULT_POLICY,'off');
s.mcPolicy.kind=DEFAULT_POLICY;
{const low2=s.solve(empty,pieces,'score','none','fast');assert.equal(low2.next_turn_survival,100);
 assert.ok(low2.next_turn_chain>=low2.next_turn_chain_zones&&low2.next_turn_chain<=100);}
{// stats are consistent: chain2 <= chain <= placeable <= samples
 const n=s.nextTurnStats(0,0,{samples:60,budget:6000});assert.ok(n.chain2<=n.chain&&n.chain<=n.placeable&&n.placeable<=60);
 assert.equal(n.placeable,60);}
const crowded=board.map(r=>r.slice());
const m1=s.solve(crowded,pieces,'score','single','accurate'),m2=s.solve(crowded,pieces,'score','single','accurate');
assert.ok(m1.found&&m1.next_turn_survival>=0&&m1.next_turn_survival<=100);
assert.equal(m1.next_turn_chain,m2.next_turn_chain); // fixed seed: repeatable
assert.equal(m1.clearing_groups.reduce((v,g)=>v+g.count*g.points,0),m1.line_points);
assert.deepEqual(m1.final_board,m2.final_board);
assert.equal(m1.mc_samples,s.mcLevels.accurate.samples);
// A full-ish board where nothing big fits has low survival.
const tight=Array.from({length:8},(_,r)=>Array.from({length:8},(_,c)=>(r*3+c)%4!==0));
const sv=s.survivalCount(s.maskFromGrid(tight).lo,s.maskFromGrid(tight).hi,{samples:60,budget:6000});
assert.ok(sv<30,'tight board survival '+sv);
console.log('ALL V10.8 LOOKAHEAD TESTS PASS');

// V10.8: instant-death rule. Right after a piece (or aid), if no remaining piece fits the game ends at once,
// with no chance to use an aid. At the deal an aid may always be used, so the solver must find the right order.
{
 const dom=[[0,0],[0,1]];
 // Nothing fits at the deal: without aid it is lost, but an aid at the deal can rescue it.
 const lost=s.solve(checker,[dom],'score','none','fast');assert.equal(lost.found,false);
 const saved=s.solve(checker,[dom],'score','bomb','fast');assert.equal(saved.found,true);assert.equal(saved.steps[0].type,'bomb');
 // The 1-cell fits but the domino never does: placing the 1-cell first would leave only the domino -> instant death,
 // so the aid must come BEFORE the 1-cell. No solution may contain "piece, then aid" here.
 const r=s.solve(checker,[[[0,0]],dom],'score','bomb','fast');
 assert.equal(r.found,true);assert.equal(r.steps[0].type,'bomb');
 // Nhét only adds a cell, so it can never open room for the domino here.
 assert.equal(s.solve(checker,[[[0,0]],dom],'score','single','fast').found,false);
}
console.log('ALL V10.8 INSTANT-DEATH TESTS PASS');


// V12: the selected priority determines the winner before testing next-turn survival.
{
 const grid=rows=>rows.map(row=>[...row].map(c=>c==='#'));
 const scoreBoard=grid(['#.#####.','......#.','##.##.##','#....###','.#......','....#.#.','#.#..#..','#.#.....']);
 const scorePieces=[[[0,0],[1,0],[2,0],[2,1],[2,2]],[[0,1],[1,0]],[[0,1],[1,1],[2,0],[2,1],[2,2]]];
 const high=s.solve(scoreBoard,scorePieces,'max-score','none','fast');
 const open=s.solve(scoreBoard,scorePieces,'open-space','none','fast');
 const standard=s.solve(scoreBoard,scorePieces,'default','none','fast');
 assert.equal(standard.total_points,412);
 assert.equal(standard.requirements_met,true);
 assert.equal(high.total_points,612);
 assert.equal(open.total_points,412);
 assert.ok(open.openness_score>high.openness_score);
 assert.equal(high.requirements_met,false);
 assert.equal(open.requirements_met,true);
 assert.ok(high.stress_test.passed>=90); // V12.29: compactness now ranks before the logged trays
 assert.ok(open.stress_test.passed>=140);
 for(const result of [high,open]){
  const {total,criterion,forced}=result.stress_test;
  assert.equal(total,147);
  assert.equal(criterion,'adaptive-trays');
  assert.ok(forced>=0&&forced<=result.stress_test.passed);
 }
 checkSteps(high,scoreBoard);
 checkSteps(open,scoreBoard);
 for(const mode of ['max-score','open-space']){
  const auto=s.solve(scoreBoard,scorePieces,mode,'delete','fast');
  assert.equal(auto.assist_used,'delete');
  assert.equal(auto.assist_skipped,false);
  assert.deepEqual(auto.steps.map(step=>step.type),['delete','piece','piece']);
  assert.equal(auto.steps[0].deleted_piece,auto.deleted_piece);
  assert.ok(auto.steps.slice(1).every(step=>step.piece!==auto.deleted_piece));
  assert.equal(s.solve(scoreBoard,scorePieces,mode,'none','fast').assist_used,'none');
 }
 const manualFallback=s.solve(scoreBoard,scorePieces,'max-score','delete','fast',null,'1');
 assert.equal(manualFallback.deleted_piece,2);
 assert.equal(manualFallback.total_lines,0);
 assert.deepEqual(manualFallback.steps.map(step=>step.type),['piece','piece','delete']);
 for(const index of [0,2]){
  const chosen=s.solve(scoreBoard,scorePieces,'max-score','delete','fast',null,String(index));
  for(const result of [chosen,...(chosen.alternatives??[])]){
   assert.ok(result.total_lines>=1);
   assert.equal(result.steps.filter(step=>step.type==='piece').length,2);
   assert.equal(result.deleted_piece,index+1);
   assert.equal(result.steps.find(step=>step.type==='delete').deleted_piece,index+1);
   assert.ok(result.steps.every(step=>step.piece!==index+1));
  }
 }

 const aidBoard=grid(['.#.#....','.#.###..','##..##..','#.......','#...###.','#...##..','#####...','.##.....']);
 const aidPieces=[[[0,1],[1,0],[1,1],[2,1]],[[0,1],[1,1],[2,0],[2,1]],[[0,0],[0,1],[0,2],[1,2],[2,2]]];
 for(const [aid,points] of [['bomb',613],['single',614]]){
  const fast=s.solve(aidBoard,aidPieces,'max-score',aid,'fast');
  const deep=s.solve(aidBoard,aidPieces,'max-score',aid,'deep');
  assert.equal(fast.total_points,points);
  assert.equal(fast.exact,true);
  assert.equal(fast.states,deep.states);
  assert.deepEqual(fast.steps,deep.steps);
  const options=[fast,...fast.alternatives];
  assert.equal(options.length,12);
  assert.equal(new Set(options.map(option=>JSON.stringify(option.final_board))).size,options.length);
  for(const [index,option] of options.entries()){
   assert.equal(option.assist_used,aid);
   assert.equal(option.total_points,points);
   assert.equal(option.steps.filter(step=>step.type===aid).length,1);
   if(index){
    // V12.29: tied boards rank by compactness first, then by the logged trays.
    const prev=options[index-1];
    assert.ok(prev.compactness<=option.compactness);
    if(prev.compactness===option.compactness){
     assert.ok(prev.stress_test.passed>=option.stress_test.passed);
     if(prev.stress_test.passed===option.stress_test.passed)assert.ok(prev.stress_test.forced<=option.stress_test.forced);
    }
   }
   checkSteps(option,aidBoard);
  }
  const openAid=s.solve(aidBoard,aidPieces,'open-space',aid,'fast');
  assert.equal(openAid.exact,true);
  // "Ưu tiên thoáng" ranks by non-overlapping empty 3×3 squares first (capped counts follow), so compare that criterion.
  assert.ok(s.zoneSpareKey(openAid.final_board)[0]>=s.zoneSpareKey(fast.final_board)[0]);
  checkSteps(openAid,aidBoard);
 }
 console.log('ALL V12 PRIORITY AND HARD TRAY TESTS PASS');
}

// Logged turn 50 on 2026-11-19: an open 3×3 is possible alongside
// both five-cell strips and a line clear, even when other boards score higher on openness.
{
 const board=['##.#...#','#..#....','........','###.....','###.....','.......#','.#.....#','.###...#']
  .map(row=>[...row].map(c=>c==='#'));
 const pieces=[[[0,2],[1,0],[1,1],[1,2],[2,2]],[[0,2],[1,0],[1,1],[1,2]],
  [[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]]];
 const result=s.solve(board,pieces,'open-space','none','fast');
 assert.equal(result.total_points,318);
 assert.equal(result.total_lines,1);
 assert.equal(result.requirements_met,true);
 checkSteps(result,board);
}

// Delayed deletion may preserve all three zones even when the turn cannot score.
{
 const square=Array.from({length:9},(_,i)=>[Math.floor(i/3),i%3]);
 const squares=[square,square,square];
 for(const mode of ['default','max-score','open-space']){
  const automatic=s.solve(empty,squares,mode,'none','fast');
  const manual=s.solve(empty,squares,mode,'delete','fast',null,'2');
  assert.equal(manual.deleted_piece,3);
  for(const result of [automatic,manual,...(automatic.alternatives??[]),...(manual.alternatives??[])]){
   assert.equal(result.assist_used,'delete');
   assert.equal(result.total_lines,0);
   assert.equal(result.requirements_met,true);
   assert.deepEqual(result.steps.map(step=>step.type),['piece','piece','delete']);
   const before=s.maskFromGrid(result.steps[2].before_board);
   assert.ok(s.placements(square).some(mask=>!(mask.lo&before.lo)&&!(mask.hi&before.hi)));
  }
  const early=s.solve(board,pieces,mode,'none','fast');
  assert.equal(early.assist_used,'delete');
  assert.equal(early.assist_requested,'none');
  for(const solution of [early,...(early.alternatives??[])])assert.ok(solution.total_lines>=1);
  assert.deepEqual(early.steps.map(step=>step.type),['delete','piece','piece']);
  assert.deepEqual(early.steps[0].before_board,board);
  assert.ok(early.steps.slice(1).every(step=>step.piece!==early.deleted_piece));
  assert.deepEqual(early.steps[2].board,early.final_board);
 }
 const impossibleChoice=s.solve(board,pieces,'max-score','delete','fast',null,'0');
 assert.equal(impossibleChoice.found,false);
 assert.match(impossibleChoice.message,/1\./);
 const automaticDespiteSelection=s.solve(board,pieces,'max-score','none','fast',null,'0');
 assert.equal(automaticDespiteSelection.deleted_piece,2);
 const dom=[[0,0],[0,1]],lost=s.solve(checker,[dom,dom,dom],'max-score','none','fast');
 assert.equal(lost.found,false);
 const noClearRescue=[dom,[[0,0]],[[0,0]]];
 for(const mode of ['default','max-score','open-space'])for(const assist of ['none','delete']){
  const result=s.solve(checker,noClearRescue,mode,assist,'fast',null,'0');
  assert.deepEqual(result.steps.map(step=>step.type),['delete','piece','piece']);
  assert.equal(result.deleted_piece,1);
  assert.equal(result.total_lines,0);
 }
 console.log('ALL V12 AUTOMATIC AND DELAYED DELETE TESTS PASS');
}

// Logged turns 26 and 1 on 2026-11-07: Xóa keeps all three zones when possible,
// then uses the difficult trays to compare options when some zones are missing.
{
 const grid=rows=>rows.map(row=>[...row].map(c=>c==='#'));
 const square=Array.from({length:9},(_,i)=>[Math.floor(i/3),i%3]);
 const board=grid(['#....###','.#...##.','........','....###.','...#....','.#...##.','#######.','##.###.#']);
 const pieces=[square,[[0,0],[0,1],[1,0],[1,1]],[[0,2],[1,1],[2,0]]];
 for(const mode of ['max-score','open-space']){
  const result=s.solve(board,pieces,mode,'delete','fast');
  assert.deepEqual(result.steps.map(step=>step.type),['piece','piece','delete']);
  assert.equal(result.total_lines,0);
  assert.equal(result.requirements_met,true);
 }
 const scoringBoard=grid(['#.....##','.###..#.','#.#..##.','###..##.','.#.#..#.','####..##','###..#..','.##...#.']);
 const scoringPieces=[[[0,0],[0,1],[1,1],[2,0],[2,1]],[[0,0],[1,0],[2,0],[3,0]],[[0,2],[1,1],[2,0]]];
 for(const assist of ['none','delete']){
  const result=s.solve(scoringBoard,scoringPieces,'default',assist,'fast');
  assert.deepEqual(result.steps.map(step=>step.type),['delete','piece','piece']);
  assert.equal(result.deleted_piece,1);
  assert.equal(result.total_lines,1);
 }
 const stripsBoard=grid(['#.####.#','###..###','.......#','###.##..','.#.#....','#.#.....','#.#..#.#','##.#.##.']);
 const stripsPieces=[[[0,0]],[[0,0],[0,1],[0,2],[1,1],[2,1]],[[0,0],[1,0],[2,0],[3,0]]];
 for(const mode of ['default','max-score','open-space']){
  const result=s.solve(stripsBoard,stripsPieces,mode,'none','fast');
  assert.deepEqual(result.steps.map(step=>step.type),['piece','piece','delete']);
  assert.equal(result.total_lines,0);
  assert.equal(result.has_3x3,false);
  assert.equal(result.has_horizontal_5,true);
  assert.equal(result.has_vertical_5,true);
 }
 const tight=grid(['#....##.','#....##.','#.#..##.','..######','#..#.#.#','.#######','.####.##','.....###']);
 const tightPieces=[square,[[0,0],[1,0],[2,0],[2,1]],[[0,0],[1,1]]];
 const fallback=s.solve(tight,tightPieces,'max-score','none','fast');
 assert.deepEqual(fallback.steps.map(step=>step.type),['delete','piece','piece']);
 assert.equal(fallback.requirements_met,false);
 const {passed,rescued,total}=fallback.stress_test;
 assert.ok(fallback.total_lines>=1);
 assert.equal(total,147);
 // V12.50.8: a stuck board's Xóa keeps only its top-score plans, so there may be no alternative left.
 assert.ok((fallback.alternatives||[]).every(option=>option.total_lines>=1));
 for(const option of fallback.alternatives||[]){
  assert.ok(option.stress_test.passed+option.stress_test.rescued<=total);
  assert.ok(option.stress_test.passed<=passed);
 }
 console.log('ALL V12.2 DELETE OPENING AND RESCUE TESTS PASS');
}

// The selected priority applies to partial trays, too.
{
 const grid=rows=>rows.map(row=>[...row].map(c=>c==='#'));
 const oneBoard=grid(['#..#.##.','#..#.##.','#.#####.','..####..','#..#....','.####...','.####...','........']);
 const onePiece=[[[0,2],[1,0],[1,1],[1,2]]];
 const twoBoard=grid(['.....##.','...###..','........','........','##...#.#','.....###','.....##.','......#.']);
 const square=Array.from({length:9},(_,i)=>[Math.floor(i/3),i%3]);
 const twoPieces=[square,[[0,0],[1,0],[2,0],[2,1],[2,2]]];
 for(const mode of ['default','open-space']){
  const one=s.solve(oneBoard,onePiece,mode,'none','fast');
  assert.equal(one.requirements_met,true);
  assert.equal(one.total_points,4);
  assert.equal(one.steps.length,1);
  const two=s.solve(twoBoard,twoPieces,mode,'none','fast');
  assert.equal(two.requirements_met,true);
  assert.equal(two.steps.length,2);
  for(const aid of ['bomb','single']){
   const assisted=s.solve(oneBoard,onePiece,mode,aid,'fast');
   assert.equal(assisted.assist_used,aid);
   assert.equal(assisted.requirements_met,true);
  }
 }
 const high=s.solve(oneBoard,onePiece,'max-score','none','fast');
 assert.equal(high.total_points,304);
 assert.equal(high.requirements_met,false);
 const fallback=s.solve(checker,[[[0,0]]],'default','none','fast');
 assert.equal(fallback.found,true);
 assert.equal(fallback.mode_unmet_requirements.length,3);
 console.log('ALL V12.14 PARTIAL TRAY PRIORITY TESTS PASS');
}

// Logged turn 11 on 2026-11-20 distinguishes points after space from space after coverage.
{
 const board=['#..#..##','###.#.##','##...###','##...###','.....###','........','.#.####.','.###...#']
  .map(row=>[...row].map(c=>c==='#'));
 const pieces=[[[0,0],[0,1],[0,2],[1,2],[2,2]],[[0,1],[0,2],[1,0],[1,1]],
  Array.from({length:9},(_,i)=>[Math.floor(i/3),i%3])];
 const standard=s.solve(board,pieces,'default','none','fast'),space=s.solve(board,pieces,'open-space','none','fast');
 assert.equal(standard.requirements_met,true);
 assert.equal(space.requirements_met,true);
 assert.equal(standard.total_points,918);
 // V12.29: "Ưu tiên thoáng" ranks by non-overlapping empty 3×3 squares and leftover near-full lines.
 assert.ok(space.total_points<=standard.total_points);
 assert.ok(s.zoneSpareKey(space.final_board)[0]>=s.zoneSpareKey(standard.final_board)[0]);
 const corner=Array.from({length:8},(_,r)=>Array.from({length:8},(_,c)=>r===0&&c===0));
 for(const mode of ['default','max-score','open-space']){
  const result=s.solve(corner,[[[0,0]]],mode,'none','fast');
  assert.equal(result.stress_test.passed,147);
  // V12.31: "Mặc định" may leave a gap when that is clearly safer for the next turn's chain (see the risk test below).
  if(mode==='default')continue;
  assert.equal(result.occupied_groups,1);
  assert.equal(result.steps[0].row+result.steps[0].col,3);
 }
 console.log('ALL V12.14 DEFAULT PRIORITY AND COMPACTNESS TESTS PASS');
}

// A simulated tray is sampled for the new board, and changing its shape
// in the editor must not affect later draws.
{
 const fixed=()=>0;
 const open=s.samplePracticeTray(empty,fixed);
 const tight=s.samplePracticeTray(checker,fixed);
 assert.equal(open.pieces.length,3);
 assert.equal(tight.pieces.length,3);
 assert.ok(open.openings>1);
 assert.equal(tight.openings,0);
 assert.notDeepEqual(open.pieces,tight.pieces);
 const other=s.samplePracticeTray(empty,()=>0.999);
 assert.notDeepEqual(open.pieces,other.pieces);
 const repeated=s.samplePracticeTray(empty,fixed);
 assert.deepEqual(repeated,open);
 for(const piece of repeated.pieces)assert.deepEqual(piece,s.canonicalPiece(piece));
 open.pieces[0][0][0]=99;
 assert.deepEqual(s.samplePracticeTray(empty,fixed),repeated);
 console.log('ALL V12.10 SIMULATED TRAY TESTS PASS');
}
// V12.27 pocket cells (the 100-point tolerance was removed in V12.29; default is points-first within the 3 zones).
{
 const s=require('../solver-engine.js');const assert=require('assert');
 const g=r=>r.map(x=>[...x].map(c=>c==='#'));
 assert.equal(s.pocketCells(g(['.#......','##......','........','........','........','.....###','.....#.#','.....###'])),2);
 assert.equal(s.pocketCells(Array.from({length:8},()=>Array(8).fill(false))),0);
 assert.deepEqual(s.zoneSpareKey(Array.from({length:8},()=>Array(8).fill(false))),[3,5]);
 const board=g(['.####..#','#####.#.','#.#.##.#','....##..','........','........','..#.....','#.##....']);
 const pieces=[[[0,2],[1,1],[2,0]],[[0,0],[0,1],[1,1],[1,2]],[[0,0],[0,1],[1,1],[1,2]]];
 const best=s.solve(board,pieces,'max-score','none','accurate'),r=s.solve(board,pieces,'default','none','accurate');
 assert.ok(r.requirements_met);assert.ok(r.line_points>0);assert.ok(r.total_points>=best.total_points-100);
 console.log('ALL V12.27 POCKET AND TOLERANCE TESTS PASS');
}
// V12.28: on a full tray, keeping the chain outranks keeping the 3 zones (Tran Thao turn 14 board).
{
 const s=require('../solver-engine.js');const assert=require('assert');
 const g=r=>r.map(x=>[...x].map(c=>c==='#'));
 const P=str=>{const o=[];str.split('/').forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch==='#')o.push([r,c]);}));return o;};
 const board=g(['#....###','#....##.','#..#....','#.......','#...##..','........','#....###','#......#']);
 const tray=[P('#../###/#..'),P('###/###/###'),P('###/#.#')];
 for(const mode of ['default','open-space']){
  const r=s.solve(board,tray,mode,'none','accurate');
  assert.equal(r.assist_used,'none');assert.ok(r.line_points>0);assert.equal(r.total_points,319);
 }
 console.log('ALL V12.28 CHAIN-FIRST TESTS PASS');
}
// V12.30 aid advisor.
{
 const s=require('../solver-engine.js');const assert=require('assert');
 const g=r=>r.map(x=>[...x].map(c=>c==='#'));
 const P=str=>{const o=[];str.split('/').forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch==='#')o.push([r,c]);}));return o;};
 // Loaded board (7 near-full lines), no aid cannot keep the chain: Nhét clears 5 lines for 1316 points.
 const loaded=s.adviseAids(g(['.#######','#.######','#####...','###...#.','######.#','##.#....','#####...','####...#']),
  [P('###/###/###'),P('##/##'),P('#/#')],'default');
 assert.equal(loaded.recommended,'single');
 assert.equal(loaded.options.find(o=>o.aid==='single').points,1316);
 assert.equal(loaded.options.find(o=>o.aid==='none').found,false);
 // Open board where the tray clears without an aid.
 const open=s.adviseAids(g(['.....###','.....###','........','..#...#.','..####.#','...#....','..###...','..##...#']),
  [P('###/###/###'),P('#./#./##'),P('###/###/###')],'default');
 assert.equal(open.recommended,'none');
 // Unavailable aids are never tried or recommended.
 const onlyDelete=s.adviseAids(g(['.#######','#.######','#####...','###...#.','######.#','##.#....','#####...','####...#']),
  [P('###/###/###'),P('##/##'),P('#/#')],'default',{single:0,bomb:0,delete:1});
 assert.ok(onlyDelete.options.every(o=>o.aid==='none'||o.aid==='delete'));
 assert.equal(onlyDelete.recommended,'delete');
 console.log('ALL V12.30 AID ADVISOR TESTS PASS');
}
// V12.31 next-board risk over every possible tray (chain breaks and stuck trays), within 100 points of the best.
{
 const s=require('../solver-engine.js');const assert=require('assert');
 const g=r=>r.map(x=>[...x].map(c=>c==='#'));
 const P=str=>{const o=[];str.split('/').forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch==='#')o.push([r,c]);}));return o;};
 // Real game, score 25210: the 1014-point Nhét left a board the next real tray could not clear; a 914 board could.
 const r=s.solve(g(['#######.','####.##.','#######.','........','..#####.','...#####','#.###...','#.#.#..#']),
  [P('###/###/###'),P('##'),P('##')],'default','single','accurate');
 assert.equal(r.assist_used,'single');assert.equal(r.total_points,914);assert.ok(r.requirements_met);
 assert.equal(r.tray_risk.total,20825);
 const nextTray=[P('..#/###'),P('..#/..#/###'),P('###/..#')];
 assert.equal(s.trayOutcome(r.final_board,nextTray),2);
 assert.equal(s.trayOutcome(g(['.#..###.','.#...##.','.#..###.','.##.....','.##.###.','........','....#...','....#..#']),nextTray),1);
 // The fast line-cover check agrees with the exhaustive search.
 const boards=[g(['.#######','#.######','#####...','###...#.','######.#','##.#....','#####...','####...#']),
  g(['........','........','..##....','..##....','........','........','........','.......#'])];
 const trays=[[P('###/###/###'),P('###/#.#'),P('#/#')],[P('#/#/#/#/#'),P('#/#/#/#'),P('#')],[P('##/##/##'),P('#####'),P('###/#..')],[P('#./.#'),P('##'),P('#/#')]];
 for(const b of boards)for(const t of trays)assert.equal(s.trayOutcome(b,t),s.trayOutcome(b,t,true));
 // Max points ignores the risk.
 assert.equal(s.solve(g(['#######.','####.##.','#######.','........','..#####.','...#####','#.###...','#.#.#..#']),
  [P('###/###/###'),P('##'),P('##')],'max-score','single','accurate').total_points,1014);
 console.log('ALL V12.31 NEXT-BOARD RISK TESTS PASS');
}
// V12.32: keep a central 3×3 empty and push blocks toward the edges (tidiness tiebreak in every mode).
{
 const s=require('../solver-engine.js');const assert=require('assert');
 const empty=Array.from({length:8},()=>Array(8).fill(false));
 const centerFree=g=>[[2,2],[2,3],[3,2],[3,3]].some(([a,b])=>[0,1,2].every(i=>[0,1,2].every(j=>!g[a+i][b+j])));
 for(const mode of ['default','max-score','open-space']){
  const r=s.solve(empty,[[[0,0],[0,1],[1,0],[1,1]]],mode,'none','fast');
  assert.ok(centerFree(r.final_board));
  assert.ok(r.steps[0].cells.some(([row,col])=>row===1||row===8||col===1||col===8));
 }
 // A piece next to an existing block on the edge goes along the edge, not into the middle.
 const corner=Array.from({length:8},(_,r)=>Array.from({length:8},(_,c)=>r===0&&c<2));
 const r=s.solve(corner,[[[0,0],[0,1]]],'max-score','none','fast');
 assert.equal(r.occupied_groups,1);
 assert.ok(r.steps[0].cells.every(([row,col])=>row===1||col===1));
 console.log('ALL V12.32 CENTER 3×3 AND EDGE TESTS PASS');
}
// V12.33 experimental "Gọn ra rìa": chain and zones first, then blocks packed toward the edges, even for fewer points.
{
 const s=require('../solver-engine.js');const assert=require('assert');
 const g=r=>r.map(x=>[...x].map(c=>c==='#'));
 const P=str=>{const o=[];str.split('/').forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch==='#')o.push([r,c]);}));return o;};
 const board=g(['#######.','####.##.','#######.','........','..#####.','...#####','#.###...','#.#.#..#']),tray=[P('###/###/###'),P('##'),P('##')];
 const edge=s.solve(board,tray,'edge','single','accurate'),def=s.solve(board,tray,'default','single','accurate');
 assert.equal(edge.mode,'edge');assert.ok(edge.line_points>0);assert.ok(edge.requirements_met);
 assert.ok(edge.edge_distance<=def.edge_distance);assert.ok(edge.tray_risk&&edge.tray_risk.total===20825);
 const empty=Array.from({length:8},()=>Array(8).fill(false));
 const one=s.solve(empty,[P('##/##')],'edge','none','fast');
 assert.equal(one.edge_distance,1);assert.ok(one.center_3x3_free); // a corner 2×2: three cells on the edge, one cell 1 step in
 const adv=s.adviseAids(board,tray,'edge');assert.ok(adv.options.length>=2);
 console.log('ALL V12.33 EDGE MODE TESTS PASS');
}
// V12.34: "Gọn ra rìa" no longer gives up a whole line for one step of edge distance (community board, score 18394).
{
 const s=require('../solver-engine.js');const assert=require('assert');
 const g=r=>r.map(x=>[...x].map(c=>c==='#'));
 const P=str=>{const o=[];str.split('/').forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch==='#')o.push([r,c]);}));return o;};
 const r=s.solve(g(['#....##.','##...##.','###..###','.#######','.....###','........','..#.....','#.#.#..#']),
  [P('###/###/###'),P('.##/##.'),P('##./.##')],'edge','single','accurate',null,'auto',{forceAid:true});
 assert.equal(r.total_points,918);assert.ok(r.requirements_met);
 console.log('ALL V12.34 EDGE PRICE TESTS PASS');
}
// V12.35: a Xóa that cannot keep the chain leaves the board with the fewest risky trays (other tool board, score 20033).
{
 const s=require('../solver-engine.js');const assert=require('assert');
 const g=r=>r.map(x=>[...x].map(c=>c==='#'));
 const P=str=>{const o=[];str.split('/').forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch==='#')o.push([r,c]);}));return o;};
 const r=s.solve(g(['#.....#.','####..#.','........','........','...#####','..##....','..#.....','#.#.#..#']),
  [P('###/..#/..#'),P('#./#./##'),P('#../.#./..#')],'default','delete','accurate');
 assert.equal(r.assist_used,'delete');assert.equal(r.line_points,0);assert.ok(r.requirements_met);
 assert.ok(r.tray_risk.break_pct+r.tray_risk.stuck_pct<1); // the old open-space pick left about 11%
 console.log('ALL V12.35 DELETE RISK TESTS PASS');
}
// V12.36: the aid advisor follows the selected priority mode.
{
 const s=require('../solver-engine.js');const assert=require('assert');
 const g=r=>r.map(x=>[...x].map(c=>c==='#'));
 const P=str=>{const o=[];str.split('/').forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch==='#')o.push([r,c]);}));return o;};
 const board=g(['#.....#.','####..#.','........','........','...#####','..##....','..#.....','#.#.#..#']);
 const tray=[P('###/..#/..#'),P('#./#./##'),P('#../.#./..#')];
 const max=s.adviseAids(board,tray,'max-score');
 assert.equal(max.mode,'max-score');assert.equal(max.recommended,'single');
 assert.equal(max.options.find(o=>o.aid==='single').points,Math.max(...max.options.filter(o=>o.found).map(o=>o.points)));
 for(const mode of ['open-space','edge']){
  const a=s.adviseAids(board,tray,mode);assert.equal(a.mode,mode);
  const rec=a.options.find(o=>o.aid===a.recommended);assert.ok(rec&&rec.keepsChain);
 }
 // With no aid already keeping the chain and the 3 zones, non-score modes keep the aids.
 const open=s.adviseAids(g(['.....###','.....###','........','..#...#.','..####.#','...#....','..###...','..##...#']),
  [P('###/###/###'),P('#./#./##'),P('###/###/###')],'edge');
 assert.equal(open.recommended,'none');
 console.log('ALL V12.36 MODE-AWARE ADVISOR TESTS PASS');
}
// V12.37: Xóa-first rules of the aid advisor.
{
 const s=require('../solver-engine.js');const assert=require('assert');
 const o=(aid,keepsChain,points,zones,nearLines)=>({aid,found:true,keepsChain,points,zones,nearLines});
 const none=o('none',false,9,3,0);
 // 1. Xóa keeps the chain and all 3 zones: Xóa even when Nhét/Bom score more.
 let del=o('delete',true,312,3,1);
 assert.ok(s.deleteFirst([none,o('single',true,918,3,0),del],none,del));
 // 2. Nhét/Bom weak (few points or short of zones), Xóa keeps the chain with more nearly full lines.
 del=o('delete',true,310,2,4);
 assert.ok(s.deleteFirst([none,o('bomb',true,413,2,1),del],none,del));
 assert.equal(s.deleteFirst([none,o('bomb',true,713,3,1),del],none,del),null); // Bom strong: no
 assert.equal(s.deleteFirst([none,o('bomb',true,413,2,4),del],none,del),null); // no easier next board: no
 // Keeping the chain still comes first: Xóa that loses the chain never beats a chain-keeping Nhét/Bom.
 del=o('delete',false,9,3,3);
 assert.equal(s.deleteFirst([none,o('bomb',true,313,2,0),del],none,del),null);
 // 3. Nothing keeps the chain: Xóa with all 3 zones.
 assert.ok(s.deleteFirst([none,o('bomb',false,12,2,0),del],none,del));
 // No aid already keeps the chain: rules off.
 const ok=o('none',true,309,2,0);assert.equal(s.deleteFirst([ok,o('delete',true,312,3,1)],ok,o('delete',true,312,3,1)),null);
 // Two pieces then Xóa of the last one keeps the chain without a line (game rule).
 const grid=rows=>rows.map(row=>[...row].map(c=>c==='#'));const square=Array.from({length:9},(_,i)=>[Math.floor(i/3),i%3]);
 const late=s.solve(grid(['#....###','.#...##.','........','....###.','...#....','.#...##.','#######.','##.###.#']),
  [square,[[0,0],[0,1],[1,0],[1,1]],[[0,2],[1,1],[2,0]]],'default','delete','fast');
 assert.equal(late.delete_last,true);assert.equal(late.total_lines,0);assert.equal(late.requirements_met,true);
 const lateDel=o('delete',true,8,3,2);lateDel.deleteLast=true;lateDel.lines=0;
 assert.match(s.deleteFirst([none,o('bomb',true,618,3,1),lateDel],none,lateDel)[0],/xóa khối cuối/);
 console.log('ALL V12.37 DELETE-FIRST TESTS PASS');
}
// V12.38: "kẹt" trays keep the chain but cannot keep the 3 zones.
{
 const s=require('../solver-engine.js');const assert=require('assert');
 const empty=Array.from({length:8},()=>Array(8).fill(false));
 const e=s.zoneTrapRisk(empty);assert.equal(e.trap_count,0);assert.equal(e.stuck_count,0);
 const g=r=>r.map(x=>[...x].map(c=>c==='#'));
 const r=s.zoneTrapRisk(g(['#.....#.','####..#.','........','........','...#####','..##....','..#.....','#.#.#..#']));
 assert.ok(r.trap_count>0&&r.trap_count+r.break_count<=r.total&&r.trap_pct>0);
 const sol=s.solve(empty,[[[0,0]],[[0,0]],[[0,0]]],'default','none','fast');
 assert.ok(sol.tray_risk&&sol.tray_risk.trap_count!=null);
 console.log('ALL V12.38 ZONE TRAP TESTS PASS');
}
// V12.42: the advisor ranks Nhét/Bom within 100 points by next-board risk (board 25935: Bom 910 is far safer than Nhét 911).
{
 const s=require('../solver-engine.js');const assert=require('assert');
 const g=r=>r.map(x=>[...x].map(c=>c==='#'));const P=str=>{const o=[];str.split('/').forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch==='#')o.push([r,c]);}));return o;};
 const a=s.adviseAids(g(['.###..##','.######.','###.#.#.','##..##.#','######.#','.###....','####..#.','#..#####']),[P('##'),P('##/.#'),P('..#/###/..#')],'default');
 assert.equal(a.recommended,'bomb');assert.ok(a.reasons.some(r=>/an toàn hơn/.test(r)));
 console.log('ALL V12.42 ADVISOR RISK TESTS PASS');
}
// V12.47 "An toàn nhất": chain, then 3 zones, then the fewest bad next trays by plain count (board 25274: 722 instead of 1022).
{
 const s=require('../solver-engine.js');const assert=require('assert');
 const g=r=>r.map(x=>[...x].map(c=>c==='#'));const P=str=>{const o=[];str.split('/').forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch==='#')o.push([r,c]);}));return o;};
 const b=g(['#######.','...#####','...####.','...#####','........','#..#.##.','...#..#.','...#.###']);
 const tray=[P('###/###/###'),P('###/###/###'),P('##/.#/.#')];
 const safe=s.solve(b,tray,'safe','none','accurate');
 const bad=k=>k.break_count+k.trap_count;
 assert.equal(safe.total_points,722);assert.ok(safe.line_points>0);
 assert.equal(s.assess(...Object.values(s.maskFromGrid(safe.final_board))).met,3);
 const def=s.solve(b,tray,'default','none','accurate');assert.equal(def.total_points,1022);
 assert.ok(bad(safe.tray_risk)<bad(s.zoneTrapRisk(def.final_board)));
 assert.equal(s.solve(b,tray,'tdung','none','accurate').total_points,722); // old mode name still works
 const a=s.adviseAids(b,tray,'safe');assert.equal(a.recommended,'none');
 console.log('ALL V12.47 SAFEST MODE TESTS PASS');
}
// V12.48 "Ưu tiên điểm": points first, then the fewest bad trays (plain count) among boards within 100 points.
{
 const s=require('../solver-engine.js');const assert=require('assert');
 const g=r=>r.map(x=>[...x].map(c=>c==='#'));const P=str=>{const o=[];str.split('/').forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch==='#')o.push([r,c]);}));return o;};
 const bad=k=>k.break_count+k.trap_count;
 // Board 25274: 1022 points is kept (An toàn nhất gives up 300 points for it).
 const b=g(['#######.','...#####','...####.','...#####','........','#..#.##.','...#..#.','...#.###']);
 const tray=[P('###/###/###'),P('###/###/###'),P('##/.#/.#')];
 assert.equal(s.solve(b,tray,'points','none','accurate').total_points,1022);
 // Same points as the old "Mặc định" (319), but 0 bad trays instead of 4.
 const b2=g(['........','........','........','........','.....###','#....###','.....##.','#....##.']);
 const t2=[P('#.#/###'),P('###/#.#'),P('###/###/###')];
 const r=s.solve(b2,t2,'points','none','accurate');
 assert.equal(r.total_points,319);assert.equal(bad(r.tray_risk),0);
 assert.equal(bad(s.zoneTrapRisk(s.solve(b2,t2,'default','none','accurate').final_board)),4);
 assert.equal(s.adviseAids(b,tray,'points').recommended,'none');
 console.log('ALL V12.48 POINTS MODE TESTS PASS');
}
// V12.49 "Cân bằng": points − 1300 × P(bad next tray). Board 21019 turn 4: 722 points with 22 bad trays beats 922 with 746.
{
 const s=require('../solver-engine.js');const assert=require('assert');
 const g=r=>r.map(x=>[...x].map(c=>c==='#'));const P=str=>{const o=[];str.split('/').forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch==='#')o.push([r,c]);}));return o;};
 const bad=k=>k.break_count+k.trap_count;
 const b=g(['.###...#','.###..##','.###..##','.......#','......##','#.....##','......#.','#.....#.']);
 const tray=[P('##/.#/.#'),P('###/###/###'),P('###/###/###')];
 const pts=s.solve(b,tray,'points','none','accurate'),bal=s.solve(b,tray,'balance','none','accurate');
 assert.equal(pts.total_points,922);assert.equal(bad(pts.tray_risk),746);
 assert.equal(bal.total_points,722);assert.equal(bad(bal.tray_risk),22);
 // Board 25274: the 300 points are worth more than the safer board here, so Cân bằng keeps 1022 (An toàn nhất takes 722).
 const b2=g(['#######.','...#####','...####.','...#####','........','#..#.##.','...#..#.','...#.###']);
 const t2=[P('###/###/###'),P('###/###/###'),P('##/.#/.#')];
 assert.equal(s.solve(b2,t2,'balance','none','accurate').total_points,1022);
 assert.equal(s.adviseAids(b2,t2,'balance').recommended,'none');
 console.log('ALL V12.49 BALANCE MODE TESTS PASS');
}
// V12.50: with Xóa, "Ưu tiên điểm" keeps its 100-point window (demo board: 607, not the safer 306 that An toàn nhất takes).
{
 const s=require('../solver-engine.js');const assert=require('assert');
 const b=['00000000','00000000','00000000','00000000','11001100','11101111','11101111','11101111'].map(x=>[...x].map(v=>v==='1'));
 const p=[[[0,0],[0,1],[0,2]],[[0,0],[1,0],[2,0]],[[0,0],[0,1],[1,0],[1,1]]];
 assert.equal(s.solve(b,p,'points','delete','accurate').total_points,607);
 assert.equal(s.solve(b,p,'safe','delete','accurate').total_points,306);
 console.log('ALL V12.50 POINTS WINDOW WITH DELETE TESTS PASS');
}
// V12.50.2: aid choice follows the repo rules (V12.55) in the three modes:
// no aid keeps the chain → none; no aid places all 3 but loses the chain and Xóa keeps it → Xóa; else chain → zones → points.
{
 const s=require('../solver-engine.js');const assert=require('assert');
 const fb=Array.from({length:8},()=>Array(8).fill(false));
 const opt=(aid,f)=>({aid,found:true,points:0,zones:3,keepsChain:true,result:{final_board:fb,tray_risk:null},...f});
 for(const mode of ['safe','points','balance']){
  assert.equal(s.adviseCombine(fb,[opt('none',{points:300}),opt('single',{points:900})],mode).recommended,'none');
  assert.equal(s.adviseCombine(fb,[{aid:'none',found:false,placeable:true,result:{}},opt('single',{points:900}),opt('delete',{points:300})],mode).recommended,'delete');
  assert.equal(s.adviseCombine(fb,[{aid:'none',found:false,placeable:false,result:{}},opt('single',{points:900}),opt('bomb',{points:900}),opt('delete',{points:600})],mode).recommended,'bomb');
  assert.equal(s.adviseCombine(fb,[{aid:'none',found:false,placeable:false,result:{}},opt('single',{points:900,zones:2}),opt('delete',{points:300})],mode).recommended,'delete');
  assert.equal(s.adviseCombine(fb,[{aid:'none',found:false,placeable:false,result:{}},opt('single',{points:900,keepsChain:false}),opt('delete',{points:0,zones:2})],mode).recommended,'delete');
 }
 console.log('ALL V12.50.2 REPO AID RULES TESTS PASS');
}
// V12.50.4: without aid and short of the 3 zones, take the most points, then leave no empty 3×3 (board 29283).
{
 const s=require('../solver-engine.js');const assert=require('assert');
 const b=['00000000','10000011','11100011','00100011','11110000','00001100','10011001','11011110'].map(x=>[...x].map(v=>v==='1'));
 const sq=[[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]];
 const r=s.solve(b,[sq,[[0,0],[1,0],[2,0],[1,1]],sq],'safe','none','accurate');
 assert.equal(r.total_points,622);assert.equal(r.has_3x3,false);
 console.log('ALL V12.50.4 NO EMPTY 3x3 WHEN SHORT OF ZONES TESTS PASS');
}

// V12.50.8 (user): on a stuck board (the 3 pieces cannot all be placed) Xóa takes the most points it can.
{
 const s=require('../solver-engine.js');
 const g=['11111001','00011011','10000001','11011111','11110111','01101100','01100000','00001100'].map(r=>[...r].map(v=>v==='1'));
 const pieces=[[[0,0],[1,0],[2,0],[2,1]],[[0,0],[0,1],[0,2],[1,0],[1,1],[1,2]],[[0,0],[0,1],[1,1],[1,2]]];
 for(const mode of ['safe','points','balance']){
  const r=s.solve(g,pieces,mode,'delete','accurate');
  assert.equal(r.total_points,408,mode);
 }
 console.log('ALL V12.50.8 STUCK DELETE MAX POINTS TESTS PASS');
}
// V12.50.10 (user): "Về 30k" replaced "Thoáng 3×3": chain, then the best chance to reach the target, then points.
{
 const g=['10001011','01001010','11001010','01000011','11001001','11011001','01010011','11010000'].map(r=>[...r].map(Number));
 const sq=[[0,0],[0,1],[0,2],[1,0],[1,1],[1,2],[2,0],[2,1],[2,2]],tray=[[[0,0],[1,0],[1,1]],[[0,0],[1,0]],sq];
 const win={score:26697,target:30000,aids:{single:0,bomb:1,delete:1}};
 const w=s.solve(g,tray,'win','bomb','accurate',null,'auto',{win});
 assert.ok(w.found&&w.win_chance>0&&w.win_target===30000);
 const pts=s.solve(g,tray,'points','bomb','accurate');
 const chance=r=>s.winChance(26697+r.total_points,30000,r.final_board.map(x=>x.map(Number)),{single:0,bomb:0,delete:1});
 assert.ok(chance(w)>=chance(pts)-1e-9);
 assert.ok(Math.abs(chance(w)-w.win_chance)<1e-9);
 const old=s.solve(g,tray,'open3','bomb','accurate',null,'auto',{win});assert.equal(old.total_points,w.total_points);
 const noScore=s.solve(g,tray,'win','bomb','accurate');assert.equal(noScore.total_points,pts.total_points);
 const adv=s.adviseCombine(g,['none','bomb','delete'].map(a=>s.adviseOption(g,tray,'win',a,'accurate',win)),'win',{single:0,bomb:1,delete:1},win);
 const best=Math.max(...adv.options.filter(o=>o.found).map(o=>o.win));
 assert.ok(adv.options.find(o=>o.aid===adv.recommended).win>=best-0.01);
 console.log('ALL V12.50.10 WIN MODE TESTS PASS');
}
// V12.50.10 (user): chance to reach the target score with the aids left.
{
 const W=s.winChance,full={single:3,bomb:3,delete:3};
 assert.equal(W(30000,30000,'Z1',{}),1);
 for(const st of ['Z0','Z1','Z2','M'])for(const sc of [18000,22000,26000,29000]){
  const v=W(sc,30000,st,full);assert.ok(v>=0&&v<=1);
  assert.ok(W(sc,30000,st,{single:2,bomb:3,delete:3})<=v+1e-12);
  assert.ok(W(sc+1000,30000,st,full)>=v-1e-12);
 }
 assert.ok(W(29000,30000,'Z1',{})>0&&W(18000,30000,'Z1',{})<0.01);
 const g=['10000001','10001110','10001110','00000000','11000011','00000100','10001101','10101100'].map(r=>[...r].map(Number));
 assert.equal(s.winState(g),'Z1');
 assert.ok(Math.abs(W(27577,30000,g,{single:1,bomb:1,delete:2})-W(27577,30000,'Z1',{single:1,bomb:1,delete:2}))<1e-12);
 console.log('ALL V12.50.10 WIN CHANCE TESTS PASS');
}
