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
