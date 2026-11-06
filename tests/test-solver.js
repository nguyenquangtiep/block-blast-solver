const assert=require('node:assert/strict');
const s=require('../solver-engine.js');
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
let single=s.solve(board,pieces,'score','single','accurate');console.log('real single',single.total_points,single.total_lines,single.exact,'ms',Math.round(performance.now()-t));
assert.equal(single.found,true);assert.equal(single.total_points,700);assert.equal(single.total_lines,3);assert.equal(single.requirements_met,true);checkSteps(single,board);
t=performance.now();let bomb=s.solve(board,pieces,'score','bomb','accurate');console.log('real bomb',bomb.total_points,bomb.total_lines,bomb.exact,'ms',Math.round(performance.now()-t));
assert.equal(bomb.found,true);assert.equal(bomb.total_points,600);checkSteps(bomb,board);
const empty=Array.from({length:8},()=>Array(8).fill(false));
const low=s.solve(empty,pieces,'score','none','fast');console.log('empty',low.total_points,low.priority_tier);
assert.equal(low.total_points,0);assert.equal(low.steps.length,3);checkSteps(low,empty);
const testboard=Array.from({length:8},()=>Array(8).fill(false));for(let c=0;c<7;c++)testboard[0][c]=true;
const one=s.solve(testboard,[[[0,0]]]);assert.equal(one.total_points,300);assert.equal(one.steps[0].row,1);assert.equal(one.steps[0].col,8);
const checker=Array.from({length:8},(_,r)=>Array.from({length:8},(_,c)=>(r+c)%2===0));
assert.equal(s.solve(checker,[[[0,0],[0,1]]]).found,false);
console.log('ALL JS SOLVER TESTS PASS');
// V10: clearing-event breakdown must distinguish singles from simultaneous clears.
const group700=single.clearing_groups;
assert.deepEqual(group700,[{lines:1,count:1,points:300},{lines:2,count:1,points:400}]);
assert.equal(group700.reduce((v,g)=>v+g.count*g.points,0),single.total_points);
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
assert.equal(removed.clearing_groups.reduce((v,g)=>v+g.count*g.points,0),removed.total_points);
const deleted2=s.solve(board,pieces,'score','delete','accurate',null,'1');
assert.equal(deleted2.deleted_piece,2);
assert.equal(deleted2.steps.filter(st=>st.type==='piece').length,2);
const deletedEmpty=s.solve(empty,pieces,'score','delete','fast');
assert.equal(deletedEmpty.total_points,0);
assert.equal(deletedEmpty.steps.filter(st=>st.type==='piece').length,2);
assert.ok(deletedEmpty.requirements_met);
const impossibleDelete=s.solve(checker,[[[0,0],[0,1]],[[0,0],[0,1]],[[0,0],[0,1]]],'score','delete','fast');
assert.equal(impossibleDelete.found,false);
console.log('ALL V10 DELETE + SCORE BREAKDOWN TESTS PASS');

// V10.2: delete illustration uses the exact canonical piece from the input.
assert.ok(Array.isArray(removed.offered_shapes));
assert.equal(removed.offered_shapes.length,3);
assert.deepEqual(removed.steps[0].deleted_shape,removed.offered_shapes[removed.deleted_piece-1]);
assert.ok(removed.steps[0].deleted_shape.length>0);
assert.equal(single.offered_shapes,null);
const emptyStats=s.assess(0n);
assert.equal(emptyStats.count3,36);
assert.equal(emptyStats.countH,32);
assert.equal(emptyStats.countV,32);
assert.equal(emptyStats.longestH,8);
assert.equal(emptyStats.longestV,8);
assert.equal(emptyStats.empty,64);
assert.equal(-emptyStats.minusIsolated,0);
console.log('ALL V10.2 VISUAL DATA + METRIC TESTS PASS');
