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
 assert.ok(fallback.alternatives.every(option=>option.total_lines>=1));
 for(const option of fallback.alternatives){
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
// V12.52: the three modes rank by cắt chuỗi + kẹt (V12.51 ranked cắt chuỗi first).
{
 const s=require('../solver-engine.js');const assert=require('assert');
 const g=r=>r.map(x=>[...x].map(c=>c==='#'));const P=str=>{const o=[];str.split('/').forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch==='#')o.push([r,c]);}));return o;};
 const cut=k=>k.break_count-k.stuck_count;
 const b=g(['.###...#','.###..##','.###..##','.......#','......##','#.....##','......#.','#.....#.']);
 const tray=[P('##/.#/.#'),P('###/###/###'),P('###/###/###')];
 const pts=s.solve(b,tray,'points','none','accurate'),safe=s.solve(b,tray,'safe','none','accurate'),bal=s.solve(b,tray,'balance','none','accurate');
 const bad=k=>cut(k)+k.trap_count;
 assert.ok(bad(safe.tray_risk)<=bad(pts.tray_risk)&&bad(safe.tray_risk)<=bad(bal.tray_risk));
 assert.ok(pts.total_points>=safe.total_points&&bal.total_points>=safe.total_points);
 assert.ok(safe.tray_risk.trap_count!=null&&pts.tray_risk.trap_count!=null);
 console.log('ALL V12.52 CUT + KẸT TESTS PASS');
}
// V12.55: one mode ("main"): chain → 3 zones → the most points; the fewest cắt chuỗi + kẹt only among equal points.
// Advice: no aid if it keeps the chain; else Xóa if it saves the chain; else the most points.
{
 const s=require('../solver-engine.js');const assert=require('assert');
 const g=r=>r.map(x=>[...x].map(c=>c==='#'));const P=str=>{const o=[];str.split('/').forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch==='#')o.push([r,c]);}));return o;};
 const bad=k=>k.break_count-k.stuck_count+k.trap_count;
 // V12.53 gave up 200 points here (922 → 722); now the most points.
 const b=g(['.###...#','.###..##','.###..##','.......#','......##','#.....##','......#.','#.....#.']);
 const r=s.solve(b,[P('##/.#/.#'),P('###/###/###'),P('###/###/###')],'main','none','accurate');
 assert.equal(r.total_points,922);
 // Among the boards with the top score, the one with the fewest cắt chuỗi + kẹt trays.
 const all=s.solve(b,[P('##/.#/.#'),P('###/###/###'),P('###/###/###')],'main','none','accurate',null,'auto',{});
 assert.ok((all.alternatives||[]).filter(a=>a.total_points===922&&a.tray_risk&&a.tray_risk.trap_count!=null).every(a=>bad(a.tray_risk)>=bad(r.tray_risk)));
 const b2=g(['#######.','...#####','...####.','...#####','........','#..#.##.','...#..#.','...#.###']);
 const t2=[P('###/###/###'),P('###/###/###'),P('##/.#/.#')];
 assert.equal(s.solve(b2,t2,'main','none','accurate').total_points,1022);
 // Demo board with Bom: the most points (910).
 const b3=['00000000','00000000','00000000','00000000','11001100','11101111','11101111','11101111'].map(x=>[...x].map(v=>v==='1'));
 const p3=[[[0,0],[0,1],[0,2]],[[0,0],[1,0],[2,0]],[[0,0],[0,1],[1,0],[1,1]]];
 assert.equal(s.solve(b3,p3,'main','bomb','accurate').total_points,910);
 // No aid keeps the chain here → Không trợ, even though aids give more points.
 assert.equal(s.adviseAids(b3,p3,'main').recommended,'none');
 // Board 26542 is stuck (no aid cannot place the 2×3), so the 3 aids count alike: Nhét (913, 3 zones) beats Xóa (306, 1 zone).
 const b4=g(['.#.##...','##.##.#.','.#..#.#.','.#.#..#.','...##.#.','.####.#.','....###.','####.##.']);
 assert.equal(s.adviseAids(b4,[P('#./##'),P('#./##'),P('###/###')],'main').recommended,'single');
 // Empty board: all 3 pieces fit but no line is possible → Xóa (place 2, delete the last) keeps the chain.
 const e8=Array.from({length:8},()=>Array(8).fill(false));
 const a5=s.adviseAids(e8,[P('###'),P('#/#/#'),P('##/##')],'main');
 assert.equal(a5.recommended,'delete');assert.equal(a5.options.find(o=>o.aid==='none').placeable,true);
 console.log('ALL V12.55 POINTS-FIRST TESTS PASS');
}
