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
// V11.1: auto-delete is always used: it deletes the piece that leaves the best next-turn chance.
const deletedEmpty=s.solve(empty,pieces,'score','delete','fast');
assert.equal(deletedEmpty.assist_skipped,false);assert.equal(deletedEmpty.assist_used,'delete');
assert.equal(deletedEmpty.steps.filter(st=>st.type==='piece').length,2);
assert.ok(deletedEmpty.requirements_met);
// An explicit delete choice is always honoured.
const forcedDelete=s.solve(empty,pieces,'score','delete','fast',null,'0');
assert.equal(forcedDelete.deleted_piece,1);assert.equal(forcedDelete.steps.filter(st=>st.type==='piece').length,2);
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
 assert.equal(fd.assist_used,'delete');assert.equal(fd.assist_skipped,false);assert.equal(fd.steps.filter(st=>st.type==='piece').length,2);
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
