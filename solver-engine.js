/* Block Puzzle Solver V12.30 — pure JS, no API/server/dependencies.
   Board = two unsigned 32-bit halves: lo = rows 1–4, hi = rows 5–8 (bit = row*8 + col).
   Scoring (Shopee): 1 point per placed cell + line points (1/2/3/4 lines at once: 300/400/600/800).
   Combo carries across turns and is lost only when a whole turn clears no line. */
(function blockSolverEngine(root) {
'use strict';
const VERSION='12.50.20';
// Isolate the original release, including in offline Blob workers.
const classic106=(()=>{
 const module={exports:{}},self={};
/* Block Puzzle Solver V10.6.0 — pure JS, no API/server/dependencies.
   Board = two unsigned 32-bit halves: lo = rows 1–4, hi = rows 5–8 (bit = row*8 + col).
   Scoring (Shopee): 1 point per placed cell + line points (1/2/3/4 lines at once: 300/400/600/800).
   Combo carries across turns and is lost only when a whole turn clears no line. */
(function (root) {
'use strict';
const VERSION='10.6.0';
const pc32=(x)=>{x=x-((x>>>1)&0x55555555);x=(x&0x33333333)+((x>>>2)&0x33333333);return (Math.imul((x+(x>>>4))&0x0F0F0F0F,0x01010101)>>>24);};
const POP8=Array.from({length:256},(_,v)=>pc32(v));
const COL_HALF=Array.from({length:8},(_,c)=>(0x01010101<<c)>>>0);
const ROW_REMOVE_HALF=Array.from({length:16},(_,b)=>{let m=0;for(let r=0;r<4;r++)if(b&(1<<r))m|=255<<(8*r);return m>>>0;});
const COL_REMOVE=Array.from({length:256},(_,b)=>{let m=0;for(let c=0;c<8;c++)if(b&(1<<c))m|=COL_HALF[c];return m>>>0;});
const LONG_ZERO=Array.from({length:256},(_,v)=>{let n=0,best=0;for(let j=0;j<8;j++){n=(v&(1<<j))?0:n+1;if(n>best)best=n;}return best;});
const bitList=(b)=>{const out=[];for(let i=0;i<8;i++)if(b&(1<<i))out.push(i);return out;};
function maskOf(cells){let lo=0,hi=0;for(const [r,c] of cells){if(r<4)lo|=1<<(r*8+c);else hi|=1<<((r-4)*8+c);}return {lo:lo>>>0,hi:hi>>>0};}
const hasCell=(lo,hi,r,c)=>r<4?((lo>>>(r*8+c))&1)===1:((hi>>>((r-4)*8+c))&1)===1;
const free=(lo,hi,m)=>(lo&m.lo)===0&&(hi&m.hi)===0;

const Z3=[],H5=[],V5=[];
for(let r=0;r<6;r++)for(let c=0;c<6;c++){const cells=[];for(let dr=0;dr<3;dr++)for(let dc=0;dc<3;dc++)cells.push([r+dr,c+dc]);Z3.push({r:r+1,c:c+1,...maskOf(cells)});}
for(let r=0;r<8;r++)for(let c=0;c<4;c++)H5.push({r:r+1,c:c+1,...maskOf([0,1,2,3,4].map(k=>[r,c+k]))});
for(let r=0;r<4;r++)for(let c=0;c<8;c++)V5.push({r:r+1,c:c+1,...maskOf([0,1,2,3,4].map(k=>[r+k,c]))});
// Bomb (confirmed): destroys a plus shape of 5 cells centred on the chosen cell.
const HELP_MASKS=Array.from({length:64},(_,idx)=>{const r=idx>>3,c=idx&7;
 return maskOf([[r,c],[r-1,c],[r+1,c],[r,c-1],[r,c+1]].filter(([rr,cc])=>rr>=0&&rr<8&&cc>=0&&cc<8));});
const CELL_MASKS=Array.from({length:64},(_,idx)=>maskOf([[idx>>3,idx&7]]));

// Common pieces of this game family (no rotation; each orientation is a separate piece).
// Used to estimate how many possible next-turn pieces still fit on a board.
const CATALOG_SRC=['#','##','#|#','###','#|#|#','####','#|#|#|#','#####','#|#|#|#|#',
 '##|##','###|###|###','###|###','##|##|##',
 '##|#.','##|.#','#.|##','.#|##',
 '#.|#.|##','.#|.#|##','##|#.|#.','##|.#|.#','###|#..','###|..#','#..|###','..#|###',
 '###|.#.','.#.|###','#.|##|#.','.#|##|.#',
 '##.|.##','.##|##.','#.|##|.#','.#|##|#.',
 '###|#..|#..','###|..#|..#','#..|#..|###','..#|..#|###',
 '#.|.#','.#|#.',
 // Seen in real Shopee turns (2026-11-07 log): U, 3-cell diagonal, big T — all orientations.
 '##|#.|##','##|.#|##','###|#.#','#.#|###','..#|.#.|#..','#..|.#.|..#',
 '###|.#.|.#.','.#.|.#.|###','#..|###|#..','..#|###|..#'];
// Relative frequency of each piece, counted from 78 real pieces (26 turns, log of 2026-11-07).
// The 3×3 square is very common (21/78). Shapes not seen yet get a small weight of 0.5.
const PIECE_COUNTS={'###|###|###':21,'#.|.#':4,'..#|###':4,'##|##':4,'###|.#.':3,'#..|#..|###':3,'##|#.|#.':2,'.##|##.':2,
 '#.|##|.#':2,'#|#|#|#|#':2,'##|#.|##':2,'..#|..#|###':2,'#|#':2,'.#.|###':2,'###':2,'.#|.#|##':2,'###|#.#':2,'..#|.#.|#..':2,
 '.#|#.':2,'#.|#.|##':1,'###|#..|#..':1,'##|.#':1,'##':1,'###|.#.|.#.':1,'#':1,'.#|##':1,'#..|###':1,'#..|###|#..':1,'#|#|#':1,
 '###|..#|..#':1,'###|#..':1,'#.#|###':1};
const CATALOG=CATALOG_SRC.map(src=>{const cells=[];src.split('|').forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch==='#')cells.push([r,c]);}));
 const t=placements(cells),lo=new Uint32Array(t.length),hi=new Uint32Array(t.length),rows=new Uint8Array(t.length),cols=new Uint8Array(t.length);
 t.forEach((p,k)=>{lo[k]=p.lo;hi[k]=p.hi;rows[k]=p.rows;cols[k]=p.cols;});return {src,size:cells.length,weight:PIECE_COUNTS[src]||0.5,lo,hi,rows,cols};});
const WEIGHT_TOTAL=CATALOG.reduce((v,p)=>v+p.weight,0);

function maskFromGrid(grid){
 if(!Array.isArray(grid)||grid.length!==8||grid.some(r=>!Array.isArray(r)||r.length!==8))throw Error('Bàn cờ phải có đúng 8×8 ô.');
 const cells=[];for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(grid[r][c])cells.push([r,c]);return maskOf(cells);
}
function gridFromMask(lo,hi){if(typeof lo==='object'){hi=lo.hi;lo=lo.lo;}return Array.from({length:8},(_,r)=>Array.from({length:8},(_,c)=>hasCell(lo,hi,r,c)));}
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
  let rows=0,cols=0;for(const [dr,dc] of piece){rows|=1<<(r+dr);cols|=1<<(c+dc);}
  out.push({r,c,rows,cols,...maskOf(piece.map(([dr,dc])=>[r+dr,c+dc]))});
 }return out;
}
function pointsForLines(n){return [0,300,400,600,800][n]??200*n;}
// Places a mask and clears full lines; result is left in these module variables to avoid allocation.
let PL_LO=0,PL_HI=0,PL_ROWS=0,PL_COLS=0;
function applyMask(lo,hi,mlo,mhi,rowsTouched,colsTouched){
 const flo=(lo|mlo)>>>0,fhi=(hi|mhi)>>>0;let rows=0,cols=0;
 for(let r=0,t=rowsTouched;t;r++,t>>=1){if(!(t&1))continue;const byte=r<4?(flo>>>(8*r))&255:(fhi>>>(8*(r-4)))&255;if(byte===255)rows|=1<<r;}
 for(let c=0,t=colsTouched;t;c++,t>>=1){if(!(t&1))continue;const m=COL_HALF[c];if(((flo&m)>>>0)===m&&((fhi&m)>>>0)===m)cols|=1<<c;}
 const rlo=ROW_REMOVE_HALF[rows&15]|COL_REMOVE[cols],rhi=ROW_REMOVE_HALF[rows>>4]|COL_REMOVE[cols];
 PL_LO=(flo&~rlo)>>>0;PL_HI=(fhi&~rhi)>>>0;PL_ROWS=rows;PL_COLS=cols;
 return POP8[rows]+POP8[cols];
}
function place(board,mask){
 if(!free(board.lo,board.hi,mask))throw Error('Khối đè lên ô đã có gạch.');
 applyMask(board.lo,board.hi,mask.lo,mask.hi,255,255);
 return {board:{lo:PL_LO,hi:PL_HI},rows:bitList(PL_ROWS),cols:bitList(PL_COLS)};
}

const assessCache=new Map();let assessSize=0;
function assess(lo,hi){
 if(typeof lo==='object'){hi=lo.hi;lo=lo.lo;}
 lo>>>=0;hi>>>=0;
 let inner=assessCache.get(lo);
 if(inner){const prev=inner.get(hi);if(prev)return prev;}
 else{if(assessSize>150000){assessCache.clear();assessSize=0;}inner=new Map();assessCache.set(lo,inner);}
 let count3=0,countH=0,countV=0;
 for(const x of Z3)if(free(lo,hi,x))count3++;
 for(const x of H5)if(free(lo,hi,x))countH++;
 for(const x of V5)if(free(lo,hi,x))countV++;
 let longestH=0,longestV=0,nearLines=0;
 for(let r=0;r<8;r++){const byte=r<4?(lo>>>(8*r))&255:(hi>>>(8*(r-4)))&255;longestH=Math.max(longestH,LONG_ZERO[byte]);if(POP8[byte]>=6)nearLines++;}
 for(let c=0;c<8;c++){let column=0;for(let r=0;r<8;r++)if(hasCell(lo,hi,r,c))column|=1<<r;longestV=Math.max(longestV,LONG_ZERO[column]);if(POP8[column]>=6)nearLines++;}
 const elo=(~lo)>>>0,ehi=(~hi)>>>0;
 const nlo=(elo<<8)|(elo>>>8)|(ehi<<24)|((elo<<1)&~COL_HALF[0])|((elo>>>1)&~COL_HALF[7]);
 const nhi=(ehi<<8)|(elo>>>24)|(ehi>>>8)|((ehi<<1)&~COL_HALF[0])|((ehi>>>1)&~COL_HALF[7]);
 const isolated=pc32(elo&~nlo)+pc32(ehi&~nhi);
 // Filled/empty boundaries (walls count as filled): fewer = more compact, easier board.
 const transitions=pc32((lo^(lo>>>1))&0x7F7F7F7F)+pc32((hi^(hi>>>1))&0x7F7F7F7F)
  +pc32(elo&COL_HALF[0])+pc32(ehi&COL_HALF[0])+pc32(elo&COL_HALF[7])+pc32(ehi&COL_HALF[7])
  +pc32((lo^(lo>>>8))&0x00FFFFFF)+pc32((hi^(hi>>>8))&0x00FFFFFF)+POP8[((lo>>>24)^hi)&255]
  +POP8[elo&255]+POP8[ehi>>>24];
 const a={lo,hi,count3,countH,countV,longestH,longestV,nearLines,transitions,empty:pc32(elo)+pc32(ehi),minusIsolated:-isolated,
  met:Number(count3>0)+Number(countH>0)+Number(countV>0),fit:-1};
 inner.set(hi,a);assessSize++;return a;
}
// Frequency-weighted share (0–1000) of pieces that still have a legal position; a.fitCount = plain count.
function futureFit(a){
 if(a.fit>=0)return a.fit;
 const {lo,hi}=a;let n=0,w=0;
 for(const p of CATALOG){const L=p.lo,H=p.hi;for(let k=0;k<L.length;k++)if((lo&L[k])===0&&(hi&H[k])===0){n++;w+=p.weight;break;}}
 a.fitCount=n;return a.fit=Math.round(1000*w/WEIGHT_TOTAL);
}
function futureFitCount(a){futureFit(a);return a.fitCount;}
// ---- Monte Carlo next-turn lookahead ----
// Fixed-seed samples of 3 random catalog pieces, shared by every candidate so comparisons are fair and repeatable.
const MC_LEVELS={fast:{candidates:8,samples:60,budget:4000,prefilter:5000},accurate:{candidates:24,samples:400,budget:6000,prefilter:6000},deep:{candidates:48,samples:800,budget:12000,prefilter:12000}};
function mulberry32(a){return function(){a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};}
const sampleCache=new Map();
function drawPiece(rnd){
 if(MC_POLICY.distribution==='uniform')return Math.floor(rnd()*CATALOG.length);
 let x=rnd()*WEIGHT_TOTAL;for(let i=0;i<CATALOG.length;i++){x-=CATALOG[i].weight;if(x<0)return i;}return CATALOG.length-1;
}
function mcSamples(n){
 const cacheKey=n+':'+MC_POLICY.distribution;
 if(sampleCache.has(cacheKey))return sampleCache.get(cacheKey);
 const rnd=mulberry32(20261116),out=[];
 for(let k=0;k<n;k++){const ids=[0,1,2].map(()=>drawPiece(rnd));ids.sort((x,y)=>CATALOG[y].size-CATALOG[x].size||x-y);out.push(ids);}
 sampleCache.set(cacheKey,out);return out;
}
// Can all pieces (catalog ids) be placed in some order, with line clears in between? Exceeding the budget counts as "no".
function canPlaceAll(lo,hi,ids,budget){
 let nodes=0;
 const fitsAnywhere=(lo,hi,P)=>{const L=P.lo,H=P.hi;for(let k=0;k<L.length;k++)if((lo&L[k])===0&&(hi&H[k])===0)return true;return false;};
 function rec(lo,hi,mask){
  if((mask&(mask-1))===0)return fitsAnywhere(lo,hi,CATALOG[ids[31-Math.clz32(mask)]]);
  let tried=-1;
  for(let j=0;j<ids.length;j++){
   if(!(mask&(1<<j))||ids[j]===tried)continue;tried=ids[j];
   const P=CATALOG[ids[j]],L=P.lo,H=P.hi;
   for(let k=0;k<L.length;k++){
    if((lo&L[k])!==0||(hi&H[k])!==0)continue;
    if(++nodes>budget)return false;
    applyMask(lo,hi,L[k],H[k],P.rows[k],P.cols[k]);
    if(rec(PL_LO,PL_HI,mask&~(1<<j)))return true;
   }
  }
  return false;
 }
 return rec(lo,hi,(1<<ids.length)-1);
}
// Experimental 2-ply value: greedily play each sampled next turn (largest piece first) and score the result.
function greedyValue(lo,hi,cfg){
 let total=0;
 for(const ids of mcSamples(cfg.samples)){
  let clo=lo,chi=hi,lines=0,ok=true;
  for(const id of ids){
   const P=CATALOG[id];let bestV=-Infinity,bLo=0,bHi=0,bN=0;
   for(let k=0;k<P.lo.length;k++){
    if((clo&P.lo[k])!==0||(chi&P.hi[k])!==0)continue;
    const n=applyMask(clo,chi,P.lo[k],P.hi[k],P.rows[k],P.cols[k]),nl=PL_LO,nh=PL_HI;
    const v=n*120+openScore(assess(nl,nh));
    if(v>bestV){bestV=v;bLo=nl;bHi=nh;bN=n;}
   }
   if(bestV===-Infinity){ok=false;break;}
   clo=bLo;chi=bHi;lines+=bN;
  }
  if(!ok&&canPlaceAll(lo,hi,ids,cfg.budget))ok=true,clo=lo,chi=hi; // greedy failed but a real order exists
  const fa=assess(clo,chi);total+=ok?1000+lines*60+openScore(fa)+(fa.met===3?MC_POLICY.zoneBonus:0):0;
 }
 return total/cfg.samples;
}
// Best outcome of one sampled next turn: -1 cannot place all 3, 0 placed without clearing (chain lost),
// 1 placed and cleared a line, 2 cleared a line AND still keeps the 3 open zones. Budget-limited search.
function bestOutcome(lo,hi,ids,budget){
 let nodes=0,best=-1;
 function rec(lo,hi,mask,cleared){
  if(mask===0){const o=cleared?(assess(lo,hi).met===3?2:1):0;if(o>best)best=o;return;}
  let tried=-1;
  for(let j=0;j<ids.length;j++){
   if(!(mask&(1<<j))||ids[j]===tried)continue;tried=ids[j];
   const P=CATALOG[ids[j]],L=P.lo,H=P.hi;
   for(let k=0;k<L.length;k++){
    if((lo&L[k])!==0||(hi&H[k])!==0)continue;
    if(++nodes>budget)return;
    const n=applyMask(lo,hi,L[k],H[k],P.rows[k],P.cols[k]);
    rec(PL_LO,PL_HI,mask&~(1<<j),cleared||n>0);
    if(best===2||nodes>budget)return;
   }
  }
 }
 rec(lo,hi,(1<<ids.length)-1,false);return best;
}
// Over the fixed samples: placeable = triples that fit at all (the game only deals those while the 3 zones exist),
// chain = placeable and a line can be cleared, chain2 = chain and the 3 zones survive.
function nextTurnStats(lo,hi,cfg){
 let placeable=0,chain=0,chain2=0;
 for(const ids of mcSamples(cfg.samples)){
  const o=bestOutcome(lo,hi,ids,cfg.budget);
  if(o>=0)placeable++;if(o>=1)chain++;if(o>=2)chain2++;
 }
 return {placeable,chain,chain2,samples:cfg.samples};
}
function survivalCount(lo,hi,cfg){let n=0;for(const ids of mcSamples(cfg.samples))if(canPlaceAll(lo,hi,ids,cfg.budget))n++;return n;}
function openScore(a){return a.count3*4+Math.min(a.countH,a.countV)*3+(a.countH+a.countV)-a.transitions*2+a.minusIsolated*20+a.empty*2+a.nearLines*3;}
function lexGreater(a,b){if(!b)return true;for(let i=0;i<a.length;i++){if(a[i]>b[i])return true;if(a[i]<b[i])return false;}return false;}
// Hard priorities for every mode (user rule): 1) kept = this turn clears at least one line (keeps the chain),
// 2) m3 = the final board keeps an empty 3×3, a vertical 5 and a horizontal 5 — then the next turn is always placeable.
function modeRest(s,a,mode){
 const fit=futureFit(a),open=openScore(a);
 if(mode==='score')return [s.score,fit,open,s.streak];
 if(mode==='balanced')return [fit,s.score,open,s.streak];
 if(mode==='space')return [fit,open,s.score];
 return [s.streak,s.score,fit,open]; // 'streak'
}
function rank(s,mode){const a=assess(s.lo,s.hi);return [Number(s.linePts>0),Number(a.met===3),...modeRest(s,a,mode)];}
function quickRank(s,mode){const a=assess(s.lo,s.hi),open=openScore(a);
 if(mode==='space')return a.met*550+open*3+s.linePts*2;
 return s.linePts*3+a.met*280+open*2+s.streak*30;
}
function historyBetter(c,p){return !p||c.score>p.score||(c.score===p.score&&(c.lines>p.lines||(c.lines===p.lines&&c.streak>p.streak)));}
function offer(states,s){
 let inner=states.get(s.lo);if(!inner){inner=new Map();states.set(s.lo,inner);}
 const k=s.hi*16+s.used,prev=inner.get(k);if(historyBetter(s,prev))inner.set(k,s);
}
function collect(states){const out=[];for(const inner of states.values())for(const s of inner.values())out.push(s);return out;}
function truncateByMask(frontier,width,sortRank){
 if(frontier.length<=width)return frontier;
 for(const s of frontier)s.q=sortRank(s);
 const groups=new Map();for(const s of frontier){if(!groups.has(s.used))groups.set(s.used,[]);groups.get(s.used).push(s);}
 const chosen=new Set(),per=Math.max(1,Math.floor(width/groups.size));
 for(const group of groups.values()){group.sort((a,b)=>b.q-a.q);for(const s of group.slice(0,per))chosen.add(s);}
 if(chosen.size<width){const extra=frontier.filter(s=>!chosen.has(s)).sort((a,b)=>b.q-a.q);for(const s of extra){if(chosen.size>=width)break;chosen.add(s);}}
 return Array.from(chosen).slice(0,width);
}
function startState(board){return {lo:board.lo,hi:board.hi,used:0,score:0,linePts:0,lines:0,streak:0,parent:null,act:null};}
function child(s,usedBit,act,n){
 const lp=pointsForLines(n);
 return {lo:PL_LO,hi:PL_HI,used:s.used|usedBit,score:s.score+lp+act.cellPts,linePts:s.linePts+lp,lines:s.lines+n,streak:s.streak+Number(n>0),parent:s,act};
}
function expandPieces(s,pieces,tables,states){
 const duplicate=new Set();let visited=0;
 for(let i=0;i<pieces.length;i++){
  if(s.used&(1<<i))continue;
  const repr=pieces[i].join(';');if(duplicate.has(repr))continue;duplicate.add(repr);
  for(const pl of tables[i]){
   if((s.lo&pl.lo)!==0||(s.hi&pl.hi)!==0)continue;
   const n=applyMask(s.lo,s.hi,pl.lo,pl.hi,pl.rows,pl.cols);
   offer(states,child(s,1<<i,{type:'piece',i,r:pl.r,c:pl.c,rows:PL_ROWS,cols:PL_COLS,lo:PL_LO,hi:PL_HI,cellPts:pieces[i].length},n));
   visited++;
  }
 }
 return visited;
}
function solveOrdinary(board,pieces,mode,beam,progress){
 const tables=pieces.map(placements);let frontier=[startState(board)],visited=0,exact=true;
 for(let depth=0;depth<pieces.length;depth++){
  const states=new Map();
  for(const s of frontier)visited+=expandPieces(s,pieces,tables,states);
  frontier=collect(states);
  if(!frontier.length)return {finals:[],visited,exact};
  if(depth<pieces.length-1&&frontier.length>beam){exact=false;frontier=truncateByMask(frontier,beam,s=>quickRank(s,mode));}
  if(progress)progress({stage:depth+1,total:pieces.length,states:visited,kept:frontier.length});
 }
 return {finals:frontier,visited,exact};
}
function solveAssisted(board,pieces,assist,mode,beam,progress){
 const tables=pieces.map(placements),fullPieces=(1<<pieces.length)-1,done=8|fullPieces;
 let frontier=[startState(board)],visited=0,exact=true;
 for(let depth=0;depth<pieces.length+1;depth++){
  const states=new Map();
  for(const s of frontier){
   const usedPieces=s.used&fullPieces;
   // Confirmed rule: right after a piece is placed (or an aid is used), if no remaining piece fits,
   // the game ends at once with no chance to use an aid. At the deal (before any move) an aid may always
   // be used — that is how a dealt set that cannot all be placed is rescued — and so may an aid after the last piece.
   // The search therefore finds the order "aid before the piece that would leave the rest stuck".
   const canFit=tables.some((table,i)=>!(s.used&(1<<i))&&table.some(pl=>(s.lo&pl.lo)===0&&(s.hi&pl.hi)===0));
   if(!(s.used&8)&&(usedPieces===0||usedPieces===fullPieces||canFit)){
    const seen=new Set();
    for(let idx=0;idx<64;idx++){
     let n=0,cellPts=0;
     if(assist==='single'){
      const m=CELL_MASKS[idx];if((s.lo&m.lo)!==0||(s.hi&m.hi)!==0)continue;
      n=applyMask(s.lo,s.hi,m.lo,m.hi,1<<(idx>>3),1<<(idx&7));cellPts=1;
     }else{
      const m=HELP_MASKS[idx];if((s.lo&m.lo)===0&&(s.hi&m.hi)===0)continue;
      PL_LO=(s.lo&~m.lo)>>>0;PL_HI=(s.hi&~m.hi)>>>0;PL_ROWS=0;PL_COLS=0;
      const key=PL_LO+':'+PL_HI;if(seen.has(key))continue;seen.add(key);
     }
     offer(states,child(s,8,{type:assist,i:null,r:idx>>3,c:idx&7,rows:PL_ROWS,cols:PL_COLS,lo:PL_LO,hi:PL_HI,cellPts},n));
     visited++;
    }
   }
   visited+=expandPieces(s,pieces,tables,states);
  }
  frontier=collect(states);
  if(!frontier.length)return {finals:[],visited,exact};
  if(depth<pieces.length&&frontier.length>beam){exact=false;frontier=truncateByMask(frontier,beam,s=>quickRank(s,mode));}
  if(progress)progress({stage:depth+1,total:pieces.length+1,states:visited,kept:frontier.length});
 }
 return {finals:frontier.filter(s=>s.used===done),visited,exact};
}
function lexCompare(a,b){for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]>b[i]?-1:1;return 0;}
// 1) rank every final board with the cheap evaluation, 2) keep the best distinct boards,
// 3) estimate next-turn survival by Monte Carlo and re-rank those candidates with it.
// Keep only the top `limit` distinct boards by keyFn (no full sort: finals can number in the hundreds of thousands).
function topDistinct(finals,keyFn,limit){
 const top=[],byBoard=new Map();
 for(const s of finals){
  const k=keyFn(s);
  if(top.length>=limit&&lexCompare(k,top[top.length-1].k)>=0)continue;
  const key=s.lo+':'+s.hi,prev=byBoard.get(key);
  if(prev){if(lexCompare(k,prev.k)>=0)continue;top.splice(top.indexOf(prev),1);}
  const item={s,k,key};let pos=top.length;while(pos>0&&lexCompare(k,top[pos-1].k)<0)pos--;
  top.splice(pos,0,item);byBoard.set(key,item);
  if(top.length>limit){const out=top.pop();byBoard.delete(out.key);}
 }
 return top.map(x=>x.s);
}
// Lookahead term placed right after the hard priorities [kept, m3]:
//  'off' (DEFAULT since 2026-11-17, user choice): no lookahead; rank = [keeps chain, keeps 3 zones, most points, ...].
//  'chain2' (the user's definition of survival): % of placeable sampled next turns that can clear a line
//   AND still keep the 3 open zones afterwards. Real logs show the game deals hard triples far more often than random
//   (chain+3 zones: 70% predicted vs 30% real), so small differences matter: tolerance is 0 and points only break ties,
//  'greedy': greedy next-turn value (placed, lines, openness, +zoneBonus if 3 zones remain; mixes in points),
//  'chain': % that can clear a line, 'mix': chain2 then greedy, 'off': none.
// Percentages are compared in steps of `bucket` % so sampling noise does not override points.
const MC_POLICY={kind:'off',distribution:'observed',bucket:10,tolerance:0,greedyBucket:20,zoneBonus:300};
function lookTerm(s){
 const k=MC_POLICY.kind;
 if(k==='off')return [];
 if(k!=='greedy'&&s.next===undefined)return [];
 if(k==='greedy')return [Math.floor(s.gv/MC_POLICY.greedyBucket)];
 if(k==='mix'){const pct=s.next.placeable?s.next.chain2*100/s.next.placeable:0;return [Math.floor(pct/MC_POLICY.bucket+1e-9),Math.floor(s.gv/MC_POLICY.greedyBucket)];}
 const pct=x=>s.next.placeable?x*100/s.next.placeable:0,b=x=>Math.floor(pct(x)/MC_POLICY.bucket+1e-9);
 if(k==='chain2')return [s.look|0];
 return [b(s.next.chain)];
}
// chain2: mark the candidates (inside the best [kept, m3] tier) whose next-turn chain+3-zones % is within tolerance of the best.
const chain2Pct=s=>s.next&&s.next.placeable?s.next.chain2*100/s.next.placeable:0;
function markSafe(cands){
 if(MC_POLICY.kind!=='chain2')return;
 const tier=s=>{const a=assess(s.lo,s.hi);return (s.linePts>0?2:0)+(a.met===3?1:0);};
 let top=-1,best=-1;for(const s of cands){s.tierK=tier(s);if(s.tierK>top)top=s.tierK;}
 for(const s of cands)if(s.tierK===top&&s.next)best=Math.max(best,chain2Pct(s));
 for(const s of cands)s.look=Number(s.tierK===top&&chain2Pct(s)>=best-MC_POLICY.tolerance-1e-9);
}
// Inside the tolerance band, chain2 still breaks ties: right after points in 'score'/'streak', first in 'balanced'/'space'.
function finalRank(s,mode){const a=assess(s.lo,s.hi),rest=modeRest(s,a,mode);
 if(MC_POLICY.kind==='chain2'&&s.next){const p=Math.round(chain2Pct(s));const at=mode==='score'?1:mode==='streak'?2:0;rest.splice(at,0,p);}
 return [Number(s.linePts>0),Number(a.met===3),...lookTerm(s),...rest];}
function chooseAmong(cands,mode){let best=null,bestRank=null;for(const s of cands){const k=finalRank(s,mode);if(lexGreater(k,bestRank)){best=s;bestRank=k;}}return best;}
// 1) shortlist the best distinct boards by the mode's ranking and by a safety ranking (both after [kept, m3]),
// 2) simulate sampled next turns on each, 3) re-rank the shortlist with the lookahead term.
// Cheap checks used to pre-filter very large final frontiers (assisted search can leave ~10^6 boards).
function zones3(lo,hi){let ok=false;for(const x of Z3)if(free(lo,hi,x)){ok=true;break;}if(!ok)return false;
 ok=false;for(const x of H5)if(free(lo,hi,x)){ok=true;break;}if(!ok)return false;
 for(const x of V5)if(free(lo,hi,x))return true;return false;}
function cheapOpen(lo,hi){const elo=(~lo)>>>0,ehi=(~hi)>>>0;
 const tr=pc32((lo^(lo>>>1))&0x7F7F7F7F)+pc32((hi^(hi>>>1))&0x7F7F7F7F)+pc32((lo^(lo>>>8))&0x00FFFFFF)+pc32((hi^(hi>>>8))&0x00FFFFFF)+POP8[((lo>>>24)^hi)&255];
 return (pc32(elo)+pc32(ehi))*4-tr*2;}
function prefilter(finals,mode,limit){
 let top=-1;for(const s of finals){s.tier=(s.linePts>0?2:0)+(zones3(s.lo,s.hi)?1:0);if(s.tier>top)top=s.tier;}
 let pool=finals.filter(s=>s.tier===top);
 if(pool.length<=limit)return pool;
 for(const s of pool){const o=cheapOpen(s.lo,s.hi);
  s.q=mode==='streak'?s.streak*1e7+s.score*600+o:mode==='score'?s.score*600+o:o*1000+s.score;}
 pool.sort((x,y)=>y.q-x.q);return pool.slice(0,limit);
}
function pickBest(finals,mode,ctx){
 if(!finals.length)return null;
 for(const s of finals){delete s.next;delete s.gv;delete s.look;}
 const cfg=ctx.mc;
 finals=prefilter(finals,mode,cfg.prefilter);
 if(MC_POLICY.kind==='off')return chooseAmong(finals,mode);
 const byMode=topDistinct(finals,s=>rank(s,mode),cfg.candidates);
 const bySafety=topDistinct(finals,s=>{const a=assess(s.lo,s.hi);return [Number(s.linePts>0),Number(a.met===3),futureFit(a),openScore(a),s.score];},cfg.candidates);
 const candidates=[...new Set([...byMode,...bySafety])],cache=new Map();
 for(const s of candidates){const key=s.lo+':'+s.hi;
  if(!cache.has(key))cache.set(key,{next:MC_POLICY.kind==='greedy'?undefined:nextTurnStats(s.lo,s.hi,cfg),gv:(MC_POLICY.kind==='greedy'||MC_POLICY.kind==='mix')?greedyValue(s.lo,s.hi,cfg):undefined});
  const v=cache.get(key);s.next=v.next;s.gv=v.gv;}
 markSafe(candidates);return chooseAmong(candidates,mode);
}
// "Xóa" removes ONE of the three offered pieces; it does not erase cells already on the board.
function solveDelete(board,pieces,mode,beam,progress,ctx,choices){
 if(pieces.length!==3)throw Error('Trợ Xóa yêu cầu đúng 3 khối được cho.');
 let visited=0,exact=true;const options=[];
 for(const deleted of choices){
  const indices=[0,1,2].filter(i=>i!==deleted);
  const result=solveOrdinary(board,indices.map(i=>pieces[i]),mode,beam,progress);
  visited+=result.visited;exact=exact&&result.exact;
  const best=pickBest(result.finals,mode,ctx);if(!best)continue;
  best.deleteInfo={deleted,indices};options.push(best);
 }
 markSafe(options);const chosen=chooseAmong(options,mode);
 return {winner:chosen?{best:chosen,...chosen.deleteInfo}:null,visited,exact};
}
// An aid is a limited resource: use it only when it gains line points, saves the board,
// restores all three open zones or raises next-turn survival by at least 10 percentage points.
function aidWorthIt(assisted,base,ctx){
 if(!assisted)return false;if(!base)return true;
 if(assisted.linePts>0&&base.linePts===0)return true; // aid saves the chain
 const A=assess(assisted.lo,assisted.hi),B=assess(base.lo,base.hi);
 if(A.met===3&&B.met!==3)return true;                  // aid keeps the 3 zones
 if(assisted.linePts>base.linePts)return true;
 const pct=x=>x&&x.next&&x.next.placeable?x.next.chain2*100/x.next.placeable:0;
 return pct(assisted)-pct(base)>=10;
}
function nextTurnFields(n){const pct=x=>n.placeable?Math.round(x*1000/n.placeable)/10:0;
 return {next_turn_survival:Math.round(n.placeable*1000/n.samples)/10,next_turn_chain:pct(n.chain),next_turn_chain_zones:pct(n.chain2)};}
function pathOf(s){const out=[];for(let x=s;x&&x.act;x=x.parent)out.push(x.act);return out.reverse();}
function solve(boardGrid,rawPieces,mode='score',assist='none',search='accurate',progress,deleteChoice='auto',options={}){

 if(!['balanced','score','space','streak'].includes(mode))throw Error('Chế độ ưu tiên không hợp lệ.');
 if(!['none','bomb','single','delete'].includes(assist))throw Error('Chế độ trợ không hợp lệ.');
 if(!['fast','accurate','deep'].includes(search))throw Error('Mức tìm kiếm không hợp lệ.');
 if(!Array.isArray(rawPieces)||rawPieces.length<1||rawPieces.length>3)throw Error('Cần nhập 1–3 khối.');
 const ctx={hasCombo:!!(options&&options.hasCombo),forceAid:!!(options&&options.forceAid),mc:MC_LEVELS[search]};
 const board=maskFromGrid(boardGrid);
 for(let r=0;r<8;r++){const byte=r<4?(board.lo>>>(8*r))&255:(board.hi>>>(8*(r-4)))&255;if(byte===255)throw Error('Có hàng hoặc cột đã đầy sẵn. Chụp sau khi game xóa đường hoặc sửa bàn cờ.');}
 for(let c=0;c<8;c++){const m=COL_HALF[c];if(((board.lo&m)>>>0)===m&&((board.hi&m)>>>0)===m)throw Error('Có hàng hoặc cột đã đầy sẵn. Chụp sau khi game xóa đường hoặc sửa bàn cờ.');}
 const pieces=rawPieces.map(canonicalPiece);
 const beam={fast:4500,accurate:32000,deep:110000}[search];
 let best=null,visited=0,exact=true,usedAid=assist,deletedPiece=null,pieceIndex=null,aidSkipped=false;
 const base=solveOrdinary(board,pieces,mode,beam,assist==='none'?progress:null);
 visited+=base.visited;exact=base.exact;
 const baseBest=pickBest(base.finals,mode,ctx);
 if(assist==='none'){best=baseBest;}
 else if(assist==='delete'){
  const choices=deleteChoice==='auto'?[0,1,2]:[Number(deleteChoice)];
  if(choices.some(i=>!Number.isInteger(i)||i<0||i>=3))throw Error('Chọn khối để xóa không hợp lệ.');
  const d=solveDelete(board,pieces,mode,beam,progress,ctx,choices);visited+=d.visited;exact=exact&&d.exact;
  // Xóa is always used when asked (user rule). "auto" tries deleting each piece and keeps the one whose 2 remaining
  // pieces give: chain kept -> 3 zones kept -> best chance that next turn can clear a line AND keep the 3 zones -> points.
  if(d.winner){best=d.winner.best;deletedPiece=d.winner.deleted;pieceIndex=d.winner.indices;}
 }else{
  const r=solveAssisted(board,pieces,assist,mode,beam,progress);visited+=r.visited;exact=exact&&r.exact;
  const assistedBest=pickBest(r.finals,mode,ctx);
  if(assistedBest&&(ctx.forceAid||aidWorthIt(assistedBest,baseBest,ctx)))best=assistedBest;
  else if(baseBest){best=baseBest;usedAid='none';aidSkipped=true;}
 }
 if(!best)return {found:false,complete:false,exact,states:visited,suggest_assists:assist==='none'?['bomb','single','delete']:[],
  message:assist==='none'?'Không thể đặt đủ 3 khối khi không dùng trợ. Không vẽ nước đi dở dang vì có thể thua ngay.':assist==='delete'?'Không tìm được cách đặt đủ 2 khối còn lại sau khi xóa một khối.':'Không tìm được chuỗi đặt đủ các khối với trợ đã chọn.'};
 const actions=pathOf(best);
 if(deletedPiece!==null)actions.unshift({type:'delete',deletedPiece});
 const steps=[];let cur=board;
 const remaining=new Set(pieces.map((_,i)=>i));if(deletedPiece!==null)remaining.delete(deletedPiece);
 for(const action of actions){
  const {type,r,c}=action,before=cur;let intermediate=before,affected=[],rows=[],cols=[],linePoints=0,cellPoints=0,after=before;
  if(type==='piece'){
   const i=pieceIndex?pieceIndex[action.i]:action.i;action.piece=i;
   affected=pieces[i].map(([dr,dc])=>[r+dr+1,c+dc+1]);
   const mask=maskOf(affected.map(([rr,cc])=>[rr-1,cc-1]));
   const placed=place(before,mask);intermediate={lo:(before.lo|mask.lo)>>>0,hi:(before.hi|mask.hi)>>>0};
   rows=placed.rows;cols=placed.cols;after=placed.board;cellPoints=pieces[i].length;
  }else if(type==='bomb'){
   const m=HELP_MASKS[r*8+c];affected=[[r,c],[r-1,c],[r+1,c],[r,c-1],[r,c+1]].filter(([rr,cc])=>rr>=0&&rr<8&&cc>=0&&cc<8).map(([rr,cc])=>[rr+1,cc+1]);
   after={lo:(before.lo&~m.lo)>>>0,hi:(before.hi&~m.hi)>>>0};
  }else if(type==='single'){
   const m=CELL_MASKS[r*8+c],placed=place(before,m);affected=[[r+1,c+1]];
   intermediate={lo:(before.lo|m.lo)>>>0,hi:(before.hi|m.hi)>>>0};rows=placed.rows;cols=placed.cols;after=placed.board;cellPoints=1;
  }
  if(type!=='delete'&&(after.lo!==action.lo||after.hi!==action.hi))throw Error('Lời giải và bàn minh họa không khớp.');
  linePoints=pointsForLines(rows.length+cols.length);
  const common={type,row:type==='delete'?null:r+1,col:type==='delete'?null:c+1,cleared_rows:rows.map(x=>x+1),cleared_cols:cols.map(x=>x+1),
   points:linePoints+cellPoints,line_points:linePoints,cell_points:cellPoints,
   before_board:gridFromMask(before),placed_board:gridFromMask(intermediate),board:gridFromMask(after),effect_cells:affected};
  if(type==='piece')common.piece=action.piece+1,common.cells=affected;
  if(type==='delete'){common.deleted_piece=action.deletedPiece+1;common.deleted_shape=pieces[action.deletedPiece].map(pt=>pt.slice());}
  steps.push(common);cur=after;
  // Instant-death rule: after every move, while pieces remain, at least one of them must still fit.
  if(type==='piece')remaining.delete(action.piece);
  if(type!=='delete'&&remaining.size&&![...remaining].some(i=>placements(pieces[i]).some(pl=>free(cur.lo,cur.hi,pl))))
   throw Error('Lời giải vi phạm luật: sau bước '+steps.length+' không còn khối nào đặt vừa.');
 }
 if(cur.lo!==best.lo||cur.hi!==best.hi)throw Error('Trạng thái kết thúc không khớp.');
 const a=assess(cur.lo,cur.hi),fit=futureFit(a);
 const empty3=Z3.filter(x=>free(cur.lo,cur.hi,x)).map(x=>[x.r,x.c]),
   horizontal5=H5.filter(x=>free(cur.lo,cur.hi,x)).map(x=>[x.r,x.c]),
   vertical5=V5.filter(x=>free(cur.lo,cur.hi,x)).map(x=>[x.r,x.c]);
 const unmet=[...(!a.count3?['3×3']:[]),...(!a.countH?['ngang 5 ô']:[]),...(!a.countV?['dọc 5 ô']:[])];
 const countByLines=new Map();for(const step of steps){const lines=step.cleared_rows.length+step.cleared_cols.length;if(lines)countByLines.set(lines,(countByLines.get(lines)||0)+1);}
 const groups=Array.from(countByLines,([lines,count])=>({lines,count,points:pointsForLines(lines)})).sort((x,y)=>x.lines-y.lines);
 const noLines=best.linePts===0,fallbackNoPoints=usedAid==='none'&&noLines,fallbackNoOpenSpace=usedAid==='none'&&unmet.length>0;
 const aidNames={bomb:'Bom',single:'Nhét',delete:'Xóa'};
 return {found:true,complete:true,mode,assist_used:usedAid,assist_requested:assist,assist_skipped:aidSkipped,
  total_points:best.score,line_points:best.linePts,cell_points:best.score-best.linePts,total_lines:best.lines,clearing_moves:best.streak,clearing_groups:groups,
  had_combo:ctx.hasCombo,combo_kept:!noLines,
  deleted_piece:usedAid==='delete'?deletedPiece+1:null,offered_shapes:usedAid==='delete'?pieces.map(shape=>shape.map(pt=>pt.slice())):null,
  requirements_met:unmet.length===0,unmet_requirements:unmet,has_3x3:a.count3>0,has_horizontal_5:a.countH>0,has_vertical_5:a.countV>0,
  empty3_count:a.count3,empty3_locations:empty3,horizontal5_count:a.countH,horizontal5_locations:horizontal5,
  vertical5_count:a.countV,vertical5_locations:vertical5,longest_horizontal:a.longestH,longest_vertical:a.longestV,
  longest_empty_line:Math.max(a.longestH,a.longestV),empty_cells:a.empty,isolated_empty:-a.minusIsolated,transitions:a.transitions,near_lines:a.nearLines,
  next_fit_count:futureFitCount(a),next_fit_total:CATALOG.length,
  ...nextTurnFields(best.next||nextTurnStats(best.lo,best.hi,ctx.mc)),mc_samples:ctx.mc.samples,
  states:visited,exact,steps,final_board:gridFromMask(cur),
  suggest_assists:usedAid==='none'&&!aidSkipped&&(fallbackNoOpenSpace||fallbackNoPoints)?['bomb','single','delete']:[],
  fallback_no_open_space:fallbackNoOpenSpace,fallback_no_points:fallbackNoPoints,
  priority_tier:usedAid!=='none'?'assisted':fallbackNoPoints?'last_resort_zero':fallbackNoOpenSpace?'scoring_without_full_space':'scoring_with_full_space',
  survival_verified:true,
  aid_note:aidSkipped?`Không cần dùng trợ ${aidNames[assist]}: phương án không trợ đã tốt bằng (không thêm điểm ăn đường, vùng thoáng hay chỗ cho lượt sau). Giữ trợ cho lượt khác.`
   :usedAid==='none'?'':usedAid==='delete'?'Đã thử xóa một khối được cho và đặt đủ hai khối còn lại; không xóa gạch trên bàn.':'Đã xét trợ trước hoặc giữa các khối và mọi tâm hợp lệ; khi tìm kiếm cắt nhánh kết quả chưa chắc tối ưu.',
  warning:(fallbackNoPoints?(ctx.hasCombo?'Không ăn được đường: sẽ MẤT combo. ':'Phương án không ăn đường chỉ là lựa chọn cuối cùng. '):'')+(unmet.length?'Chưa giữ được: '+unmet.join(', ')+'.':'')};
}
root.BlockPuzzleSolver={version:VERSION,solve,maskFromGrid,gridFromMask,canonicalPiece,pointsForLines,assess,futureFit,place,placements,catalog:CATALOG_SRC,mcLevels:MC_LEVELS,mcPolicy:MC_POLICY,survivalCount,nextTurnStats,pieceWeights:CATALOG.map(p=>p.weight)};
if(typeof module!=='undefined'&&module.exports)module.exports=root.BlockPuzzleSolver;
})(typeof self!=='undefined'?self:globalThis);

 return module.exports;
})();
const pc32=(x)=>{x=x-((x>>>1)&0x55555555);x=(x&0x33333333)+((x>>>2)&0x33333333);return (Math.imul((x+(x>>>4))&0x0F0F0F0F,0x01010101)>>>24);};
const POP8=Array.from({length:256},(_,v)=>pc32(v));
const COL_HALF=Array.from({length:8},(_,c)=>(0x01010101<<c)>>>0);
const ROW_REMOVE_HALF=Array.from({length:16},(_,b)=>{let m=0;for(let r=0;r<4;r++)if(b&(1<<r))m|=255<<(8*r);return m>>>0;});
const COL_REMOVE=Array.from({length:256},(_,b)=>{let m=0;for(let c=0;c<8;c++)if(b&(1<<c))m|=COL_HALF[c];return m>>>0;});
const LONG_ZERO=Array.from({length:256},(_,v)=>{let n=0,best=0;for(let j=0;j<8;j++){n=(v&(1<<j))?0:n+1;if(n>best)best=n;}return best;});
const bitList=(b)=>{const out=[];for(let i=0;i<8;i++)if(b&(1<<i))out.push(i);return out;};
function maskOf(cells){let lo=0,hi=0;for(const [r,c] of cells){if(r<4)lo|=1<<(r*8+c);else hi|=1<<((r-4)*8+c);}return {lo:lo>>>0,hi:hi>>>0};}
const hasCell=(lo,hi,r,c)=>r<4?((lo>>>(r*8+c))&1)===1:((hi>>>((r-4)*8+c))&1)===1;
const free=(lo,hi,m)=>(lo&m.lo)===0&&(hi&m.hi)===0;

const Z3=[],H5=[],V5=[];
for(let r=0;r<6;r++)for(let c=0;c<6;c++){const cells=[];for(let dr=0;dr<3;dr++)for(let dc=0;dc<3;dc++)cells.push([r+dr,c+dc]);Z3.push({r:r+1,c:c+1,...maskOf(cells)});}
for(let r=0;r<8;r++)for(let c=0;c<4;c++)H5.push({r:r+1,c:c+1,...maskOf([0,1,2,3,4].map(k=>[r,c+k]))});
for(let r=0;r<4;r++)for(let c=0;c<8;c++)V5.push({r:r+1,c:c+1,...maskOf([0,1,2,3,4].map(k=>[r+k,c]))});
const WIDE_ZONES=[[3,6],[6,3]].flatMap(([h,w])=>placements(
 Array.from({length:h*w},(_,i)=>[Math.floor(i/w),i%w])
).map(m=>({...m,h,w})));
// Bomb (confirmed): destroys a plus shape of 5 cells centred on the chosen cell.
const HELP_MASKS=Array.from({length:64},(_,idx)=>{const r=idx>>3,c=idx&7;
 return maskOf([[r,c],[r-1,c],[r+1,c],[r,c-1],[r,c+1]].filter(([rr,cc])=>rr>=0&&rr<8&&cc>=0&&cc<8));});
const CELL_MASKS=Array.from({length:64},(_,idx)=>maskOf([[idx>>3,idx&7]]));

// Common pieces of this game family (no rotation; each orientation is a separate piece).
// Used to estimate how many possible next-turn pieces still fit on a board.
const CATALOG_SRC=['#','##','#|#','###','#|#|#','####','#|#|#|#','#####','#|#|#|#|#',
 '##|##','###|###|###','###|###','##|##|##',
 '##|#.','##|.#','#.|##','.#|##',
 '#.|#.|##','.#|.#|##','##|#.|#.','##|.#|.#','###|#..','###|..#','#..|###','..#|###',
 '###|.#.','.#.|###','#.|##|#.','.#|##|.#',
 '##.|.##','.##|##.','#.|##|.#','.#|##|#.',
 '###|#..|#..','###|..#|..#','#..|#..|###','..#|..#|###',
 '#.|.#','.#|#.',
 // Seen in real Shopee turns (2026-11-07 log): U, 3-cell diagonal, big T — all orientations.
 '##|#.|##','##|.#|##','###|#.#','#.#|###','..#|.#.|#..','#..|.#.|..#',
 '###|.#.|.#.','.#.|.#.|###','#..|###|#..','..#|###|..#'];
// Relative frequency of each piece, counted from 78 real pieces (26 turns, log of 2026-11-07).
// The 3×3 square is very common (21/78). Shapes not seen yet get a small weight of 0.5.
const PIECE_COUNTS={'###|###|###':21,'#.|.#':4,'..#|###':4,'##|##':4,'###|.#.':3,'#..|#..|###':3,'##|#.|#.':2,'.##|##.':2,
 '#.|##|.#':2,'#|#|#|#|#':2,'##|#.|##':2,'..#|..#|###':2,'#|#':2,'.#.|###':2,'###':2,'.#|.#|##':2,'###|#.#':2,'..#|.#.|#..':2,
 '.#|#.':2,'#.|#.|##':1,'###|#..|#..':1,'##|.#':1,'##':1,'###|.#.|.#.':1,'#':1,'.#|##':1,'#..|###':1,'#..|###|#..':1,'#|#|#':1,
 '###|..#|..#':1,'###|#..':1,'#.#|###':1};
const CATALOG=CATALOG_SRC.map(src=>{const cells=[];src.split('|').forEach((row,r)=>[...row].forEach((ch,c)=>{if(ch==='#')cells.push([r,c]);}));
 const t=placements(cells),lo=new Uint32Array(t.length),hi=new Uint32Array(t.length),rows=new Uint8Array(t.length),cols=new Uint8Array(t.length);
 t.forEach((p,k)=>{lo[k]=p.lo;hi[k]=p.hi;rows[k]=p.rows;cols[k]=p.cols;});return {cells,size:cells.length,weight:PIECE_COUNTS[src]||0.5,lo,hi,rows,cols};});
const WEIGHT_TOTAL=CATALOG.reduce((v,p)=>v+p.weight,0);
// Distinct trays from 178 recorded turns in 6 exports (2026-11-07 through 2026-11-19).
// Slashes separate pieces. Each piece uses | to separate its rows.
const OBSERVED_TRAYS=[
 '#####/###|###|###/##|##',
 '#####/###|###|###/#|#|#',
 '###/###|###|###/###|###|###',
 '###/###|###|###/###|#.#',
 '###/###|###|###/.#|##',
 '###/###|..#/##.|.##',
 '###/##|##/#|#|#',
 '###|###/###|###|###/##.|.##',
 '###|###/###|###|###/.#|.#|##',
 '###|###/##.|.##/##|#.',
 '###|###|###/###|###|###/###|..#',
 '###|###|###/###|###|###/##.|.##',
 '###|###|###/###|###|###/##|##',
 '###|###|###/###|###|###/.#|#.',
 '###|###|###/###|###|###/.#|.#|##',
 '###|###|###/###|###|###/..#|..#|###',
 '###|###|###/###|#.#/##|##',
 '###|###|###/###|#.#/#.|.#',
 '###|###|###/###|#.#/.#|##',
 '###|###|###/###|#../###|..#',
 '###|###|###/###|#../##|#.',
 '###|###|###/###|#../#|#|#|#|#',
 '###|###|###/###|#..|#../.#|#.',
 '###|###|###/###|#..|#../..#|###',
 '###|###|###/###|.#./###|.#.',
 '###|###|###/###|.#./###|..#|..#',
 '###|###|###/###|.#./##|#.|##',
 '###|###|###/###|.#./##|.#',
 '###|###|###/###|.#./#.#|###',
 '###|###|###/###|.#./#..|###|#..',
 '###|###|###/###|.#./#.|##|#.',
 '###|###|###/###|.#./#.|#.|##',
 '###|###|###/###|.#./.#.|.#.|###',
 '###|###|###/###|.#./..#|###|..#',
 '###|###|###/###|.#.|.#./..#|###',
 '###|###|###/###|..#/#..|###|#..',
 '###|###|###/###|..#/#|#',
 '###|###|###/###|..#|..#/##|#.|#.',
 '###|###|###/##.|.##/##|##',
 '###|###|###/##.|.##/#..|###',
 '###|###|###/##.|.##/#.|##',
 '###|###|###/##|##/##|##',
 '###|###|###/##|##/#.|##|.#',
 '###|###|###/##|##/#.|#.|##',
 '###|###|###/##|##/.#|##|#.',
 '###|###|###/##|##/.#|##|.#',
 '###|###|###/##|##/..#|.#.|#..',
 '###|###|###/##|##|##/..#|###',
 '###|###|###/##|#./#|#',
 '###|###|###/##|#.|##/##|#.|##',
 '###|###|###/##|#.|##/.#|##',
 '###|###|###/##|#.|#./#.|##|#.',
 '###|###|###/##|#.|#./.##|##.',
 '###|###|###/##|#.|#./.#|#.',
 '###|###|###/##|.#/..#|..#|###',
 '###|###|###/##|.#|##/#.|#.|##',
 '###|###|###/##|.#|##/.#|.#|##',
 '###|###|###/##|.#|.#/#.#|###',
 '###|###|###/##|.#|.#/#.|#.|##',
 '###|###|###/##|.#|.#/#|#',
 '###|###|###/#.#|###/.##|##.',
 '###|###|###/#..|###|#../#.|.#',
 '###|###|###/#..|###|#../.#.|###',
 '###|###|###/#..|#..|###/#.|##|#.',
 '###|###|###/#..|#..|###/#.|.#',
 '###|###|###/#..|#..|###/.#.|###',
 '###|###|###/#..|#..|###/.#|##',
 '###|###|###/#.|##/#.|##',
 '###|###|###/#.|##/#|#',
 '###|###|###/#.|##/.#|##',
 '###|###|###/#.|##|#./#.|##|#.',
 '###|###|###/#.|##|.#/#.|.#',
 '###|###|###/#.|##|.#/..#|###',
 '###|###|###/#.|#.|##/#.|.#',
 '###|###|###/#.|.#/#|#',
 '###|###|###/#.|.#/..#|###|..#',
 '###|###|###/#|#/.#|##',
 '###|###|###/#|#/.#|#.',
 '###|###|###/#|#/..#|..#|###',
 '###|###|###/#|#|#/.#.|###',
 '###|###|###/#|#|#/.#|.#|##',
 '###|###|###/.#|##/.#|##',
 '###|###|###/.#|##/..#|###',
 '###|###|###/.#|##|#./.#|#.',
 '###|###|###/.#|##|.#/.#|.#|##',
 '###|###|###/.#|#./.#|#.',
 '###|###|###/.#|#./..#|###',
 '###|###|###/.#|#./..#|###|..#',
 '###|###|###/..#|###/..#|###|..#',
 '###|#../###|#..|#../##|.#|##',
 '###|#../###|..#|..#/.#|.#|##',
 '###|#../#.#|###/#|#',
 '###|#../..#|.#.|#../..#|..#|###',
 '###|#..|#../###|..#|..#/.#|##|.#',
 '###|#..|#../##|##/#|#|#',
 '###|#..|#../#..|###|#../.#.|.#.|###',
 '###|#..|#../#.|##|#./..#|.#.|#..',
 '###|.#./###|.#./..#|..#|###',
 '###|.#./##|.#|.#/#|#',
 '###|.#.|.#./##|#./.#|.#|##',
 '###|.#.|.#./#..|###/#|#',
 '###|..#/..#|###|..#/..#|..#|###',
 '###|..#|..#/##|.#|.#/##|.#|.#',
 '###|..#|..#/##|.#|.#/#..|.#.|..#',
 '###|..#|..#/##|.#|.#/..#|.#.|#..',
 '###|..#|..#/.#|##|.#/.#|.#|##',
 '##.|.##/##.|.##/..#|.#.|#..',
 '##.|.##/##|.#|##/#..|###',
 '##.|.##/#..|###/#..|###|#..',
 '##/###/###|###|###',
 '##/###|###/##.|.##',
 '##/###|###|###/###|###|###',
 '##/###|###|###/##.|.##',
 '##/###|###|###/##|.#|.#',
 '##/###|###|###/#.|##',
 '##/###|###|###/#.|#.|##',
 '##/###|###|###/#|#|#',
 '##/###|###|###/.#.|.#.|###',
 '##/###|###|###/.#|##',
 '##/###|.#.|.#./##|#.|#.',
 '##/#..|###/#..|#..|###',
 '##/#..|###|#../#.|#.|##',
 '##|##/##|##/##|#.|##',
 '##|##/##|#.|##/##|#.|##',
 '##|##/##|.#|##/.##|##.',
 '##|##/#|#/#|#',
 '##|##|##/#.|.#/..#|###',
 '##|##|##/#|#|#/.#|##',
 '##|#.|#./##|.#|##/#|#',
 '#.#|###/.#|##/.#|##',
 '#..|###/#..|###|#../#.|.#',
 '#..|###|#../#.|##|#./..#|.#.|#..',
 '#..|###|#../#.|##|.#/#.|##|.#',
 '#..|#..|###/#..|#..|###/..#|.#.|#..',
 '#..|#..|###/#..|.#.|..#/#.|##|#.',
 '#..|#..|###/#|#/#|#',
 '#..|#..|###/.##|##./.##|##.',
 '#..|#..|###/.#.|###/..#|.#.|#..',
 '#..|#..|###/..#|###/..#|.#.|#..',
 '#..|.#.|..#/#..|.#.|..#/..#|.#.|#..',
 '#..|.#.|..#/#..|.#.|..#/..#|..#|###',
 '#..|.#.|..#/.#|##|#./.#|##|#.',
 '#.|##|.#/#|#/..#|###|..#',
 '#/#|#|#|#|#/#|#|#|#|#',
 '#|#/#|#/..#|..#|###',
 '.#.|.#.|###/..#|.#.|#../..#|.#.|#..',
 '.#|.#|##/.#|.#|##/..#|..#|###',
].map(tray=>tray.split('/').map(shape=>{
 const id=CATALOG_SRC.indexOf(shape);
 if(id<0)throw Error('Unknown observed piece: '+shape);
 return id;
}).sort((a,b)=>CATALOG[b].size-CATALOG[a].size||a-b));
// Distinct board-and-tray observations from the same exports as OBSERVED_TRAYS.
// Each row is [observed tray index, empty cells, square/horizontal/vertical zones, capped viable openings].
const PRACTICE_OPENING_CAP=29;
const PRACTICE_PROFILES=[
 [73,28,0,1,1,0], [23,36,2,4,6,2], [52,34,2,3,1,4], [71,33,0,8,0,0],
 [27,39,2,8,4,2], [119,31,0,3,1,0], [143,35,3,6,0,0], [123,43,7,7,12,29],
 [66,37,1,5,8,2], [130,28,0,4,0,0], [144,28,0,0,4,0], [65,49,8,13,8,29],
 [2,39,2,7,5,3], [14,35,1,8,5,2], [79,43,0,8,10,0], [97,42,4,4,7,12],
 [72,47,7,11,10,29], [3,38,3,2,8,4], [90,29,0,1,6,0], [41,44,8,9,10,25],
 [138,43,2,9,8,21], [17,39,1,4,3,3], [86,39,0,6,3,0], [60,42,6,8,6,8],
 [13,40,6,7,9,2], [46,37,2,4,5,3], [6,64,36,32,32,29], [116,37,0,9,2,0],
 [44,45,7,10,9,29], [33,47,5,11,5,25], [56,44,5,9,3,24], [35,31,1,3,1,1],
 [59,29,0,1,2,0], [92,33,1,2,8,8], [107,30,0,0,4,0], [26,32,1,3,1,1],
 [142,30,0,0,1,0], [25,39,2,5,7,3], [20,30,1,3,2,2], [5,22,0,2,0,0],
 [139,34,2,7,4,12], [122,33,1,3,3,16], [48,28,0,4,1,0], [106,42,7,9,6,28],
 [131,39,1,2,6,23], [68,35,0,4,1,0], [10,44,1,5,9,2], [85,30,0,4,2,0],
 [124,34,1,5,4,10], [74,30,0,2,0,0], [55,35,1,7,2,2], [120,25,0,1,0,0],
 [136,37,2,4,4,10], [96,32,1,4,4,8], [99,28,0,3,3,0], [37,44,6,7,9,29],
 [81,34,0,4,1,0], [7,42,1,5,8,4], [16,39,1,4,7,2], [84,45,3,8,10,26],
 [28,36,1,3,5,3], [1,35,2,3,7,15], [95,45,0,4,15,8], [0,39,3,5,9,2],
 [32,39,2,4,10,15], [76,30,0,0,7,0], [82,42,2,1,9,2], [40,42,0,4,6,0],
 [45,45,1,7,14,14], [39,44,0,10,9,0], [146,42,3,5,11,23], [50,37,1,6,5,2],
 [98,28,0,0,3,0], [78,33,2,5,4,5], [94,33,0,1,6,0], [137,39,5,7,9,29],
 [125,43,0,7,8,29], [100,36,0,2,6,0], [51,43,0,0,9,0], [16,45,1,13,5,14],
 [56,50,10,10,15,29], [61,40,3,5,3,4], [121,32,0,3,2,0], [62,42,2,7,10,4],
 [112,32,0,4,5,0], [29,43,5,3,14,20], [115,33,0,3,8,0], [12,41,1,6,8,2],
 [126,36,0,3,4,0], [111,39,3,8,6,3], [134,43,1,9,1,14], [83,39,1,8,5,3],
 [133,40,2,4,8,9], [141,35,0,5,4,0], [128,35,0,6,4,0], [38,44,5,11,3,22],
 [75,35,1,5,2,3], [118,35,0,6,2,0], [41,45,2,6,6,16], [42,45,2,9,8,10],
 [19,36,0,10,0,0], [30,42,6,7,10,14], [53,34,2,5,5,2], [22,35,2,7,2,3],
 [54,35,1,2,6,2], [116,34,0,2,7,0], [9,37,0,4,6,0], [105,39,1,4,6,26],
 [103,34,1,1,7,5], [129,30,0,5,4,0], [63,34,2,6,4,2], [108,32,0,8,3,0],
 [101,45,4,9,11,29], [132,39,2,4,7,13], [145,34,1,5,1,5], [69,31,0,4,4,0],
 [64,39,1,2,8,3], [62,40,5,6,9,16], [21,31,2,1,4,5], [127,29,0,0,4,0],
 [104,43,1,8,5,21], [102,36,1,6,5,4], [43,44,6,12,9,20], [117,36,2,4,3,3],
 [58,36,2,2,7,5], [22,35,2,8,2,2], [80,27,0,0,3,0], [140,41,4,8,8,21],
 [13,38,2,6,8,2], [70,42,0,5,6,0], [11,43,2,9,7,3], [87,37,3,4,4,2],
 [91,29,0,0,3,0], [33,41,2,3,7,12], [135,31,0,0,7,0], [12,40,2,4,7,2],
 [36,34,0,2,4,0], [24,48,2,8,12,12], [113,39,0,6,6,0], [47,42,2,8,4,5],
 [93,39,1,6,3,19], [114,33,0,5,4,0], [67,40,0,6,2,0], [77,41,0,5,4,0],
 [31,47,1,10,6,12], [110,38,0,2,8,0], [46,49,4,7,16,20], [8,42,4,7,10,4],
 [34,31,1,3,4,2], [4,29,0,4,0,0], [122,51,10,12,12,29], [49,54,13,13,16,29],
 [41,43,8,8,9,26], [15,34,0,4,3,0], [88,45,11,10,13,29], [31,35,1,7,1,2],
 [109,26,0,5,0,0], [89,43,8,14,7,29], [18,37,5,5,5,2], [112,28,0,2,4,0],
 [57,38,5,7,8,7],
];
const ALTERNATIVE_LIMIT=12;

function maskFromGrid(grid){
 if(!Array.isArray(grid)||grid.length!==8||grid.some(r=>!Array.isArray(r)||r.length!==8))throw Error('Bàn cờ phải có đúng 8×8 ô.');
 const cells=[];for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(grid[r][c])cells.push([r,c]);return maskOf(cells);
}
function gridFromMask(lo,hi){if(typeof lo==='object'){hi=lo.hi;lo=lo.lo;}return Array.from({length:8},(_,r)=>Array.from({length:8},(_,c)=>hasCell(lo,hi,r,c)));}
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
  let rows=0,cols=0;for(const [dr,dc] of piece){rows|=1<<(r+dr);cols|=1<<(c+dc);}
  out.push({r,c,rows,cols,...maskOf(piece.map(([dr,dc])=>[r+dr,c+dc]))});
 }return out;
}
function pointsForLines(n){return [0,300,400,600,800][n]??200*n;}
// Places a mask and clears full lines; result is left in these module variables to avoid allocation.
let PL_LO=0,PL_HI=0,PL_ROWS=0,PL_COLS=0;
function applyMask(lo,hi,mlo,mhi,rowsTouched,colsTouched){
 const flo=(lo|mlo)>>>0,fhi=(hi|mhi)>>>0;let rows=0,cols=0;
 for(let r=0,t=rowsTouched;t;r++,t>>=1){if(!(t&1))continue;const byte=r<4?(flo>>>(8*r))&255:(fhi>>>(8*(r-4)))&255;if(byte===255)rows|=1<<r;}
 for(let c=0,t=colsTouched;t;c++,t>>=1){if(!(t&1))continue;const m=COL_HALF[c];if(((flo&m)>>>0)===m&&((fhi&m)>>>0)===m)cols|=1<<c;}
 const rlo=ROW_REMOVE_HALF[rows&15]|COL_REMOVE[cols],rhi=ROW_REMOVE_HALF[rows>>4]|COL_REMOVE[cols];
 PL_LO=(flo&~rlo)>>>0;PL_HI=(fhi&~rhi)>>>0;PL_ROWS=rows;PL_COLS=cols;
 return POP8[rows]+POP8[cols];
}
function place(board,mask){
 if(!free(board.lo,board.hi,mask))throw Error('Khối đè lên ô đã có gạch.');
 applyMask(board.lo,board.hi,mask.lo,mask.hi,255,255);
 return {board:{lo:PL_LO,hi:PL_HI},rows:bitList(PL_ROWS),cols:bitList(PL_COLS)};
}

const assessCache=new Map();let assessSize=0;
function assess(lo,hi){
 if(typeof lo==='object'){hi=lo.hi;lo=lo.lo;}
 lo>>>=0;hi>>>=0;
 let inner=assessCache.get(lo);
 if(inner){const prev=inner.get(hi);if(prev)return prev;}
 else{if(assessSize>150000){assessCache.clear();assessSize=0;}inner=new Map();assessCache.set(lo,inner);}
 let count3=0,countH=0,countV=0;
 for(const x of Z3)if(free(lo,hi,x))count3++;
 for(const x of H5)if(free(lo,hi,x))countH++;
 for(const x of V5)if(free(lo,hi,x))countV++;
 let longestH=0,longestV=0,nearLines=0;
 for(let r=0;r<8;r++){const byte=r<4?(lo>>>(8*r))&255:(hi>>>(8*(r-4)))&255;longestH=Math.max(longestH,LONG_ZERO[byte]);if(POP8[byte]>=6)nearLines++;}
 for(let c=0;c<8;c++){let column=0;for(let r=0;r<8;r++)if(hasCell(lo,hi,r,c))column|=1<<r;longestV=Math.max(longestV,LONG_ZERO[column]);if(POP8[column]>=6)nearLines++;}
 const elo=(~lo)>>>0,ehi=(~hi)>>>0;
 const nlo=(elo<<8)|(elo>>>8)|(ehi<<24)|((elo<<1)&~COL_HALF[0])|((elo>>>1)&~COL_HALF[7]);
 const nhi=(ehi<<8)|(elo>>>24)|(ehi>>>8)|((ehi<<1)&~COL_HALF[0])|((ehi>>>1)&~COL_HALF[7]);
 const isolated=pc32(elo&~nlo)+pc32(ehi&~nhi);
 // Filled/empty boundaries (walls count as filled): fewer = more compact, easier board.
 const transitions=pc32((lo^(lo>>>1))&0x7F7F7F7F)+pc32((hi^(hi>>>1))&0x7F7F7F7F)
  +pc32(elo&COL_HALF[0])+pc32(ehi&COL_HALF[0])+pc32(elo&COL_HALF[7])+pc32(ehi&COL_HALF[7])
  +pc32((lo^(lo>>>8))&0x00FFFFFF)+pc32((hi^(hi>>>8))&0x00FFFFFF)+POP8[((lo>>>24)^hi)&255]
  +POP8[elo&255]+POP8[ehi>>>24];
 const a={lo,hi,count3,countH,countV,longestH,longestV,nearLines,transitions,empty:pc32(elo)+pc32(ehi),minusIsolated:-isolated,
  met:Number(count3>0)+Number(countH>0)+Number(countV>0),fit:-1};
 inner.set(hi,a);assessSize++;return a;
}
// Frequency-weighted share (0–1000) of pieces that still have a legal position; a.fitCount = plain count.
function futureFit(a){
 if(a.fit>=0)return a.fit;
 const {lo,hi}=a;let n=0,w=0;
 for(const p of CATALOG){const L=p.lo,H=p.hi;for(let k=0;k<L.length;k++)if((lo&L[k])===0&&(hi&H[k])===0){n++;w+=p.weight;break;}}
 a.fitCount=n;return a.fit=Math.round(1000*w/WEIGHT_TOTAL);
}
function futureFitCount(a){futureFit(a);return a.fitCount;}
// ---- Monte Carlo next-turn lookahead ----
// Fixed-seed samples of 3 random catalog pieces, shared by every candidate so comparisons are fair and repeatable.
const MC_LEVELS={fast:{candidates:8,samples:60,budget:4000,prefilter:5000},accurate:{candidates:24,samples:400,budget:6000,prefilter:6000},deep:{candidates:48,samples:800,budget:12000,prefilter:12000}};
function mulberry32(a){return function(){a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};}
const sampleCache=new Map();
function drawPiece(rnd){
 if(MC_POLICY.distribution==='uniform')return Math.floor(rnd()*CATALOG.length);
 let x=rnd()*WEIGHT_TOTAL;for(let i=0;i<CATALOG.length;i++){x-=CATALOG[i].weight;if(x<0)return i;}return CATALOG.length-1;
}
function mcSamples(n){
 const cacheKey=n+':'+MC_POLICY.distribution;
 if(sampleCache.has(cacheKey))return sampleCache.get(cacheKey);
 const rnd=mulberry32(20261116),out=[];
 for(let k=0;k<n;k++){const ids=[0,1,2].map(()=>drawPiece(rnd));ids.sort((x,y)=>CATALOG[y].size-CATALOG[x].size||x-y);out.push(ids);}
 sampleCache.set(cacheKey,out);return out;
}
// Count first moves that can finish the tray. Stop as soon as the caller's
// limit is reached. Repeated copies of a shape share the same first moves.
function viableOpenings(lo,hi,ids,budget,limit){
 const fullMask=(1<<ids.length)-1;
 let nodes=0,openings=0;
 const fitsAnywhere=(lo,hi,P)=>{const L=P.lo,H=P.hi;for(let k=0;k<L.length;k++)if((lo&L[k])===0&&(hi&H[k])===0)return true;return false;};
 function rec(lo,hi,mask){
  const lastPiece=(mask&(mask-1))===0;
  if(lastPiece&&mask!==fullMask)return fitsAnywhere(lo,hi,CATALOG[ids[31-Math.clz32(mask)]]);
  let tried=-1;
  for(let j=0;j<ids.length;j++){
   if(!(mask&(1<<j))||ids[j]===tried)continue;tried=ids[j];
   const P=CATALOG[ids[j]],L=P.lo,H=P.hi;
   for(let k=0;k<L.length;k++){
    if((lo&L[k])!==0||(hi&H[k])!==0)continue;
    if(++nodes>budget)return false;
    applyMask(lo,hi,L[k],H[k],P.rows[k],P.cols[k]);
    if((lastPiece||rec(PL_LO,PL_HI,mask&~(1<<j)))&&(mask!==fullMask||++openings>=limit))return true;
   }
  }
  return false;
 }
 rec(lo,hi,fullMask);
 return openings;
}
function canPlaceAll(lo,hi,ids,budget){
 return viableOpenings(lo,hi,ids,budget,1)>0;
}
function practiceDifficulty(openings){
 return Number(openings>0)+Number(openings>1)+Number(openings>4)+Number(openings>12)+Number(openings>28);
}
function pickPracticeProfile(profiles,random){
 const minDistance=profiles[0].distance;
 const weights=profiles.map(profile=>1/(1+profile.distance-minDistance));
 let target=random()*weights.reduce((sum,weight)=>sum+weight,0);
 for(let i=0;i<profiles.length;i++){
  target-=weights[i];
  if(target<0)return profiles[i];
 }
 return profiles.at(-1);
}
function samplePracticeTray(boardGrid,random=Math.random){
 const {lo,hi}=maskFromGrid(boardGrid),board=assess(lo,hi);
 const zoneDistance=(a,b)=>Math.abs(Math.min(8,a)-Math.min(8,b))+8*Number(Boolean(a)!==Boolean(b));
 const nearby=PRACTICE_PROFILES.map(([tray,empty,square,horizontal,vertical,loggedOpenings])=>({
  tray,loggedOpenings,
  distance:Math.abs(board.empty-empty)+2*zoneDistance(board.count3,square)+
   zoneDistance(board.countH,horizontal)+zoneDistance(board.countV,vertical)
 })).sort((a,b)=>a.distance-b.distance).slice(0,16);
 const target=practiceDifficulty(pickPracticeProfile(nearby,random).loggedOpenings);
 const checked=new Map(),matches=[];
 let bestGap=Infinity;
 for(const profile of nearby){
  if(!checked.has(profile.tray)){
   checked.set(profile.tray,viableOpenings(lo,hi,OBSERVED_TRAYS[profile.tray],Infinity,PRACTICE_OPENING_CAP));
  }
  const openings=checked.get(profile.tray);
  const gap=Math.abs(practiceDifficulty(openings)-target);
  if(gap>bestGap)continue;
  if(gap<bestGap){bestGap=gap;matches.length=0;}
  matches.push({...profile,openings});
 }
 const chosen=pickPracticeProfile(matches,random);
 return {pieces:OBSERVED_TRAYS[chosen.tray].map(id=>CATALOG[id].cells.map(cell=>cell.slice())),openings:chosen.openings};
}
function canRescueAtStart(lo,hi,ids){
 for(let i=0;i<ids.length;i++){
  if(i>0&&ids[i]===ids[i-1])continue;
  if(canPlaceAll(lo,hi,ids.filter((_,index)=>index!==i),Infinity))return true;
 }
 // The player can always use an aid before making the first placement.
 for(const bomb of HELP_MASKS){
  if(free(lo,hi,bomb))continue;
  if(canPlaceAll((lo&~bomb.lo)>>>0,(hi&~bomb.hi)>>>0,ids,Infinity))return true;
 }
 for(let index=0;index<CELL_MASKS.length;index++){
  const cell=CELL_MASKS[index];
  if(!free(lo,hi,cell))continue;
  applyMask(lo,hi,cell.lo,cell.hi,1<<(index>>3),1<<(index&7));
  if(canPlaceAll(PL_LO,PL_HI,ids,Infinity))return true;
 }
 return false;
}
// Experimental 2-ply value: greedily play each sampled next turn (largest piece first) and score the result.
function greedyValue(lo,hi,cfg){
 let total=0;
 for(const ids of mcSamples(cfg.samples)){
  let clo=lo,chi=hi,lines=0,ok=true;
  for(const id of ids){
   const P=CATALOG[id];let bestV=-Infinity,bLo=0,bHi=0,bN=0;
   for(let k=0;k<P.lo.length;k++){
    if((clo&P.lo[k])!==0||(chi&P.hi[k])!==0)continue;
    const n=applyMask(clo,chi,P.lo[k],P.hi[k],P.rows[k],P.cols[k]),nl=PL_LO,nh=PL_HI;
    const v=n*120+openScore(assess(nl,nh));
    if(v>bestV){bestV=v;bLo=nl;bHi=nh;bN=n;}
   }
   if(bestV===-Infinity){ok=false;break;}
   clo=bLo;chi=bHi;lines+=bN;
  }
  if(!ok&&canPlaceAll(lo,hi,ids,cfg.budget))ok=true,clo=lo,chi=hi; // greedy failed but a real order exists
  const fa=assess(clo,chi);total+=ok?1000+lines*60+openScore(fa)+(fa.met===3?MC_POLICY.zoneBonus:0):0;
 }
 return total/cfg.samples;
}
// Best outcome of one sampled next turn: -1 cannot place all 3, 0 placed without clearing (chain lost),
// 1 placed and cleared a line, 2 cleared a line AND still keeps the 3 open zones. Budget-limited search.
function bestOutcome(lo,hi,ids,budget){
 let nodes=0,best=-1;
 function rec(lo,hi,mask,cleared){
  if(mask===0){const o=cleared?(assess(lo,hi).met===3?2:1):0;if(o>best)best=o;return;}
  let tried=-1;
  for(let j=0;j<ids.length;j++){
   if(!(mask&(1<<j))||ids[j]===tried)continue;tried=ids[j];
   const P=CATALOG[ids[j]],L=P.lo,H=P.hi;
   for(let k=0;k<L.length;k++){
    if((lo&L[k])!==0||(hi&H[k])!==0)continue;
    if(++nodes>budget)return;
    const n=applyMask(lo,hi,L[k],H[k],P.rows[k],P.cols[k]);
    rec(PL_LO,PL_HI,mask&~(1<<j),cleared||n>0);
    if(best===2||nodes>budget)return;
   }
  }
 }
 rec(lo,hi,(1<<ids.length)-1,false);return best;
}
// Over the fixed samples: placeable = triples that fit at all (the game only deals those while the 3 zones exist),
// chain = placeable and a line can be cleared, chain2 = chain and the 3 zones survive.
function nextTurnStats(lo,hi,cfg){
 let placeable=0,chain=0,chain2=0;
 for(const ids of mcSamples(cfg.samples)){
  const o=bestOutcome(lo,hi,ids,cfg.budget);
  if(o>=0)placeable++;if(o>=1)chain++;if(o>=2)chain2++;
 }
 return {placeable,chain,chain2,samples:cfg.samples};
}
function survivalCount(lo,hi,cfg){let n=0;for(const ids of mcSamples(cfg.samples))if(canPlaceAll(lo,hi,ids,cfg.budget))n++;return n;}
function availableSpaceScore(a){return a.count3*4+Math.min(a.countH,a.countV)*3+a.countH+a.countV+a.empty*2;}
function opennessScore(a){return availableSpaceScore(a)-a.transitions*2+a.minusIsolated*20;}
function openScore(a){return opennessScore(a)+a.nearLines*3;}
// Hard priorities for every mode (user rule): 1) kept = this turn clears at least one line (keeps the chain),
// 2) m3 = the final board keeps an empty 3×3, a vertical 5 and a horizontal 5 — then the next turn is always placeable.
function modeRest(s,a,mode){
 const fit=futureFit(a),open=openScore(a);
 if(mode==='score')return [s.score,fit,open,s.streak];
 if(mode==='balanced')return [fit,s.score,open,s.streak];
 if(mode==='space')return [fit,open,s.score];
 return [s.streak,s.score,fit,open]; // 'streak'
}
function rank(s,mode){const a=assess(s.lo,s.hi);return [Number(s.linePts>0),Number(a.met===3),...modeRest(s,a,mode)];}
function quickRank(s,mode){const a=assess(s.lo,s.hi),open=openScore(a);
 if(mode==='space')return a.met*550+open*3+s.linePts*2;
 return s.linePts*3+a.met*280+open*2+s.streak*30;
}
function historyBetter(c,p){
 if(!p)return true;
 return c.score>p.score||(c.score===p.score&&(c.lines>p.lines||(c.lines===p.lines&&c.streak>p.streak)));
}
function offer(states,s){
 let inner=states.get(s.lo);if(!inner){inner=new Map();states.set(s.lo,inner);}
 const k=s.hi*16+s.used,prev=inner.get(k);if(historyBetter(s,prev))inner.set(k,s);
}
function collect(states){const out=[];for(const inner of states.values())for(const s of inner.values())out.push(s);return out;}
function truncateByMask(frontier,width,sortRank){
 if(frontier.length<=width)return frontier;
 for(const s of frontier)s.q=sortRank(s);
 const groups=new Map();for(const s of frontier){if(!groups.has(s.used))groups.set(s.used,[]);groups.get(s.used).push(s);}
 const chosen=new Set(),per=Math.max(1,Math.floor(width/groups.size));
 for(const group of groups.values()){group.sort((a,b)=>b.q-a.q);for(const s of group.slice(0,per))chosen.add(s);}
 if(chosen.size<width){const extra=frontier.filter(s=>!chosen.has(s)).sort((a,b)=>b.q-a.q);for(const s of extra){if(chosen.size>=width)break;chosen.add(s);}}
 return Array.from(chosen).slice(0,width);
}
function startState(board){return {lo:board.lo,hi:board.hi,used:0,score:0,linePts:0,lines:0,streak:0,parent:null,act:null};}
function child(s,usedBit,act,n){
 const lp=pointsForLines(n);
 return {lo:PL_LO,hi:PL_HI,used:s.used|usedBit,score:s.score+lp+act.cellPts,linePts:s.linePts+lp,lines:s.lines+n,streak:s.streak+Number(n>0),parent:s,act};
}
function expandPieces(s,pieces,tables,save){
 const duplicate=new Set();let visited=0;
 for(let i=0;i<pieces.length;i++){
  if(s.used&(1<<i))continue;
  const repr=pieces[i].join(';');if(duplicate.has(repr))continue;duplicate.add(repr);
  for(const pl of tables[i]){
   if((s.lo&pl.lo)!==0||(s.hi&pl.hi)!==0)continue;
   const n=applyMask(s.lo,s.hi,pl.lo,pl.hi,pl.rows,pl.cols);
   save(child(s,1<<i,{type:'piece',i,r:pl.r,c:pl.c,rows:PL_ROWS,cols:PL_COLS,lo:PL_LO,hi:PL_HI,cellPts:pieces[i].length},n));
   visited++;
  }
 }
 return visited;
}
function solveOrdinary(board,pieces,mode,beam,progress,onFinal){
 const tables=pieces.map(placements);let frontier=[startState(board)],visited=0,exact=true;
 for(let depth=0;depth<pieces.length;depth++){
  const states=new Map();
  const save=depth===pieces.length-1&&onFinal?onFinal:s=>offer(states,s);
  for(const s of frontier)visited+=expandPieces(s,pieces,tables,save);
  if(save===onFinal){
   if(progress)progress({stage:depth+1,total:pieces.length,states:visited});
   return {visited,exact};
  }
  frontier=collect(states);
  if(!frontier.length)return {finals:[],visited,exact};
  if(depth<pieces.length-1&&frontier.length>beam){exact=false;frontier=truncateByMask(frontier,beam,s=>quickRank(s,mode));}
  if(progress)progress({stage:depth+1,total:pieces.length,states:visited,kept:frontier.length});
 }
 return {finals:frontier,visited,exact};
}
function solveAssisted(board,pieces,assist,mode,beam,progress,onFinal){
 const tables=pieces.map(placements),fullPieces=(1<<pieces.length)-1,done=8|fullPieces;
 let frontier=[startState(board)],visited=0,exact=true;
 for(let depth=0;depth<pieces.length+1;depth++){
  const states=new Map();
  const save=depth===pieces.length&&onFinal?onFinal:s=>offer(states,s);
  for(let i=0;i<frontier.length;i++){
   const s=frontier[i];
   const usedPieces=s.used&fullPieces;
   // Confirmed rule: right after a piece is placed (or an aid is used), if no remaining piece fits,
   // the game ends at once with no chance to use an aid. At the deal (before any move) an aid may always
   // be used — that is how a dealt set that cannot all be placed is rescued — and so may an aid after the last piece.
   // The search therefore finds the order "aid before the piece that would leave the rest stuck".
   if(!(s.used&8)&&(usedPieces===0||usedPieces===fullPieces||
     tables.some((table,i)=>!(s.used&(1<<i))&&table.some(pl=>free(s.lo,s.hi,pl))))){
    const seen=new Set();
    for(let idx=0;idx<64;idx++){
     let n=0,cellPts=0;
     if(assist==='single'){
      const m=CELL_MASKS[idx];if((s.lo&m.lo)!==0||(s.hi&m.hi)!==0)continue;
      n=applyMask(s.lo,s.hi,m.lo,m.hi,1<<(idx>>3),1<<(idx&7));cellPts=1;
     }else{
      const m=HELP_MASKS[idx];if((s.lo&m.lo)===0&&(s.hi&m.hi)===0)continue;
      PL_LO=(s.lo&~m.lo)>>>0;PL_HI=(s.hi&~m.hi)>>>0;PL_ROWS=0;PL_COLS=0;
      const key=PL_LO+':'+PL_HI;if(seen.has(key))continue;seen.add(key);
     }
     save(child(s,8,{type:assist,i:null,r:idx>>3,c:idx&7,rows:PL_ROWS,cols:PL_COLS,lo:PL_LO,hi:PL_HI,cellPts},n));
     visited++;
    }
   }
   visited+=expandPieces(s,pieces,tables,save);
   if(progress&&(i&8191)===8191)progress({stage:depth+1,total:pieces.length+1,states:visited});
  }
  if(save===onFinal){
   if(progress)progress({stage:depth+1,total:pieces.length+1,states:visited});
   return {visited,exact};
  }
  frontier=collect(states);
  if(!frontier.length)return {finals:[],visited,exact};
  if(depth<pieces.length&&frontier.length>beam){exact=false;frontier=truncateByMask(frontier,beam,s=>quickRank(s,mode));}
  if(progress)progress({stage:depth+1,total:pieces.length+1,states:visited,kept:frontier.length});
 }
 return {finals:frontier.filter(s=>s.used===done),visited,exact};
}
function lexCompare(a,b){for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]>b[i]?-1:1;return 0;}
// 1) rank every final board with the cheap evaluation, 2) keep the best distinct boards,
// 3) estimate next-turn survival by Monte Carlo and re-rank those candidates with it.
// Keep only the top `limit` distinct boards by keyFn (no full sort: finals can number in the hundreds of thousands).
function topDistinct(finals,keyFn,limit){
 const top=[],byBoard=new Map();
 for(const s of finals){
  const k=keyFn(s);
  if(top.length>=limit&&lexCompare(k,top[top.length-1].k)>=0)continue;
  const key=s.lo+':'+s.hi,prev=byBoard.get(key);
  if(prev){if(lexCompare(k,prev.k)>=0)continue;top.splice(top.indexOf(prev),1);}
  const item={s,k,key};let pos=top.length;while(pos>0&&lexCompare(k,top[pos-1].k)<0)pos--;
  top.splice(pos,0,item);byBoard.set(key,item);
  if(top.length>limit){const out=top.pop();byBoard.delete(out.key);}
 }
 return top.map(x=>x.s);
}
// Lookahead term placed right after the hard priorities [kept, m3]:
//  'off' (DEFAULT since 2026-11-17, user choice): no lookahead; rank = [keeps chain, keeps 3 zones, most points, ...].
//  'chain2' (the user's definition of survival): % of placeable sampled next turns that can clear a line
//   AND still keep the 3 open zones afterwards. Real logs show the game deals hard triples far more often than random
//   (chain+3 zones: 70% predicted vs 30% real), so small differences matter: tolerance is 0 and points only break ties,
//  'greedy': greedy next-turn value (placed, lines, openness, +zoneBonus if 3 zones remain; mixes in points),
//  'chain': % that can clear a line, 'mix': chain2 then greedy, 'off': none.
// Percentages are compared in steps of `bucket` % so sampling noise does not override points.
const MC_POLICY={kind:'off',distribution:'observed',bucket:10,tolerance:0,greedyBucket:20,zoneBonus:300};
function lookTerm(s){
 const k=MC_POLICY.kind;
 if(k==='off')return [];
 if(k!=='greedy'&&s.next===undefined)return [];
 if(k==='greedy')return [Math.floor(s.gv/MC_POLICY.greedyBucket)];
 if(k==='mix'){const pct=s.next.placeable?s.next.chain2*100/s.next.placeable:0;return [Math.floor(pct/MC_POLICY.bucket+1e-9),Math.floor(s.gv/MC_POLICY.greedyBucket)];}
 const pct=x=>s.next.placeable?x*100/s.next.placeable:0,b=x=>Math.floor(pct(x)/MC_POLICY.bucket+1e-9);
 if(k==='chain2')return [s.look|0];
 return [b(s.next.chain)];
}
// chain2: mark the candidates (inside the best [kept, m3] tier) whose next-turn chain+3-zones % is within tolerance of the best.
const chain2Pct=s=>s.next&&s.next.placeable?s.next.chain2*100/s.next.placeable:0;
function markSafe(cands){
 if(MC_POLICY.kind!=='chain2')return;
 const tier=s=>{const a=assess(s.lo,s.hi);return (s.linePts>0?2:0)+(a.met===3?1:0);};
 let top=-1,best=-1;for(const s of cands){s.tierK=tier(s);if(s.tierK>top)top=s.tierK;}
 for(const s of cands)if(s.tierK===top&&s.next)best=Math.max(best,chain2Pct(s));
 for(const s of cands)s.look=Number(s.tierK===top&&chain2Pct(s)>=best-MC_POLICY.tolerance-1e-9);
}
// Inside the tolerance band, chain2 still breaks ties: right after points in 'score'/'streak', first in 'balanced'/'space'.
function finalRank(s,mode){const a=assess(s.lo,s.hi),rest=modeRest(s,a,mode);
 if(MC_POLICY.kind==='chain2'&&s.next){const p=Math.round(chain2Pct(s));const at=mode==='score'?1:mode==='streak'?2:0;rest.splice(at,0,p);}
 return [Number(s.linePts>0),Number(a.met===3),...lookTerm(s),...rest];}
function chooseAmong(cands,mode){
 let best=null,bestRank=null;
 for(const s of cands){
  const rank=finalRank(s,mode);
  const order=bestRank?lexCompare(rank,bestRank):-1;
  if(order<0||(order===0&&compactness(s)<compactness(best))){best=s;bestRank=rank;}
 }
 return best;
}
// 1) shortlist the best distinct boards by the mode's ranking and by a safety ranking (both after [kept, m3]),
// 2) simulate sampled next turns on each, 3) re-rank the shortlist with the lookahead term.
// Cheap checks used to pre-filter very large final frontiers (assisted search can leave ~10^6 boards).
function zones3(lo,hi){let ok=false;for(const x of Z3)if(free(lo,hi,x)){ok=true;break;}if(!ok)return false;
 ok=false;for(const x of H5)if(free(lo,hi,x)){ok=true;break;}if(!ok)return false;
 for(const x of V5)if(free(lo,hi,x))return true;return false;}
function internalBoundary(lo,hi){
 return pc32((lo^(lo>>>1))&0x7F7F7F7F)+pc32((hi^(hi>>>1))&0x7F7F7F7F)+
  pc32((lo^(lo>>>8))&0x00FFFFFF)+pc32((hi^(hi>>>8))&0x00FFFFFF)+POP8[((lo>>>24)^hi)&255];
}
function cheapOpen(lo,hi){return (pc32(~lo)+pc32(~hi))*4-internalBoundary(lo,hi)*2;}
function prefilter(finals,mode,limit){
 let top=-1;for(const s of finals){s.tier=(s.linePts>0?2:0)+(zones3(s.lo,s.hi)?1:0);if(s.tier>top)top=s.tier;}
 let pool=finals.filter(s=>s.tier===top);
 if(pool.length<=limit)return pool;
 for(const s of pool){const o=cheapOpen(s.lo,s.hi);
  s.q=mode==='streak'?s.streak*1e7+s.score*600+o:mode==='score'?s.score*600+o:o*1000+s.score;}
 pool.sort((x,y)=>y.q-x.q);return pool.slice(0,limit);
}
function occupiedGroups(lo,hi){
 let groups=0;
 while(lo||hi){
  let groupLo=lo&-lo,groupHi=groupLo?0:hi&-hi;
  while(true){
   const nextLo=groupLo|((groupLo<<1)&~COL_HALF[0])|((groupLo>>>1)&~COL_HALF[7])|
    (groupLo<<8)|(groupLo>>>8)|(groupHi<<24);
   const nextHi=groupHi|((groupHi<<1)&~COL_HALF[0])|((groupHi>>>1)&~COL_HALF[7])|
    (groupHi<<8)|(groupHi>>>8)|(groupLo>>>24);
   if((nextLo&lo)===groupLo&&(nextHi&hi)===groupHi)break;
   groupLo=nextLo&lo;groupHi=nextHi&hi;
  }
  lo&=~groupLo;hi&=~groupHi;groups++;
 }
 return groups;
}
// V12.27 (logs 2026-11-25): empty cells sealed in pockets of 1–3 cells only take tiny pieces. At the same number of
// empty cells, boards with fewer such cells kept the chain and the 3 zones next turn about twice as often.
function pocketCells(lo,hi){
 let elo=(~lo)>>>0,ehi=(~hi)>>>0,cells=0;
 while(elo||ehi){
  let gLo=elo&-elo,gHi=gLo?0:ehi&-ehi;
  while(true){
   const nLo=gLo|((gLo<<1)&~COL_HALF[0])|((gLo>>>1)&~COL_HALF[7])|(gLo<<8)|(gLo>>>8)|(gHi<<24);
   const nHi=gHi|((gHi<<1)&~COL_HALF[0])|((gHi>>>1)&~COL_HALF[7])|(gHi<<8)|(gHi>>>8)|(gLo>>>24);
   if(((nLo&elo)>>>0)===(gLo>>>0)&&((nHi&ehi)>>>0)===(gHi>>>0))break;
   gLo=(nLo&elo)>>>0;gHi=(nHi&ehi)>>>0;
  }
  const n=pc32(gLo)+pc32(gHi);if(n<=3)cells+=n;
  elo=(elo&~gLo)>>>0;ehi=(ehi&~gHi)>>>0;
 }
 return cells;
}
// V12.32 (user: "để trống ô 3×3 ở giữa và đặt gọn các khối sang rìa"): one of the four central 3×3 squares
// (top-left corner at rows/columns 3–4, 1-based) stays empty when possible.
const CENTER_3X3=[[2,2],[2,3],[3,2],[3,3]].map(([r,c])=>maskOf([0,1,2].flatMap(dr=>[0,1,2].map(dc=>[r+dr,c+dc]))));
const EDGE_POINT_PRICE=25;
function centerFree(lo,hi){return CENTER_3X3.some(m=>(lo&m.lo)===0&&(hi&m.hi)===0);}
// Sum over filled cells of the distance to the nearest edge (0 on the outer ring, 3 in the middle).
const EDGE_DIST=Array.from({length:64},(_,i)=>{const r=i>>3,c=i&7;return Math.min(r,7-r,c,7-c);});
function edgeDistance(lo,hi){let d=0;for(let i=0;i<64;i++)if(i<32?(lo>>>i)&1:(hi>>>(i-32))&1)d+=EDGE_DIST[i];return d;}
function compactness({lo,hi}){
 // Placement tidiness, lower is better:
 // 1) a central 3×3 left empty (V12.32); 2) fewer separate groups (V12.29, "gọn thành khối liền nhau");
 // 3) blocks pushed toward the edges (V12.32); 4) fewer filled/empty edges; 5) fewer cells sealed in pockets.
 // Pockets < 65, edges*65 < 10^4, edge distance (max 192)*10^4 < 10^7, groups (max 32)*10^7 < 10^9: the key is exact.
 return (centerFree(lo,hi)?0:1e9)+occupiedGroups(lo,hi)*1e7+edgeDistance(lo,hi)*1e4+internalBoundary(lo,hi)*65+pocketCells(lo,hi);
}
// More empty 3×3 room: non-overlapping empty 3×3 squares (max 3), then empty 3×3 spots (max 5).
function disjointSquares(lo,hi){
 const open=Z3.filter(x=>free(lo,hi,x));if(!open.length)return 0;
 const apart=(x,y)=>(x.lo&y.lo)===0&&(x.hi&y.hi)===0;let best=1;
 for(let i=0;i<open.length;i++)for(let j=i+1;j<open.length;j++){
  if(!apart(open[i],open[j]))continue;best=2;
  for(let k=j+1;k<open.length;k++)if(apart(open[i],open[k])&&apart(open[j],open[k]))return 3;
 }
 return best;
}
function zoneSpareKey(s){const a=assess(s.lo,s.hi);return a.met===3?[disjointSquares(s.lo,s.hi),Math.min(a.count3,5)]:[0,0];}
function priorityRank(s,mode,deleteRescue,chainFirst=true,barsFirst=false){
 if(mode==='max-score'&&!deleteRescue)return [s.score];
 const a=assess(s.lo,s.hi);
 if(deleteRescue){
  // V12.37 (game rule, user 2026-12-06): placing two pieces and then deleting the last one does NOT lose the chain,
  // even without a line. So a delete-last plan keeps the chain like a line clear, and then the 3 zones decide.
  const chain=s.linePts>0||s.deleteInfo.last;
  // V12.50.8 (user): when the board is stuck (the 3 pieces cannot all be placed) Xóa takes the most points it can while
  // keeping the chain; the zones only break ties. Board 27096: 408 points instead of 308.
  if(mode==='delete-stuck')return chain?[4,s.score,a.met,Number(s.deleteInfo.last)]:[1,Number(a.countH>0)+Number(a.countV>0),a.met,availableSpaceScore(a)];
  // "Ưu tiên điểm": line points first; without a line only a few cell points differ, so the zones decide.
  if(chain&&mode==='max-score')return s.linePts>0?[4,1,s.score,a.met,Number(s.deleteInfo.last)]:[4,0,a.met,s.score];
  // V12.35: with the 3 zones kept, the remaining choice is made by next-board risk (pickSafest), not raw open space.
  // The other tool's Xóa on board 20033 left 2 near-full lines and 34 risky trays; the old open-space pick left 363.
  if(chain&&a.met===3)return [4,3];
  if(chain)return [3,a.met,Number(s.linePts>0)];
  return [1,Number(a.countH>0)+Number(a.countV>0),a.met,availableSpaceScore(a)];
 }
 // V12.28: on a full 3-piece tray, clearing a line (keeping the chain) ranks before the open zones. A partial tray is
 // entered mid-turn, when an earlier piece may already have kept the chain, so it keeps the old zone-first order.
 const clears=chainFirst?Number(s.linePts>0):0;
 // V12.29 "Mặc định": points first, but the 3 zones (3×3, horizontal 5, vertical 5) are mandatory when possible.
 // V12.50.4 (user): in a turn without aid, an empty 3×3 is only worth keeping with both 5-bars (the 3 zones). When the
 // 3 zones cannot all be kept, the zone count no longer ranks before points (as in the repo's V12.55: "without the 3
 // zones, the most points"); pickSafeCount then keeps only the top score and prefers no empty 3×3 left.
 // V12.50.10 "Về 30k" (user): after the chain, the board with the best chance to reach the target (winChance on the score
 // after this turn, the board state and the aids left), then the most points; without a score it acts like "Ưu tiên điểm".
 if(mode==='win'&&WIN_CTX)return [clears,winKey(s,a),s.score];
 if(mode==='default'||mode==='safe'||mode==='points'||mode==='win'||mode==='balance')
  return [clears,barsFirst&&a.met<3?0:a.met,s.score];
 // V12.33 "Gọn ra rìa" (experimental, user request): keep the chain and the 3 zones, then trade points for blocks
 // nearer the edges at EDGE_POINT_PRICE points per step of edge distance (a 4-cell piece one step closer = 100 points),
 // so a tiny edge gain never costs a whole line (V12.34: board 18394 lost 300 points for 1 step); then a central 3×3.
 if(mode==='edge')return [clears,a.met,s.score-EDGE_POINT_PRICE*edgeDistance(s.lo,s.hi),Number(centerFree(s.lo,s.hi)),s.score];
 // V12.29 "Ưu tiên thoáng": the board features that predicted 2+ aid-free turns after an aid in the logs (76 cases):
 // 2+ non-overlapping empty 3×3 squares (69% vs 34%), no leftover lines missing 1–2 cells, then 3×3 and 5-bar room.
 return [clears,a.met,disjointSquares(s.lo,s.hi),-a.nearLines,Math.min(a.count3,6),Math.min(a.countH+a.countV,20),s.score];
}
function hardTrayStats(s,allowRescue){
 let passed=0,rescued=0,forced=0;
 for(const ids of OBSERVED_TRAYS){
  const openings=viableOpenings(s.lo,s.hi,ids,Infinity,2);
  if(openings>0){passed++;if(openings===1)forced++;}
  else if(allowRescue&&canRescueAtStart(s.lo,s.hi,ids))rescued++;
 }
 return {passed,forced,total:OBSERVED_TRAYS.length,criterion:'adaptive-trays',...(allowRescue?{rescued}:{})};
}
// V12.31 next-board risk. In 212 logged turns the game dealt a chain-breaking tray far more often than chance:
// boards with 1–100 breaking trays (of all 20,825) broke 6% of the time, 101–1,000: 30%, 1,001–5,000: 60%.
// So the board left behind is scored by how many trays could break the chain (placeable, no line) or leave it stuck.
// Outcome of one tray on a board: 2 = all placed with a line (chain kept), 1 = all placed without a line, 0 = stuck.
function catalogId(piece){
 const c=canonicalPiece(piece),h=Math.max(...c.map(p=>p[0]))+1,w=Math.max(...c.map(p=>p[1]))+1;
 const g=Array.from({length:h},()=>Array(w).fill('.'));for(const [r,cc] of c)g[r][cc]='#';
 const id=CATALOG_SRC.indexOf(g.map(row=>row.join('')).join('|'));
 if(id<0)throw Error('Khối không có trong danh mục.');return id;
}
let PIECE_SPAN=null;
// Can the remaining pieces possibly complete a row or column? A piece adds to one row at most the cells of its fullest
// row (and likewise for columns). Without this bound, open boards (where no line is reachable) need an exhaustive search.
function lineReachable(lo,hi,rest){
 if(!PIECE_SPAN)PIECE_SPAN=CATALOG.map(p=>{const rows=new Map(),cols=new Map();
  for(const [r,c] of p.cells){rows.set(r,(rows.get(r)||0)+1);cols.set(c,(cols.get(c)||0)+1);}
  return {w:Math.max(...rows.values()),h:Math.max(...cols.values())};});
 let w=0,h=0;for(const id of rest){w+=PIECE_SPAN[id].w;h+=PIECE_SPAN[id].h;}
 for(let r=0;r<8;r++){const byte=r<4?(lo>>>(8*r))&255:(hi>>>(8*(r-4)))&255;if(8-POP8[byte]<=w)return true;}
 for(let c=0;c<8;c++){const m=COL_HALF[c];if(8-pc32(lo&m)-pc32(hi&m)<=h)return true;}
 return false;
}
// Pure packing (no line can clear): can every remaining piece be placed?
function canPlaceRest(lo,hi,rest){
 if(!rest.length)return true;
 let tried=-1;
 for(let j=0;j<rest.length;j++){
  const id=rest[j];if(id===tried)continue;tried=id;
  const others=rest.slice(0,j).concat(rest.slice(j+1)),P=CATALOG[id];
  for(let k=0;k<P.lo.length;k++){
   if((lo&P.lo[k])!==0||(hi&P.hi[k])!==0)continue;
   if(canPlaceRest((lo|P.lo[k])>>>0,(hi|P.hi[k])>>>0,others))return true;
  }
 }
 return false;
}
// Exhaustive reference search (kept for tests; trayOutcomeFast gives identical results much faster).
function trayOutcome(lo,hi,ids){
 function rec(lo,hi,rest,lined){
  if(!rest.length)return lined?2:1;
  // No line can be made any more: only placeability matters, so the first full placement ends the search.
  if(!lined&&!lineReachable(lo,hi,rest))return canPlaceRest(lo,hi,rest)?1:0;
  let best=0,tried=-1;
  for(let j=0;j<rest.length;j++){
   const id=rest[j];if(id===tried)continue;tried=id;
   const others=rest.slice(0,j).concat(rest.slice(j+1)),P=CATALOG[id],L=P.lo,H=P.hi;
   // Placements that clear a line are tried first: they usually settle "chain kept" at once.
   const later=[];
   for(let pass=0;pass<2;pass++){
    const count=pass?later.length:L.length;
    for(let x=0;x<count;x++){
     const k=pass?later[x]:x;
     if(!pass&&((lo&L[k])!==0||(hi&H[k])!==0))continue;
     const n=applyMask(lo,hi,L[k],H[k],P.rows[k],P.cols[k]),nlo=PL_LO,nhi=PL_HI;
     if(!pass&&!n&&!lined){later.push(k);continue;}
     // Instant-death rule: after a move, some remaining piece must still fit.
     if(others.length&&!others.some(o=>{const Q=CATALOG[o];for(let q=0;q<Q.lo.length;q++)if((nlo&Q.lo[q])===0&&(nhi&Q.hi[q])===0)return true;return false;}))continue;
     const r=rec(nlo,nhi,others,lined||n>0);
     if(r===2)return 2;if(r>best)best=r;
    }
   }
  }
  return best;
 }
 return rec(lo,hi,ids,false);
}
// Faster exact form of trayOutcome. The first line cleared in a turn must be completed by tray pieces placed on the
// original board, so: for each row/column, cover its empty cells with placements (always covering the lowest
// uncovered cell, which prunes hard), play those pieces, then check the other pieces still fit. If no line can be
// completed at all, no clear can happen and only plain packing matters.
let CELL_PL=null;const LINE_MASKS=[];
for(let r=0;r<8;r++)LINE_MASKS.push(r<4?{lo:(255<<(8*r))>>>0,hi:0}:{lo:0,hi:(255<<(8*(r-4)))>>>0});
for(let c=0;c<8;c++)LINE_MASKS.push({lo:COL_HALF[c],hi:COL_HALF[c]});
function cellPlacements(){
 if(CELL_PL)return CELL_PL;
 CELL_PL=CATALOG.map(P=>{const by=Array.from({length:64},()=>[]);
  for(let k=0;k<P.lo.length;k++)for(let i=0;i<64;i++){const bit=i<32?(P.lo[k]>>>i)&1:(P.hi[k]>>>(i-32))&1;if(bit)by[i].push(k);}
  return by;});
 return CELL_PL;
}
function fitsAny(lo,hi,ids){return ids.some(o=>{const Q=CATALOG[o];for(let q=0;q<Q.lo.length;q++)if((lo&Q.lo[q])===0&&(hi&Q.hi[q])===0)return true;return false;});}
// V12.59: per-board context for trayOutcomeFast. fit[id][cell] lists only the placements of piece id that cover the cell
// and fit the board; cov[line][id] is the most empty cells of that line one placement of id can fill. A line is tried only
// while the unused pieces can still fill its remaining empty cells, so hopeless covers are cut early. Same results.
let TRAY_CTX=null;
function trayContext(lo,hi){
 if(TRAY_CTX&&TRAY_CTX.lo===lo&&TRAY_CTX.hi===hi)return TRAY_CTX;
 const cp=cellPlacements(),n=CATALOG.length;
 const fit=CATALOG.map((P,id)=>cp[id].map(list=>{const out=[];for(const k of list)if((lo&P.lo[k])===0&&(hi&P.hi[k])===0)out.push(k);return out;}));
 const lines=[];
 for(const L of LINE_MASKS){
  const elo=(L.lo&~lo)>>>0,ehi=(L.hi&~hi)>>>0,cov=new Int8Array(n);
  for(let id=0;id<n;id++){const P=CATALOG[id];let best=0;
   for(let k=0;k<P.lo.length;k++){if((lo&P.lo[k])!==0||(hi&P.hi[k])!==0)continue;const c=pc32(P.lo[k]&elo)+pc32(P.hi[k]&ehi);if(c>best)best=c;}
   cov[id]=best;}
  lines.push({elo,ehi,empty:pc32(elo)+pc32(ehi),cov});
 }
 // V12.50.6: lines with the fewest empty cells are the likeliest to be completed, so trying them first ends most
 // searches early (43% fewer cover steps on 25 logged boards, same results).
 lines.sort((x,y)=>x.empty-y.empty);
 TRAY_CTX={lo,hi,fit,lines};return TRAY_CTX;
}
function trayOutcomeFast(lo,hi,ids){
 const ctx=trayContext(lo,hi),fit=ctx.fit;
 const chosen=[];let cov=null;
 // Play the covering pieces (trying every order, since the instant-death rule depends on it), then place the rest.
 const ORDERS=[[[0]],[[0,1],[1,0]],[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]];
 function finish(){
  for(const order of ORDERS[chosen.length-1])if(playOrder(order.map(i=>chosen[i])))return true;
  return false;
 }
 function playOrder(seq){
  let clo=lo,chi=hi,lined=false;const rest=ids.slice();
  for(const {j,k} of seq){
   const P=CATALOG[ids[j]];rest.splice(rest.indexOf(ids[j]),1);
   if((clo&P.lo[k])!==0||(chi&P.hi[k])!==0)return false; // an earlier clear cannot free cells, so this is a real overlap
   const n=applyMask(clo,chi,P.lo[k],P.hi[k],P.rows[k],P.cols[k]);clo=PL_LO;chi=PL_HI;lined=lined||n>0;
   if(rest.length&&!fitsAny(clo,chi,rest))return false;
  }
  return lined&&canPlaceRestCleared(clo,chi,rest);
 }
 function cover(elo,ehi,used,blo,bhi,room){
  if(!elo&&!ehi)return finish();
  if(pc32(elo)+pc32(ehi)>room)return false;
  const cell=elo?31-Math.clz32(elo&-elo):32+31-Math.clz32(ehi&-ehi);
  let tried=-1;
  for(let j=0;j<ids.length;j++){
   if(used&(1<<j)||ids[j]===tried)continue;tried=ids[j];
   const P=CATALOG[ids[j]],left=room-cov[ids[j]];
   for(const k of fit[ids[j]][cell]){
    if((blo&P.lo[k])!==0||(bhi&P.hi[k])!==0)continue;
    chosen.push({j,k});
    const ok=cover((elo&~P.lo[k])>>>0,(ehi&~P.hi[k])>>>0,used|(1<<j),(blo|P.lo[k])>>>0,(bhi|P.hi[k])>>>0,left);
    chosen.pop();if(ok)return true;
   }
  }
  return false;
 }
 for(const L of ctx.lines){
  cov=L.cov;let room=0;for(const id of ids)room+=cov[id];
  if(L.empty>room)continue;
  if(cover(L.elo,L.ehi,0,lo,hi,room))return 2;
 }
 return canPlaceRest(lo,hi,ids)?1:0;
}
// After the chain is kept, the remaining pieces only need to fit (clears may happen and only help).
function canPlaceRestCleared(lo,hi,rest){
 if(!rest.length)return true;
 let tried=-1;
 for(let j=0;j<rest.length;j++){
  const id=rest[j];if(id===tried)continue;tried=id;
  const others=rest.slice(0,j).concat(rest.slice(j+1)),P=CATALOG[id];
  for(let k=0;k<P.lo.length;k++){
   if((lo&P.lo[k])!==0||(hi&P.hi[k])!==0)continue;
   applyMask(lo,hi,P.lo[k],P.hi[k],P.rows[k],P.cols[k]);const nlo=PL_LO,nhi=PL_HI;
   if(others.length&&!fitsAny(nlo,nhi,others))continue;
   if(canPlaceRestCleared(nlo,nhi,others))return true;
  }
 }
 return false;
}
let ALL_TRAYS=null;
function allTrays(){
 if(ALL_TRAYS)return ALL_TRAYS;
 const n=CATALOG.length,list=[];let total=0;
 for(let a=0;a<n;a++)for(let b=a;b<n;b++)for(let c=b;c<n;c++){
  const orders=a===b&&b===c?1:a===b||b===c?3:6,w=CATALOG[a].weight*CATALOG[b].weight*CATALOG[c].weight*orders;
  // Larger pieces first: the search fails faster on stuck trays.
  list.push({ids:[a,b,c].sort((x,y)=>CATALOG[y].size-CATALOG[x].size||x-y),w});total+=w;
 }
 ALL_TRAYS={list,total};return ALL_TRAYS;
}
// V12.38: user's meaning of "kẹt": the tray can be placed AND clear a line, but every such play leaves the board short of
// one of the 3 zones (3×3, horizontal 5, vertical 5). Exhaustive search with early exit on the first good play.
// V12.59: bitboard form (same answer as scanning Z3/H5/V5). down(k) moves row r+k onto row r.
function hasThreeZones(lo,hi){
 const flo=~lo>>>0,fhi=~hi>>>0;
 // Horizontal runs: a start column c keeps its bit if columns c..c+n-1 are free (start masks keep runs inside a row).
 const h3lo=flo&(flo>>>1)&(flo>>>2)&0x3F3F3F3F,h3hi=fhi&(fhi>>>1)&(fhi>>>2)&0x3F3F3F3F;
 if(!((h3lo&((h3lo>>>8)|(h3hi<<24))&((h3lo>>>16)|(h3hi<<16)))|(h3hi&(h3hi>>>8)&(h3hi>>>16))))return false;
 const h5lo=h3lo&(flo>>>3)&(flo>>>4)&0x0F0F0F0F,h5hi=h3hi&(fhi>>>3)&(fhi>>>4)&0x0F0F0F0F;
 if(!(h5lo|h5hi))return false;
 // Vertical 5: rows r..r+4 free, so r ≤ 3 and the run spans both halves (row r in lo, row r+4 in hi).
 const v=flo&((flo>>>8)|(fhi<<24))&((flo>>>16)|(fhi<<16))&((flo>>>24)|(fhi<<8))&fhi;
 return v!==0;
}
function chainKeepsZones(lo,hi,ids){
 function zonesStillPossible(lo,hi,mask,cleared){
  let w=0,h=0;for(let j=0;j<3;j++)if(mask&(1<<j)){w+=PIECE_SPAN[ids[j]].w;h+=PIECE_SPAN[ids[j]].h;}
  let rows=0,cols=0;
  for(let r=0;r<8;r++){const byte=r<4?(lo>>>(8*r))&255:(hi>>>(8*(r-4)))&255;if(8-POP8[byte]<=w)rows|=1<<r;}
  for(let c=0;c<8;c++){const m=COL_HALF[c];if(8-pc32(lo&m)-pc32(hi&m)<=h)cols|=1<<c;}
  if(!rows&&!cols&&!cleared)return false;
  const rlo=ROW_REMOVE_HALF[rows&15]|COL_REMOVE[cols],rhi=ROW_REMOVE_HALF[rows>>4]|COL_REMOVE[cols];
  return hasThreeZones((lo&~rlo)>>>0,(hi&~rhi)>>>0);
 }
 if(!PIECE_SPAN)lineReachable(0,0,[]);
 function lineCompletable(lo,hi,span){
  for(let r=0;r<8;r++){const byte=r<4?(lo>>>(8*r))&255:(hi>>>(8*(r-4)))&255;if(8-POP8[byte]<=span.w)return true;}
  for(let c=0;c<8;c++){const m=COL_HALF[c];if(8-pc32(lo&m)-pc32(hi&m)<=span.h)return true;}
  return false;
 }
 const seen=new Map();
 function rec(lo,hi,mask,cleared,firstJ){
  const left=(mask&1)+((mask>>1)&1)+((mask>>2)&1);
  // V12.59: a cell can be free at the end only if it is free now or lies on a line the pieces left could still complete
  // (a piece adds at most its span to one line). If no line is reachable the chain must already be kept, and if the
  // 3 zones do not fit in that potential free area, no play can keep them.
  if(left>1&&!zonesStillPossible(lo,hi,mask,cleared))return false;
  if(left===1){
   const j=mask===1?0:mask===2?1:2,P=CATALOG[ids[j]],L=P.lo,H=P.hi;
   // Without a clear by this last piece the board only gains cells: the chain must be kept and the zones free already.
   if((!cleared||!hasThreeZones(lo,hi))&&!lineCompletable(lo,hi,PIECE_SPAN[ids[j]]))return false;
   for(let k=0;k<L.length;k++){
    if((lo&L[k])!==0||(hi&H[k])!==0)continue;
    const n=applyMask(lo,hi,L[k],H[k],P.rows[k],P.cols[k]);
    if((cleared||n>0)&&hasThreeZones(PL_LO,PL_HI))return true;
   }
   return false;
  }
  if(left===2){ // two pieces placed in either order can reach the same board: skip repeats
   let row=seen.get(lo);if(!row){row=new Set();seen.set(lo,row);}
   const key=hi*16+mask*2+Number(cleared);if(row.has(key))return false;row.add(key);
  }
  let tried=-1;
  for(let j=0;j<3;j++){
   if(!(mask&(1<<j))||ids[j]===tried)continue;tried=ids[j];
   const P=CATALOG[ids[j]],L=P.lo,H=P.hi,rest=mask&~(1<<j);
   for(let k=0;k<L.length;k++){
    if((lo&L[k])!==0||(hi&H[k])!==0)continue;
    const n=applyMask(lo,hi,L[k],H[k],P.rows[k],P.cols[k]);
    // Two pieces placed without any clear give the same board in either order: walk only one of the two orders.
    if(left===2&&!cleared&&!n&&j<firstJ)continue;
    if(rec(PL_LO,PL_HI,rest,cleared||n>0,n?-1:j))return true;
   }
  }
  return false;
 }
 return rec(lo,hi,7,false,-1);
}
// Adds to s.risk the trays that keep the chain but lose a zone ("kẹt" in the UI). Only for boards that are shown.
// V12.59: boardRisk keeps each board's tray outcomes (last OUTCOME_KEEP boards), so kẹt does not solve them again.
const OUTCOME_CACHE=new Map(),OUTCOME_KEEP=64;
// V12.59: with a limit, counting stops (returns null, nothing cached) once the board has more kẹt trays than that.
function zoneTrapRisk(s,limit=Infinity){
 const r=boardRisk(s);if(r.trap_count!=null)return r;
 const {list,total}=allTrays();let trapN=0,trapW=0,logTrap=0;
 const outcomes=OUTCOME_CACHE.get(s.lo+':'+s.hi);
 for(let i=0;i<list.length;i++){const t=list[i];
  if((outcomes?outcomes[i]:trayOutcomeFast(s.lo,s.hi,t.ids))===2&&!chainKeepsZones(s.lo,s.hi,t.ids)){trapN++;trapW+=t.w;if(trapN>limit)return null;}}
 for(const ids of OBSERVED_TRAYS)if(trayOutcomeFast(s.lo,s.hi,ids)===2&&!chainKeepsZones(s.lo,s.hi,ids))logTrap++;
 r.trap_count=trapN;r.trap_pct=trapW*100/total;r.log_trap=logTrap;return r;
}
// V12.40: the advisor solves the same board up to 4 times (e.g. "no aid" falls back to Xóa), so risks are cached by board.
const RISK_CACHE=new Map();
function boardRisk(s){return boardRiskUpTo(s,Infinity);}
// V12.50.6: with a limit, counting stops (returns null, nothing cached) once more than limit trays break the chain.
function boardRiskUpTo(s,limit){
 if(s.risk)return s.risk.break_count<=limit?s.risk:null;
 const key=s.lo+':'+s.hi,hit=RISK_CACHE.get(key);if(hit){s.risk=hit;return hit.break_count<=limit?hit:null;}
 if(RISK_CACHE.size>4000)RISK_CACHE.clear();
 const r=boardRisk2(s,limit);if(!r)return null;
 RISK_CACHE.set(key,r);return r;
}
function boardRisk2(s,limit=Infinity){
 let logBreak=0,logStuck=0;
 for(const ids of OBSERVED_TRAYS){const o=trayOutcomeFast(s.lo,s.hi,ids);if(o<2)logBreak++;if(o===0)logStuck++;}
 const {list,total}=allTrays();let breakN=0,stuckN=0,breakW=0,stuckW=0;
 const outcomes=new Uint8Array(list.length);
 for(let i=0;i<list.length;i++){const t=list[i],o=trayOutcomeFast(s.lo,s.hi,t.ids);outcomes[i]=o;if(o<2){if(++breakN>limit)return null;breakW+=t.w;if(o===0){stuckN++;stuckW+=t.w;}}}
 // A stuck tray costs an aid or the game, so it counts twice (it is also a chain break).
 // V12.46: the frequency share leads; the plain tray count (số khay / tổng khay) is added at COUNT_WEIGHT.
 const value=logBreak/OBSERVED_TRAYS.length+breakW/total+stuckW/total+COUNT_WEIGHT*(breakN+stuckN)/list.length;
 s.risk={value,log_break:logBreak,log_stuck:logStuck,log_total:OBSERVED_TRAYS.length,
  break_count:breakN,stuck_count:stuckN,total:list.length,break_pct:breakW*100/total,stuck_pct:stuckW*100/total};
 if(OUTCOME_CACHE.size>=OUTCOME_KEEP)OUTCOME_CACHE.delete(OUTCOME_CACHE.keys().next().value);
 OUTCOME_CACHE.set(s.lo+':'+s.hi,outcomes);
 return s.risk;
}
// Quick pre-screen with the logged trays only (about 1% of the full pool's cost).
function logBreaks(s){if(s.logBreaks===undefined){let n=0;for(const ids of OBSERVED_TRAYS)if(trayOutcomeFast(s.lo,s.hi,ids)<2)n++;s.logBreaks=n;}return s.logBreaks;}
const RISK_TOLERANCE=100,RISK_SCREEN=150,RISK_FULL=12,RISK_MARGIN=0.1,RISK_SLACK=0.002;
// V12.39: a "kẹt" tray (keeps the chain but loses a zone) was followed by a chain break 94% of the time in 212 logged
// turns. Adding 4 × its share to the risk predicted bad real trays better on held-out log files (AUC 0.857 → 0.868).
// It costs ~0.3 s per board, so it is computed only for the lowest-risk boards (at most TRAP_FULL).
const TRAP_WEIGHT=4,TRAP_FULL=6;
// V12.46 (user): rank by the frequency-weighted share first, combined with the plain tray count share.
const COUNT_WEIGHT=0.1;
function combinedRisk(r){return r.value+TRAP_WEIGHT*(r.trap_pct/100+COUNT_WEIGHT*r.trap_count/r.total);}
// V12.48 "Ưu tiên điểm" (user) uses the same count, but only among boards within RISK_TOLERANCE (100) points of the best.
// V12.47 "An toàn nhất" (user): keep the chain, the 3 zones are mandatory, then the fewest bad next trays counted as
// số khay / tổng khay (cắt chuỗi + không đặt nổi + kẹt, each tray once, no piece frequency), with no points limit;
// points only decide between boards with the same count, then compactness.
// The full pool costs ~60 ms per board and the kẹt part ~0.4 s, so candidates are pre-screened with the logged trays,
// and kẹt is counted in break-count order until no remaining board can beat the best total (break count is a lower bound).
const SAFE_PER_BUCKET=4,SAFE_FULL=48,SAFE_TRAP=12;
const badTrays=r=>r.break_count+r.trap_count;
// V12.49 "Cân bằng" (user): points − BAL_COST × P(bad turn). P is the chance that the real next tray breaks the chain or
// costs a zone, fitted on 212 logged turns by the board's bad-tray count n (cắt chuỗi + kẹt, of 20,825):
// P = 1/(1+exp(5.968 − 2.198·log10(n+1))): n=10 → 2.5%, 100 → 17%, 1,000 → 65%, 5,000 → 90%.
// BAL_COST ≈ one aid: an aid lasts ~2.15 turns × ~600 points.
const BAL_COST=1300;
const badChance=n=>1/(1+Math.exp(5.968-2.198*Math.log10(n+1)));
const balanceValue=(score,n)=>score-BAL_COST*badChance(n);
function pickSafeCount(buckets,limit,mode='safe',shortZones=false){
 const pool=[],picked=new Set();
 // V12.50: the Xóa rescue passes all its boards in one bucket, so "Ưu tiên điểm" applies its 100-point window here too
 // (demo board with Xóa: 607 points was dropped for a 306-point board).
 const top=Math.max(...buckets.flatMap(b=>[...b.kept.values()].map(e=>e.s.score)));
 // V12.50.4 (user): a turn without aid that cannot keep the 3 zones takes the most points (never trades points); among
 // those boards it leaves no empty 3×3 when it can, then keeps the most 5-bars (barsKept), before the bad-tray count.
 let bestTier=-1;
 if(shortZones)for(const b of buckets)for(const e of b.kept.values())if(e.s.score===top)bestTier=Math.max(bestTier,barsKept(e.s));
 // V12.50.5 (user): "Ưu tiên điểm" takes the most points first, then the fewest cắt chuỗi + kẹt (no 100-point window).
 const inWindow=e=>shortZones?e.s.score===top&&barsKept(e.s)===bestTier:(mode!=='points'&&mode!=='win')||e.s.score===top;
 for(const bucket of buckets){
  const list=[...bucket.kept.values()].filter(inWindow).sort((x,y)=>x.compact-y.compact).slice(0,RISK_SCREEN);
  list.sort((x,y)=>logBreaks(x.s)-logBreaks(y.s)||x.compact-y.compact);
  list.slice(0,SAFE_PER_BUCKET).forEach(e=>picked.add(e));pool.push(...list);
 }
 pool.sort((x,y)=>logBreaks(x.s)-logBreaks(y.s)||y.s.score-x.s.score||x.compact-y.compact);
 for(const e of pool){if(picked.size>=Math.max(SAFE_FULL,buckets.length*SAFE_PER_BUCKET))break;picked.add(e);}
 const candidates=[...picked];
 // Higher value is better. The break count is a lower bound of the bad count, so it gives an upper bound of the value.
 const value=(e,n)=>mode==='balance'?balanceValue(e.s.score,n):-n;
 // The largest bad-tray count n at which board e still reaches value ≥ best (value falls as n grows).
 const maxBad=(e,best)=>{
  if(mode!=='balance')return -best;
  let lo=-1,hi=allTrays().list.length;
  while(lo<hi){const mid=(lo+hi+1)>>1;if(value(e,mid)>=best)lo=mid;else hi=mid-1;}
  return lo;
 };
 // V12.50.6: boards are counted in pre-screen order (fewest logged breaks first). Each board's cắt chuỗi and then kẹt
 // count stops as soon as it can no longer tie or beat the best board so far, so the pick is the board with the
 // fewest cắt chuỗi + kẹt among all candidates (before: among the first 12 by cắt chuỗi), at a fraction of the work.
 const order=(x,y)=>y.value-x.value||y.s.score-x.s.score||x.compact-y.compact;
 const proxy=[...candidates].sort((x,y)=>logBreaks(x.s)-logBreaks(y.s)||y.s.score-x.s.score||x.compact-y.compact);
 let best=-Infinity;
 for(const e of proxy){
  e.exact=false;e.value=-Infinity;
  const lim=best===-Infinity?Infinity:maxBad(e,best);
  const k=boardRiskUpTo(e.s,lim);
  if(!k)continue;
  e.value=value(e,k.break_count);
  const r=zoneTrapRisk(e.s,lim-k.break_count);
  if(!r)continue;
  r.combined=combinedRisk(r);e.value=value(e,badTrays(r));e.exact=true;best=Math.max(best,e.value);
 }
 // Boards whose kẹt part was not counted go after the counted ones.
 candidates.sort((x,y)=>Number(y.exact)-Number(x.exact)||order(x,y));
 return candidates.slice(0,limit).map(({s})=>{s.stress=hardTrayStats(s,false);return s;});
}
// Among boards within RISK_TOLERANCE points of the best, keep the safest; a lower score or a less compact board wins
// only when it is clearly safer (risk more than 10% + 0.2 points lower), so tiny differences never cost points or tidiness.
function pickSafest(buckets,limit,mode,shortZones=false){
 if(mode==='safe'||mode==='points'||mode==='win'||mode==='balance')return pickSafeCount(buckets,limit,mode,shortZones);
 const candidates=[],extra=[];
 for(const bucket of buckets){
  const list=[...bucket.kept.values()].sort((x,y)=>x.compact-y.compact).slice(0,RISK_SCREEN);
  list.sort((x,y)=>logBreaks(x.s)-logBreaks(y.s)||x.compact-y.compact);
  candidates.push(...list.slice(0,RISK_FULL));extra.push(...list.slice(RISK_FULL));
 }
 for(const e of candidates)e.risk=boardRisk(e.s).value;
 // Lowest break risk first; add the kẹt share while a board could still beat the best combined risk.
 candidates.sort((x,y)=>x.risk-y.risk);
 let bestCombined=Infinity,trapped=0;
 for(const e of candidates){
  if(trapped>=TRAP_FULL||e.risk>=bestCombined)break;
  const r=zoneTrapRisk(e.s);e.risk=combinedRisk(r);r.combined=e.risk;trapped++;
  bestCombined=Math.min(bestCombined,e.risk);e.trapped=true;
 }
 // Boards left unchecked are kept just outside the safe group: their kẹt share is unknown.
 for(const e of candidates)if(!e.trapped)e.risk=Math.max(e.risk,bestCombined*(1+RISK_MARGIN)+RISK_SLACK+1e-9);
 const minRisk=Math.min(...candidates.map(e=>e.risk));
 const safe=e=>e.risk<=minRisk*(1+RISK_MARGIN)+RISK_SLACK;
 // Inside the safe group: points, then compactness (blocks kept together); outside it: lowest risk first.
 candidates.sort((x,y)=>Number(safe(y))-Number(safe(x))||(safe(x)?y.s.score-x.s.score||x.compact-y.compact:x.risk-y.risk)||x.risk-y.risk);
 // Further alternatives (shown only after an aid) are ordered by the quick logged-tray screen, without the full pool.
 extra.sort((x,y)=>logBreaks(x.s)-logBreaks(y.s)||y.s.score-x.s.score||x.compact-y.compact);
 return candidates.concat(extra).slice(0,limit).map(({s})=>{s.stress=hardTrayStats(s,false);return s;});
}
// The delete rescue ranks every tied board, so it visits them all in compactness order.
function* compactFirst(boards){
 const byCompactness=new Map();
 for(const row of boards.values())for(const s of row.values()){
  const compact=compactness(s);
  if(!byCompactness.has(compact))byCompactness.set(compact,[]);
  byCompactness.get(compact).push(s);
 }
 for(const compact of [...byCompactness.keys()].sort((a,b)=>a-b)){
  for(const s of byCompactness.get(compact))yield {s,compact};
 }
}
// V12.29: in every mode, boards tied on the mode's priority rank by compactness first (fewer cells sealed in small
// pockets, fewer separate groups, fewer filled/empty edges: one solid block), then by the logged trays. Only the
// COMPACT_KEEP most compact tied boards stay in memory, so a huge frontier (an empty board with an aid) never piles up.
const COMPACT_KEEP=400;
const BARS_TIE=1e12;
// Tiebreak for boards short of the 3 zones (higher is better): no empty 3×3 left first, then the 5-bars kept.
function barsKept(s){const a=assess(s.lo,s.hi);return a.met<3?(a.count3===0?4:0)+Number(a.countH>0)+Number(a.countV>0):0;}
function preferredBoards(mode,deleteRescue=false,chainFirst=true,barsFirst=false){
 const boards=new Map();
 // V12.31: "Mặc định" keeps every board within RISK_TOLERANCE points of the best, one compactness bucket per score.
 const tolerant=(mode==='default'||mode==='safe'||mode==='points'||mode==='win'||mode==='balance')&&!deleteRescue,
  tolerance=mode==='safe'?Infinity:mode==='balance'?BAL_COST:(mode==='points'||mode==='win')?0:RISK_TOLERANCE; // a board BAL_COST below the best can never win
 let buckets=new Map(),topScore=-Infinity,kept=null,cut=Infinity;
 let bestRank=null,hasClearing=false,fallback=false;
 return {
  get found(){return bestRank!==null;},
  get hasClearing(){return hasClearing;},
  add(s){
   let rank=priorityRank(s,mode,deleteRescue,chainFirst,barsFirst),score=0;
   if(tolerant){score=rank[rank.length-1];rank=rank.slice(0,-1);}
   const order=bestRank?lexCompare(rank,bestRank):-1;
   if(order>0)return;
   if(order<0){bestRank=rank;boards.clear();buckets=new Map();topScore=-Infinity;hasClearing=false;fallback=deleteRescue&&assess(s.lo,s.hi).met<3;}
   if(tolerant){
    if(score<topScore-tolerance)return;
    if(score>topScore){topScore=score;for(const key of [...buckets.keys()])if(key<topScore-tolerance)buckets.delete(key);}
   }
   let bucket=buckets.get(score);
   if(!bucket){bucket={kept:new Map(),cut:Infinity};buckets.set(score,bucket);}
   kept=bucket.kept;cut=bucket.cut;
   hasClearing ||= s.linePts>0;
   if(deleteRescue){
    let row=boards.get(s.lo);
    if(!row){row=new Map();boards.set(s.lo,row);}
    const previous=row.get(s.hi);
    if(!previous||historyBetter(s,previous))row.set(s.hi,s);
    return;
   }
   // V12.50.3/12.50.4 (user): in a turn without aid where the 3 zones cannot all be kept, boards tied on everything the
   // mode ranks by (chain, points, bad trays) leave no empty 3×3 first, then keep the 5-bars; it never costs points.
   // It goes into the compactness tiebreak, ahead of the compactness itself.
   const compact=compactness(s)-(barsFirst?BARS_TIE*barsKept(s):0)
   if(compact>cut)return;
   const id=s.lo+':'+s.hi;
   if(kept.has(id))return;
   kept.set(id,{s,compact});
   if(kept.size>=2*COMPACT_KEEP){
    const best=[...kept.values()].sort((x,y)=>x.compact-y.compact).slice(0,COMPACT_KEEP);
    bucket.kept=new Map(best.map(e=>[e.s.lo+':'+e.s.hi,e]));bucket.cut=best[best.length-1].compact;
   }
  },
  ranked(limit){
   const ranked=[];
   if(tolerant)return pickSafest([...buckets.entries()].sort((x,y)=>y[0]-x[0]).map(([,b])=>b),limit,mode,barsFirst&&!(mode==='win'&&WIN_CTX)&&bestRank[1]===0);
   if(!deleteRescue){
    const list=[...[...buckets.values()][0].kept.values()].sort((x,y)=>x.compact-y.compact);
    let evaluated=0;
    for(const {s,compact} of list){
     if(ranked.length===limit&&(compact>-ranked[limit-1].rank[0]||evaluated>=COMPACT_KEEP))break;
     evaluated++;
     const stress=hardTrayStats(s,false);
     const rank=[-compact,stress.passed,-stress.forced];
     const entry={s,rank,stress};
     const pos=ranked.findIndex(candidate=>lexCompare(rank,candidate.rank)<0);
     if(pos>=0)ranked.splice(pos,0,entry);
     else if(ranked.length<limit)ranked.push(entry);
     if(ranked.length>limit)ranked.pop();
    }
    return ranked.map(({s,stress})=>{s.stress=stress;return s;});
   }
   if(!fallback&&bestRank[0]>=3){
    const kept=new Map();
    for(const row of boards.values())for(const st of row.values())kept.set(st.lo+':'+st.hi,{s:st,compact:compactness(st)});
    return pickSafest([{kept}],limit,mode);
   }
   for(const {s,compact} of compactFirst(boards)){
    const stress=hardTrayStats(s,fallback);
    // The no-score fallback has already been ranked by usable space and compactness.
    // Evaluate tray statistics only for the boards that will actually be shown.
    if(!s.linePts&&bestRank[0]<=2){
     ranked.push({s,stress});
     if(ranked.length===limit)break;
     continue;
    }
    const {passed,rescued,forced}=stress;
    const rank=fallback?[passed+rescued,passed,-forced,availableSpaceScore(assess(s.lo,s.hi)),s.score,-compact]:
     [-compact,passed,-forced];
    const entry={s,rank,stress};
    const pos=ranked.findIndex(candidate=>lexCompare(rank,candidate.rank)<0);
    if(pos>=0)ranked.splice(pos,0,entry);
    else if(ranked.length<limit)ranked.push(entry);
    if(ranked.length>limit)ranked.pop();
   }
   return ranked.map(({s,stress})=>{
    s.stress=stress;
    return s;
   });
  }
 };
}
function pickBest(finals,mode,ctx){
 if(!finals.length)return null;
 for(const s of finals){delete s.next;delete s.gv;delete s.look;}
 const cfg=ctx.mc;
 finals=prefilter(finals,mode,cfg.prefilter);
 if(MC_POLICY.kind==='off')return chooseAmong(finals,mode);
 const byMode=topDistinct(finals,s=>rank(s,mode),cfg.candidates);
 const bySafety=topDistinct(finals,s=>{const a=assess(s.lo,s.hi);return [Number(s.linePts>0),Number(a.met===3),futureFit(a),openScore(a),s.score];},cfg.candidates);
 const candidates=[...new Set([...byMode,...bySafety])],cache=new Map();
 for(const s of candidates){const key=s.lo+':'+s.hi;
  if(!cache.has(key))cache.set(key,{next:MC_POLICY.kind==='greedy'?undefined:nextTurnStats(s.lo,s.hi,cfg),gv:(MC_POLICY.kind==='greedy'||MC_POLICY.kind==='mix')?greedyValue(s.lo,s.hi,cfg):undefined});
  const v=cache.get(key);s.next=v.next;s.gv=v.gv;}
 markSafe(candidates);return chooseAmong(candidates,mode);
}
// "Xóa" removes ONE of the three offered pieces; it does not erase cells already on the board.
function solveDelete(board,pieces,mode,beam,progress,ctx,choices){
 if(pieces.length!==3)throw Error('Trợ Xóa yêu cầu đúng 3 khối được cho.');
 let visited=0,exact=true;const options=[];
 for(const deleted of choices){
  const indices=[0,1,2].filter(i=>i!==deleted);
  const result=solveOrdinary(board,indices.map(i=>pieces[i]),mode,beam,progress);
  visited+=result.visited;exact=exact&&result.exact;
  const best=pickBest(result.finals.filter(s=>s.linePts>0),mode,ctx);if(!best)continue;
  best.deleteInfo={deleted,indices};options.push(best);
 }
 markSafe(options);const best=chooseAmong(options,mode);
 return {best,visited,exact};
}
// An aid is a limited resource: use it only when it gains line points, saves the board,
// restores all three open zones or raises next-turn survival by at least 10 percentage points.
function aidWorthIt(assisted,base,mode){
 if(!assisted)return false;if(!base)return true;
 if(assisted.linePts>0&&base.linePts===0)return true; // aid saves the chain
 const A=assess(assisted.lo,assisted.hi),B=assess(base.lo,base.hi);
 if(A.met===3&&B.met!==3)return true;                  // aid keeps the 3 zones
 if(assisted.linePts>base.linePts)return true;
 const pct=x=>x&&x.next&&x.next.placeable?x.next.chain2*100/x.next.placeable:0;
 return pct(assisted)-pct(base)>=10;
}
function nextTurnFields(n){const pct=x=>n.placeable?Math.round(x*1000/n.placeable)/10:0;
 return {next_turn_survival:Math.round(n.placeable*1000/n.samples)/10,next_turn_chain:pct(n.chain),next_turn_chain_zones:pct(n.chain2)};}
function pathOf(s){const out=[];for(let x=s;x&&x.act;x=x.parent)out.push(x.act);return out.reverse();}
function collectDeleteBoards(board,pieces,choices,boards){
 let visited=0;
 for(const deleted of choices){
  const indices=[0,1,2].filter(i=>i!==deleted);
  const lastPlacements=placements(pieces[deleted]);
  const result=solveOrdinary(board,indices.map(i=>pieces[i]),'open-space',Infinity,null,s=>{
   const canDeleteLast=lastPlacements.some(mask=>free(s.lo,s.hi,mask));
   const last=canDeleteLast&&(s.linePts===0||assess(s.lo,s.hi).met<3);
   s.deleteInfo={deleted,indices,last};
   boards.add(s);
  });
  visited+=result.visited;
 }
 return visited;
}
function solvePreferred(board,pieces,mode,assist,progress,ctx,deleteChoices){
 let boards=preferredBoards(mode,false,pieces.length===3,assist!=='bomb'&&assist!=='single'),usedAid=assist,visited=0,aidNote='';
 const manualDelete=deleteChoices.length===1;
 if(assist==='bomb'||assist==='single'){
  visited=solveAssisted(board,pieces,assist,mode,Infinity,progress,boards.add).visited;
 }else{
  visited=solveOrdinary(board,pieces,mode,Infinity,progress,boards.add).visited;
  usedAid='none';
  const deleteFirst=!boards.found;
  if(pieces.length===3&&(deleteFirst||!boards.hasClearing||assist==='delete')){
   const deleteBoards=preferredBoards(deleteFirst?'delete-stuck':mode,true);
   visited+=collectDeleteBoards(board,pieces,deleteChoices,deleteBoards);
   if(deleteBoards.found||assist==='delete'||!boards.found){
    usedAid='delete';
    boards=deleteBoards;
    aidNote=deleteFirst?'Không thể đặt đủ ba khối. ':'';
   }
  }
 }
 if(!boards.found)return {found:false,complete:false,exact:true,states:visited,
  suggest_assists:['bomb','single'].filter(aid=>aid!==assist),
  message:manualDelete?`Không có phương án hợp lệ khi xóa khối ${deleteChoices[0]+1}. Hãy chọn khối khác hoặc dùng Tự chọn.`:
   usedAid==='delete'?'Không tìm được cách xóa một khối và đặt đủ hai khối còn lại theo điều kiện của lượt này.':
   'Không tìm được cách đặt hết các khối với lựa chọn này.'};
 const [best,...alternatives]=boards.ranked(usedAid==='none'?1:ALTERNATIVE_LIMIT);
 // The experimental edge mode does not rank by risk, but shows it so the two styles can be compared in real games.
 if(mode==='edge')boardRisk(best);
 const describe=(state,countTrap=true)=>describeSolution(state,board,pieces,{mode,assist,usedAid,aidSkipped:false,ctx,visited,exact:true,countTrap,
  aidNote:usedAid!=='delete'?'':state.deleteInfo.last?'Đặt hai khối rồi xóa khối cuối khi nó vẫn còn chỗ đặt để giữ bàn thoáng cho lượt sau.':
   aidNote+`Xóa khối ${state.deleteInfo.deleted+1} trước rồi đặt hai khối còn lại ${state.linePts?'để ăn đường':'để tránh kẹt trước bước xóa'}.`});
 const result=describe(best);
 if(mode==='win'&&WIN_CTX){const ctx0=WIN_CTX;result.win_target=ctx0.target;result.win_chance=best.linePts>0||(best.deleteInfo&&best.deleteInfo.last)?winChance(ctx0.score+best.score,ctx0.target,winState(best.lo,best.hi),ctx0.aids):0;}
 // V12.40: alternatives show only the risk already computed; counting kẹt trays for all 12 took most of the advisor time.
 if(alternatives.length)result.alternatives=alternatives.map(state=>{const d=describe(state,false);return d;});
 return result;
}
function solve(boardGrid,rawPieces,mode='default',assist='none',search='accurate',progress,deleteChoice='auto',options={}){
 if(mode==='pattern'){const r=classic106.solve(boardGrid,rawPieces,'score',assist,search,progress,deleteChoice,options);return {...r,mode,classicVersion:classic106.version};}
 if(mode==='open-3'||mode==='open-6')mode='open-space';
 if(mode==='tdung')mode='safe'; // V12.47: the old "Giống tool khác" mode was replaced
 if(mode==='open3')mode='win'; // V12.50.10: "Thoáng 3×3" was replaced by "Về 30k"
 if(!['points','win','balance','default','safe','max-score','open-space','edge','balanced','score','space','streak'].includes(mode))throw Error('Chế độ ưu tiên không hợp lệ.');
 if(!['none','bomb','single','delete'].includes(assist))throw Error('Chế độ trợ không hợp lệ.');
 if(!['fast','accurate','deep'].includes(search))throw Error('Mức tìm kiếm không hợp lệ.');
 if(!Array.isArray(rawPieces)||rawPieces.length<1||rawPieces.length>3)throw Error('Cần nhập 1–3 khối.');
 const deleteChoices=assist==='delete'&&deleteChoice!=='auto'?[Number(deleteChoice)]:[0,1,2];
 if(deleteChoices.some(i=>!Number.isInteger(i)||i<0||i>=3))throw Error('Chọn khối để xóa không hợp lệ.');
 if(assist==='delete'&&rawPieces.length!==3)throw Error('Trợ Xóa yêu cầu đúng 3 khối được cho.');
 const ctx={hasCombo:!!(options&&options.hasCombo),forceAid:!!(options&&options.forceAid),mc:MC_LEVELS[search]};
 const board=maskFromGrid(boardGrid);
 for(let r=0;r<8;r++){const byte=r<4?(board.lo>>>(8*r))&255:(board.hi>>>(8*(r-4)))&255;if(byte===255)throw Error('Có hàng hoặc cột đã đầy sẵn. Chụp sau khi game xóa đường hoặc sửa bàn cờ.');}
 for(let c=0;c<8;c++){const m=COL_HALF[c];if(((board.lo&m)>>>0)===m&&((board.hi&m)>>>0)===m)throw Error('Có hàng hoặc cột đã đầy sẵn. Chụp sau khi game xóa đường hoặc sửa bàn cờ.');}
 const pieces=rawPieces.map(canonicalPiece);
 WIN_CTX=winContext(options&&options.win,assist);
 if(mode==='points'||mode==='win'||mode==='balance'||mode==='default'||mode==='safe'||mode==='max-score'||mode==='open-space'||mode==='edge')return solvePreferred(board,pieces,mode,assist,progress,ctx,deleteChoices);
 const beam={fast:4500,accurate:32000,deep:110000}[search];
 let best=null,visited=0,exact=true,usedAid=assist,aidSkipped=false;
 const base=solveOrdinary(board,pieces,mode,beam,assist==='none'?progress:null);
 visited+=base.visited;exact=base.exact;
 const baseBest=pickBest(base.finals,mode,ctx);
 if(assist==='none'){best=baseBest;}
 else if(assist==='delete'){
  const d=solveDelete(board,pieces,mode,beam,progress,ctx,deleteChoices);visited+=d.visited;exact=exact&&d.exact;
  best=d.best;
 }else{
  const r=solveAssisted(board,pieces,assist,mode,beam,progress);visited+=r.visited;exact=exact&&r.exact;
  const assistedBest=pickBest(r.finals,mode,ctx);
  if(assistedBest&&(ctx.forceAid||aidWorthIt(assistedBest,baseBest,mode)))best=assistedBest;
  else if(baseBest){best=baseBest;usedAid='none';aidSkipped=true;}
 }
 if(!best){
  const suggestAssists=assist==='none'?['bomb','single']:[];
  if(assist==='none'&&pieces.length===3){
   const rescue=solveDelete(board,pieces,mode,beam,null,ctx,deleteChoices);
   visited+=rescue.visited;exact=exact&&rescue.exact;
   if(rescue.best)suggestAssists.push('delete');
  }
  return {found:false,complete:false,exact,states:visited,suggest_assists:suggestAssists,
  message:assist==='none'?'Không thể đặt đủ 3 khối khi không dùng trợ. Không vẽ nước đi dở dang vì có thể thua ngay.':assist==='delete'?'Không tìm được cách xóa một khối, đặt đủ hai khối còn lại và ăn ít nhất một đường.':'Không tìm được chuỗi đặt đủ các khối với trợ đã chọn.'};
 }
 return describeSolution(best,board,pieces,{mode,assist,usedAid,aidSkipped,ctx,visited,exact});
}
function describeSolution(best,board,pieces,{mode,assist,usedAid,aidSkipped,ctx,visited,exact,aidNote,countTrap=true}){
 const {deleted:deletedPiece=null,indices:pieceIndex=null,last:deleteLast=false}=best.deleteInfo??{};
 const actions=pathOf(best);
 if(deletedPiece!==null){
  actions.splice(deleteLast?actions.length:0,0,{type:'delete',deletedPiece});
 }
 const steps=[];let cur=board;
 const remaining=new Set(pieces.map((_,i)=>i));
 for(const action of actions){
  const {type,r,c}=action,before=cur,piece=pieceIndex?pieceIndex[action.i]:action.i;
  let intermediate=before,affected=[],rows=[],cols=[],linePoints=0,cellPoints=0,after=before;
  if(type==='piece'){
   affected=pieces[piece].map(([dr,dc])=>[r+dr+1,c+dc+1]);
   const mask=maskOf(affected.map(([rr,cc])=>[rr-1,cc-1]));
   const placed=place(before,mask);intermediate={lo:(before.lo|mask.lo)>>>0,hi:(before.hi|mask.hi)>>>0};
   rows=placed.rows;cols=placed.cols;after=placed.board;cellPoints=pieces[piece].length;
  }else if(type==='bomb'){
   const m=HELP_MASKS[r*8+c];affected=[[r,c],[r-1,c],[r+1,c],[r,c-1],[r,c+1]].filter(([rr,cc])=>rr>=0&&rr<8&&cc>=0&&cc<8).map(([rr,cc])=>[rr+1,cc+1]);
   after={lo:(before.lo&~m.lo)>>>0,hi:(before.hi&~m.hi)>>>0};
  }else if(type==='single'){
   const m=CELL_MASKS[r*8+c],placed=place(before,m);affected=[[r+1,c+1]];
   intermediate={lo:(before.lo|m.lo)>>>0,hi:(before.hi|m.hi)>>>0};rows=placed.rows;cols=placed.cols;after=placed.board;cellPoints=1;
  }
  if(type!=='delete'&&(after.lo!==action.lo||after.hi!==action.hi))throw Error('Lời giải và bàn minh họa không khớp.');
  linePoints=pointsForLines(rows.length+cols.length);
  const common={type,row:type==='delete'?null:r+1,col:type==='delete'?null:c+1,cleared_rows:rows.map(x=>x+1),cleared_cols:cols.map(x=>x+1),
   points:linePoints+cellPoints,line_points:linePoints,cell_points:cellPoints,
   before_board:gridFromMask(before),placed_board:gridFromMask(intermediate),board:gridFromMask(after),effect_cells:affected};
  if(type==='piece')common.piece=piece+1,common.cells=affected;
  if(type==='delete'){common.deleted_piece=action.deletedPiece+1;common.deleted_shape=pieces[action.deletedPiece].map(pt=>pt.slice());}
  steps.push(common);cur=after;
  // Instant-death rule: after every move, while pieces remain, at least one of them must still fit.
  if(type==='piece')remaining.delete(piece);
  if(type==='delete')remaining.delete(action.deletedPiece);
  if(type!=='delete'&&remaining.size&&![...remaining].some(i=>placements(pieces[i]).some(pl=>free(cur.lo,cur.hi,pl))))
   throw Error('Lời giải vi phạm luật: sau bước '+steps.length+' không còn khối nào đặt vừa.');
 }
 if(cur.lo!==best.lo||cur.hi!==best.hi)throw Error('Trạng thái kết thúc không khớp.');
 const a=assess(cur.lo,cur.hi),fit=futureFit(a);
 const empty3=Z3.filter(x=>free(cur.lo,cur.hi,x)).map(x=>[x.r,x.c]),
   horizontal5=H5.filter(x=>free(cur.lo,cur.hi,x)).map(x=>[x.r,x.c]),
   vertical5=V5.filter(x=>free(cur.lo,cur.hi,x)).map(x=>[x.r,x.c]);
 const unmet=[...(!a.count3?['3×3']:[]),...(!a.countH?['ngang 5 ô']:[]),...(!a.countV?['dọc 5 ô']:[])];
 const wideLocations=WIDE_ZONES.filter(m=>free(cur.lo,cur.hi,m)).map(({r,c,h,w})=>({r:r+1,c:c+1,h,w}));
 const wideCount=wideLocations.length;
 const countByLines=new Map();for(const step of steps){const lines=step.cleared_rows.length+step.cleared_cols.length;if(lines)countByLines.set(lines,(countByLines.get(lines)||0)+1);}
 const groups=Array.from(countByLines,([lines,count])=>({lines,count,points:pointsForLines(lines)})).sort((x,y)=>x.lines-y.lines);
 const noLines=best.linePts===0,fallbackNoPoints=usedAid==='none'&&noLines,fallbackNoOpenSpace=usedAid==='none'&&unmet.length>0;
 const aidNames={bomb:'Bom',single:'Nhét',delete:'Xóa'};
 return {found:true,complete:true,mode,assist_used:usedAid,assist_requested:assist,assist_skipped:aidSkipped,
  total_points:best.score,line_points:best.linePts,cell_points:best.score-best.linePts,total_lines:best.lines,clearing_moves:best.streak,clearing_groups:groups,
  had_combo:ctx.hasCombo,combo_kept:!noLines,
  deleted_piece:usedAid==='delete'?deletedPiece+1:null,delete_last:usedAid==='delete'&&!!deleteLast,offered_shapes:usedAid==='delete'?pieces.map(shape=>shape.map(pt=>pt.slice())):null,
  requirements_met:unmet.length===0,unmet_requirements:unmet,has_3x3:a.count3>0,has_horizontal_5:a.countH>0,has_vertical_5:a.countV>0,
  has_wide_zone:wideCount>0,wide_zone_count:wideCount,wide_zone_locations:wideLocations,mode_unmet_requirements:mode==='max-score'?[]:unmet,
  ...(best.stress?{stress_test:best.stress,openness_score:availableSpaceScore(a)}:{}),
  ...(best.risk?{tray_risk:countTrap?zoneTrapRisk(best):best.risk}:{}),edge_distance:edgeDistance(cur.lo,cur.hi),center_3x3_free:centerFree(cur.lo,cur.hi),
  occupied_groups:a.occupiedGroups??occupiedGroups(cur.lo,cur.hi),pocket_cells:pocketCells(cur.lo,cur.hi),compactness:compactness(cur),
  empty3_count:a.count3,empty3_locations:empty3,horizontal5_count:a.countH,horizontal5_locations:horizontal5,
  vertical5_count:a.countV,vertical5_locations:vertical5,longest_horizontal:a.longestH,longest_vertical:a.longestV,
  longest_empty_line:Math.max(a.longestH,a.longestV),empty_cells:a.empty,isolated_empty:-a.minusIsolated,transitions:a.transitions,near_lines:a.nearLines,
  next_fit_count:futureFitCount(a),next_fit_total:CATALOG.length,
  ...nextTurnFields(best.next||nextTurnStats(best.lo,best.hi,ctx.mc)),mc_samples:ctx.mc.samples,
  states:visited,exact,steps,final_board:gridFromMask(cur),
  suggest_assists:best.stress?[]:usedAid==='none'&&!aidSkipped&&(fallbackNoOpenSpace||fallbackNoPoints)?['bomb','single']:[],
  fallback_no_open_space:fallbackNoOpenSpace,fallback_no_points:fallbackNoPoints,
  priority_tier:usedAid!=='none'?'assisted':fallbackNoPoints?'last_resort_zero':fallbackNoOpenSpace?'scoring_without_full_space':'scoring_with_full_space',
  survival_verified:true,
  aid_note:aidNote??(aidSkipped?`Không cần dùng trợ ${aidNames[assist]}: phương án không trợ đã tốt bằng (không thêm điểm ăn đường, vùng thoáng hay chỗ cho lượt sau). Giữ trợ cho lượt khác.`
   :usedAid==='none'?'':usedAid==='delete'?'Đã thử xóa một khối được cho và đặt đủ hai khối còn lại; không xóa gạch trên bàn.':'Đã xét trợ trước hoặc giữa các khối và mọi tâm hợp lệ; khi tìm kiếm cắt nhánh kết quả chưa chắc tối ưu.'),
  warning:(fallbackNoPoints?(ctx.hasCombo?'Không ăn được đường: sẽ MẤT combo. ':'Phương án không ăn đường chỉ là lựa chọn cuối cùng. '):'')+(unmet.length?'Chưa giữ được: '+unmet.join(', ')+'.':'')};
}
// V12.30 aid advisor. Solves the current board once per option (no aid, Nhét, Bom, Xóa) and recommends one.
// Expected aid-free turns after an aid by the board it leaves (206 logged turns): "easy" (2+ non-overlapping empty 3×3
// squares and at most 1 line missing 1–2 cells) 1.67, other boards with the 3 zones 1.23, missing a zone ~0.3 (such
// boards were dealt a stuck tray 94% of the time). An aid-free turn was worth 408 points on average.
const ADVICE_FREE_TURNS={easy:1.67,normal:1.23,missing:0.3},ADVICE_TURN_POINTS=408;
// V12.40: the aids the advisor tries; the page solves each one in its own worker, in parallel.
function adviseAidList(rawPieces,available={single:1,bomb:1,delete:1}){
 return ['none','single','bomb','delete'].filter(aid=>(aid==='none'||available[aid]>0)&&(aid!=='delete'||rawPieces.length===3));
}
function adviseOption(boardGrid,rawPieces,mode,aid,search='accurate',win=null){
  let r;
  try{r=solve(boardGrid,rawPieces,mode,aid,search,null,'auto',{forceAid:mode!=='pattern'&&aid!=='none',win});}
  catch(e){r={found:false,message:e.message};}
  const used=r.found?r.assist_used:null;
  // "Không trợ" that falls back to an automatic Xóa is not a no-aid option.
  const o={aid,found:!!r.found&&used===aid,result:r};
  // V12.55 (repo aid rules): can all 3 pieces go down with no aid at all? ("Không trợ" without a line falls back to Xóa.)
  if(aid==='none'){try{const m=maskFromGrid(boardGrid);o.placeable=trayOutcomeFast(m.lo,m.hi,rawPieces.map(catalogId))>0;}catch(e){}}
  if(o.found){
   const m=maskFromGrid(r.final_board),a=assess(m.lo,m.hi),d=disjointSquares(m.lo,m.hi);
   o.points=r.total_points;o.lines=r.total_lines;o.keepsChain=r.line_points>0||!!r.delete_last;o.deleteLast=!!r.delete_last;o.zones=a.met;o.empty3=a.count3;
   o.disjoint3=d;o.nearLines=a.nearLines;o.empty=a.empty;
   o.boardClass=a.met<3?'missing':(d>=2&&a.nearLines<=1)?'easy':'normal';
   o.freeTurns=ADVICE_FREE_TURNS[o.boardClass];
   o.value=o.points+Math.round(ADVICE_TURN_POINTS*o.freeTurns);
  }
  return o;
}
function adviseAids(boardGrid,rawPieces,mode='default',available={single:1,bomb:1,delete:1},search='accurate',win=null){
 const options=adviseAidList(rawPieces,available).map(aid=>adviseOption(boardGrid,rawPieces,mode,aid,search,win));
 return adviseCombine(boardGrid,options,mode,available,win);
}
function adviseCombine(boardGrid,options,mode='default',available={single:1,bomb:1,delete:1},win=null){
 if(mode==='pattern')return {mode,options:options.filter(o=>o.aid==='none'||available[o.aid]>0),recommended:null,reasons:['V10.6.0 · Tự chọn phương án đặt gạch bên dưới.']};
 const start=maskFromGrid(boardGrid),startNear=assess(start.lo,start.hi).nearLines;
 // V12.50.10 "Về 30k": the aid with the best chance to reach the target (a lost chain counts as 0), then the cheaper aid.
 if(mode==='win'&&winContext(win,'none')){
  const found=options.filter(o=>o.found);
  if(!found.length)return {startNearLines:startNear,mode,options,recommended:null,reasons:['Không có lựa chọn nào đặt được với các trợ đang còn.']};
  for(const o of found)o.win=optionWinChance(o,win);
  // An aid is spent only for at least 1 point of % more than a cheaper choice (board 26046: Nhét 99.6% vs no aid 99.4%).
  const top=Math.max(...found.map(o=>o.win)),pc=x=>Math.round(x*100)+'%';
  const t=found.filter(o=>o.win>=top-0.01).sort((x,y)=>AID_COST[x.aid]-AID_COST[y.aid]||y.win-x.win||y.points-x.points)[0];
  const others=found.filter(o=>o!==t).sort((x,y)=>y.win-x.win).map(o=>AID_NAME[o.aid]+' '+pc(o.win)).join(', ');
  return {startNearLines:startNear,mode,options,recommended:t.aid,reasons:[`${AID_NAME[t.aid]} cho tỉ lệ về ${Number(win.target||30000).toLocaleString('vi-VN')} cao nhất: ${pc(t.win)} (${t.points} điểm, ${t.zones}/3 vùng)${others?'; '+others:''}.`]};
 }
 const pick=aid=>options.find(o=>o.aid===aid&&o.found);
 const none=pick('none'),del=pick('delete');
 // V12.37: Xóa-first rules, checked before the mode rules ("Ưu tiên điểm" keeps its own points-first rule).
 // V12.50.2 (user): the three modes use the aid rules of the repo version (V12.55), which have their own Xóa rule.
 const delFirst=mode==='max-score'||REPO_AID_MODES.has(mode)?null:deleteFirst(options,none,del);
 if(delFirst)return {startNearLines:startNear,mode,options,recommended:'delete',reasons:delFirst};
 // V12.36: the recommendation follows the selected priority mode (the boards themselves were already solved in it).
 if(mode!=='default'){
  const advice=adviseByMode(options,mode,none,del);
  return {startNearLines:startNear,mode,options,...advice};
 }
 // V12.42: Nhét/Bom within RISK_TOLERANCE points of the best are ranked by next-board risk (break + 4 × kẹt), like the solver.
 // Board 25935: Nhét 911 left 26% good trays and 33% unplaceable, Bom 910 left 61% / 14%, yet the old value sort took Nhét.
 const strong=rankByRisk(['single','bomb'].map(pick).filter(Boolean).filter(o=>o.keepsChain),RISK_TOLERANCE);
 const strongLeft=(available.single||0)+(available.bomb||0);
 const name={none:'Không trợ',single:'Nhét',bomb:'Bom',delete:'Xóa'};
 let recommended=null;const reasons=[];
 if(none&&none.keepsChain){
  recommended='none';
  reasons.push(none.zones===3?'Không cần trợ: vẫn ăn được đường và giữ đủ 3 vùng.':
   'Không trợ vẫn ăn được đường nên giữ được chuỗi. Bàn sẽ thiếu vùng và lượt sau dễ không đặt nổi; để dành trợ cho lượt đó, khi trợ ăn được nhiều đường hơn.');
 }else if(startNear>=5&&strong.length){
  recommended=strong[0].aid;
  reasons.push(`Bàn có ${startNear} hàng/cột chỉ thiếu 1–2 ô: đây là lúc Nhét/Bom ăn được nhiều đường nhất (log: trung bình 877 điểm so với 715 khi bàn thưa).`);
  reasons.push(...strongCompare(strong));
 }else if(del&&del.keepsChain&&del.zones===3){
  recommended='delete';
  reasons.push('Xóa vẫn ăn được đường và giữ đủ 3 vùng: dùng trợ rẻ, để dành Nhét/Bom cho bàn đầy hơn.');
 }else if(del&&del.keepsChain&&strongLeft<=1&&startNear<5){
  recommended='delete';
  reasons.push('Còn ít Nhét/Bom và bàn chưa đầy: Xóa vẫn giữ được chuỗi, nên để dành trợ mạnh.');
 }else if(strong.length){
  recommended=strong[0].aid;
  reasons.push(`${name[strong[0].aid]} ăn được đường, ${strong[0].points} điểm, bàn sau ${strong[0].zones}/3 vùng.`);
  reasons.push(...strongCompare(strong));
  if(del&&del.keepsChain)reasons.push(`Xóa cũng giữ được chuỗi nhưng bàn sau chỉ ${del.zones}/3 vùng, lượt sau dễ không đặt nổi.`);
 }else if(del&&del.keepsChain){
  recommended='delete';
  reasons.push('Chỉ có Xóa giữ được chuỗi.');
 }else{
  const cands=options.filter(o=>o.found);
  if(cands.length){
   // Chain is lost whatever we do: keep the board open as cheaply as possible (Xóa first, the 2-pieces-then-Xóa trick).
   const best=del||cands.sort((x,y)=>y.value-x.value)[0];
   recommended=best.aid;
   reasons.push('Không có cách nào giữ chuỗi. '+(best.aid==='delete'?'Dùng Xóa để bàn thoáng cho lượt sau và để dành Nhét/Bom.':`${name[best.aid]} để lại bàn thoáng nhất cho lượt sau.`));
  }else reasons.push('Không có lựa chọn nào đặt được với các trợ đang còn.');
 }
 return {startNearLines:startNear,mode,options,recommended,reasons};
}
// V12.37 Xóa-first rules (user, 2026-12-06). Without an aid the chain is lost, and:
// 1. Xóa keeps the chain and all 3 zones → Xóa, keep Nhét/Bom for later;
// 2. Nhét/Bom only get few points (under 3 lines) or leave the board short of zones, while the Xóa board keeps as many zones
//    and has more nearly full rows/columns, so the next turn is easier to Nhét/Bom → Xóa.
// When nothing keeps the chain, Xóa that leaves all 3 zones is preferred too. A delete-last plan (two pieces, then Xóa)
// keeps the chain even without a line (game rule), so rule 1 also beats a Nhét/Bom that scores more.
const AID_LOW_POINTS=600;
function deleteFirst(options,none,del){
 if(!del||(none&&none.keepsChain))return null;
 const strong=options.filter(o=>o.found&&(o.aid==='single'||o.aid==='bomb'));
 const strongChain=strong.filter(o=>o.keepsChain);
 if(!del.keepsChain){
  if(strongChain.length||del.zones<3)return null;
  return ['Không có cách nào giữ chuỗi. Xóa vẫn giữ đủ 3 vùng nên bàn sau thoáng; để dành Nhét/Bom.'];
 }
 const how=del.deleteLast&&!del.lines?'Đặt 2 khối rồi xóa khối cuối (không tính mất chuỗi)':'Xóa giữ được chuỗi';
 if(del.zones===3){
  const strongBest=strongChain.reduce((x,y)=>!x||y.points>x.points?y:x,null);
  return [`Không trợ sẽ mất chuỗi. ${how} và giữ đủ 3 vùng trống: dùng Xóa, để dành Nhét/Bom cho bàn sau.`+
   (strongBest?` ${AID_NAME[strongBest.aid]} được ${strongBest.points} điểm nhưng tốn trợ mạnh.`:'')];
 }
 if(!strongChain.length)return null; // only Xóa keeps the chain: the normal rules already pick it
 const weak=strongChain.every(o=>o.points<AID_LOW_POINTS||o.zones<3);
 const maxZones=Math.max(...strongChain.map(o=>o.zones)),maxNear=Math.max(...strongChain.map(o=>o.nearLines));
 if(weak&&del.zones>=maxZones&&del.nearLines>maxNear&&del.nearLines>=2){
  const best=strongChain.reduce((x,y)=>y.points>x.points?y:x);
  return [`${AID_NAME[best.aid]} chỉ được ${best.points} điểm, bàn sau ${best.zones}/3 vùng. ${how}, ${del.zones}/3 vùng và để lại ${del.nearLines} hàng/cột gần đầy (Nhét/Bom: ${maxNear}): lượt sau Nhét/Bom ăn được nhiều đường hơn.`];
 }
 return null;
}
function trayShares(o){const k=o.result&&o.result.tray_risk;if(!k||k.trap_pct==null)return '';
 // V12.44: shown as số khay / tổng khay (each tray counted once), like the page.
 const f=n=>(Math.round(n*1000/k.total)/10).toString().replace('.',',')+'%';
 return `tốt ${f(k.total-k.break_count-k.trap_count)}, kẹt ${f(k.trap_count)}, không đặt nổi ${f(k.stuck_count)}`;}
function strongCompare(strong){
 const [a,b]=strong;if(!a||!b||!trayShares(a)||!trayShares(b))return [];
 if(b.points>a.points)return [`${AID_NAME[a.aid]} được chọn vì khay lượt sau an toàn hơn (${trayShares(a)}); ${AID_NAME[b.aid]} hơn ${b.points-a.points} điểm nhưng khay lượt sau: ${trayShares(b)}.`];
 return [`Khay lượt sau: ${AID_NAME[a.aid]} ${trayShares(a)}; ${AID_NAME[b.aid]} ${trayShares(b)}.`];
}
function adviceRisk(o){const k=o.result&&o.result.tray_risk;if(!k)return null;
 return k.combined!=null?k.combined:k.trap_pct!=null?combinedRisk(k):k.value;}
function rankByRisk(list,tolerance=RISK_TOLERANCE){
 if(!list.length)return list;
 const top=Math.max(...list.map(o=>o.points));
 const near=list.filter(o=>o.points>=top-tolerance),far=list.filter(o=>o.points<top-tolerance);
 const risk=o=>{const r=adviceRisk(o);return r==null?Infinity:r;};
 near.sort((x,y)=>risk(x)-risk(y)||y.points-x.points||AID_COST[x.aid]-AID_COST[y.aid]);
 far.sort((x,y)=>y.value-x.value);
 return near.concat(far);
}
// Cheaper aids first when two options are equally good: no aid, then Xóa (weakest), then Bom, then Nhét.
const AID_COST={none:0,delete:1,bomb:2,single:3},AID_NAME={none:'Không trợ',single:'Nhét',bomb:'Bom',delete:'Xóa'};
// V12.50.2 (user): aid choice follows the repo version's rules (V12.55) in "Ưu tiên điểm", "Cân bằng" and "An toàn nhất".
// Each option's board is still solved in the selected mode; only the choice between the options follows these rules:
// 1) no aid keeps the chain → Không trợ. 2) no aid places all 3 but loses the chain, and Xóa keeps it → Xóa (Nhét/Bom
// saved). 3) otherwise Nhét, Bom and Xóa are compared alike: keeps the chain → 3 zones → points → cheaper aid.
const REPO_AID_MODES=new Set(['safe','points','win','balance']);
function repoAidAdvice(options,found,none,del,label){
 if(none&&none.keepsChain)return {recommended:'none',reasons:[`Không cần trợ: vẫn ăn được đường và giữ chuỗi (${none.points} điểm, ${none.zones}/3 vùng).`]};
 const placeable=options.some(o=>o.aid==='none'&&o.placeable);
 if(placeable&&del&&del.keepsChain)return {recommended:'delete',reasons:[`Không trợ thì mất chuỗi; Xóa cứu được chuỗi${del.deleteLast?' (đặt 2 khối, xóa khối cuối)':''}: ${del.points} điểm, ${del.zones}/3 vùng. Nhét/Bom được để dành.`]};
 const t=[...found].sort((x,y)=>Number(y.keepsChain)-Number(x.keepsChain)||Number(y.zones===3)-Number(x.zones===3)||y.points-x.points||AID_COST[x.aid]-AID_COST[y.aid])[0];
 const why=placeable?'Không trợ thì mất chuỗi và Xóa không cứu được':'Không trợ thì không đặt đủ 3 khối, nên xét Nhét, Bom, Xóa ngang nhau';
 const shares=trayShares(t);
 return {recommended:t.aid,reasons:[`${why}: ${AID_NAME[t.aid]} ${t.keepsChain?'giữ chuỗi':'(mất chuỗi)'}, ${t.zones}/3 vùng, ${t.points} điểm${shares?', khay lượt sau '+shares:''}. Bàn của mỗi trợ được xếp theo chế độ ${label}.`]};
}
function adviseByMode(options,mode,none,del){
 const found=options.filter(o=>o.found);
 if(!found.length)return {recommended:null,reasons:['Không có lựa chọn nào đặt được với các trợ đang còn.']};
 if(REPO_AID_MODES.has(mode))return repoAidAdvice(options,found,none,del,{safe:'An toàn nhất',points:'Ưu tiên điểm',win:'Về 30k',balance:'Cân bằng'}[mode]);
 for(const o of found){const m=maskFromGrid(o.result.final_board),a=assess(m.lo,m.hi);
  o.edgeDistance=edgeDistance(m.lo,m.hi);
  const k=o.result.tray_risk;
  o.modeKey=mode==='max-score'?[o.points]:
   mode==='safe'?[a.met,k&&k.trap_count!=null?-badTrays(k):-Infinity,o.points]:
   mode==='points'?[a.met,0,k&&k.trap_count!=null?-badTrays(k):-Infinity,o.points]:
   mode==='balance'?[a.met,k&&k.trap_count!=null?balanceValue(o.points,badTrays(k)):-Infinity,o.points]:
   mode==='open-space'?[a.met,o.disjoint3,-a.nearLines,Math.min(a.count3,6),Math.min(a.countH+a.countV,20),o.points]:
   [a.met,o.points-EDGE_POINT_PRICE*o.edgeDistance,Number(centerFree(m.lo,m.hi)),o.points];}
 // "Ưu tiên điểm": options more than RISK_TOLERANCE points below the best (same zones) rank after the near ones.
 const near=list=>{if(mode!=='points')return;const met=Math.max(...list.map(o=>o.modeKey[0]));const top=Math.max(...list.filter(o=>o.modeKey[0]===met).map(o=>o.points));
  for(const o of list)o.modeKey[1]=o.modeKey[0]===met&&o.points>=top-RISK_TOLERANCE?1:0;};
 const best=list=>{near(list);return [...list].sort((x,y)=>lexCompare(x.modeKey,y.modeKey)||AID_COST[x.aid]-AID_COST[y.aid])[0];};
 const chain=found.filter(o=>o.keepsChain);
 const label={'max-score':'Ưu tiên điểm','open-space':'Ưu tiên thoáng','edge':'Gọn ra rìa','safe':'An toàn nhất','points':'Ưu tiên điểm','balance':'Cân bằng'}[mode];
 if(chain.length){
  // "Ưu tiên điểm" takes the most points. The other modes keep aids when no aid already keeps the chain and the 3 zones.
  if(mode!=='max-score'&&none&&none.keepsChain&&none.zones===3)
   return {recommended:'none',reasons:[`Không cần trợ: vẫn ăn được đường và giữ đủ 3 vùng (chế độ ${label}).`]};
  const top=best(chain),reasons=[];
  if(mode==='max-score'){
   reasons.push(`${AID_NAME[top.aid]} được nhiều điểm nhất: ${top.points} điểm (chế độ Ưu tiên điểm).`);
   if(top.aid!=='none'&&none&&none.keepsChain)reasons.push(`Không trợ vẫn giữ được chuỗi (${none.points} điểm); dùng trợ là để lấy thêm ${top.points-none.points} điểm.`);
  }else if(mode==='points'){
   reasons.push(`${AID_NAME[top.aid]} giữ chuỗi, ${top.zones}/3 vùng, ${top.points} điểm; trong các lựa chọn kém không quá ${RISK_TOLERANCE} điểm, đây là lựa chọn ít khay xấu nhất (${trayShares(top)}) (chế độ Ưu tiên điểm).`);
  }else if(mode==='balance'){
   reasons.push(`${AID_NAME[top.aid]} giữ chuỗi, ${top.zones}/3 vùng, ${top.points} điểm và khay lượt sau ${trayShares(top)}: cân giữa điểm và khả năng lượt sau gặp khay xấu tốt nhất (chế độ Cân bằng).`);
  }else if(mode==='safe'){
   reasons.push(`${AID_NAME[top.aid]} giữ chuỗi, ${top.zones}/3 vùng và để lại ít khay xấu nhất (${trayShares(top)}), ${top.points} điểm (chế độ An toàn nhất).`);
  }else if(mode==='open-space'){
   reasons.push(`${AID_NAME[top.aid]} giữ chuỗi và để lại bàn thoáng nhất: ${top.zones}/3 vùng, ${top.disjoint3} ô 3×3 trống không chồng nhau, ${top.nearLines} hàng/cột sót (chế độ Ưu tiên thoáng).`);
  }else{
   reasons.push(`${AID_NAME[top.aid]} giữ chuỗi và dồn khối sát rìa nhất: tổng khoảng cách tới rìa ${top.edgeDistance}, ${top.points} điểm (chế độ Gọn ra rìa).`);
  }
  return {recommended:top.aid,reasons};
 }
 // The chain is lost whatever we do.
 if(mode==='max-score'){const top=best(found);return {recommended:top.aid,reasons:[`Không có cách nào giữ chuỗi. ${AID_NAME[top.aid]} được nhiều điểm nhất (${top.points}).`]};}
 const top=del||best(found);
 return {recommended:top.aid,reasons:['Không có cách nào giữ chuỗi. '+(top.aid==='delete'?'Dùng Xóa để để dành Nhét/Bom; bàn sau được xếp theo chế độ đang chọn.':`${AID_NAME[top.aid]} để lại bàn tốt nhất theo chế độ ${label}.`)]};
}
// V12.51: chance to reach the target score (default 30,000) with the aids left. A small model of the game, measured on
// 150 recorded turns with scores and 229 logged turns (2026-12-16). Board states: Z0/Z1/Z2 = all 3 zones with 1-2 / 3-5 / 6+
// places for a 3x3 block, M = a zone is missing. Tray kinds: thưởng (clear and keep 3 zones), bẫy (any clear loses a zone),
// cắt (no clear: only "place 2, delete the last" keeps the chain) and chặn (cannot place all 3). Losing the chain counts as a loss.
// cắt uses the scored games (7 in 108 turns on 3-zone boards); the older logs had more but came from earlier play.
const WIN_DEAL={Z0:{t:.36,b:.56,c:.08},Z1:{t:.49,b:.42,c:.09},Z2:{t:.85,b:.08,c:.07}};
const WIN_STUCK=.968,WIN_FREE_PTS=613;               // M: 122/126 deals blocked; the rest clear and stay M
const WIN_THUONG={Z0:{p:620,n:{Z0:.42,Z1:.40,Z2:.08,M:.10}},Z1:{p:500,n:{Z0:.44,Z1:.30,Z2:.20,M:.06}},Z2:{p:380,n:{Z0:.48,Z1:.26,Z2:.20,M:.06}}};
const WIN_TRAP_PTS=454;                              // bẫy, no aid: clears, lands on M
const WIN_AID_NEXT={single:{Z0:.25,Z1:.60,Z2:.15},bomb:{Z0:.20,Z1:.40,Z2:.40}};
// chặn: rescue rate, rate that also restores the 3 zones, points.  bẫy: rate that keeps the 3 zones while clearing, points.
const WIN_STUCK_AID={single:{r:40/42,k:36/42,p:900},bomb:{r:1,k:1,p:770},delete:{r:37/42,k:0,p:407}};
const WIN_TRAP_AID={single:{k:31/38,p:800},bomb:{k:1,p:715}};
const WIN_UNIT=10,WIN_STATES=['Z0','Z1','Z2','M'];let winTable=null,winRows=0;
function winIndex(need,s,n,b,d){return ((need*4+s)*4+n)*16+b*4+d;}
function winFill(rows){
 if(winTable&&winRows>=rows)return;
 const t=new Float64Array(rows*4*64);if(winTable)t.set(winTable);const start=winTable?winRows:0;winTable=t;winRows=rows;
 const V=(need,s,n,b,d)=>need<=0?1:t[winIndex(need,s,n,b,d)];
 const after=(need,dist,n,b,d)=>{let v=0;for(const k in dist)v+=dist[k]*V(need,WIN_STATES.indexOf(k),n,b,d);return v;};
 const u=p=>Math.max(1,Math.round(p/WIN_UNIT));
 for(let need=Math.max(1,start);need<rows;need++)for(let n=0;n<4;n++)for(let b=0;b<4;b++)for(let d=0;d<4;d++){
  // M: blocked, try aids in the best order (an aid that cannot rescue is kept).
  const stuck=(n,b,d)=>{let best=0;
   for(const a of ['single','bomb','delete']){const left=a==='single'?n:a==='bomb'?b:d;if(!left)continue;const A=WIN_STUCK_AID[a];
    const n2=n-(a==='single'),b2=b-(a==='bomb'),d2=d-(a==='delete'),nd=need-u(A.p);
    const ok=A.k*after(nd,WIN_AID_NEXT[a]||{Z0:1},n2,b2,d2)+(A.r-A.k)*V(nd,3,n2,b2,d2);
    const fail=(1-A.r)*(a==='single'?stuck(0,b,d):a==='bomb'?stuck(n,0,d):stuck(n,b,0));
    best=Math.max(best,ok+fail);}
   return best;};
  t[winIndex(need,3,n,b,d)]=WIN_STUCK*stuck(n,b,d)+(1-WIN_STUCK)*V(need-u(WIN_FREE_PTS),3,n,b,d);
  for(let s=0;s<3;s++){const key=WIN_STATES[s],D=WIN_DEAL[key],T=WIN_THUONG[key];
   const good=after(need-u(T.p),T.n,n,b,d);
   const plain=V(need-u(WIN_TRAP_PTS),3,n,b,d);let trap=plain;
   if(n){const A=WIN_TRAP_AID.single;trap=Math.max(trap,A.k*after(need-u(A.p),WIN_AID_NEXT.single,n-1,b,d)+(1-A.k)*plain);}
   if(b){const A=WIN_TRAP_AID.bomb;trap=Math.max(trap,A.k*after(need-u(A.p),WIN_AID_NEXT.bomb,n,b-1,d)+(1-A.k)*plain);}
   const cut=d?V(need-1,0,n,b,d-1):0;
   t[winIndex(need,s,n,b,d)]=D.t*good+D.b*trap+D.c*cut;}
 }
}
function winState(lo,hi){const a=assess(lo,hi);return a.met<3?'M':a.count3<=2?'Z0':a.count3<=5?'Z1':'Z2';}
// Chance (0..1) to reach target from score, on a board in state (or a grid), with aid counts {single,bomb,delete} (0..3 each).
let WIN_CTX=null;
// {score,target,aids:{single,bomb,delete}} from the page, plus the aid this solve uses (spent before the next turn).
function winContext(win,aid){
 if(!win||!Number.isFinite(Number(win.score))||win.score===''||win.score===null)return null;
 const aids={...(win.aids||{})};if(aid&&aid!=='none')aids[aid]=Math.max(0,(Number(aids[aid])||0)-1);
 return {score:Number(win.score),target:Number(win.target)||30000,aids};
}
function winKey(s,a){
 const st=a.met<3?'M':a.count3<=2?'Z0':a.count3<=5?'Z1':'Z2';
 return Math.round(1e4*winChance(WIN_CTX.score+s.score,WIN_CTX.target,st,WIN_CTX.aids));
}
function optionWinChance(o,win){
 if(!o.found)return null;if(!o.keepsChain)return 0;const c=winContext(win,o.aid);
 return winChance(c.score+o.points,c.target,o.result.final_board.map(r=>r.map(Number)),c.aids);
}
function winChance(score,target,board,aids={}){
 const need=Math.ceil((target-score)/WIN_UNIT);if(need<=0)return 1;
 const state=typeof board==='string'?board:(()=>{const m=maskFromGrid(board);return winState(m.lo,m.hi);})();
 const c=k=>Math.max(0,Math.min(3,Math.floor(Number(aids[k])||0)));
 winFill(need+1);return winTable[winIndex(need,WIN_STATES.indexOf(state),c('single'),c('bomb'),c('delete'))];
}
root.BlockPuzzleSolver={version:VERSION,
 boardRisk:g=>{const m=maskFromGrid(g);return boardRisk({lo:m.lo,hi:m.hi});},
 zoneTrapRisk:g=>{const m=maskFromGrid(g);return zoneTrapRisk({lo:m.lo,hi:m.hi});},
 trayOutcome:(g,pieces,exhaustive=false)=>{const m=maskFromGrid(g);return (exhaustive?trayOutcome:trayOutcomeFast)(m.lo,m.hi,pieces.map(catalogId));},
 winChance,optionWinChance,winState:g=>{const m=maskFromGrid(g);return winState(m.lo,m.hi);},adviseAids,adviseAidList,adviseOption,adviseCombine,deleteFirst,pocketCells:g=>{const m=maskFromGrid(g);return pocketCells(m.lo,m.hi);},zoneSpareKey:g=>zoneSpareKey(maskFromGrid(g)),solve,samplePracticeTray,maskFromGrid,gridFromMask,canonicalPiece,pointsForLines,assess,futureFit,place,placements,catalog:CATALOG_SRC,mcLevels:MC_LEVELS,mcPolicy:MC_POLICY,survivalCount,nextTurnStats,pieceWeights:CATALOG.map(p=>p.weight)};
// V12.54/12.50.7: the page opened from a file (file://) cannot load solver-worker.js, so it builds a Blob worker from this source.
root.BlockPuzzleSolver.engineSource=()=>'('+blockSolverEngine.toString()+')(self);';
if(typeof module!=='undefined'&&module.exports)module.exports=root.BlockPuzzleSolver;
})(typeof self!=='undefined'?self:globalThis);
