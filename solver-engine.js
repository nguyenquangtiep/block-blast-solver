/* Block Puzzle Solver V10.2 — pure JS, no API/server/dependencies.
   Rules ported from V8 Python (with identical priorities, safety checks,
   step snapshots and 8x8 bitboard semantics). */
(function (root) {
'use strict';
const N=8, FULL=(1n<<64n)-1n, BIT=Array.from({length:64},(_,i)=>1n<<BigInt(i));
const ROWS=Array.from({length:8},(_,r)=>255n<<BigInt(8*r));
const COLS=Array.from({length:8},(_,c)=>Array.from({length:8},(_,r)=>BIT[r*8+c]).reduce((a,b)=>a|b,0n));
const ROW_FIRST=COLS[0], ROW_LAST=COLS[7];
const Z3=[], H5=[], V5=[];
for(let r=0;r<6;r++)for(let c=0;c<6;c++){
  let b=0n;for(let dr=0;dr<3;dr++)for(let dc=0;dc<3;dc++)b|=BIT[(r+dr)*8+c+dc];Z3.push({r:r+1,c:c+1,mask:b});
}
for(let r=0;r<8;r++)for(let c=0;c<4;c++){
 let b=0n;for(let k=0;k<5;k++)b|=BIT[r*8+c+k];H5.push({r:r+1,c:c+1,mask:b});
}
for(let r=0;r<4;r++)for(let c=0;c<8;c++){
 let b=0n;for(let k=0;k<5;k++)b|=BIT[(r+k)*8+c];V5.push({r:r+1,c:c+1,mask:b});
}
const LONG_ZERO=Array.from({length:256},(_,v)=>{let n=0,best=0;for(let j=0;j<8;j++){n=(v&(1<<j))?0:n+1;if(n>best)best=n;}return best;});
const HELP_MASKS=Array.from({length:64},(_,idx)=>{
 const r=Math.floor(idx/8),c=idx%8;
 let mask=BIT[idx];for(const [rr,cc] of [[r-1,c],[r+1,c],[r,c-1],[r,c+1]])if(rr>=0&&rr<8&&cc>=0&&cc<8)mask|=BIT[rr*8+cc];
 return mask;
});
const assessCache=new Map();
const bitCount=(x)=>{let n=0;while(x){x&=x-1n;n++;}return n;};
function maskFromGrid(grid){
 if(!Array.isArray(grid)||grid.length!==8||grid.some(r=>!Array.isArray(r)||r.length!==8))throw Error('Bàn cờ phải có đúng 8×8 ô.');
 let b=0n;for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(grid[r][c])b|=BIT[r*8+c];return b;
}
function gridFromMask(b){return Array.from({length:8},(_,r)=>Array.from({length:8},(_,c)=>(b&BIT[r*8+c])!==0n));}
function canonicalPiece(coords){
 if(!Array.isArray(coords)||!coords.length)throw Error('Mỗi khối phải có ít nhất 1 ô.');
 const pts=coords.map(pt=>{
  if(!Array.isArray(pt)||pt.length!==2||!pt.every(Number.isInteger)||pt.some(n=>n<0||n>=8))throw Error('Tọa độ khối không hợp lệ.');
  return pt;
 });
 if(new Set(pts.map(p=>p.join(','))).size!==pts.length)throw Error('Khối có ô bị nhập trùng.');
 const minR=Math.min(...pts.map(p=>p[0])),minC=Math.min(...pts.map(p=>p[1]));
 const normalized=pts.map(([r,c])=>[r-minR,c-minC]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 if(normalized.some(([r,c])=>r>=5||c>=5))throw Error('Khối dài quá 5 ô: kiểm tra nhận diện.');
 return normalized;
}
function placements(piece){const h=Math.max(...piece.map(p=>p[0]))+1,w=Math.max(...piece.map(p=>p[1]))+1,out=[];
 for(let r=0;r<=8-h;r++)for(let c=0;c<=8-w;c++){
  let mask=0n;for(const [dr,dc] of piece)mask|=BIT[(r+dr)*8+c+dc];out.push({r,c,mask});
 }return out;
}
function pointsForLines(n){return [0,300,400,600,800][n]??200*n;}
function place(board,mask){
 if((board&mask)!==0n)throw Error('Khối đè lên ô đã có gạch.');
 const full=board|mask,rows=[],cols=[];let removed=0n;
 for(let r=0;r<8;r++)if((full&ROWS[r])===ROWS[r]){rows.push(r);removed|=ROWS[r];}
 for(let c=0;c<8;c++)if((full&COLS[c])===COLS[c]){cols.push(c);removed|=COLS[c];}
 return {board:full&~removed,rows,cols};
}
function assess(board){
 let prev=assessCache.get(board);if(prev)return prev;
 let count3=0,countH=0,countV=0;
 for(const x of Z3)if((board&x.mask)===0n)count3++;
 for(const x of H5)if((board&x.mask)===0n)countH++;
 for(const x of V5)if((board&x.mask)===0n)countV++;
 let longestH=0,longestV=0;
 for(let r=0;r<8;r++)longestH=Math.max(longestH,LONG_ZERO[Number((board>>BigInt(8*r))&255n)]);
 for(let c=0;c<8;c++){
  let column=0;for(let r=0;r<8;r++)if((board&BIT[r*8+c])!==0n)column|=(1<<r);
  longestV=Math.max(longestV,LONG_ZERO[column]);
 }
 const empty=FULL&~board;
 const neighbors=((empty<<8n)&FULL)|(empty>>8n)|((empty<<1n)&~ROW_FIRST&FULL)|((empty>>1n)&~ROW_LAST);
 const a={count3,countH,countV,longestH,longestV,empty:bitCount(empty),minusIsolated:-bitCount(empty&~neighbors),met:Number(count3>0)+Number(countH>0)+Number(countV>0)};
 if(assessCache.size>120000)assessCache.clear();assessCache.set(board,a);return a;
}
function lexGreater(a,b){if(!b)return true;for(let i=0;i<a.length;i++){if(a[i]>b[i])return true;if(a[i]<b[i])return false;}return false;}
function rank(state,mode){
 const a=assess(state.board),open=[a.count3,Math.min(a.countH,a.countV),a.countH+a.countV,a.minusIsolated,a.empty];
 if(mode==='score')return [state.score,Number(a.met===3),a.met,...open,state.streak,state.lines];
 if(mode==='space')return [Number(a.met===3),a.met,...open,state.score,state.streak,state.lines];
 if(mode==='streak')return [Number(a.met===3),a.met,state.score,state.streak,state.lines,...open];
 return [Number(a.met===3),a.met,state.score,...open,state.streak,state.lines];
}
function quickRank(state){const a=assess(state.board);return state.score*3+a.met*280+a.count3*10+Math.min(a.countH,a.countV)*9+(a.countH+a.countV)*2+a.minusIsolated*15+a.empty*2+state.streak*30;}
function assistQuickRank(state,mode){const a=assess(state.board);if(mode==='score')return state.score*8+a.met*220+a.count3*8+Math.min(a.countH,a.countV)*8+a.empty*2+state.streak*25;
 if(mode==='space')return a.met*550+a.count3*18+Math.min(a.countH,a.countV)*16+a.empty*2+state.score*2;
 return state.score*5+a.met*320+a.count3*10+Math.min(a.countH,a.countV)*10+a.empty*2+state.streak*25;
}
function historyBetter(candidate,previous){return !previous||lexGreater([candidate.score,candidate.lines,candidate.streak],[previous.score,previous.lines,previous.streak]);}
function truncateByMask(frontier,width,sortRank){
 if(frontier.length<=width)return frontier;
 const groups=new Map();for(const s of frontier){if(!groups.has(s.used))groups.set(s.used,[]);groups.get(s.used).push(s);}
 const chosen=[],per=Math.max(1,Math.floor(width/groups.size));
 for(const group of groups.values()){group.sort((a,b)=>sortRank(b)-sortRank(a));chosen.push(...group.slice(0,per));}
 if(chosen.length<width){const chosenKeys=new Set(chosen.map(s=>s.board.toString()+'-'+s.used));
  const extra=frontier.filter(s=>!chosenKeys.has(s.board.toString()+'-'+s.used));extra.sort((a,b)=>sortRank(b)-sortRank(a));chosen.push(...extra.slice(0,width-chosen.length));
 }
 return chosen.slice(0,width);
}
function solveOrdinary(board,pieces,mode,beam,progress){
 const tables=pieces.map(placements),frontier0=[{board,used:0,score:0,lines:0,streak:0,path:[]}];
 let frontier=frontier0,visited=0,exact=true;
 for(let depth=0;depth<pieces.length;depth++){
  const states=new Map();
  for(const s of frontier){
   const duplicate=new Set();
   for(let i=0;i<pieces.length;i++){
    if(s.used&(1<<i))continue;
    const repr=pieces[i].map(p=>p.join(':')).join(',');if(duplicate.has(repr))continue;duplicate.add(repr);
    for(const pl of tables[i]){
     if((s.board&pl.mask)!==0n)continue;
     const placed=place(s.board,pl.mask),n=placed.rows.length+placed.cols.length,p=pointsForLines(n);
     const next={board:placed.board,used:s.used|(1<<i),score:s.score+p,lines:s.lines+n,streak:s.streak+Number(n>0),path:[...s.path,{type:'piece',i,r:pl.r,c:pl.c,rows:placed.rows,cols:placed.cols,newBoard:placed.board,points:p}]};
     const key=(next.board<<4n)|BigInt(next.used),prev=states.get(key);if(historyBetter(next,prev))states.set(key,next);
     visited++;
    }
   }
  }
  if(!states.size)return {best:null,visited,exact};
  frontier=Array.from(states.values());
  if(depth<pieces.length-1&&frontier.length>beam){exact=false;frontier=truncateByMask(frontier,beam,quickRank);}
  if(progress)progress({stage:depth+1,total:pieces.length,states:visited,kept:frontier.length});
 }
 // Strict tiers: positive + all 3 open spaces -> positive and less space -> 0 point fallback.
 const scoring=frontier.filter(s=>s.score>0);
 if(scoring.length){const safe=scoring.filter(s=>assess(s.board).met===3);frontier=safe.length?safe:scoring;}
 else{const safe=frontier.filter(s=>assess(s.board).met===3);if(safe.length)frontier=safe;}
 let best=null,bestRank=null;
 for(const s of frontier){const k=rank(s,mode);if(lexGreater(k,bestRank)){best=s;bestRank=k;}}
 return {best,visited,exact};
}
function solveAssisted(board,pieces,assist,mode,beam,progress){
 const tables=pieces.map(placements);let frontier=[{board,used:0,score:0,lines:0,streak:0,path:[]}];
 let visited=0,exact=true;
 for(let depth=0;depth<pieces.length+1;depth++){
  const states=new Map();
  for(const s of frontier){
   const canFit=tables.some((table,i)=>!(s.used&(1<<i))&&table.some(pl=>(s.board&pl.mask)===0n));
   if(!(s.used&8)&&((s.used&7)===0||(s.used&7)===7||canFit)){
    for(let idx=0;idx<64;idx++){
     const p=BIT[idx];let nextBoard,rows=[],cols=[],points=0,lines=0;
     if(assist==='single'){
      if((s.board&p)!==0n)continue;
      const placement=place(s.board,p);nextBoard=placement.board;rows=placement.rows;cols=placement.cols;
      lines=rows.length+cols.length;points=pointsForLines(lines);
     }else{
      nextBoard=s.board&~HELP_MASKS[idx];if(nextBoard===s.board)continue;
     }
     const next={board:nextBoard,used:s.used|8,score:s.score+points,lines:s.lines+lines,streak:s.streak+Number(lines>0),
       path:[...s.path,{type:assist,i:null,r:Math.floor(idx/8),c:idx%8,rows,cols,newBoard:nextBoard,points}]};
     const key=(next.board<<4n)|BigInt(next.used),prev=states.get(key);if(historyBetter(next,prev))states.set(key,next);
     visited++;
    }
   }
   const duplicate=new Set();
   for(let i=0;i<pieces.length;i++){
    if(s.used&(1<<i))continue;
    const repr=pieces[i].map(p=>p.join(':')).join(',');if(duplicate.has(repr))continue;duplicate.add(repr);
    for(const pl of tables[i]){
     if((s.board&pl.mask)!==0n)continue;
     const placed=place(s.board,pl.mask),n=placed.rows.length+placed.cols.length,p=pointsForLines(n);
     const next={board:placed.board,used:s.used|(1<<i),score:s.score+p,lines:s.lines+n,streak:s.streak+Number(n>0),path:[...s.path,{type:'piece',i,r:pl.r,c:pl.c,rows:placed.rows,cols:placed.cols,newBoard:placed.board,points:p}]};
     const key=(next.board<<4n)|BigInt(next.used),prev=states.get(key);if(historyBetter(next,prev))states.set(key,next);
     visited++;
    }
   }
  }
  if(!states.size)return {best:null,visited,exact};
  frontier=Array.from(states.values());
  if(depth<pieces.length&&frontier.length>beam){exact=false;frontier=truncateByMask(frontier,beam,s=>assistQuickRank(s,mode));}
  if(progress)progress({stage:depth+1,total:pieces.length+1,states:visited,kept:frontier.length});
 }
 let best=null,bestRank=null;
 for(const s of frontier){if(s.used!==(8|((1<<pieces.length)-1)))continue;
  const k=rank(s,mode);if(lexGreater(k,bestRank)){best=s;bestRank=k;}}
 return {best,visited,exact};
}
// "Xóa" removes ONE of the three offered pieces; it does not erase cells already on the board.
// Delete must occur before placing the remaining two pieces, avoiding any unwinnable intermediate state.
function solveDelete(board,pieces,beam,progress,deleteChoice='auto'){
 if(pieces.length!==3)throw Error('Trợ Xóa yêu cầu đúng 3 khối được cho.');
 const choices=deleteChoice==='auto'?[0,1,2]:[Number(deleteChoice)];
 if(choices.some(i=>!Number.isInteger(i)||i<0||i>=3))throw Error('Chọn khối để xóa không hợp lệ.');
 let winner=null,winnerRank=null,visited=0,exact=true;
 for(const deleted of choices){
  const indices=[0,1,2].filter(i=>i!==deleted),subset=indices.map(i=>pieces[i]);
  const result=solveOrdinary(board,subset,'score',beam,progress);
  visited+=result.visited;exact=exact&&result.exact;
  if(!result.best)continue;
  const candidate=result.best,a=assess(candidate.board);
  // Priority: points AND 3/3 spaces -> points even without all spaces -> 0 points with best spaces.
  const tier=candidate.score>0?(a.met===3?3:2):1;
  const openness=[a.met,a.count3,Math.min(a.countH,a.countV),a.countH+a.countV,a.minusIsolated,a.empty];
  const priority=tier===1?[tier,...openness,candidate.score,candidate.streak]:[tier,candidate.score,...openness,candidate.streak,candidate.lines];
  if(lexGreater(priority,winnerRank)){
   winnerRank=priority;
   winner={...candidate,path:[{type:'delete',deletedPiece:deleted},...candidate.path.map(step=>({...step,i:indices[step.i]}))],deletedPiece:deleted};
  }
 }
 return {best:winner,visited,exact};
}
function solve(boardGrid,rawPieces,mode='score',assist='none',search='accurate',progress,deleteChoice='auto'){
 if(!['balanced','score','space','streak'].includes(mode))throw Error('Chế độ ưu tiên không hợp lệ.');
 if(!['none','bomb','single','delete'].includes(assist))throw Error('Chế độ trợ không hợp lệ.');
 if(!['fast','accurate','deep'].includes(search))throw Error('Mức tìm kiếm không hợp lệ.');
 if(!Array.isArray(rawPieces)||rawPieces.length<1||rawPieces.length>3)throw Error('Cần nhập 1–3 khối.');
 const board=maskFromGrid(boardGrid);
 if(ROWS.some(m=>(board&m)===m)||COLS.some(m=>(board&m)===m))throw Error('Có hàng hoặc cột đã đầy sẵn. Chụp sau khi game xóa đường hoặc sửa bàn cờ.');
 const pieces=rawPieces.map(canonicalPiece);
 const widths=assist==='none'?{fast:3500,accurate:32000,deep:110000}:{fast:4500,accurate:32000,deep:110000};
 const outcome=assist==='none'?solveOrdinary(board,pieces,mode,widths[search],progress):assist==='delete'?solveDelete(board,pieces,widths[search],progress,deleteChoice):solveAssisted(board,pieces,assist,mode,widths[search],progress);
 const {best,visited,exact}=outcome;
 if(!best)return {found:false,complete:false,exact,states:visited,suggest_assists:assist==='none'?['bomb','single','delete']:[],
  message:assist==='none'?'Không thể đặt đủ 3 khối khi không dùng trợ. Không vẽ nước đi dở dang vì có thể thua ngay.':assist==='delete'?'Không tìm được cách đặt đủ 2 khối còn lại sau khi xóa một khối.':'Không tìm được chuỗi đặt đủ các khối với trợ đã chọn.'};
 const steps=[];let cur=board;
 for(const action of best.path){
  const {type,i,r,c,rows=[],cols=[],newBoard=cur,points=0}=action;
  const before=cur;let intermediate,affected=[];
  if(type==='piece'){
   affected=pieces[i].map(([dr,dc])=>[r+dr+1,c+dc+1]);
   let mask=0n;for(const [rr,cc] of affected)mask|=BIT[(rr-1)*8+cc-1];
   if((mask&before)!==0n)throw Error('Nước đi đè lên gạch cũ.');
   intermediate=before|mask;
   const test=place(before,mask);
   if(test.board!==newBoard||String(test.rows)!==String(rows)||String(test.cols)!==String(cols))throw Error('Lời giải và bàn minh họa không khớp.');
  }else if(type==='delete'){
   intermediate=before;
   if(newBoard!==before)throw Error('Trợ Xóa không được thay đổi bàn cờ.');
  }else if(type==='bomb'){
   const idx=r*8+c;affected=[[r+1,c+1],...[[-1,0],[1,0],[0,-1],[0,1]].map(([dr,dc])=>[r+dr+1,c+dc+1]).filter(([rr,cc])=>rr>=1&&rr<=8&&cc>=1&&cc<=8)];
   intermediate=before;
   if((before&~HELP_MASKS[idx])!==newBoard)throw Error('Lời giải Bom bị lệch.');
  }else{
   const mask=BIT[r*8+c];affected=[[r+1,c+1]];intermediate=before|mask;
   const test=place(before,mask);
   if(test.board!==newBoard||String(test.rows)!==String(rows)||String(test.cols)!==String(cols))throw Error('Lời giải Nhét bị lệch.');
  }
  const common={type,row:type==='delete'?null:r+1,col:type==='delete'?null:c+1,cleared_rows:rows.map(x=>x+1),cleared_cols:cols.map(x=>x+1),points,
   before_board:gridFromMask(before),placed_board:gridFromMask(intermediate),board:gridFromMask(newBoard),effect_cells:affected};
  if(type==='piece')common.piece=i+1,common.cells=affected;
  if(type==='delete'){common.deleted_piece=action.deletedPiece+1;common.deleted_shape=pieces[action.deletedPiece].map(pt=>pt.slice());}
  steps.push(common);cur=newBoard;
 }
 if(cur!==best.board)throw Error('Trạng thái kết thúc không khớp.');
 const a=assess(cur),empty3=Z3.filter(x=>(cur&x.mask)===0n).map(x=>[x.r,x.c]),
   horizontal5=H5.filter(x=>(cur&x.mask)===0n).map(x=>[x.r,x.c]),
   vertical5=V5.filter(x=>(cur&x.mask)===0n).map(x=>[x.r,x.c]);
 const unmet=[...(!a.count3?['3×3']:[]),...(!a.countH?['ngang 5 ô']:[]),...(!a.countV?['dọc 5 ô']:[])];
 const countByLines=new Map();for(const step of steps){const lines=step.cleared_rows.length+step.cleared_cols.length;if(lines)countByLines.set(lines,(countByLines.get(lines)||0)+1);}const groups=Array.from(countByLines,([lines,count])=>({lines,count,points:pointsForLines(lines)})).sort((a,b)=>a.lines-b.lines);
 const fallbackNoPoints=assist==='none'&&best.score===0,fallbackNoOpenSpace=assist==='none'&&unmet.length>0;
 return {found:true,complete:true,mode,assist_used:assist,total_points:best.score,total_lines:best.lines,clearing_moves:best.streak,clearing_groups:groups,deleted_piece:assist==='delete'?best.deletedPiece+1:null,offered_shapes:assist==='delete'?pieces.map(shape=>shape.map(pt=>pt.slice())):null,
  requirements_met:unmet.length===0,unmet_requirements:unmet,has_3x3:a.count3>0,has_horizontal_5:a.countH>0,has_vertical_5:a.countV>0,
  empty3_count:a.count3,empty3_locations:empty3,horizontal5_count:a.countH,horizontal5_locations:horizontal5,
  vertical5_count:a.countV,vertical5_locations:vertical5,longest_horizontal:a.longestH,longest_vertical:a.longestV,
  longest_empty_line:Math.max(a.longestH,a.longestV),empty_cells:a.empty,isolated_empty:-a.minusIsolated,states:visited,exact,steps,final_board:gridFromMask(cur),
  suggest_assists:assist==='none'&&(fallbackNoOpenSpace||fallbackNoPoints)?['bomb','single','delete']:[],
  fallback_no_open_space:fallbackNoOpenSpace,fallback_no_points:fallbackNoPoints,
  priority_tier:assist!=='none'?'assisted':fallbackNoPoints?'last_resort_zero':fallbackNoOpenSpace?'scoring_without_full_space':'scoring_with_full_space',
  survival_verified:true,aid_note:assist==='none'?'':assist==='delete'?'Đã thử xóa một khối được cho và đặt đủ hai khối còn lại; không xóa gạch trên bàn.':'Đã xét trợ trước hoặc giữa các khối và mọi tâm hợp lệ; khi tìm kiếm cắt nhánh kết quả chưa chắc tối ưu.',
  provisional_score:steps.some(s=>s.cleared_rows.length+s.cleared_cols.length>=5),
  warning:(fallbackNoPoints?'Phương án 0 điểm chỉ là lựa chọn cuối cùng. ':'')+(unmet.length?'Chưa giữ được: '+unmet.join(', ')+'.':'')};
}
root.BlockPuzzleSolver={version:'10.5.1',solve,maskFromGrid,gridFromMask,canonicalPiece,pointsForLines,assess,place,placements};
if(typeof module!=='undefined'&&module.exports)module.exports=root.BlockPuzzleSolver;
})(typeof self!=='undefined'?self:globalThis);
