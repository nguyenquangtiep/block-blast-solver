/* Block Puzzle Solver V12.30 — pure JS, no API/server/dependencies.
   Board = two unsigned 32-bit halves: lo = rows 1–4, hi = rows 5–8 (bit = row*8 + col).
   Scoring (Shopee): 1 point per placed cell + line points (1/2/3/4 lines at once: 300/400/600/800).
   Combo carries across turns and is lost only when a whole turn clears no line. */
(function blockSolverEngine(root) {
'use strict';
const VERSION='12.50.72';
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
function bestOutcome(lo,hi,ids,budget,estimate){
 let nodes=0,best=-1;
 function rec(lo,hi,mask,cleared,score){
  if(mask===0){if(estimate)estimate.points=Math.max(estimate.points,score);const o=cleared?(zones3(lo,hi)?2:1):0;if(o>best){
    best=o;
    if(estimate?.capture){estimate.lo=lo;estimate.hi=hi;}
   }return;}
  let tried=-1;
  for(let j=0;j<ids.length;j++){
   if(!(mask&(1<<j))||ids[j]===tried)continue;tried=ids[j];
   const P=CATALOG[ids[j]],L=P.lo,H=P.hi;
   for(let k=0;k<L.length;k++){
    if((lo&L[k])!==0||(hi&H[k])!==0)continue;
    if(++nodes>budget)return;
    const n=applyMask(lo,hi,L[k],H[k],P.rows[k],P.cols[k]);
    rec(PL_LO,PL_HI,mask&~(1<<j),cleared||n>0,estimate?score+pointsForLines(n)+P.size:0);
    if(best===2||nodes>budget)return;
   }
  }
 }
 rec(lo,hi,(1<<ids.length)-1,false,0);return best;
}
// Over the fixed samples: placeable = triples that fit at all (the game only deals those while the 3 zones exist),
// chain = placeable and a line can be cleared, chain2 = chain and the 3 zones survive.
function nextTurnStats(lo,hi,cfg){
 let totalPoints=0,placeable=0,chain=0,chain2=0;
 for(const ids of mcSamples(cfg.samples)){
  const estimate=cfg.count?{points:0}:null;
  const o=bestOutcome(lo,hi,ids,cfg.budget,estimate);
  if(estimate)totalPoints+=estimate.points;
  if(o>=0)placeable++;if(o>=1)chain++;if(o>=2)chain2++;
 }
 return {placeable,chain,chain2,samples:cfg.samples,totalPoints};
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
   // be used — that is how a dealt set that cannot all be placed is rescued. Never after the last piece: the next tray is
   // dealt at once (V12.50.51, user).
   // The search therefore finds the order "aid before the piece that would leave the rest stuck".
   const canFit=tables.some((table,i)=>!(s.used&(1<<i))&&table.some(pl=>(s.lo&pl.lo)===0&&(s.hi&pl.hi)===0));
   if(!(s.used&8)&&(usedPieces===0||canFit)){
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
// Pattern V2. All component scores are normalized to [0,1].
function spaceV2(a){
 const {lo,hi,empty}=a, rows=Array.from({length:8},(_,i)=>((i<4?~lo:~hi)>>>((i%4)*8))&255);
 const pending=rows.slice();
 let largest=0,rectangle=0,edge=0,narrow=0;
 for(let r=0;r<8;r++){
  let common=255;
  for(let end=r;end<8;end++){
   common&=rows[end];
   rectangle=Math.max(rectangle,LONG_ZERO[255^common]*(end-r+1));
  }
  edge+=POP8[(~rows[r])&((r===0||r===7)?255:129)];
  for(let c=0;c<8;c++){
   const bit=1<<c;
   if(rows[r]&bit){
    const degree=POP8[rows[r]&((bit<<1)|(bit>>1))]+Number(!!(rows[r-1]&bit))+Number(!!(rows[r+1]&bit));
    if(degree===1)narrow++;
   }
   if(!(pending[r]&bit))continue;
   const queue=[8*r+c];pending[r]&=~bit;
   for(let j=0;j<queue.length;j++){
    const i=queue[j],x=i%8;
    for(const k of [i-8,i+8,x?i-1:-1,x<7?i+1:-1]){
     if(pending[k>>3]&(1<<(k&7))){pending[k>>3]&=~(1<<(k&7));queue.push(k);}
    }
   }
   largest=Math.max(largest,queue.length);
  }
 }
 const zones=[Z3,H5,V5].map(list=>list.filter(m=>free(lo,hi,m)));
 const independent=(xs,ys)=>xs.some(x=>ys.some(y=>free(x.lo,x.hi,y)));
 const [sq,h,v]=zones;
 const pairs=[independent(sq,sq),independent(sq,h),independent(sq,v),independent(h,v)].filter(Boolean).length;
 let fits=0,slots=0,ready=0;
 const fillable=new Uint8Array(64);
 for(const p of CATALOG){
  let count=0,clear=false;
  for(let i=0;i<p.lo.length;i++){
   const l=p.lo[i],u=p.hi[i];
   if((lo&l)||(hi&u))continue;
   count++;
   if(!clear&&applyMask(lo,hi,l,u,p.rows[i],p.cols[i]))clear=true;
   for(let b=l;b;b&=b-1)fillable[31-Math.clz32(b&-b)]++;
   for(let b=u;b;b&=b-1)fillable[63-Math.clz32(b&-b)]++;
  }
  if(count)fits+=p.weight;
  slots+=p.weight*count/(count+4);
  if(clear)ready+=p.weight;
 }
 const hard=fillable.reduce((n,t)=>n+Number(t>0&&t<=3),0);
 const area=Math.max(1,empty);
 const openness=.20*largest/area+.20*(Math.min(1,sq.length/6)+Math.min(1,rectangle/25)+pairs/4)/3
  +.15*Math.max(0,1-a.transitions/144)+.15*Math.max(0,1-(hard+narrow-3*a.minusIsolated)/area)
  +.10*ready/WEIGHT_TOTAL+.10*Math.min(1,Math.min(h.length,v.length)/6)
  +.05*empty/64+.05*edge/Math.max(1,64-empty);
 return {largest,rectangle,pairs,openness,fit:fits/WEIGHT_TOTAL,slots:slots/WEIGHT_TOTAL};
}
// Mark cells belonging to a straight run of at least three or a solid 2x2.
// Use the same measure for tiles and gaps. The four neighbours exclude diagonals.
function layoutV2(lo,hi){
 const rows=[0,lo&255,(lo>>>8)&255,(lo>>>16)&255,lo>>>24,hi&255,(hi>>>8)&255,(hi>>>16)&255,hi>>>24,0];
 let value=0,loose=0,holes=0;
 for(let side=0;side<2;side++){
  if(side)for(let r=1;r<=8;r++)rows[r]^=255;
  let total=0,blocks=0,straight=0,covered=0,single=0;
  for(let r=1;r<=8;r++){
   const x=rows[r],up=rows[r-1],down=rows[r+1];
   const a=x&up,b=x&down;
   const square=(a&((a<<1)|(a>>>1)))|(b&((b<<1)|(b>>>1)));
   const start=x&(x>>>1)&(x>>>2);
   const horizontal=start|(start<<1)|(start<<2);
   const vertical=x&((up&down)|(up&rows[r-2])|(down&rows[r+2]));
   total+=POP8[x];blocks+=POP8[square];straight+=POP8[horizontal]+POP8[vertical];
   covered+=POP8[square|horizontal|vertical];
   single+=POP8[x&~(up|down|(x<<1)|(x>>>1))];
  }
  if(side)holes=single;else loose=single;
  value+=total?(.50*covered+.30*blocks+.10*straight)/total:1;
 }
 return {loose,holes,shape:Math.max(0,value/2-.055*loose-.075*holes)};
}
const STYLE_WEIGHTS=[[0.59225053, 0.93337063, 1.64196004, 2.18694751, 0.52433162, 0.65008598, 2.97639677, 0.75860204, 0.19932499, 0.0, 0.05749131, 0.22068721, 0.05998281, 0.02088927, -0.07007596, 0.0, 0.01397119, -0.0187319, 0.01047953, 0.00730655, 0.03679015, 0.01909928, 0.05155414, -0.0726843, 0.01945967, 0.45915725, 0.46151112, -0.00839904, 0.01613027, 0.3049313, 0.8821194, 0.0, -0.04528662, -0.04682824, -0.14669557, 0.04091848, 0.02081936], [3.11900281, 0.0, 0.0, 6.30510388, 4.81432849, 0.0, 3.84914407, 61.83124054, 0.0, 0.0, 0.27353085, 0.48354935, 0.27703044, 0.07076826, -0.49334047, 0.03591298, 0.0, -0.08184707, -0.13603496, -0.05527589, -0.3189748, 0.07756872, 0.07582934, -0.28020317, 0.02300543, 2.60668753, 2.59636173, -0.04337007, -0.02874562, 0.12847777, 2.03191357, 0.0, -0.15799727, -0.16025129, -0.27409916, -0.04103323, -0.12667667]];
// Count each shape once at its best legal placement, including line clears.
function styleFeatures(s,ref){
 const {lo,hi,v2:v}=s,a=assess(lo,hi);
 let instant=0,renew=0,double=0,triple=0,weighted=0,readyWeight=0,square=0,mobility=0;
 for(const p of CATALOG){
  let best=0,kept=false;
  for(let k=0;k<p.lo.length;k++){
   if((lo&p.lo[k])||(hi&p.hi[k]))continue;
   mobility+=p.weight;
   const n=applyMask(lo,hi,p.lo[k],p.hi[k],p.rows[k],p.cols[k]);
   if(n>best)best=n;
   if(n&&!kept&&zones3(PL_LO,PL_HI))kept=true;
  }
  if(best&&p.size===9)square=1;
  if(best){instant++;weighted+=p.weight;}
  if(best>=2)double++;
  if(best>=3)triple++;
  if(kept){renew++;readyWeight+=p.weight;}
 }
 const rows=Array.from({length:8},(_,i)=>((i<4?lo:hi)>>>((i%4)*8))&255);
 let aligned=0,jagged=0,solid=0,open=0,near=0;
 for(let i=0;i<8;i++){
  const x=rows[i],y=rows[i+1];
  if(POP8[x]===7)near++;
  if(i===7)continue;
  const both=x&y,gap=255^(x|y),change=x^y;
  aligned+=POP8[(both&(gap>>>1))|(gap&(both>>>1))];
  aligned+=POP8[change&(change>>>1)&~(x^(x>>>1))&255];
  jagged+=POP8[change&(change>>>1)&(x^(x>>>1))];
  const tall=both&rows[i+2],wide=i<6?gap&~rows[i+2]:0;
  solid+=POP8[both&(both>>>1)&(both>>>2)]+POP8[tall&(tall>>>1)];
  open+=POP8[gap&(gap>>>1)&(gap>>>2)]+POP8[wide&(wide>>>1)];
 }
 for(let c=0;c<8;c++)if(POP8[rows.reduce((b,r)=>b*2+((r>>c)&1),0)]===7)near++;
 const path=pathOf(s),j=path.findIndex(x=>x.type!=='piece'),act=path[j];
 const hit=Number(act?.type==='single'&&!!(act.rows||act.cols));
 const timing=Number(act?.type==='single'&&j===1||act?.type==='bomb'&&j<=1);
 let edge=0,boundary=0;
 for(let i=0;i<8;i++){
  boundary+=POP8[(rows[i]^(rows[i]>>>1))&127]+(i?POP8[rows[i]^rows[i-1]]:0);
  for(let c=0;c<8;c++)if(rows[i]&(1<<c))edge+=Math.min(i,7-i,c,7-c);
 }
 Object.assign(v,{instant,renew,double,triple});
 return [s.score/300,v.shape,v.openness,v.slots,instant/49,renew/49,double/49,triple/49,
  weighted/WEIGHT_TOTAL,readyWeight/WEIGHT_TOTAL,aligned,-jagged,solid,open,near,
  -v.loose,-v.holes,v.pairs,v.rectangle,v.largest,a.count3,a.countH+a.countV,-a.transitions,
  a.nearLines,a.empty,Number(instant>0),Number(renew>0),Math.min(instant,15),Math.min(renew,10),Number(s===ref),hit,timing,edge,boundary,square,mobility/WEIGHT_TOTAL,Math.min(a.countH,a.countV)];
}

function scoreStyle(s,ref,aided){
 const x=styleFeatures(s,ref);
 if(aided){
  x[4]=Math.min(x[4],30/49);x[5]=Math.min(x[5],30/49);
  x[20]=Math.min(x[20],2);
 }
 const weights=STYLE_WEIGHTS[Number(aided)];
 // Keep a geometry prior for assisted trays and reward the first 15 clearing shapes.
 const prior=aided?Math.min(1,s.v2.instant/15)+.25*(s.v2.shape+s.v2.openness):0;
 return prior+x.reduce((sum,value,i)=>sum+weights[i]*value,0);
}
// Move an aid only if score, final board and the immediate fit rule are preserved.
const STYLE_ORDER=[
 '#./#./##','.#/.#/##','##/#./#.','##/.#/.#','###/#..','###/..#','#../###','..#/###',
 '#./##/.#','.##/##.',
 '###/.#.','.#./###','.#/##/.#','#./##/#.','###/.#./.#.','.#./.#./###','#../###/#..','..#/###/..#',
 '#.#/###','###/#.#','##/#./##','##/.#/##',
 '###/#../#..','###/..#/..#','#../#../###','..#/..#/###',
 '##./.##','.#/##/#.',
 '##','#/#','###','#/#/#','####','#/#/#/#','#####','#/#/#/#/#',
 '##/#.','##/.#','#./##','.#/##','#./.#','.#/#.','#../.#./..#','..#/.#./#..',
 '#','##/##/##','###/###','##/##','###/###/###'
];
function styleShape(piece){
 const w=1+Math.max(...piece.map(pt=>pt[1])),h=1+Math.max(...piece.map(pt=>pt[0]));
 const g=Array.from({length:h},()=>Array(w).fill('.'));
 for(const [r,c] of piece)g[r][c]='#';
 return g.map(row=>row.join('')).join('/');
}

// A cleared row can hide which placement was used. Resolve equivalent
// origins in reading order, preserving shape order, board and total points.
function canonicalOrigins(board,pieces,actions,best){
 const tables=pieces.map(placements),path=[];
 let budget=6000;
 function visit(lo,hi,i,points){
  if(i===actions.length)return points===best.score&&lo===best.lo&&hi===best.hi;
  const a=actions[i];
  for(const m of tables[a.i]){
   if(!free(lo,hi,m))continue;
   if(--budget<0)return false;
   const n=applyMask(lo,hi,m.lo,m.hi,m.rows,m.cols);
   const score=points+pointsForLines(n)+a.cellPts;
   if(score>best.score)continue;
   const step={...a,r:m.r,c:m.c,lo:PL_LO,hi:PL_HI,rows:PL_ROWS,cols:PL_COLS};
   path.push(step);
   if(visit(step.lo,step.hi,i+1,score))return true;
   path.pop();
  }
  return false;
 }
 return visit(board.lo,board.hi,0,0)?path:actions;
}
// Try equivalent permutations in shape order, keeping the original piece IDs.
function orderStyleAid(board,pieces,actions,best,v3=false){
 const aid=actions.find(a=>a.type!=='piece');
 const moves=actions.filter(a=>a!==aid),tables=pieces.map(placements);
 let selected=actions,priority=-1;
 const rankKey=m=>STYLE_ORDER.indexOf(styleShape(pieces[m.i]))*64+m.r*8+m.c;
 const orders=[];
 function permute(prefix,rest){
  if(!rest.length)orders.push(prefix);
  for(const a of rest)permute([...prefix,a],rest.filter(x=>x!==a));
 }
 if(v3)permute([],moves.slice().sort((a,b)=>rankKey(a)-rankKey(b)));
 else orders.push(moves);
 for(const order of orders)for(let j=0;j<=(aid?moves.length:0);j++){
  const seq=order.slice();if(aid)seq.splice(j,0,aid);
  const out=[],rest=new Set(moves.map(a=>a.i));
  let cur=board,score=0,rank=0;
  for(const a of seq){
   const {r,c,type}=a;
   if(type==='bomb'){
    const m=HELP_MASKS[r*8+c];
    if(free(cur.lo,cur.hi,m))break;
    cur={lo:(cur.lo&~m.lo)>>>0,hi:(cur.hi&~m.hi)>>>0};
    rank=Number(j<=1);
    out.push({...a,...cur});
   }else{
    const m=type==='single'?CELL_MASKS[r*8+c]:tables[a.i].find(t=>t.r===r&&t.c===c);
    if(!m||!free(cur.lo,cur.hi,m))break;
    const n=applyMask(cur.lo,cur.hi,m.lo,m.hi,255,255);
    cur={lo:PL_LO,hi:PL_HI};score+=pointsForLines(n)+a.cellPts;
    if(type==='single')rank=4*Number(n>0)+Number(j===1);
    else rest.delete(a.i);
    out.push({...a,...cur,rows:PL_ROWS,cols:PL_COLS});
   }
   if(rest.size&&![...rest].some(i=>tables[i].some(m=>free(cur.lo,cur.hi,m))))break;
  }
  if(out.length===seq.length&&score===best.score&&cur.lo===best.lo&&cur.hi===best.hi&&rank>priority){
   selected=out;priority=rank;
  }
 }
 return selected;
}

// V3 evaluates only the current board, candidate move and legal continuations.
const V3_MODEL={"none":[[1,0.35290585458278656,[21,13.5,[22,-59.0,[32,28.5,0.32228,-0.016417],[8,0.6213872730731964,-0.185822,-0.3075774]],[35,15.257225513458252,[19,40.5,-0.1724743,-0.2167526],0.260226]],[1,0.3963076174259186,[29,0.5,[3,0.4644293785095215,-0.2296203,-0.1563101],-0.409175],[29,0.5,[35,3.014450788497925,0.1751005,-0.0814451],[12,0.5,-0.176392,0.0545633]]]],[38,12.5,[1,0.33228228986263275,[14,0.5,[11,-2.5,-0.065484,0.2878842],[4,0.581632673740387,-0.225399,0.2453133]],[33,44.5,[39,58.0,0.1244847,-0.0418871],[29,0.5,-0.1710194,-0.2571065]]],[2,0.825878769159317,[10,7.5,[18,14.5,-0.1636405,0.2723099],[38,17.5,-0.1248314,-0.005819]],[2,0.8288696110248566,0.4141158,-0.0827519]]],[29,0.5,[39,58.0,[44,10.5,[17,1.5,0.1397703,-0.1471458],[54,0.5,0.4163198,-0.0224263]],[15,-2.5,[21,5.5,0.2704612,-0.0458733],[2,0.7928009927272797,-0.1263588,0.0416533]]],[22,-63.0,[1,0.33057594299316406,0.1727843,[18,13.5,-0.2141371,-0.5747626]],[32,18.5,[43,8.5,-0.1713835,0.2306016],[32,29.5,0.1180555,-0.173544]]]],[36,1.5,[38,18.5,[13,8.5,[8,0.5635837912559509,-0.0942082,0.0310481],[24,40.5,0.1999111,-0.160618]],[12,0.5,[27,4.0,-0.0093961,-0.1849772],[10,15.0,-0.1407344,0.6241058]]],[35,7.092485666275024,[1,0.8820134401321411,[35,6.523121356964111,-0.116718,-0.2001702],0.5050036],[35,7.286127090454102,[3,0.5460726320743561,-0.1571551,0.4134097],[14,0.5,-0.0739414,0.0039169]]]],[8,0.14739884436130524,[4,0.15306122601032257,[35,7.239884376525879,[10,14.5,-0.1549482,0.3309292],[28,2.5,-0.0890709,0.0570948]],[18,13.0,[1,0.6430599093437195,-0.1357846,0.2388856],[35,8.927745819091797,0.6223728,0.1444728]]],[4,0.3979591876268387,[2,0.795050859451294,[1,0.758980005979538,-0.1702839,0.0785017],[3,0.764885663986206,0.2711374,-0.1679458]],[2,0.6679284274578094,[35,6.817919015884399,-0.0398614,0.1068126],[3,0.6397084891796112,-0.219673,-0.0388749]]]],[2,0.6680475771427155,[3,0.6367060840129852,[48,0.5,[38,13.5,-0.0313853,-0.1475021],[10,19.5,0.0470156,-0.1827335]],[35,10.234103679656982,[2,0.6206017434597015,-0.1463563,0.2809335],[3,0.7385223209857941,-0.1402773,-0.2048379]]],[22,-57.0,[45,-0.5,[43,4.5,-0.1993566,-0.0459446],[32,16.5,0.1343276,-0.1268172]],[22,-51.0,[12,4.5,-0.0861544,0.1532135],[1,0.5172962248325348,0.137135,-0.1762278]]]],[8,0.14739884436130524,[4,0.15306122601032257,[2,0.5424488186836243,[48,0.5,-0.0614765,0.3147214],[35,7.9913294315338135,-0.1855971,-0.0248967]],[22,-61.0,[1,0.5143434703350067,-0.0445637,-0.156655],[36,4.5,0.2789352,-0.0866352]]],[14,0.5,[0,1.0449999570846558,[37,3.5,0.2081333,-0.0436962],[44,18.5,-0.1281267,0.1907101]],[4,0.3979591876268387,[22,-49.0,-0.1711234,-0.2330417],[33,37.5,0.0849361,-0.0621501]]]],[2,0.6680475771427155,[35,6.817919015884399,[8,0.4017341136932373,[8,0.13005780428647995,0.0051594,-0.1674763],[8,0.4595375657081604,0.1132633,-0.0719044]],[35,7.286127090454102,[10,16.5,-0.0022251,0.3235186],[35,7.586705207824707,-0.1691565,0.0175424]]],[11,-2.5,[22,-55.0,[44,11.5,-0.1525506,-0.0507875],0.6312143],[37,4.5,[33,36.5,0.0096534,-0.1474223],[48,0.5,-0.067196,-0.199711]]]],[29,0.5,[42,6.5,[39,50.0,[35,4.985549211502075,0.2759312,-0.1152803],[15,-2.5,0.0142399,-0.0749104]],[53,0.5,[15,-1.5,-0.1683943,-0.2216433],[33,27.5,0.5292766,-0.1582258]]],[21,24.5,[19,41.5,[32,29.5,0.0506536,-0.1505139],[1,0.694861501455307,-0.1846398,0.2314365]],[49,2.5,0.239242,0.0873527]]],[2,0.6680475771427155,[3,0.5447951257228851,[3,0.4763571172952652,[38,18.5,-0.0439565,0.1805119],[33,31.5,0.1402264,-0.1352609]],[3,0.5464301109313965,[12,6.5,0.1682331,0.502795],[19,21.5,0.2484899,-0.0108988]]],[13,16.5,[9,0.7774566411972046,[8,0.5809248685836792,-0.0943708,-0.1985308],[9,0.8005780577659607,0.3222382,-0.1583129]],[11,-2.5,[24,41.5,0.5940587,-0.1362689],[37,4.5,-0.0025414,-0.1576919]]]],[19,37.5,[3,0.6366840302944183,[2,0.596828430891037,[17,3.5,-0.0214062,0.3953677],[39,58.0,0.0488263,-0.1243704]],[44,4.5,[3,0.658725768327713,0.1086342,-0.1727177],[33,36.5,0.0387858,0.2707396]]],[1,0.7520742118358612,[39,70.0,[10,12.5,0.0741072,-0.0948157],[18,20.5,-0.1499662,-0.00982]],[22,-51.0,[1,0.7528876066207886,0.6356023,0.164875],[19,46.5,-0.1741941,0.2801007]]]],[37,10.5,[37,9.5,[19,21.5,[33,46.5,-0.0132465,0.4693719],[9,0.5,-0.0288021,-0.100643]],[4,0.581632673740387,[23,4.5,-0.1626903,0.2205938],[9,0.650288999080658,0.1794512,0.6275645]]],[15,-3.5,[41,0.5,0.1970521,-0.0786213],[8,0.12427745759487152,[10,13.5,-0.1338045,0.1538305],[24,25.5,-6.59e-05,-0.1831147]]]],[48,1.5,[21,24.5,[42,6.5,[5,0.7653061151504517,-0.0362977,-0.1794893],[15,-1.5,-0.173509,-0.2271999]],[29,0.5,[21,26.5,-0.1654478,0.1409398],0.2232499]],[19,31.5,[42,0.5,[9,0.35260115563869476,0.2622739,0.4413282],[33,35.0,-0.163013,-0.0862099]],[2,0.8089418113231659,[21,18.5,0.0290439,-0.1617949],[54,0.5,0.2103567,-0.1742351]]]],[38,8.5,[1,0.7692606151103973,[9,0.33236993849277496,[29,0.5,-0.1046093,0.1354025],[1,0.7627888023853302,-0.162249,-0.2453377]],[1,0.7829499244689941,[23,2.5,0.410117,-0.1271348],[6,0.0714285708963871,-0.1324549,0.0413338]]],[2,0.8247090876102448,[1,0.7520742118358612,[19,37.5,-0.0092047,-0.080369],[1,0.7523864209651947,0.4460549,0.0166508]],[37,3.5,[1,0.6388391554355621,0.2116939,-0.1654518],[40,1.5,-0.0093405,-0.1603119]]]],[35,9.962427616119385,[13,16.5,[3,0.6367060840129852,[2,0.596828430891037,-0.0061179,-0.0782681],[51,1.5,-0.0576371,0.183768]],[35,9.806358337402344,-0.1650369,0.6323539]],[35,11.413294792175293,[39,86.0,[1,0.8362753093242645,-0.1626279,0.1847446],[5,0.17346938885748386,-0.1609351,0.6015413]],[35,11.436416149139404,[37,3.5,0.328045,-0.1558377],[11,-2.5,0.2703752,-0.0559002]]]],[38,18.5,[22,-63.0,[1,0.3295790106058121,[0,2.0549999475479126,-0.0728214,0.1799758],[45,-0.5,-0.1665713,-0.0913136]],[10,17.5,[4,0.7448979616165161,-0.0480121,0.0597376],[32,21.5,0.1353634,-0.1247557]]],[36,3.5,[8,0.5664739906787872,[48,0.5,-0.1511581,0.189855],0.6335083],[0,2.3950001001358032,[44,1.0,-0.1972457,-0.169286],[36,9.5,0.094862,0.4651904]]]],[38,18.5,[38,13.5,[35,10.239884376525879,[35,10.213872909545898,-0.0088104,0.622179],[37,3.5,-0.0044202,-0.115966]],[40,5.5,[24,47.5,-0.0975122,0.1526896],[24,48.0,0.2919199,-0.1628044]]],[39,70.0,[8,0.5404624342918396,[39,66.0,-0.1662078,0.1751829],0.6358615],[39,86.0,[21,21.5,-0.1700152,0.3986726],[38,19.5,0.1917116,-0.1721822]]]],[38,18.5,[1,0.7660960555076599,[11,-1.5,[32,16.5,0.2142692,-0.0332854],[39,62.0,0.0013971,-0.0743375]],[1,0.7791892290115356,[38,6.5,0.5026682,0.1251732],[33,35.5,-0.0900043,0.1254825]]],[36,3.5,[4,0.5,[0,1.228333294391632,0.148045,-0.1629482],0.3198426],[0,2.3950001001358032,[31,0.5,-0.1697529,-0.1068546],[2,0.718864232301712,-0.1560915,0.1932927]]]],[35,15.424855709075928,[33,31.5,[0,1.0600000023841858,[38,6.5,0.5124096,0.1795955],[48,2.5,-0.072299,0.1700469]],[43,4.5,[48,1.5,-0.0459836,0.0860465],[37,2.5,0.630131,-0.0877416]]],[21,24.5,[3,0.7586698830127716,[2,0.7635629177093506,-0.1643188,0.3802193],[52,0.5,0.0305292,-0.1814133]],[1,0.5655482709407806,[1,0.42810051143169403,0.0987569,-0.1755894],[2,0.8035801947116852,0.1943305,-0.1035704]]]],[37,10.5,[37,9.5,[1,0.5171226859092712,[1,0.49981626868247986,-0.0186341,0.1383315],[29,0.5,-0.0664651,0.0164628]],[35,5.780346870422363,[5,0.05102040804922581,-0.1706999,0.1960383],[5,0.7040816247463226,-0.1613097,0.1602672]]],[15,-3.5,[22,-61.0,0.185222,-0.0881964],[10,13.5,[6,0.03061224427074194,-0.1344149,-0.1900804],[18,7.0,0.138169,-0.117119]]]],[11,-1.5,[37,1.5,[19,44.5,[44,15.5,-0.1033228,0.2898466],0.622886],[36,4.5,[24,39.5,-0.0113021,-0.1318004],[10,14.5,0.0119294,0.3521184]]],[35,9.965317726135254,[35,9.950867176055908,[36,2.5,0.0101172,-0.0578416],0.2964],[33,34.5,[1,0.4513052701950073,0.1842308,-0.0427609],[2,0.8057534098625183,-0.165735,0.0132659]]]],[35,15.424855709075928,[19,47.5,[48,1.5,[18,15.5,-0.0189432,-0.0829176],[32,14.5,-0.0881317,0.0921257]],[22,-57.0,[28,0.5,-0.0216022,-0.1553485],[24,48.5,0.4856417,0.2210424]]],[21,24.5,[21,17.5,[3,0.7691072225570679,0.3037839,-0.1566002],[43,2.5,0.0291739,-0.176066]],[29,0.5,[3,0.8028242290019989,0.1703327,-0.1689491],[45,-0.5,0.1770468,-0.0273677]]]],[35,15.424855709075928,[35,14.910404682159424,[33,31.5,[0,1.0600000023841858,0.1975964,-0.0315291],[11,-1.5,0.0066658,-0.0526643]],[34,0.5,[50,1.5,0.1127655,0.3575897],[49,2.5,-0.1663552,0.1615863]]],[21,24.5,[43,2.5,[1,0.7310321033000946,-0.1613765,0.5732983],[21,17.5,0.0801761,-0.1725123]],[35,20.52890110015869,[42,10.5,0.1672542,-0.1665946],[19,49.5,-0.1650777,0.0350756]]]],[9,0.3034681975841522,[35,7.933526039123535,[4,0.3979591876268387,[9,0.008670520037412643,-0.020515,-0.1478532],[5,0.13265306502580643,-0.0867487,0.0678584]],[3,0.6004127860069275,[39,70.0,0.1671408,0.0061312],[1,0.5025079250335693,0.060792,-0.0525997]]],[20,0.5,0.1985927,[47,0.5,[36,6.5,-0.0167877,-0.1311681],[36,4.5,-0.1785013,-0.0217768]]]],[32,24.5,[17,1.5,[33,44.5,[33,41.5,-0.0308882,0.1544521],[15,-2.5,0.1318531,-0.1686505]],[40,2.5,[3,0.6523855626583099,-0.034716,0.0467569],[28,4.5,0.0021086,-0.1192497]]],[18,13.0,[19,24.5,[6,0.11224490031599998,-0.0621529,0.0661793],[46,2.5,-0.1379312,0.0050528]],[29,0.5,[33,31.5,0.0867572,-0.129062],0.2045259]]],[37,10.5,[3,0.4494870454072952,[4,0.47959184646606445,[13,0.5,0.1668746,-0.1545949],[10,19.5,0.1431657,-0.1506266]],[13,7.5,[32,21.5,-0.0189865,-0.1337055],[0,1.0449999570846558,0.0371498,-0.0295272]]],[1,0.26536764204502106,[17,1.5,0.1732009,[21,7.5,-0.0147192,-0.1305624]],[10,13.5,[6,0.03061224427074194,-0.1235947,-0.1760557],[22,-55.0,-0.1409505,0.1401766]]]],[9,0.3034681975841522,[9,0.2572254240512848,[9,0.23410404473543167,[32,20.5,0.018459,-0.0440651],[37,1.5,0.1441444,-0.1697678]],[23,2.5,[1,0.6563542783260345,0.1710079,-0.1506521],[32,30.5,-0.1572592,-0.0316725]]],[5,0.5408163070678711,[6,0.010204081423580647,[10,11.5,-0.1264363,-0.0065672],[34,0.5,-0.0545802,-0.1734752]],[47,0.5,[2,0.6324780583381653,0.1114816,-0.0183842],[38,5.5,-0.0132101,-0.1759167]]]],[36,4.5,[43,4.5,[2,0.6732126772403717,[22,-61.0,-0.0855617,-0.013707],[39,86.0,-0.1551614,0.1253896]],[20,5.5,[44,12.5,0.3472412,-0.1397672],[33,30.5,-0.1698811,-0.0845574]]],[19,37.5,[1,0.5176285803318024,[22,-53.0,0.2193897,-0.1770411],[5,0.6428571343421936,-0.0637593,0.15289]],[9,0.5578034520149231,[22,-57.0,-0.1067476,0.0048545],[46,2.5,-0.1641043,-0.2300079]]]],[13,28.5,[35,14.910404682159424,[2,0.8247090876102448,[32,15.5,-0.1217911,-0.0245816],[1,0.6388391554355621,0.1914752,-0.1494045]],[1,0.4513052701950073,[33,33.5,0.0115288,0.2450783],[22,-49.0,-0.1655655,0.1340637]]],[36,13.5,[37,1.5,[22,-51.0,0.1615647,-0.1778424],[39,90.0,-0.169681,-0.0752332]],0.0628671]],[36,4.5,[43,4.5,[36,3.5,[38,18.5,-0.0396607,0.1281569],[23,3.5,-0.116591,0.1099031]],[13,19.5,[1,0.6286850571632385,0.289693,0.1176584],[33,30.5,-0.1681583,-0.0713141]]],[2,0.6599709093570709,[37,4.5,[32,21.5,0.2205975,-0.0672866],[2,0.5963588058948517,0.2417745,-0.0932722]],[32,17.5,[4,0.0714285708963871,0.0040127,-0.1139287],[22,-57.0,-0.1497122,0.0722742]]]],[32,20.5,[35,9.138728141784668,[5,0.561224490404129,[2,0.7206010520458221,0.0726666,0.6251105],[53,0.5,-0.1715206,-0.1004049]],[11,-1.5,[3,0.6574341356754303,-0.1568334,0.0969432],[2,0.7550833225250244,-0.129614,-0.0119584]]],[38,18.5,[48,1.5,[38,12.5,-0.045,-0.1152863],[1,0.614774614572525,-0.1677574,0.1177187]],[36,3.5,[39,66.0,-0.1599143,0.1573813],[35,7.9739885330200195,-0.1602172,0.1657716]]]],[36,4.5,[19,44.5,[21,13.5,[15,-1.5,-0.0122496,-0.0661986],[46,3.5,-0.174686,0.2001573]],[2,0.713929295539856,[15,-0.5,-0.1631402,-0.0010601],[33,33.5,-0.1674495,0.2205601]]],[2,0.7714132070541382,[18,24.5,[22,-63.0,-0.1648701,0.0352955],[32,12.5,-0.1596762,0.3710038]],[35,13.043352603912354,[18,19.0,-0.1647934,0.1444918],[0,2.378333330154419,-0.1420494,-0.040517]]]],[32,20.5,[35,9.138728141784668,[2,0.7333828806877136,[10,17.5,-0.0026244,0.1822258],[2,0.7396584153175354,0.6320842,-0.127639]],[39,66.0,[28,3.5,0.2064134,-0.0950289],[39,74.0,-0.1236893,-0.0196586]]],[34,0.5,[8,0.5635837912559509,[3,0.5859472751617432,-0.0687339,0.0093661],[38,10.5,-0.0661842,0.1391982]],[0,1.0516666173934937,[35,7.942196607589722,-0.0740179,0.1774479],[39,86.0,-0.1271365,0.1058269]]]],[36,4.5,[44,13.5,[43,4.5,[2,0.6732126772403717,-0.0307436,-0.1093129],[13,20.0,0.2016331,-0.1150081]],[49,2.5,[9,0.586705207824707,-0.1563434,-0.1988034],[44,21.5,-0.0173688,-0.1500449]]],[35,10.234103679656982,[2,0.7333206236362457,[3,0.6521824896335602,-0.0108125,0.1657788],[35,9.16184949874878,0.6109767,0.045714]],[4,0.0714285708963871,[39,66.0,0.3240426,-0.0260239],[37,3.5,0.0016819,-0.1455215]]]],[32,20.5,[44,7.5,[2,0.7716556489467621,[35,14.84104061126709,0.0423583,0.3231176],[10,11.5,-0.1504334,0.0277493]],[19,33.5,[8,0.39017340540885925,-0.1326592,-0.18471],[19,36.5,0.1067368,-0.07269]]],[34,0.5,[35,7.708092451095581,[8,0.5693641602993011,-0.071485,0.0705678],[49,1.5,-0.0582767,0.0617621]],[1,0.7687089145183563,[11,-1.5,-0.0136294,-0.1232972],[1,0.7830108404159546,0.1518584,-0.0907446]]]],[18,24.5,[36,4.5,[44,13.5,[19,39.5,-0.0469605,0.0499521],[49,2.5,-0.1745473,-0.041389]],[18,15.5,[9,0.15317919105291367,-0.0945216,0.1017808],[44,4.5,-0.1400345,-0.0084895]]],[2,0.7615420818328857,0.6136068,[21,29.0,[22,-45.0,-0.1671668,-0.1638496],0.0523146]]],[36,4.5,[8,0.7138728499412537,[8,0.5462427735328674,[15,-1.5,-0.0081247,-0.0821903],[36,3.5,0.0456899,-0.1250918]],[4,0.7653061151504517,[45,-0.5,-0.1836768,-0.0793264],[9,0.5289017558097839,0.0754454,-0.1627445]]],[2,0.7714132070541382,[18,24.5,[8,0.48843930661678314,-0.0175297,0.0950637],[2,0.7590549886226654,-0.1616669,0.3429606]],[37,3.5,[32,17.5,-0.0572769,0.1453388],[44,13.5,-0.1624321,-0.0214185]]]],[36,5.5,[44,13.5,[43,3.5,[35,9.962427616119385,-0.025891,-0.111047],[11,-1.5,0.1613021,-0.0362365]],[49,2.5,[5,0.43877550959587097,-0.1402281,-0.1830804],[43,3.5,-0.0172346,-0.1368102]]],[35,9.135838031768799,[35,9.011560916900635,[37,4.5,0.1514595,-0.1473394],0.4055428],[39,66.0,[27,3.5,0.2644913,-0.0487255],[39,74.0,-0.1230329,0.003007]]]],[36,4.5,[8,0.7138728499412537,[9,0.6156069338321686,[19,39.5,-0.0468931,0.0267811],[12,1.5,0.1520315,-0.0502889]],[10,13.5,[55,0.5,-0.160186,-0.2809481],[23,3.5,-0.1394605,0.0739795]]],[31,0.5,[15,-3.5,[39,86.0,-0.1526725,0.0702818],[2,0.7712472677230835,0.0621489,-0.0452647]],[33,27.5,[21,20.0,0.2375168,-0.1476874],[27,1.5,0.0195928,-0.1642226]]]],[36,5.5,[2,0.808661162853241,[44,13.5,[15,-1.5,-0.0091053,-0.0524868],[49,2.5,-0.1669512,-0.0502307]],0.1800064],[35,9.5,[41,0.5,[9,0.17341040819883347,-0.1337544,0.3054643],[4,0.2857142835855484,-0.0312384,-0.1539688]],[39,66.0,[18,20.5,-0.0097643,0.2490242],[33,41.5,-0.0496944,0.1668128]]]],[36,5.5,[30,0.5,[44,13.5,[13,7.5,-0.0580998,-0.0064983],[10,10.5,-0.0121211,-0.1716581]],[13,4.5,[2,0.5227622389793396,0.4673671,-0.0629954],[38,5.5,0.2520907,-0.1101583]]],[35,9.5,[9,0.18497110158205032,[8,0.13294797390699387,-0.0342172,-0.1663721],[31,0.5,0.2713971,-0.1327874]],[37,4.5,[2,0.7712472677230835,0.0619607,-0.0502069],[8,0.017341040074825287,0.0077443,-0.1378179]]]],[8,0.7138728499412537,[45,-0.5,[33,39.5,[22,-59.0,-0.0843568,0.0307107],[0,2.3950001001358032,-0.0204317,-0.1685621]],[20,9.5,[33,27.5,0.1337729,-0.0612344],[39,90.0,-0.176467,-0.0192405]]],[36,4.5,[37,6.5,[17,0.5,-0.291219,-0.1541678],[29,0.5,-0.132993,0.1765107]],[3,0.644572526216507,[19,32.0,-0.0533759,-0.16604],[36,5.5,0.1956107,-0.0853423]]]],[37,10.5,[44,6.5,[2,0.7146395444869995,[15,-3.5,-0.1446721,-0.0070385],[3,0.6166647970676422,0.2079755,0.0265772]],[1,0.5604689717292786,[32,29.5,-0.1156962,0.0159181],[1,0.5707502961158752,0.108661,-0.0374094]]],[1,0.26536764204502106,[21,4.5,0.1680117,[13,11.0,-0.0143929,-0.114341]],[4,0.17346938699483871,[22,-57.0,-0.0294604,0.1546741],[10,15.5,-0.1467151,-0.0493855]]]],[45,-0.5,[32,20.5,[38,16.5,[35,7.453757286071777,0.1419889,0.0244905],[1,0.5739237070083618,-0.1247626,0.1169372]],[34,0.5,[35,7.713872909545898,-0.0502542,0.0364122],[0,1.0516666173934937,-0.0342404,-0.1341657]]],[22,-69.0,[19,23.5,[38,10.5,-0.0180284,0.5870086],[33,46.5,-0.1423223,-0.0112369]],[5,0.03061224427074194,[39,94.0,-0.016222,0.5730115],[37,1.5,-0.1797764,-0.0585163]]]],[23,2.5,[45,-0.5,[36,8.5,[8,0.03179190680384636,-0.0685677,0.0070195],[42,5.5,0.1513314,-0.007591]],[22,-69.0,[35,5.849710941314697,0.5816325,-0.0650758],[28,1.5,0.0138752,-0.072183]]],[1,0.7999853491783142,[5,0.2755102068185806,[22,-55.0,-0.0796766,0.0502002],[37,6.5,-0.1541433,-0.0862736]],[32,25.5,[39,82.0,0.1897192,-0.1734563],[44,5.5,-0.1636759,-0.0800938]]]],[37,10.5,[3,0.28988951444625854,[41,0.5,0.1717263,[5,0.020408162847161293,-0.0028725,-0.1482214]],[45,-0.5,[32,30.5,-0.0043922,-0.1407848],[22,-69.0,0.3462883,-0.0584533]]],[1,0.26536764204502106,[3,0.4611396789550781,0.162777,[3,0.5996868908405304,-0.0180963,-0.1117858]],[24,25.5,-6.35e-05,[4,0.3571428656578064,-0.0447254,-0.1513931]]]],[45,-0.5,[32,20.5,[1,0.651441752910614,[35,7.453757286071777,0.1210802,-0.0245251],[43,1.5,0.1209288,-0.0583201]],[48,1.5,[44,11.5,-0.0333088,-0.1723923],[35,7.933526039123535,-0.0628349,0.1169613]]],[22,-69.0,[19,23.5,[44,7.5,-0.0439971,0.3776965],[49,1.5,-0.1213575,-0.0003755]],[11,-0.5,[32,9.5,-0.1582208,-0.0298678],[45,0.5,-0.0628639,-0.1603068]]]],[45,-0.5,[13,7.5,[20,0.5,[8,0.5491329729557037,-0.0350857,0.1129824],[4,0.6224489808082581,-0.0675065,-0.1624084]],[10,14.5,[10,12.5,0.0196632,-0.057994],[38,13.5,0.0638592,-0.1320016]]],[22,-69.0,[19,23.5,[44,7.5,-0.0448329,0.3024359],[44,8.5,-0.1212863,-0.0077837]],[9,0.650288999080658,[38,7.5,0.0212081,-0.0614027],[32,23.5,-0.1888977,-0.0653683]]]],[45,-0.5,[13,7.5,[5,0.4591836780309677,[12,10.5,-0.0597808,0.1153295],[50,1.5,-0.1786527,0.1127767]],[47,1.5,[28,2.5,-0.0369087,0.0228331],[12,4.5,-0.1472487,0.1305341]]],[22,-69.0,[19,23.5,[44,7.5,-0.0453978,0.2563711],[49,1.5,-0.1060003,-0.0004259]],[28,1.5,[33,26.5,0.3934398,-0.0219303],[37,1.5,-0.1733877,-0.05589]]]],[23,2.5,[35,5.94797682762146,[35,5.939306259155273,[8,0.40751445293426514,-0.0940262,0.0632852],0.6255527],[35,6.823699474334717,[36,4.5,-0.126327,0.1465383],[45,-0.5,0.0020773,-0.0593954]]],[0,2.3966667652130127,[3,0.29325343668460846,[2,0.3400048613548279,-0.1629584,0.1450474],[29,0.5,-0.1096704,-0.0225677]],[37,6.5,[32,22.5,0.193789,-0.0225788],[24,37.0,-0.1700463,0.1202693]]]],[45,-0.5,[23,2.5,[12,10.5,[36,4.5,-0.0280481,0.0292003],0.3078606],[51,2.5,[35,3.014450788497925,0.0160684,-0.0897584],0.0849414]],[6,0.17346938699483871,[5,0.561224490404129,[20,9.5,-0.0414666,-0.1576218],[21,10.5,-0.0907017,-0.1805493]],[38,6.5,0.5317197,[15,-0.5,0.0755111,-0.17002]]]],[45,-0.5,[23,2.5,[12,10.5,[22,-55.0,-0.0216056,0.0306504],0.3036533],[51,2.5,[3,0.29325343668460846,0.0266136,-0.0856337],0.0805159]],[6,0.17346938699483871,[11,-0.5,[12,0.5,-0.1018732,-0.016559],[38,14.5,-0.1139866,-0.0151157]],[36,4.5,[33,40.0,-0.1444978,0.1506213],0.2631668]]],[12,10.5,[31,0.5,[36,4.5,[44,12.5,-0.0261833,-0.1360706],[1,0.7306415736675262,0.0002552,0.0998113]],[3,0.5615307092666626,[3,0.5609117746353149,-0.039996,0.5610602],[33,27.5,0.069603,-0.1022059]]],[33,40.5,[14,1.5,[3,0.3689352869987488,-0.16989,0.0496672],[8,0.4393063634634018,0.1239268,-0.1507179]],0.51286]],[6,0.09183673560619354,[45,-0.5,[13,7.5,[3,0.47635385394096375,-0.0090871,-0.1276298],[38,13.5,0.017859,-0.0427838]],[11,-0.5,[39,94.0,-0.0441075,0.204213],[1,0.42640382051467896,0.0450849,-0.0990005]]],[38,14.5,[32,20.5,[16,-0.5,0.3664289,-0.1389322],[23,3.5,-0.1411319,-0.0059436]],[4,0.6428571343421936,0.3977729,[12,7.5,-0.0058249,-0.1716687]]]],[45,-0.5,[2,0.5271143317222595,[9,0.15317919105291367,[5,0.13265306502580643,-0.0680858,0.0856312],[22,-52.0,-0.135555,-0.2653484]],[6,0.09183673560619354,[48,0.5,-0.0295895,0.0132583],[8,0.5086705088615417,0.2532361,-0.0844453]]],[20,9.5,[0,3.038333296775818,[24,33.5,-0.008953,-0.0816785],[35,10.664739608764648,0.0690155,-0.0445899]],[44,14.5,-0.008133,[31,0.5,-0.1648088,-0.1808034]]]],[45,-0.5,[37,6.5,[6,0.09183673560619354,[32,23.5,0.02114,-0.0800457],[10,13.5,0.2567721,-0.0435616]],[1,0.5686968863010406,[39,66.0,-0.1423033,-0.0448383],[44,10.5,-0.0236912,0.1324273]]],[11,-0.5,[33,27.5,[43,11.0,0.1659072,-0.1688586],[13,15.5,-0.0266694,-0.111084]],[45,0.5,[6,0.17346938699483871,-0.0646987,0.1125101],[3,0.5894230008125305,-0.0953278,-0.1739137]]]],[45,-0.5,[23,2.5,[12,10.5,[6,0.05102040804922581,0.003244,-0.1346996],0.1773069],[1,0.6497726142406464,[27,9.5,0.0558313,-0.1066685],[29,0.5,-0.0433512,0.0766917]]],[0,3.038333296775818,[48,1.5,[19,27.5,-0.0267975,-0.0976662],[36,2.5,0.45048,-0.0223358]],[8,0.5433526039123535,[38,12.5,-0.0981341,0.0120374],[5,0.3979591876268387,0.3413433,0.0094068]]]],[45,-0.5,[37,10.5,[15,-3.5,[19,44.5,-0.1233195,0.1445694],[1,0.4611720144748688,0.0653146,-0.0051047]],[15,-3.5,[41,0.5,0.1561981,-0.0954815],[27,8.5,0.0746962,-0.1192214]]],[38,13.5,[32,18.5,[44,24.5,-0.1279222,0.0644368],[21,13.5,-0.0593167,0.0555848]],[32,16.5,[0,2.038333296775818,0.3820912,0.0231012],[19,23.5,0.17478,-0.0942326]]]],[31,0.5,[37,6.5,[21,3.5,[8,0.6791907548904419,-0.1577401,-0.2720755],[35,5.950866937637329,0.0937594,0.0014157]],[32,18.5,[28,2.5,-0.0272875,-0.1547951],[35,9.26589584350586,-0.0390384,0.0602571]]],[2,0.6908115148544312,[2,0.6902678906917572,[19,42.5,-0.0533886,0.2258987],0.5848754],[35,13.953757286071777,[37,5.5,-0.1572915,-0.0826914],[50,2.5,-0.0800617,0.1170589]]]],[45,-0.5,[23,2.5,[12,10.5,[36,8.5,-0.008552,0.0672617],0.144616],[0,2.236666679382324,[29,0.5,-0.0878606,-0.003235],0.090673]],[38,13.5,[32,18.5,[33,27.5,0.0171934,-0.1373502],[2,0.7660601139068604,-0.0557488,0.0783419]],[32,16.5,[0,2.038333296775818,0.3373272,0.0170251],[19,23.5,0.1585306,-0.0866755]]]],[45,-0.5,[37,10.5,[6,0.09183673560619354,[2,0.7146395444869995,-0.021286,0.0265058],[44,10.5,0.1213062,-0.1658226]],[1,0.26601408421993256,[28,7.5,0.1586751,-0.0615806],[11,-0.5,-0.1436198,-0.0384561]]],[38,13.5,[32,18.5,[33,27.5,0.0059908,-0.1342988],[0,3.038333296775818,-0.057795,0.0403642]],[32,16.5,[3,0.602840006351471,-0.1844117,0.0925537],[22,-69.0,0.1407638,-0.0814548]]]],[46,0.5,[30,0.5,[2,0.5271143317222595,[8,0.7861271500587463,-0.0400353,-0.2287857],[2,0.596828430891037,0.0352919,-0.0095536]],[22,-51.0,[8,0.5346820950508118,-0.0669004,0.0579025],[6,0.17346938699483871,-0.1517869,0.0895085]]],[5,0.561224490404129,[22,-47.0,[16,-1.5,0.0544559,-0.0613316],[44,8.5,-0.1391365,0.1889419]],[13,9.5,[24,33.5,-0.0297765,-0.0836727],[19,40.5,-0.1366709,-0.1977429]]]],[31,0.5,[36,4.5,[44,12.5,[19,39.5,-0.0270441,0.0512821],[8,0.5173410177230835,-0.0512497,-0.1554756]],[15,-3.5,[2,0.8145911991596222,-0.133697,0.1290048],[35,15.673410415649414,0.0358996,-0.0589881]]],[11,-0.5,[39,66.0,[38,15.5,-0.0126874,0.246532],[2,0.8008935451507568,-0.0803355,0.1042267]],[44,12.5,[13,9.5,-0.0711473,-0.1418798],[36,2.5,0.2832948,-0.071668]]]],[45,-0.5,[2,0.5271143317222595,[9,0.15317919105291367,[28,6.5,-0.0650899,0.0822718],[24,29.5,-0.2551414,-0.1166658]],[39,54.0,[32,21.5,0.0286297,-0.1756703],[27,2.5,-0.0322496,0.0162787]]],[38,13.5,[3,0.566181868314743,[35,8.060693740844727,-0.0483298,0.1323051],[1,0.7139553427696228,-0.1130581,-0.0423429]],[32,16.5,[32,15.5,-0.0176738,0.1433415],[19,23.5,0.1335496,-0.0760634]]]]],"single":[[22,-39.0,[29,0.5,[22,-51.0,[4,0.6632652878761292,-0.0827002,0.0552295],[46,2.5,-0.1748927,-0.0240578]],[9,0.0202312134206295,[44,11.5,-0.0497999,0.33769],[39,78.0,0.0494998,-0.1818043]]],0.5248577],[22,-39.0,[9,0.014450866729021072,[29,0.5,[44,18.5,-0.0938648,0.4138632],[32,13.5,0.4008335,0.0586375]],[39,58.0,[3,0.6218435764312744,-0.0742013,0.1437653],[35,9.968207836151123,-0.0599558,-0.1409984]]],0.3152999],[8,0.15317919105291367,[28,7.5,[1,0.42563915252685547,[29,0.5,-0.0331061,0.2640836],[24,41.5,-0.0021077,-0.1352331]],[45,0.5,[42,5.0,0.2083414,0.5986782],[21,9.5,-0.0110008,-0.1536244]]],[32,15.5,[18,20.5,[2,0.8137398064136505,-0.2054476,-0.2913315],[2,0.8253389000892639,-0.1525857,0.0479707]],[2,0.8096019923686981,[32,16.5,0.126805,-0.084608],[43,4.5,0.2526388,-0.1149287]]]],[1,0.867574006319046,[27,11.5,[20,9.5,[35,15.034682273864746,-0.0283146,0.1769259],[45,-0.5,0.0303281,-0.1679664]],[32,15.5,[18,20.5,-0.2089298,-0.1258391],[36,5.5,-0.0919978,0.0792308]]],[24,37.5,[36,2.5,[39,50.0,-0.0399365,-0.1677957],0.2776455],[33,28.5,[38,9.5,-0.1677993,-0.1414791],-0.0567442]]],[8,0.15317919105291367,[4,0.15306122601032257,[1,0.8223153650760651,[1,0.42563915252685547,0.0606764,-0.0921728],[48,1.5,0.2928219,-0.0768909]],[0,2.3933334350585938,[19,31.5,0.166187,-0.1035371],[0,3.0549999475479126,0.3121234,-0.0550044]]],[32,15.5,[2,0.8252294361591339,[14,1.5,-0.192967,0.1273412],[33,27.5,-0.1816283,0.215273]],[32,16.5,[1,0.6110590994358063,0.2311675,-0.12377],[1,0.867574006319046,-0.0826225,0.10114]]]],[9,0.6676300764083862,[4,0.6632652878761292,[8,0.15317919105291367,[28,7.5,-0.0414733,0.1571522],[18,15.5,-0.0623482,-0.1375975]],[38,10.5,[12,4.5,0.3060491,0.0187631],[3,0.45813368260860443,0.0557917,-0.1569111]]],[44,8.5,[17,3.5,[54,0.5,-0.1796488,-0.0407814],[51,1.5,-0.1472953,0.2064218]],[0,2.041666626930237,[1,0.7778618633747101,-0.1593087,-0.2536551],[35,9.786127090454102,-0.141324,-0.2032895]]]],[23,5.5,[9,0.014450866729021072,[0,3.228333353996277,[29,0.5,-0.0953608,0.0911131],[33,31.5,-0.3419065,0.3074989]],[32,15.5,[1,0.3539242446422577,0.1913783,-0.148096],[36,5.5,-0.0789003,0.0463181]]],[10,10.5,0.2653911,[36,0.5,0.1976058,[44,6.5,-0.1630747,-0.0448167]]]],[9,0.6676300764083862,[40,7.5,[8,0.15317919105291367,[28,7.5,-0.0331637,0.1548733],[8,0.29190751910209656,-0.1362635,-0.0488175]],[36,13.5,[9,0.008670520037412643,-0.00515,-0.1661821],0.0901261]],[44,8.5,[2,0.7560620605945587,[24,32.5,-0.0474345,-0.1790837],[10,11.5,-0.1717687,0.1839816]],[5,0.8061224520206451,[32,14.0,-0.2103653,-0.1507388],[8,0.8670520186424255,-0.2182653,-0.1605952]]]],[22,-51.0,[12,10.5,[9,0.30924855172634125,[4,0.47959184646606445,-0.0488084,0.0644069],[40,2.5,-0.0739825,-0.1691214]],[5,0.5,[41,0.5,0.1406173,-0.1705728],[13,7.5,-0.1194026,0.3270775]]],[30,0.5,[33,27.5,[15,-1.5,-0.2033655,0.1855944],[21,10.5,-0.0311533,-0.1665111]],[16,-0.5,[10,13.5,-0.1536312,0.4937545],[5,0.8061224520206451,-0.1733648,-0.2051693]]]],[35,10.66184949874878,[36,5.5,[3,0.6905426681041718,[16,-2.5,0.0478584,-0.0674873],[14,1.5,-0.1373718,0.6129633]],[41,0.5,[1,0.5716750621795654,-0.1372891,0.2835652],[35,10.627167701721191,-0.1693332,0.2904071]]],[36,5.5,[50,2.5,[23,3.5,-0.1232371,0.1305062],[3,0.6823548674583435,-0.309684,-0.1961725]],[36,7.5,[38,7.5,0.2755789,-0.0170812],[1,0.35505059361457825,0.13315,-0.1204427]]]],[35,10.66184949874878,[3,0.6905426681041718,[2,0.7646940648555756,[32,16.5,0.0287778,-0.0620022],[8,0.5549132823944092,0.6159903,-0.0159574]],[32,20.5,0.6109919,[4,0.6836734712123871,-0.0426758,-0.1635414]]],[36,5.5,[50,2.5,[32,24.5,-0.1207925,0.0967581],[3,0.6830360293388367,-0.2765519,-0.1896553]],[38,13.5,[32,17.5,-0.1358857,0.0375205],[8,0.017341040074825287,0.1644571,-0.0450482]]]],[32,18.5,[38,14.5,[9,0.008670520037412643,[33,40.5,-0.1145455,0.1810508],[44,6.5,-0.0385406,-0.1393328]],[0,3.041666626930237,[21,9.5,0.3175986,-0.14475],[22,-61.0,-0.1525973,0.1424601]]],[2,0.7560620605945587,[38,10.5,[36,4.5,-0.0434196,0.0963578],[1,0.3532904088497162,0.0422975,-0.0866251]],[50,2.5,[8,0.3439306318759918,0.3361957,-0.0699696],0.3654573]]],[6,0.17346938699483871,[5,0.561224490404129,[20,9.5,[36,5.5,-0.0653642,0.0023713],[0,2.7200000286102295,-0.0293282,-0.1566638]],[14,2.5,[29,0.5,-0.1393309,-0.0015511],[35,7.190751552581787,0.2513092,-0.1633761]]],[6,0.23469387739896774,[32,21.5,0.3921147,[0,2.053333282470703,-0.1480167,0.1572596]],[22,-55.0,[3,0.5096637904644012,-0.0051066,-0.0155465],[9,0.4421965330839157,-0.1134414,-0.1754039]]]],[6,0.17346938699483871,[35,9.696531772613525,[3,0.6513989269733429,[22,-69.0,0.126992,-0.057596],[24,36.5,-0.1203701,0.2623608]],[8,0.02601156011223793,[29,0.5,-0.0826847,0.0379883],[37,2.5,-0.1556577,-0.086228]]],[38,5.5,0.3137454,[5,0.3163265436887741,0.1982796,[44,10.5,-0.1488751,0.0930191]]]],[22,-69.0,[35,5.849710941314697,[27,14.5,[27,7.0,0.1052212,-0.1854139],0.5668157],[36,2.5,[16,-0.5,-0.0007558,-0.0100243],[24,41.5,-0.1591233,-0.0126346]]],[6,0.17346938699483871,[35,9.962427616119385,[3,0.6513989269733429,-0.0581104,0.1608057],[36,5.5,-0.1346715,-0.062762]],[6,0.23469387739896774,[44,7.5,0.2232231,-0.0081558],[22,-55.0,-0.0152838,-0.1686823]]]],[22,-69.0,[8,0.424855500459671,[39,70.0,[3,0.44699786603450775,0.1538903,-0.0126117],[13,4.5,-0.1872813,-0.0732261]],[39,70.0,0.6217277,-0.1064714]],[40,7.5,[0,3.038333296775818,[23,5.5,-0.071178,0.107707],[22,-61.0,-0.1343313,0.0139189]],[45,-0.5,[21,24.5,-0.1660406,0.1178166],[44,14.5,-0.0800651,-0.1692777]]]],[22,-69.0,[35,5.849710941314697,[8,0.424855500459671,[4,0.1428571455180645,0.0706749,-0.1482457],0.5113597],[24,41.5,[28,9.5,-0.1590088,-0.0489771],[1,0.30329546332359314,-0.0019847,-0.0122058]]],[40,7.5,[21,25.5,[9,0.6965317726135254,-0.052949,-0.1435083],[33,29.5,0.504723,-0.1650256]],[36,13.5,[39,90.0,-0.1649281,-0.0883057],0.0908385]]],[12,0.5,[1,0.35387930274009705,[29,0.5,[22,-63.0,-0.044558,-0.146834],0.1934321],[10,17.5,[8,0.0202312134206295,-0.0697149,-0.1445441],[5,0.3571428656578064,-0.112812,0.1703013]]],[39,94.0,[22,-69.0,[39,70.0,0.3481664,-0.1538685],[40,6.5,-0.0488067,-0.1542913]],[4,0.21428571082651615,0.4158239,-0.1642448]]],[22,-69.0,[35,5.849710941314697,[8,0.424855500459671,[37,11.0,-0.1347572,0.0405704],0.2915923],[24,41.5,[9,0.14450866729021072,-0.1535045,-0.0495289],[2,0.5486520230770111,-0.0021769,-0.0131483]]],[39,94.0,[13,28.5,[0,3.038333296775818,-0.066512,-0.0078668],[36,13.5,-0.1613115,0.0954707]],[4,0.03061224427074194,0.5723488,[2,0.5833613872528076,0.1958993,-0.1665052]]]],[39,94.0,[22,-69.0,[8,0.424855500459671,[48,0.5,-0.0186851,-0.1493901],[35,5.849710941314697,0.2529561,-0.0979475]],[13,28.5,[13,26.5,-0.0574234,0.1252448],[36,13.5,-0.1592642,0.0877311]]],[50,2.5,[33,40.5,[22,-53.0,-0.1649498,-0.170622],0.1664609],0.4534254]],[22,-69.0,[4,0.33673469722270966,[48,0.5,[15,-2.5,0.0037496,-0.0718449],-0.1455283],[35,5.849710941314697,0.2223681,-0.0913763]],[39,94.0,[12,2.5,[5,0.4591836780309677,-0.0689391,-0.1563967],[32,15.5,-0.1741251,-0.0372983]],[4,0.03061224427074194,0.3086408,[33,40.5,-0.1663547,0.1409379]]]],[45,0.5,[21,26.5,[12,3.5,[4,0.5,-0.058283,-0.1395761],[3,0.6218414604663849,-0.0488172,0.0240755]],[32,10.5,[44,14.5,0.1730545,-0.1480281],0.2749232]],[38,15.5,[11,-0.5,[1,0.8105573058128357,-0.0775827,0.3736537],[37,6.5,-0.165508,-0.0672324]],[8,0.5173410326242447,[32,19.5,-0.1888797,0.0919269],0.6132218]]],[11,-0.5,[12,0.5,[21,7.5,[10,16.5,-0.051018,0.1266225],[39,86.0,-0.1486453,-0.0417325]],[39,94.0,[0,1.0183333158493042,-0.1083664,-0.0142533],0.2186999]],[45,0.5,[0,3.038333296775818,[12,3.5,-0.1237134,-0.0315736],[23,0.5,0.1313981,-0.0288359]],[37,6.5,[51,3.5,-0.1710997,-0.1115433],[10,15.5,-0.0490906,-0.142375]]]],[9,0.6965317726135254,[37,10.5,[12,0.5,[50,2.5,-0.1214223,-0.0335426],[1,0.5959948897361755,0.0023097,-0.0510907]],[33,47.5,[8,0.3034681975841522,-0.0252748,-0.1470447],[22,-63.0,-0.0477309,0.2767522]]],[38,13.5,[11,-1.5,0.1767248,[35,6.528901815414429,-0.0903624,-0.1683522]],0.0715805]],[22,-69.0,[8,0.424855500459671,[39,70.0,[21,3.5,0.0762475,-0.0185904],[0,1.0449999570846558,-0.0079852,-0.1404054]],[19,23.5,0.2023956,0.0606199]],[9,0.6965317726135254,[22,-61.0,[14,1.5,-0.0992734,0.0899614],[50,2.5,-0.052692,0.0128519]],[44,8.5,[32,19.5,0.0658505,-0.1251887],[2,0.6485975384712219,-0.0828247,-0.1677778]]]],[3,0.6952004134654999,[13,18.5,[37,8.5,[8,0.7138728499412537,-0.0217386,-0.1214015],[35,5.864161968231201,-0.0322379,-0.1164269]],[2,0.7580705285072327,[8,0.4768786132335663,-0.0757283,0.3349288],[13,19.5,-0.1701099,-0.0774832]]],[10,11.5,[34,0.5,[2,0.793893039226532,-0.062688,0.1527826],[38,12.5,-0.1619124,-0.0625568]],[2,0.8235446810722351,[38,7.5,-0.0283426,-0.1657347],0.0805425]]],[22,-51.0,[12,10.5,[8,0.5346820950508118,[33,26.5,0.1645724,-0.0660145],[8,0.5635837912559509,0.2107059,-0.0751558]],[39,66.0,[7,0.010204081423580647,0.2307005,-0.1902953],[1,0.4652799814939499,0.180144,-0.1501288]]],[38,7.5,[53,0.5,[6,0.17346938699483871,-0.1404989,0.0929612],[8,0.3612716794013977,0.4489029,0.0486785]],[32,26.5,[9,0.1589595377445221,-0.0572246,-0.1615171],[5,0.5408163070678711,-0.1162206,0.142121]]]],[8,0.586705207824707,[8,0.5346820950508118,[6,0.09183673560619354,[8,0.15317919105291367,-0.0331215,-0.0850223],[32,28.5,0.2119728,-0.1006097]],[19,34.5,[12,3.5,0.191066,-0.088751],[53,0.5,0.2542308,-0.1700947]]],[12,3.5,[3,0.4562922865152359,[4,0.7448979616165161,-0.0112876,0.4508811],[4,0.43877550959587097,0.1406158,-0.154955]],[8,0.6560693383216858,[1,0.8368124067783356,-0.1415203,0.1271079],[1,0.39807814359664917,0.2218556,-0.0430797]]]],[39,70.0,[1,0.5941630303859711,[36,7.5,[32,16.5,0.1335028,-0.0284497],[47,0.5,0.0221546,0.6054525]],[1,0.6442534029483795,[55,0.5,-0.1028691,-0.212417],[11,-0.5,0.0104247,-0.091707]]],[0,3.0649999380111694,[0,3.0549999475479126,[2,0.8135550022125244,-0.0768681,0.0760581],[5,0.05102040804922581,-0.1065269,-0.1628206]],[2,0.7289769649505615,[50,2.5,0.0009074,-0.1578212],[2,0.7692704200744629,0.116154,-0.0215839]]]],[22,-51.0,[33,26.5,[48,1.5,0.1991974,[40,5.5,-0.0342318,-0.1573839]],[8,0.5346820950508118,[1,0.8681034445762634,-0.0605854,0.2194926],[5,0.43877550959587097,0.0577051,-0.0721753]]],[38,7.5,[46,2.5,[0,3.0649999380111694,-0.1286045,0.1072915],[15,-0.5,0.2705518,-0.1627129]],[23,5.5,[43,4.5,-0.1428248,-0.0219084],[10,10.5,0.214085,-0.111178]]]],[3,0.6952004134654999,[3,0.6851330101490021,[3,0.6749796867370605,[9,0.3208092451095581,-0.0229952,-0.0700674],[2,0.6387467682361603,-0.0256168,-0.1608816]],[13,18.5,[3,0.6948152184486389,-0.041652,0.4325385],[3,0.6859152615070343,0.4333551,0.0984342]]],[38,13.5,[33,27.5,[53,0.5,-0.0829747,0.1417714],[18,20.5,-0.1516815,-0.0702424]],[50,2.5,[1,0.6897085309028625,-0.099263,0.1936196],[36,6.5,-0.1408248,0.1634117]]]],[22,-51.0,[1,0.49901822209358215,[14,1.5,[8,0.1011560671031475,-0.0365653,-0.1243915],[39,62.0,0.221645,-0.0744206]],[1,0.4999823123216629,[3,0.5474578440189362,0.3366616,-0.1656306],[35,7.945086717605591,-0.0611619,-0.0087562]]],[38,7.5,[46,2.5,[6,0.17346938699483871,-0.1338621,0.0621042],[18,15.5,0.3035597,-0.0468982]],[43,4.5,[32,26.5,-0.1502515,-0.0286808],[49,1.5,0.1820435,-0.1184329]]]],[22,-51.0,[12,0.5,[38,14.5,[39,62.0,0.0123863,-0.1291921],[35,14.985548973083496,-0.0667862,0.1183779]],[36,7.5,[9,0.3208092451095581,-0.0190619,-0.0748462],[47,0.5,-0.0158402,0.2041656]]],[24,29.5,[39,62.0,-0.2649609,[41,0.5,-0.1076185,-0.1824267]],[2,0.6650563180446625,[2,0.6600950658321381,-0.021977,0.3282679],[33,29.5,-0.0735654,-0.1586364]]]],[39,78.0,[1,0.5959948897361755,[1,0.5691833198070526,[22,-55.0,-0.0571822,0.0596254],[1,0.5700701773166656,0.4746061,0.0520899]],[32,18.5,[2,0.6698945164680481,-0.0033976,-0.1358179],[17,2.5,-0.0846616,-0.0191246]]],[34,0.5,[2,0.7942728102207184,[33,40.5,-0.1024163,0.0256193],[10,8.5,-0.1499872,0.1829175]],[0,1.0616666674613953,[9,0.5,0.0342286,-0.1670056],[38,12.5,-0.1711449,-0.0931033]]]],[39,78.0,[15,-1.5,[35,7.939306259155273,[38,10.5,0.0241355,-0.0936279],[3,0.5616962611675262,0.3150002,-0.0041092]],[22,-69.0,[10,16.5,-0.0916654,0.1810103],[36,4.5,-0.0722701,-0.0169571]]],[0,3.378333330154419,[33,44.5,[47,0.5,-0.0738691,-0.1510796],[3,0.5886910259723663,-0.1602586,0.1680641]],[1,0.5864977836608887,[32,11.5,-0.1248507,0.1181745],[32,12.0,-0.0424569,-0.156361]]]],[3,0.6952004134654999,[13,18.5,[3,0.6940093040466309,[11,-0.5,-0.0294808,-0.072357],[10,13.5,-0.0753811,0.5361228]],[0,2.7233333587646484,[28,2.5,-0.0116642,-0.1485475],0.2040897]],[8,0.03179190680384636,[50,2.5,[3,0.8346199989318848,-0.1129384,0.3557005],[29,0.5,-0.0081452,0.1450063]],[30,0.5,[2,0.7927444279193878,-0.1351238,2.73e-05],[13,19.5,-0.0580159,-0.1595684]]]],[3,0.6952004134654999,[32,16.5,[54,0.5,[36,3.5,0.054848,-0.1170285],[1,0.6110590994358063,0.1615116,-0.1522445]],[39,78.0,[48,1.5,-0.0449641,0.0597028],[21,8.5,-0.0431995,-0.1358778]]],[9,0.03179190680384636,[50,2.5,[3,0.8346199989318848,-0.1105816,0.3905478],[20,9.5,0.0796494,-0.1039802]],[30,0.5,[2,0.7927444279193878,-0.1314197,-0.0076149],[11,-1.5,-0.034123,-0.1572946]]]],[11,-1.5,[4,0.561224490404129,[16,-1.5,[28,7.5,-0.0399298,-0.1366708],[8,0.5346820950508118,-0.0377186,0.0822288]],[9,0.3208092451095581,[9,0.3150289058685303,0.1034531,0.5984657],[12,9.5,-0.113671,0.0966275]]],[2,0.5739278495311737,[25,0.5,[15,-3.5,-8.8e-06,0.528109],[8,0.8670520186424255,-0.1142872,0.2495855]],[21,9.5,[5,0.29591837525367737,0.0804434,-0.0487249],[12,13.5,-0.0663108,0.1327774]]]],[11,-1.5,[8,0.6560693383216858,[4,0.6632652878761292,[0,2.0449999570846558,-0.0792454,-0.0021102],[35,4.494219541549683,-0.1656028,0.2661861]],[1,0.3946675807237625,[37,9.5,0.6223762,0.0892148],[38,5.5,0.2122696,-0.028865]]],[44,14.5,[21,27.0,[32,15.5,-0.1145598,-0.0414974],0.3980646],[33,45.5,[30,0.5,-0.0214967,-0.1238242],0.2249261]]],[16,-2.5,[39,62.0,[32,23.5,0.4674477,[8,0.748554915189743,-0.0762572,0.1609343]],[20,0.5,[4,0.40816326439380646,-0.1245267,0.2607025],[9,0.19653179496526718,-0.0255004,-0.143862]]],[21,26.5,[13,28.5,[8,0.586705207824707,-0.0355496,-0.072018],[0,3.3883334398269653,-0.1643997,-0.0985659]],[44,14.5,0.4648738,[3,0.817315936088562,0.1553216,-0.1553072]]]],[35,21.8843936920166,[16,-2.5,[44,4.5,[8,0.19653179496526718,-0.0168975,-0.1529869],[4,0.561224490404129,-0.0481282,0.2106957]],[22,-69.0,[8,0.424855500459671,-0.037723,0.1661344],[3,0.6952004134654999,-0.0430884,-0.0822199]]],[44,17.5,0.4743282,-0.1644605]],[3,0.8346199989318848,[11,-1.5,[34,0.5,[29,0.5,-0.0559274,0.0463041],[32,18.5,-0.1431826,0.0503075]],[32,15.5,[50,2.5,-0.1317883,-0.0014404],[32,16.5,0.0624285,-0.0592001]]],[9,0.03179190680384636,0.5446229,-0.1639538]],[35,21.8843936920166,[11,-1.5,[4,0.561224490404129,[44,14.5,-0.0475238,0.044581],[9,0.3208092451095581,0.149259,-0.0433161]],[8,0.5751445293426514,[8,0.5462427735328674,-0.052949,0.0632979],[13,4.5,0.1275688,-0.0893101]]],[9,0.03179190680384636,0.3417402,-0.1630912]],[3,0.8346199989318848,[22,-51.0,[8,0.5346820950508118,[22,-69.0,0.0688937,-0.0518752],[4,0.4591836780309677,0.0872522,-0.0350699]],[24,29.5,[15,-1.5,-0.2566872,-0.1658804],[24,34.5,0.0040709,-0.1059849]]],[44,17.5,0.2848199,-0.1638037]],[21,26.5,[11,-1.5,[8,0.6560693383216858,[44,14.5,-0.0440626,0.0390846],[1,0.3946675807237625,0.2207696,0.0303033]],[3,0.45755384862422943,[44,10.5,-0.0273816,0.4933186],[2,0.5739278495311737,-0.1134575,-0.0463697]]],[43,10.5,[2,0.7798323333263397,0.2721402,0.1187581],[44,15.5,-0.0260463,[35,20.667630195617676,-0.1367371,-0.1613376]]]],[21,26.5,[9,0.3208092451095581,[9,0.3150289058685303,[11,-0.5,-0.0225083,-0.0683177],[8,0.7167629897594452,0.1305318,0.6119541]],[33,37.5,[2,0.7573251128196716,-0.0056141,-0.0880629],[22,-51.0,-0.0993126,-0.2134828]]],[43,10.5,[48,1.5,0.2239032,-0.1356003],[44,15.5,-0.0159895,[22,-51.0,-0.1237659,-0.1601977]]]],[3,0.4763571172952652,[8,0.8699421882629395,[38,18.5,[1,0.6439962089061737,-0.071864,0.0274756],[23,2.5,0.3761156,-0.1636999]],[21,5.5,-0.0974795,0.5867006]],[24,29.5,-0.2317984,[3,0.8346199989318848,[29,0.5,-0.0495939,0.0013941],[21,28.5,0.1959977,-0.1571283]]]],[3,0.4571618586778641,[44,11.5,[44,0.5,[10,16.5,0.3732157,0.0406407],[10,12.5,-0.1414867,-0.0107442]],0.5551103],[8,0.7138728499412537,[24,33.5,[35,8.398844242095947,-0.0113459,0.1937544],[37,8.5,-0.0350712,-0.0972766]],[24,29.5,-0.2248488,[29,0.5,-0.0980158,0.0979075]]]],[13,4.5,[44,13.5,[35,5.763005971908569,[3,0.29325343668460846,0.0354845,-0.0834149],[21,9.5,0.1732877,-0.1504421]],0.3701748],[24,29.5,[0,1.0299999713897705,-0.2173197,[1,0.6643672287464142,-0.030788,-0.1578949]],[24,33.5,[3,0.6216720342636108,-0.0131142,0.1350815],[8,0.5635837912559509,-0.0343086,-0.0885426]]]],[13,4.5,[4,0.8265306353569031,[35,5.763005971908569,[3,0.29325343668460846,0.0299399,-0.0924195],[35,5.849710941314697,0.193157,-0.0756472]],0.288765],[24,29.5,[55,0.5,[1,0.6643672287464142,-0.0307833,-0.1547457],-0.2127219],[24,33.5,[3,0.6216720342636108,-0.0143325,0.1203187],[0,3.038333296775818,-0.0566285,-0.009384]]]],[3,0.4763571172952652,[44,11.5,[38,18.5,[3,0.4634574204683304,-0.0530879,0.0354358],[35,5.658959627151489,0.0371671,0.2750642]],[3,0.46301017701625824,0.2520575,0.0776434]],[21,26.5,[8,0.7138728499412537,[12,10.5,-0.0426676,0.0442581],[41,0.5,-0.0228199,-0.1154811]],[36,12.5,[48,1.0,0.1928506,-0.0715274],[30,0.5,0.0376175,-0.1561402]]]],[10,19.5,[3,0.47621679306030273,[12,1.5,[9,0.31213872134685516,0.0199862,0.2646771],[23,2.5,0.0624738,-0.0643831]],[24,29.5,-0.2082781,[21,26.5,-0.0393679,0.0780447]]],[1,0.5696660578250885,[12,3.5,[21,5.5,0.0100411,-0.1388296],[21,5.5,-0.0341957,0.3245788]],[23,2.5,[21,13.5,-0.1609836,-0.2122064],[47,0.5,-0.1174634,0.0316983]]]],[3,0.4763571172952652,[12,1.5,[9,0.31213872134685516,[8,0.008670520037412643,0.2060327,-0.0715112],0.2658874],[1,0.6499800384044647,[0,1.0183333158493042,-0.1585934,-0.0284034],[18,9.5,-0.030975,0.1601103]]],[24,29.5,-0.2024485,[22,-45.0,[30,0.5,-0.0479624,-0.0152995],[23,4.5,-0.142054,0.1051487]]]],[3,0.4763571172952652,[44,11.5,[12,0.5,[9,0.23121387511491776,-0.0730924,0.5813368],[38,18.5,-0.0289722,0.1854127]],[17,1.5,0.1800695,-0.0919497]],[9,0.7832369804382324,[30,0.5,[48,1.5,-0.0591332,0.0374115],[1,0.7174170911312103,0.0050918,-0.1000118]],[24,32.5,[1,0.8560936748981476,-0.0135135,-0.1050699],[33,38.5,-0.1594617,-0.040626]]]],[3,0.4763571172952652,[37,9.5,[5,0.03061224427074194,[0,1.0499999523162842,-0.0632627,0.1570288],[45,-0.5,-0.1415078,-0.0288385]],[5,0.561224490404129,[5,0.2551020383834839,-0.0481108,0.1091436],[2,0.5260237455368042,0.5864479,-0.0762731]]],[54,0.5,[48,1.5,[1,0.874283492565155,-0.0640055,0.2095215],[32,14.5,-0.1132988,0.0875576]],[1,0.7174170911312103,[1,0.71110400557518,-0.0108892,0.1533429],[6,0.17346938699483871,-0.0988404,0.0726549]]]],[35,5.127167701721191,[5,0.581632673740387,[35,5.060693740844727,[1,0.29804620146751404,0.1286421,-0.0637858],[9,0.14739884436130524,-0.1148984,0.1345019]],[1,0.5821114182472229,0.5017751,[31,0.5,-0.15965,-0.0260686]]],[10,19.5,[33,25.5,[6,0.0714285708963871,-0.164945,0.0070451],[35,21.748555183410645,-0.0365641,0.1666659]],[1,0.5686047077178955,[49,1.5,-0.1190989,0.2124579],[30,0.5,-0.1707039,-0.0583185]]]],[3,0.46365684270858765,[5,0.581632673740387,[4,0.7959183752536774,[3,0.4634574204683304,-0.0469436,0.1065824],0.1619443],[2,0.5313335657119751,0.3615221,[0,1.0466666221618652,-0.165623,-0.0279879]]],[47,0.5,[48,1.5,[35,8.956647396087646,-0.036123,-0.0817988],[0,2.069999933242798,0.126424,-0.040167]],[46,1.5,[36,5.5,-0.0306874,0.0669838],[51,1.5,-0.0074857,-0.1821379]]]],[9,0.5520231127738953,[8,0.5346820950508118,[4,0.6632652878761292,[49,1.5,-0.0610402,-0.0089736],[0,1.0466666221618652,0.2550352,-0.1222465]],[4,0.4591836780309677,[32,23.5,0.1585462,-0.0812192],[38,12.5,-0.0104668,-0.1278521]]],[19,37.5,[40,1.5,[15,-2.5,0.0840104,-0.1034742],[5,0.8061224520206451,0.0767503,0.5908878]],[12,0.5,[6,0.010204081423580647,0.0681085,-0.169062],[51,3.5,-0.1642394,-0.0204213]]]],[9,0.4421965330839157,[4,0.3979591876268387,[9,0.2225433513522148,[8,0.5462427735328674,-0.034864,0.1293945],[49,1.5,-0.1342312,-0.0582886]],[48,1.5,[24,40.5,0.0043158,-0.129384],[41,0.5,0.4553908,0.0888758]]],[37,2.5,[4,0.33673469722270966,[44,10.5,0.5393079,-0.0986452],[9,0.4826589524745941,-0.0435196,-0.1764576]],[0,3.0466666221618652,[8,0.650288999080658,-0.0928715,-0.0343577],[2,0.7573157548904419,0.0840324,-0.0701946]]]],[9,0.7832369804382324,[46,0.5,[1,0.7152076363563538,[1,0.71110400557518,-0.0170352,0.1356856],[29,0.5,-0.0793818,0.0455668]],[48,1.5,[2,0.6605742275714874,-0.0367477,-0.1021909],[36,2.5,0.4603842,0.0254669]]],[24,32.5,[1,0.8560936748981476,[2,0.6482422053813934,-0.017572,-0.0074384],-0.106004],[33,38.5,[16,-0.5,-0.0761034,-0.1608539],[22,-59.0,-0.0061953,-0.0512183]]]],[48,1.5,[21,26.5,[40,4.5,[47,0.5,-0.0453782,-0.0082214],[28,6.5,-0.038476,-0.1490745]],[43,11.0,0.1726702,-0.0926429]],[0,1.375,[1,0.6081063151359558,-0.171463,0.5156868],[46,2.5,[31,0.5,-0.014648,-0.1217354],[37,1.5,0.5328448,0.0253782]]]],[48,1.5,[21,26.5,[53,0.5,[41,0.5,-0.0075835,-0.0529859],[2,0.6605742275714874,-0.0368871,-0.0971444]],[1,0.43599407374858856,-0.0786538,0.1657652]],[36,1.5,0.4707409,[46,2.5,[31,0.5,0.0008883,-0.1180108],[37,1.5,0.5541494,0.0089033]]]],[1,0.622782975435257,[44,11.5,[35,9.147398471832275,[3,0.6282575130462646,-0.0336226,0.1152624],[12,4.5,-0.105543,0.0248914]],[50,1.5,[35,11.401734352111816,-0.1036132,0.3592018],[13,4.5,0.162269,-0.0041705]]],[44,1.5,[5,0.5408163070678711,[23,2.5,0.0327441,-0.1351595],[9,0.5433526039123535,0.2526357,-0.1632786]],[9,0.23410404473543167,[8,0.6069363951683044,-0.0375121,0.243648],[38,7.5,-0.0203986,-0.0848713]]]],[1,0.8051593005657196,[44,11.5,[24,40.5,[8,0.48843930661678314,-0.045321,-0.0064845],[0,1.0549999475479126,-0.0193459,-0.0985958]],[0,1.375,[2,0.6893743276596069,0.2641522,-0.1557111],[9,0.33236993849277496,0.0140912,-0.0723677]]],[37,2.5,0.1621037,[1,0.867574006319046,[12,5.5,-0.0487685,-0.1359977],[44,6.5,0.1707399,-0.1265409]]]]],"bomb":[[8,0.15317919105291367,[50,2.5,[31,0.5,[27,7.5,-0.0195672,0.206982],[50,1.5,-0.0108069,-0.1162775]],[20,9.5,[35,14.965318202972412,0.0176593,0.5262363],[23,0.5,-0.2018467,-0.0802]]],[32,15.5,[18,20.5,[39,62.0,-0.3040676,-0.2094933],[10,11.5,-0.1443724,0.1800616]],[3,0.7536702752113342,[12,10.5,-0.0831341,0.0237302],[22,-47.0,-0.1638753,0.4254441]]]],[9,0.008670520037412643,[50,2.5,[29,0.5,[28,0.5,-0.0098919,-0.1097315],[16,-0.5,0.3360115,-0.0738287]],[42,1.0,[35,10.97398853302002,-0.0883004,-0.188306],[18,20.5,0.527528,-0.1235976]]],[1,0.35290585458278656,[1,0.350322425365448,[14,1.5,-0.0589948,0.2124479],0.5364666],[32,15.5,[33,26.5,0.1146294,-0.1738139],[2,0.8096019923686981,-0.0685511,0.2442625]]]],[8,0.15317919105291367,[29,0.5,[44,23.5,[4,0.15306122601032257,-0.081593,0.0676317],[36,9.5,0.3190734,-0.1862859]],[41,0.5,[1,0.36338774859905243,0.2786971,-0.0889478],[18,19.5,0.3510995,-0.0408291]]],[32,15.5,[18,20.5,[37,1.5,-0.2552047,-0.1897303],[10,11.5,-0.1376952,0.1430839]],[3,0.7643072605133057,[12,10.5,-0.0779296,0.0172792],[35,14.982658863067627,0.6321938,-0.1583254]]]],[4,0.23469387739896774,[29,0.5,[39,94.0,[24,48.5,-0.03848,-0.1601252],0.4210607],[22,-63.0,[5,0.03061224427074194,-0.1475414,-0.3350941],[18,19.0,0.1887241,-0.0912801]]],[32,15.5,[44,5.5,[2,0.8253389000892639,-0.1575985,0.1003142],[10,12.5,-0.16863,-0.2215755]],[13,26.5,[18,15.5,-0.0497694,-0.1184418],[35,14.939306735992432,0.4344662,-0.1581173]]]],[8,0.15317919105291367,[4,0.15306122601032257,[1,0.42563915252685547,[35,15.115607261657715,-0.0357408,0.196649],[12,0.5,-0.1353327,-0.020891]],[0,2.0516666173934937,[38,11.5,0.1212986,-0.1104146],[10,9.5,-0.1153271,0.2853526]]],[37,1.5,[4,0.23469387739896774,0.1591626,[1,0.45558248460292816,0.1561217,-0.2063771]],[4,0.3979591876268387,[0,3.069999933242798,-0.1265027,0.0236335],[8,0.586705207824707,-0.0042109,-0.0796439]]]],[9,0.02601156011223793,[44,11.5,[2,0.5504273772239685,[21,9.5,-0.0253422,0.3763368],[29,0.5,-0.0932091,-0.2096947]],[29,0.5,[44,23.5,-0.0861888,0.1615046],[44,19.0,0.196238,-0.1983193]]],[32,15.5,[8,0.15317919105291367,[1,0.7310321033000946,-0.1299713,0.256806],[18,20.5,-0.1989148,-0.101697]],[2,0.8096019923686981,[18,15.5,-0.0458508,-0.1111714],[2,0.824735701084137,0.2709926,-0.1510581]]]],[8,0.15317919105291367,[4,0.15306122601032257,[39,94.0,[1,0.42563915252685547,0.0407762,-0.0675558],0.3558753],[13,10.5,[24,32.5,0.1565546,-0.073794],[18,17.0,0.211387,-0.1212464]]],[37,1.5,[27,11.5,0.1591871,[44,6.5,-0.0673949,-0.2046585]],[38,7.5,[15,-0.5,0.1045042,-0.089045],[2,0.6929583251476288,-0.0569086,-0.1220305]]]],[5,0.03061224427074194,[39,94.0,[37,1.5,[50,2.5,-0.0323503,0.2171418],[12,4.5,-0.0486116,0.1070501]],0.5268424],[32,15.5,[8,0.15317919105291367,[8,0.13294797390699387,-0.0920816,0.1787009],[18,20.5,-0.1922534,-0.0998261]],[3,0.7536702752113342,[39,62.0,-0.0197227,-0.0728604],[22,-47.0,-0.1443426,0.2209144]]]],[38,7.5,[1,0.7452825307846069,[8,0.6676300764083862,[33,32.5,-0.1867581,-0.1139944],[22,-59.0,0.1062808,-0.1176829]],[15,-0.5,[18,14.5,0.4773185,0.066173],[0,2.069999933242798,-0.1502938,0.1026424]]],[22,-51.0,[9,0.30924855172634125,[5,0.3979591876268387,-0.0396195,0.2691424],[12,10.5,-0.1002037,0.1530388]],[23,5.5,[42,4.5,-0.162125,-0.02679],[10,10.5,0.4347321,-0.1509157]]]],[24,33.5,[35,7.135838031768799,[11,-1.5,[5,0.5408163070678711,-0.0264578,0.2533675],[55,0.5,-0.067181,-0.2266882]],[1,0.8143132925033569,[32,30.5,-0.0701899,0.3976304],[39,66.0,0.6108828,0.2002279]]],[8,0.586705207824707,[8,0.5346820950508118,[8,0.15317919105291367,-0.0213316,-0.0887807],[20,1.5,0.251246,-0.0285575]],[21,15.5,[0,3.0616666078567505,-0.1028574,0.2690599],[11,-0.5,0.1389863,-0.1947658]]]],[38,7.5,[37,3.5,[21,19.5,[40,0.5,0.40603,0.161607],[28,9.0,-0.0492629,-0.1719934]],[8,0.7023121416568756,[33,32.5,-0.1873283,-0.0843276],[8,0.7138728499412537,0.2718186,-0.0801177]]],[1,0.3532904088497162,[36,9.5,[14,1.5,-0.0439751,0.1620662],0.175982],[22,-51.0,[44,23.5,-0.0597054,0.1205363],[43,4.5,-0.1457926,-0.0022677]]]],[9,0.6676300764083862,[38,10.5,[12,9.5,[9,0.33236993849277496,-0.0089781,-0.085385],[5,0.47959184646606445,-0.1104529,0.1384963]],[44,12.5,[2,0.6693992614746094,-0.070001,-0.1262616],[13,28.5,-0.0005925,-0.1764446]]],[42,4.5,[2,0.7571870684623718,[2,0.7541786134243011,-0.1399664,0.3889558],[8,0.6936416327953339,-0.215336,-0.1838164]],[44,10.5,[19,37.5,0.2421734,-0.0231867],[11,-0.5,-0.1460705,-0.1662918]]]],[9,0.6676300764083862,[1,0.7449327707290649,[1,0.5751794874668121,[1,0.5668683648109436,-0.0513856,0.093394],[2,0.7087856829166412,-0.0659722,-0.1332395]],[24,33.5,[0,1.403333306312561,-0.0822524,0.1752977],[13,26.5,-0.0576003,0.1439979]]],[42,4.5,[38,14.5,[32,29.5,-0.1756016,-0.0651535],0.1250346],[0,2.2266666889190674,[0,1.2200000286102295,-0.1651106,0.1849945],[1,0.7846457362174988,-0.1535305,-0.1658058]]]],[1,0.3532904088497162,[35,15.257225513458252,[8,0.6791907548904419,[5,0.15306122601032257,0.0220955,-0.143065],[35,6.39595365524292,0.2236434,-0.149567]],0.1536894],[35,9.73699426651001,[3,0.658202588558197,[38,10.5,-0.0160774,-0.0741052],[19,35.5,-0.0877224,0.3508037]],[8,0.16473988443613052,[38,16.5,-0.0226576,-0.1969749],[32,15.5,-0.1709069,-0.0846482]]]],[3,0.6749796867370605,[48,1.5,[1,0.8855208158493042,[36,5.5,-0.0597854,0.0324001],[0,1.7266666293144226,0.3398563,-0.146604]],[19,31.5,[21,9.5,-0.0583905,0.2490988],[8,0.017341040074825287,0.1384235,-0.092589]]],[45,0.5,[24,46.5,[12,4.5,-0.1191894,0.0131089],[50,2.5,-0.0773179,0.0917961]],[10,10.5,[30,0.5,-0.0536557,-0.1655133],[20,3.5,-0.2147407,-0.1758935]]]],[10,19.5,[18,15.5,[10,11.5,[10,10.5,-0.0549205,-0.1355766],[48,1.5,-0.0361336,0.1185949]],[10,11.5,[8,0.33236993849277496,0.0026549,-0.1133559],[1,0.803477019071579,-0.1316346,-0.0087482]]],[11,-0.5,[2,0.6419287323951721,[37,10.5,-0.1242319,0.1688706],[12,3.0,-0.1460585,0.298255]],[32,29.5,[5,0.6020408272743225,-0.1669086,-0.20932],[3,0.47401316463947296,-0.1343632,-0.0309069]]]],[35,9.696531772613525,[35,7.9219653606414795,[48,1.5,[1,0.8836507797241211,-0.0707996,0.2693807],[35,7.150288820266724,0.1654212,-0.1339273]],[3,0.5615307092666626,[2,0.5982980728149414,-0.1402841,0.3245286],[3,0.6599574089050293,-0.0398496,0.4839765]]],[36,4.5,[32,26.5,[48,1.5,-0.144063,0.0458995],[40,3.5,-0.0687441,0.1968203]],[4,0.7448979616165161,[5,0.03061224427074194,0.0035324,-0.0877767],[39,78.0,0.3257221,-0.167159]]]],[9,0.6676300764083862,[45,0.5,[44,9.5,[24,40.5,-0.0436959,-0.1093234],[39,58.0,0.1110511,-0.0273796]],[7,0.010204081423580647,[11,-0.5,-0.0632158,-0.1651499],[10,14.5,-0.0966234,0.1997744]]],[44,9.5,[17,3.5,[24,33.5,-0.0576544,-0.1486982],[0,1.2200000286102295,-0.1408,0.1753479]],[2,0.6485975384712219,[3,0.5268615186214447,-0.1431211,-0.0376294],[0,1.7233332991600037,-0.1246475,-0.1864632]]]],[9,0.6676300764083862,[32,8.5,[45,-0.5,0.0581427,[41,2.5,-0.1854738,-0.0609763]],[36,5.5,[2,0.6733534932136536,-0.0428498,-0.1192437],[50,2.5,-0.0499016,0.0682895]]],[19,37.5,[2,0.7796091437339783,[38,14.5,-0.1242237,0.1542969],0.162511],[24,44.5,[9,0.6849710941314697,-0.1919436,-0.1610105],0.0416114]]],[45,0.5,[10,19.5,[23,5.5,[9,0.33236993849277496,-0.0304224,-0.0722908],[10,10.5,0.2227863,-0.0151772]],[3,0.3839888274669647,0.0492899,[12,3.5,-0.164642,-0.07879]]],[3,0.6748394668102264,[37,2.5,[9,0.3786127269268036,0.1614438,-0.1204828],[21,9.5,-0.0509384,-0.1339923]],[50,1.5,[3,0.7267857193946838,-0.0847335,-0.0029957],[45,2.5,-0.1732247,-0.0041269]]]],[45,0.5,[9,0.33236993849277496,[8,0.5346820950508118,[2,0.7938863635063171,-0.0582718,0.1317444],[22,-57.0,-0.0525504,0.1244084]],[12,11.5,[38,17.5,-0.0877618,0.0876421],[4,0.5408163070678711,-0.1897421,0.09177]]],[11,-0.5,[37,2.5,[18,14.5,0.1558673,-0.1088021],[38,15.5,-0.0822093,0.068123]],[37,6.5,[8,0.4393063634634018,-0.1791325,-0.1382196],[21,10.5,-0.0480467,-0.1274188]]]],[22,-51.0,[36,5.5,[2,0.6731608808040619,[4,0.3979591876268387,-0.0721832,-0.0218088],[10,7.5,0.1584987,-0.1221946]],[50,2.5,[4,0.6836734712123871,-0.0620362,0.3151102],[24,40.0,0.4183028,0.0328972]]],[38,7.5,[46,2.5,[6,0.17346938699483871,-0.1477936,0.1965648],[5,0.5,0.1528007,-0.0398217]],[23,5.5,[2,0.5172506272792816,-0.2770465,-0.1230503],[39,70.0,0.1973598,-0.147662]]]],[45,0.5,[9,0.33236993849277496,[8,0.5346820950508118,[4,0.47959184646606445,-0.0579765,0.0746322],[11,-0.5,0.0772985,-0.0925196]],[33,37.5,[38,14.5,-0.0601847,0.2228593],[10,15.5,-0.1481711,-0.0510388]]],[11,-0.5,[8,0.008670520037412643,[36,6.5,-0.0314787,0.1635538],[1,0.8105573058128357,-0.0699887,0.1452858]],[32,24.5,[50,1.5,-0.0701246,-0.1699814],[10,13.5,-0.0494189,-0.1138991]]]],[45,0.5,[48,1.5,[21,26.5,[24,40.5,-0.0405837,-0.0872039],[1,0.43599407374858856,-0.1645907,0.2655831]],[0,1.375,[9,0.3439306318759918,0.0248268,0.567348],[12,2.5,-0.0584268,0.0780923]]],[3,0.6748394668102264,[24,40.5,[32,16.5,0.1967192,-0.0829672],[4,0.11224490031599998,0.1188066,-0.0652113]],[10,10.5,[22,-53.0,-0.0203286,-0.1586295],[11,-0.5,-0.1362835,-0.1768225]]]],[48,1.5,[27,11.5,[33,26.5,0.2051867,[12,3.5,-0.0511124,0.0228389]],[24,40.5,[21,13.5,-0.0598655,0.0599687],[0,1.0549999475479126,0.0458518,-0.1493809]]],[36,1.5,0.594227,[32,14.5,[2,0.6996396481990814,0.1405741,-0.1418123],[39,66.0,0.1411895,-0.0111769]]]],[22,-51.0,[48,1.5,[21,24.5,[9,0.5578034520149231,-0.0481659,-0.112938],[50,2.5,-0.1057312,0.1675846]],[36,1.5,0.5285095,[39,62.0,0.1983063,-0.0244552]]],[38,7.5,[6,0.17346938699483871,[46,2.5,-0.1431647,0.0677292],[38,5.5,0.6210102,-0.0459725]],[32,26.5,[3,0.4878784418106079,-0.2708601,-0.1271429],[12,6.5,0.2785139,-0.0658291]]]],[48,1.5,[9,0.30924855172634125,[8,0.48843930661678314,[27,11.5,-0.0264485,-0.1011575],[24,36.5,-0.0588342,0.1291753]],[12,4.5,[22,-69.0,0.3137214,-0.1179835],[0,0.038333334028720856,0.1189095,-0.0593792]]],[46,2.5,[45,-0.5,[4,0.03061224427074194,-0.1505361,0.1007883],[32,12.5,-0.1706969,-0.0733247]],[38,14.5,[5,0.47959184646606445,-0.1146714,0.1439188],[37,1.5,0.5790077,0.2118259]]]],[48,1.5,[6,0.17346938699483871,[3,0.668701559305191,[13,17.5,-0.0492636,0.2869606],[5,0.0714285708963871,-0.0300329,-0.1289368]],[38,5.5,0.4633935,[6,0.2551020383834839,0.0778409,-0.1651999]]],[46,2.5,[19,31.5,[37,7.5,0.0698883,0.5024332],[22,-53.0,-0.0427566,-0.131678]],[37,1.5,[13,15.5,-0.0298712,0.6007283],[36,2.5,0.3078755,-0.0145917]]]],[8,0.15317919105291367,[27,9.5,[18,8.5,[44,5.0,0.349451,-0.1643617],[28,7.5,-0.0506357,0.0689114]],[3,0.6947092115879059,[13,15.5,0.0530763,0.5604011],[24,44.0,-0.1696916,0.1358885]]],[32,15.5,[2,0.8252294361591339,[39,86.0,-0.1647554,-0.0772911],[33,27.5,-0.1689299,0.168196]],[8,0.338150292634964,[21,17.5,-0.1108012,0.0719105],[32,16.5,0.118594,-0.0503883]]]],[48,1.5,[4,0.23469387739896774,[22,-53.0,[8,0.3843930661678314,-0.0472233,0.1600479],[20,2.5,0.5709214,0.0354439]],[37,1.5,[1,0.7901222109794617,-0.1740749,0.1276186],[8,0.34971098601818085,-0.1135226,-0.0421306]]],[0,2.069999933242798,[38,14.5,[19,31.5,0.1529263,-0.0439707],[38,15.5,0.3021981,-0.1153779]],[30,0.5,[15,-3.5,0.0906956,-0.0469261],[21,11.5,-0.0230663,-0.1611208]]]],[48,1.5,[27,11.5,[22,-53.0,[8,0.3843930661678314,-0.0466541,0.1650595],[20,2.5,0.5758168,0.0264165]],[24,40.5,[21,13.5,-0.0544633,0.0516561],[0,1.0549999475479126,0.0490524,-0.1345016]]],[46,2.5,[45,-0.5,[9,0.650288999080658,0.0007626,0.2197954],[32,12.5,-0.1674161,-0.0629016]],[38,14.5,[5,0.47959184646606445,-0.1007236,0.1294806],[38,15.5,0.2405362,-0.1117184]]]],[8,0.15317919105291367,[8,0.1416184976696968,[2,0.5424488186836243,[29,0.5,-0.001139,0.3110185],[10,12.5,-0.0291623,-0.0819212]],[46,3.5,[44,8.5,-0.1553414,0.1805244],0.4149503]],[8,0.29190751910209656,[49,1.5,[24,36.5,-0.0710259,-0.1491566],[12,8.5,-0.0542266,0.1837344]],[22,-69.0,[39,70.0,0.5427665,0.0048019],[9,0.30924855172634125,-0.0136773,-0.0631636]]]],[22,-69.0,[27,14.5,[48,0.5,[21,3.5,0.1111011,-0.0289028],-0.1652932],[35,5.849710941314697,0.4765273,-0.110448]],[22,-61.0,[15,-2.5,[18,8.5,0.2535585,-0.0256261],[19,36.5,-0.081077,-0.1450877]],[38,14.5,[39,78.0,-0.0353225,-0.0942006],[21,15.5,-0.0433266,0.1080701]]]],[39,78.0,[21,14.5,[22,-69.0,[4,0.33673469722270966,-0.0294214,0.4068242],[1,0.5805083811283112,-0.0233021,-0.0613322]],[3,0.6942602097988129,[41,1.5,0.05877,0.2687226],[27,3.5,-0.0043689,-0.1071105]]],[38,13.5,[19,39.5,[1,0.31272803246974945,0.1465261,-0.1384784],[4,0.6224489808082581,-0.0767201,0.2754306]],[22,-61.0,[29,0.5,-0.0737758,-0.1890131],[54,0.5,-0.021062,0.1033134]]]],[9,0.23410404473543167,[8,0.5346820950508118,[4,0.6632652878761292,[22,-69.0,0.1895203,-0.0434942],0.1807371],[10,13.5,[23,1.5,0.4233019,0.0217902],[1,0.6488112807273865,-0.1523363,0.0905824]]],[48,1.5,[24,29.5,[37,6.5,-0.2578822,-0.1304055],[19,27.5,-0.018278,-0.0755877]],[8,0.37283237278461456,[9,0.2745664715766907,-0.0874039,0.1620489],[22,-51.0,0.0055348,-0.1517986]]]],[5,0.2755102068185806,[5,0.2551020383834839,[3,0.6364972591400146,[22,-69.0,0.1584072,-0.0695375],[35,9.612716674804688,0.2663163,-0.0328218]],[4,0.4183673560619354,[49,2.5,-0.1231387,0.1406597],[32,20.5,0.498104,0.0402263]]],[38,16.5,[38,10.5,[32,17.5,-0.1504767,-0.0262025],[32,16.5,0.027143,-0.1082535]],[1,0.5648595988750458,[3,0.6674688160419464,-0.1221801,0.0876985],[4,0.704081654548645,0.2325741,-0.1699509]]]],[22,-69.0,[35,5.849710941314697,[35,5.156069278717041,[4,0.1428571455180645,0.0925037,-0.1501195],0.3794184],[24,41.5,[5,0.19387755542993546,-0.1695683,-0.0243319],[2,0.5896357297897339,-0.0029656,-0.0161266]]],[9,0.23410404473543167,[8,0.5346820950508118,[46,0.5,-0.0664955,-0.0098788],[12,1.5,0.5417768,0.0169475]],[24,29.5,[23,4.5,-0.2541928,-0.1320267],[24,33.5,-0.0025585,-0.0648364]]]],[22,-51.0,[22,-55.0,[2,0.6902745068073273,[22,-69.0,0.1117474,-0.0570007],[35,9.618496894836426,0.1768667,-0.0556118]],[17,1.5,[2,0.6278386414051056,-0.0299844,0.4039113],[46,3.5,-0.0296103,0.0718691]]],[24,29.5,[24,25.5,-0.0295935,[21,3.5,-0.2493817,-0.1667257]],[38,7.5,[9,0.6329479813575745,0.0324366,-0.1301927],[2,0.6328199505805969,0.0105225,-0.1139804]]]],[9,0.23410404473543167,[1,0.6505537927150726,[24,40.5,[2,0.6890037953853607,-0.0352045,0.1756974],[9,0.10693641379475594,-0.0411021,-0.146765]],[37,1.5,[5,0.10204081982374191,-0.0742989,0.630321],[8,0.5462427735328674,-0.0220152,0.153529]]],[24,29.5,[32,31.0,-0.2306796,[31,0.5,-0.1454624,-0.0435492]],[24,33.5,[35,8.398844242095947,-0.0276689,0.1538559],[8,0.5635837912559509,-0.0325315,-0.0928678]]]],[22,-51.0,[3,0.639134556055069,[4,0.3979591876268387,[22,-69.0,0.0906381,-0.0730085],[4,0.4591836780309677,0.0675675,-0.0434176]],[35,9.696531772613525,[10,18.5,0.0432521,0.5329135],[20,2.5,0.1056535,-0.0371076]]],[6,0.13265306502580643,[0,1.028333306312561,[13,12.0,-0.2109264,-0.0907553],[32,30.5,-0.0833693,0.0792213]],[38,5.5,0.2198537,[10,10.5,0.1244209,-0.1429438]]]],[9,0.23410404473543167,[1,0.6505537927150726,[32,8.5,[35,21.76300621032715,-0.17199,0.041033],[1,0.6220203936100006,-0.026088,-0.1150325]],[37,1.5,[5,0.10204081982374191,-0.058454,0.3716702],[8,0.5462427735328674,-0.0210984,0.134594]]],[48,1.5,[24,29.5,[45,-0.5,-0.2211522,-0.0488429],[24,33.5,-0.0069255,-0.0657137]],[34,0.5,[1,0.6081063151359558,-0.0575897,0.1649607],[29,0.5,-0.0950463,0.0765375]]]],[39,78.0,[32,20.5,[5,0.2755102068185806,[8,0.4855491369962692,0.0089804,0.2642039],[47,0.5,-0.0723012,0.0501372]],[38,18.5,[11,-1.5,-0.01647,-0.0593137],[2,0.594301849603653,0.2154919,-0.0712565]]],[21,24.5,[35,15.456647396087646,[3,0.7431744337081909,-0.079597,0.0879056],[1,0.7529635429382324,-0.1669935,0.1080285]],[39,90.0,[37,1.5,0.1571998,-0.1572702],[2,0.8011271357536316,0.2306319,-0.1664884]]]],[22,-51.0,[1,0.4845736175775528,[1,0.35387930274009705,[1,0.3517367094755173,-0.0289622,0.1952393],[9,0.0202312134206295,-0.0095644,-0.0939035]],[22,-61.0,[2,0.541981428861618,-0.0124758,-0.1009538],[3,0.6390269100666046,-0.0272607,0.0266367]]],[38,7.5,[21,9.5,[50,1.5,-0.0645032,-0.1426793],[32,17.5,-0.1402169,0.0636624]],[24,29.5,[21,4.5,-0.228628,-0.1511843],[29,0.5,-0.1006317,0.0433202]]]],[0,1.0666667222976685,[1,0.8681034445762634,[1,0.5715749263763428,[33,40.5,0.0335453,-0.0651528],[37,6.5,-0.1089692,-0.0393236]],0.2061198],[3,0.6952004134654999,[32,17.5,[44,5.5,-0.173649,0.0671367],[10,16.5,-0.0440399,0.0372537]],[9,0.03179190680384636,[35,21.8843936920166,-0.0326912,0.3606875],[45,-0.5,0.0661414,-0.1072497]]]],[0,1.0666667222976685,[1,0.8681034445762634,[1,0.5715749263763428,[1,0.4980761706829071,-0.0730115,0.0205673],[37,6.5,-0.1060436,-0.0384368]],0.1853094],[1,0.5667340457439423,[1,0.48883888125419617,[9,0.10693641379475594,0.0094883,-0.0829727],[24,41.5,-0.0653148,-0.1400669]],[5,0.29591837525367737,[8,0.5433526039123535,0.0047198,0.1695806],[1,0.5777696073055267,0.1566825,-0.0463099]]]],[37,10.5,[2,0.43653450906276703,[17,0.5,[38,10.0,0.2162679,-0.0770113],[45,-0.5,-0.1283464,-0.0050913]],[0,1.0666667222976685,[1,0.5715749263763428,-0.0184327,-0.0801452],[39,78.0,-0.0043098,-0.0575171]]],[15,-3.5,[2,0.4996749609708786,0.2470515,-0.0871588],[46,0.5,[33,47.5,-0.1381511,-0.0065071],[19,33.5,-0.0142798,-0.1307431]]]],[0,1.0666667222976685,[2,0.6274585723876953,[2,0.626524955034256,[38,10.5,-0.0152121,-0.0757602],[9,0.323699414730072,0.3358073,-0.1355386]],[14,2.5,[19,40.5,-0.104404,-0.0109853],0.0944352]],[1,0.5667340457439423,[2,0.7721744775772095,[2,0.7689884603023529,-0.0500189,0.1521188],[2,0.8180972337722778,-0.164421,-0.0177417]],[21,13.5,[1,0.5959948897361755,0.0749227,-0.0442037],[18,15.5,0.095663,-0.0200388]]]],[51,1.5,[2,0.6274585723876953,[2,0.626524955034256,[3,0.5627218782901764,-0.0271093,-0.0891965],[6,0.020408162847161293,0.5719985,0.1047891]],[0,1.0416666269302368,[10,11.5,-0.099699,0.0217449],[39,74.0,-0.1190315,-0.0418127]]],[30,0.5,[22,-61.0,[16,-2.5,0.1559651,-0.0720604],[2,0.6695383787155151,0.0353906,-0.0247602]],[6,0.17346938699483871,[13,4.5,0.1587876,-0.0658933],[10,13.5,-0.1389043,0.169915]]]],[9,0.3208092451095581,[9,0.3150289058685303,[35,21.8843936920166,[32,8.5,-0.1684706,-0.0209052],0.2517636],[37,8.5,[31,0.5,-0.1421836,-0.0543758],0.5562802]],[33,37.5,[33,35.5,[39,58.0,0.0112332,-0.0752831],[31,0.5,0.1314324,-0.0314117]],[10,15.5,[53,0.5,-0.1501851,-0.0652917],[15,-1.5,0.0436105,-0.0831475]]]],[35,21.8843936920166,[22,-51.0,[32,11.5,[1,0.35603415966033936,0.0760031,-0.1538944],[32,16.5,0.0199853,-0.0299324]],[24,29.5,[53,0.5,-0.2003241,-0.0279628],[14,0.5,-0.0999152,-0.0218061]]],[8,0.03179190680384636,0.4448694,-0.165638]],[3,0.8346199989318848,[22,-51.0,[39,78.0,[3,0.7754249572753906,-0.0200284,0.3342625],[44,23.5,-0.0658135,0.1047415]],[32,26.5,[2,0.530059278011322,-0.2024543,-0.0725057],[13,13.5,-0.0552401,0.1349966]]],[21,28.5,0.4906003,[3,0.8445970416069031,-0.1667473,0.0081039]]],[35,21.8843936920166,[22,-51.0,[2,0.794312596321106,[39,78.0,-0.0203633,-0.061844],[4,0.3163265287876129,0.3844061,-0.0603386]],[38,7.5,[21,9.5,-0.0966511,0.028965],[32,26.5,-0.0978271,-0.0171149]]],[9,0.03179190680384636,0.3661419,-0.163921]],[21,23.5,[40,4.5,[21,14.5,[35,12.147398948669434,-0.0363422,0.0946048],[39,70.0,0.0734682,-0.031499]],[18,19.0,[0,1.0483332872390747,-0.0456289,-0.1550069],[10,11.5,-0.0009054,-0.1424743]]],[13,26.5,[18,22.0,[9,0.014450866729021072,0.127173,-0.1213459],0.5759497],[39,90.0,[36,13.5,-0.1376655,0.0780189],[2,0.799206018447876,0.2694838,-0.1674096]]]],[3,0.7764851748943329,[3,0.6952004134654999,[3,0.6807091236114502,[3,0.6749796867370605,-0.0283027,-0.135849],[3,0.6811880469322205,0.5936598,0.0239437]],[10,12.5,[1,0.4513052701950073,0.0640288,-0.0485021],[3,0.698295384645462,0.075666,-0.1475966]]],[3,0.7774280905723572,0.6013847,[39,90.0,[36,13.5,-0.1219808,0.0769969],[15,-2.5,-0.007589,0.2317327]]]],[3,0.7764851748943329,[35,7.9219653606414795,[5,0.5408163070678711,[3,0.5014340281486511,-0.0245647,-0.0733541],[9,0.41329479217529297,0.2056749,-0.0145991]],[2,0.6364636719226837,[35,12.147398948669434,0.0015573,0.5815833],[1,0.5605208277702332,-0.0749177,-0.0129732]]],[3,0.7774280905723572,0.5805961,[39,90.0,[37,1.5,-0.0207873,-0.1266322],[44,15.5,0.2329972,-0.0312175]]]],[21,23.5,[35,7.9219653606414795,[38,10.5,[4,0.581632673740387,-0.0464088,0.0143635],[0,1.0299999713897705,-0.1513159,-0.0477515]],[2,0.6364636719226837,[35,12.147398948669434,0.0003775,0.4962721],[1,0.5605208277702332,-0.0755572,-0.0115326]]],[46,3.5,[41,2.5,[27,1.5,0.0132251,-0.1269853],[2,0.7725214660167694,0.1996991,-0.1047384]],0.3343324]],[32,16.5,[36,3.5,[24,42.5,[8,0.5462427735328674,-0.0823794,0.1569808],[21,11.5,0.3723376,0.0686609]],[19,45.5,[22,-57.0,0.0346252,-0.1016095],[1,0.6580876410007477,0.0089409,0.226412]]],[9,0.7890173196792603,[33,31.5,[6,0.010204081423580647,0.0681499,-0.0516077],[37,1.5,0.0419152,-0.0380921]],[53,0.5,[32,29.5,-0.1666676,-0.0543225],[43,1.5,-0.0096215,-0.1097115]]]],[21,23.5,[46,1.5,[11,-1.5,[4,0.561224490404129,-0.0334415,0.1159899],[9,0.3959537595510483,-0.0713928,-0.0190863]],[9,0.09537572041153908,[9,0.03179190680384636,-0.025706,0.1154191],[1,0.7440020143985748,-0.0393243,0.0118482]]],[46,3.5,[41,2.5,[44,23.5,-0.0887754,0.0715949],[2,0.7725214660167694,0.1770856,-0.1005523]],0.2408673]],[32,16.5,[44,5.5,[39,66.0,[8,0.16473988071084023,0.5531529,-0.1613487],[11,-2.5,0.1392344,-0.1240801]],[3,0.6862543821334839,[3,0.6801434457302094,0.0382958,0.2460545],[19,45.5,-0.1198031,0.0757176]]],[53,0.5,[11,-1.5,[8,0.6560693383216858,-0.0378417,0.1572637],[5,0.5204081535339355,-0.0760558,-0.0096469]],[21,15.5,[19,27.5,0.0015978,-0.0409528],[37,1.5,0.1922117,-0.0134478]]]],[46,1.5,[9,0.6965317726135254,[2,0.7550833225250244,[11,-1.5,-0.0071111,-0.0564303],[2,0.7563300132751465,0.5943842,0.0091527]],[41,0.5,[2,0.7560620605945587,-0.0846917,0.1858216],[32,29.5,-0.1576527,-0.0759031]]],[35,15.997110366821289,[9,0.09537572041153908,[9,0.03179190680384636,-0.0233091,0.094152],[22,-55.0,-0.0438362,0.0014159]],[2,0.7882906496524811,[40,6.5,0.0364985,-0.1054931],0.2433984]]],[32,16.5,[38,10.5,[19,46.5,[37,3.5,-0.1505861,-0.0947184],[1,0.47200000286102295,-0.1370688,0.1339942]],[8,0.5462427735328674,[46,2.5,-0.0307027,0.0922097],[8,0.5635837912559509,0.3559508,0.0535608]]],[46,1.5,[41,0.5,[4,0.561224490404129,-0.0515676,0.0452081],[24,29.5,-0.1856172,-0.0560875]],[9,0.14739884436130524,[21,14.5,-0.0167739,0.0788171],[41,0.5,-0.04884,0.0076724]]]],[13,17.5,[19,43.5,[21,15.5,[37,10.5,-0.0218935,-0.0606409],[1,0.6158753633499146,-0.0631469,0.1133301]],[29,0.5,[4,0.3571428656578064,-0.0325552,-0.1365281],[1,0.5915096700191498,-0.2218952,-0.0061369]]],[20,3.5,[39,78.0,[9,0.5173410326242447,0.143396,0.3981118],[10,11.5,-0.0037578,-0.1651296]],[19,44.5,[6,0.17346938699483871,-0.0543855,0.1287647],[44,9.5,0.1431738,-0.0046372]]]],[32,16.5,[38,10.5,[19,46.5,[24,46.5,-0.1201236,-0.0370926],[1,0.47200000286102295,-0.123952,0.1235832]],[8,0.5462427735328674,[37,3.5,0.0502531,-0.0447114],[4,0.43877550959587097,0.2254526,-0.0765663]]],[46,1.5,[11,-1.5,[8,0.6560693383216858,-0.0359641,0.1165698],[38,17.5,-0.059838,0.083506]],[21,14.5,[19,27.5,0.0065713,-0.0352164],[18,15.5,0.1041832,-0.0200555]]]],[46,0.5,[9,0.6965317726135254,[2,0.7550833225250244,[39,70.0,-0.0224352,-0.0678757],[2,0.7597930729389191,0.261831,-0.014825]],[41,0.5,[4,0.7448979616165161,-0.1295006,0.1561086],[11,-0.5,-0.0691947,-0.1556832]]],[2,0.7928009927272797,[9,0.09537572041153908,[9,0.03179190680384636,-0.0139072,0.0714233],[2,0.6695383787155151,-0.0045741,-0.0510155]],[8,0.36994218826293945,0.1987047,[2,0.7985242009162903,0.1002417,-0.1017976]]]]],"delete":[[1,0.8855208158493042,[8,0.15317919105291367,[8,0.1416184976696968,-0.0081023,0.1164788],[32,15.5,-0.1578141,-0.0320035]],[3,0.5449448227882385,0.4150034,[21,11.5,-0.0154563,-0.1439022]]],[24,29.5,[2,0.49547553062438965,[29,0.5,0.0119482,-0.2200639],[2,0.511018693447113,-0.2732574,-0.10951]],[1,0.867574006319046,[23,5.5,-0.029274,0.2502765],[8,0.6994219720363617,0.2666874,-0.0657992]]],[1,0.867574006319046,[22,-51.0,[14,2.5,-0.0239647,0.1444431],[2,0.5550812780857086,-0.2023332,-0.0559958]],[36,2.5,[54,0.5,-0.1359763,-0.0259558],[24,36.0,0.3633906,0.0311759]]],[22,-51.0,[12,10.5,[9,0.014450866729021072,0.0103317,-0.0312364],[5,0.5,-0.0385703,0.2598357]],[23,5.5,[0,1.028333306312561,-0.2259251,-0.0576609],[14,1.5,0.3022324,-0.0681253]]],[24,29.5,[22,-51.0,[29,0.5,-0.0029413,-0.1875643],[55,0.5,-0.0620718,-0.2416288]],[23,5.5,[2,0.7699856460094452,-0.0228004,-0.0856941],[10,11.0,0.2720743,-0.0713231]]],[22,-51.0,[12,10.5,[8,0.15317919105291367,-0.003783,-0.0347828],[32,28.5,0.202455,-0.0396679]],[24,29.5,[45,-0.5,-0.2362936,-0.0534381],[23,5.5,-0.0635187,0.1723312]]],[8,0.15317919105291367,[9,0.1416184976696968,[20,9.5,-0.0046635,-0.09892],[48,0.5,-0.0261236,0.2632185]],[37,1.5,[15,-3.5,0.0127033,-0.1750195],[9,0.8410404622554779,-0.03189,-0.2069206]]],[24,29.5,[2,0.49547553062438965,[2,0.3400048613548279,-0.2342006,-0.0143866],[55,0.5,-0.0627097,-0.2334185]],[2,0.7046301662921906,[12,10.5,-0.0225859,0.0342073],[10,12.5,-0.0286478,-0.1053068]]]]};
const squareId=CATALOG.findIndex(p=>p.size===9);
function featuresV3(s,ref,ctx){
 const x=styleFeatures(s,ref),{lo,hi}=s;
 const rows=Array.from({length:8},(_,i)=>((i<4?lo:hi)>>>((i%4)*8))&255);
 let concave=0,convex=0,symmetry=0,wide=0,flat=0;
 for(let r=0;r<8;r++){
  const row=rows[r];
  if(r<7){
   const next=rows[r+1];
   if(row===next)flat++;
   for(let c=0;c<7;c++){
    const n=POP8[(row>>c)&3]+POP8[(next>>c)&3];
    if(n===3)concave++;
    if(n===1)convex++;
   }
  }
  if(r<6)wide+=Number(LONG_ZERO[row|rows[r+1]|rows[r+2]]>=4);
  for(let c=0;c<8;c++){
   symmetry+=Number(((row>>c)&1)===((row>>(7-c))&1));
   symmetry+=Number(((row>>c)&1)===((rows[7-r]>>c)&1));
   if(r<5&&c<6&&!(((row|rows[r+1]|rows[r+2]|rows[r+3])>>c)&7))wide++;
  }
 }
 const sq=CATALOG[squareId];
 let twos=0,openAfter=0;
 for(let k=0;k<sq.lo.length;k++){
  if((lo&sq.lo[k])||(hi&sq.hi[k]))continue;
  applyMask(lo,hi,sq.lo[k],sq.hi[k],sq.rows[k],sq.cols[k]);
  if(Z3.some(m=>free(PL_LO,PL_HI,m)))twos++;
  if(zones3(PL_LO,PL_HI))openAfter++;
 }
 const old=ctx.start,path=pathOf(s),aid=path.find(a=>a.type!=='piece');
 const destroyed=pc32(old.lo&~lo)+pc32(old.hi&~hi);
 const pivot=aid?path.indexOf(aid):-1;
 const before=pivot>0?path[pivot-1]:old;
 const mask=aid?.type==='bomb'?HELP_MASKS[aid.r*8+aid.c]:null;
 const blast=mask?pc32(before.lo&mask.lo)+pc32(before.hi&mask.hi):0;
 const cleared=path.map(a=>POP8[a.rows]+POP8[a.cols]);
 Object.assign(s.v2,{twos,openAfter});
 return x.concat([concave,convex,symmetry,wide,flat,twos,openAfter,destroyed,pivot,blast,
  cleared[0],cleared.at(-1),Math.max(...cleared),s.streak,s.lines,Number(twos>0),
  Number(ctx.aid==='bomb'),Number(ctx.aid==='single'),Number(ctx.aid==='delete')]);
}
// Retain the first best continuation on tray one without inspecting tray two.
function twoTrayV3(s,cfg){
 const count=cfg.samples/2,trays=mcSamples(cfg.samples);
 let passed=0;
 for(let i=0;i<count;i++){
  const end={capture:true,points:0};
  if(bestOutcome(s.lo,s.hi,trays[i],cfg.budget,end)<1)continue;
  if(bestOutcome(end.lo,end.hi,trays[i+count],cfg.budget)>=1)passed++;
 }
 s.v2.twoTray={passed,count};
}
function rankV3(s,ref,ctx){
 const x=featuresV3(s,ref,ctx);

 let score=0;
 for(const tree of V3_MODEL[ctx.aid]){
  let node=tree;
  while(Array.isArray(node))node=x[node[0]]<=node[1]?node[2]:node[3];
  score+=node;
 }
 return score;
}
function chooseV2(list){
 return list.sort((a,b)=>b.tier-a.tier||b.style-a.style||b.v2.value-a.v2.value||b.score-a.score||b.streak-a.streak)[0];
}
function pickV2(finals,ctx){
 // A completed tray always qualifies. A clear beats every non-clearing layout.
 const pool=[];
 let highest=-1;
 for(const s of finals){
  if(!s.linePts&&highest>=4)continue;
  const fits=m=>free(s.lo,s.hi,m);
  s.tier=(s.linePts?4:0)+Number(Z3.some(fits))+Number(H5.some(fits))+Number(V5.some(fits));
  if(s.tier<highest)continue;
  if(s.tier>highest){highest=s.tier;pool.length=0;}
  pool.push(s);
 }
 for(const s of pool){
  s.v2=layoutV2(s.lo,s.hi);
  s.quick=s.v2.shape+.00045*cheapOpen(s.lo,s.hi);
 }
 if(!pool.length)return null;
 pool.sort((a,b)=>b.quick-a.quick||b.score-a.score);
 const screened=pool.slice(0,320);
 // Compare with the classic points-first choice within the same tier.
 const ref=chooseAmong(screened,"score");
 for(const s of screened){
  const v=Object.assign(s.v2,spaceV2(assess(s.lo,s.hi)));
  s.style=scoreStyle(s,ref,ctx.aided);
  if(ctx.v3)s.adjustment=rankV3(s,ref,ctx);
 }
 screened.sort((a,b)=>b.style-a.style||b.score-a.score);
 const shortlist=screened.slice(0,ctx.v2.count);
 if(ctx.v3){
  const ranked=screened.slice().sort((a,b)=>(b.style+b.adjustment)-(a.style+a.adjustment));
  for(const s of ranked.slice(0,4))if(!shortlist.includes(s))shortlist.push(s);
 }
 for(const s of shortlist){
  const v=s.v2,n=s.next=nextTurnStats(s.lo,s.hi,ctx.v2);
  v.survival=n.placeable/n.samples;
  v.capacity=.15*v.fit+.15*v.slots+(.30*n.placeable+.25*n.chain+.15*n.chain2)/n.samples;
  v.value=.55*v.shape+.30*v.openness+.15*v.capacity;
  s.style+=.15*v.capacity;
  v.samplePoints=n.placeable?Math.round(n.totalPoints/n.placeable):null;
  v.samples=n.samples;v.candidates=shortlist.length;
 }
 if(ctx.v3){
  const base=chooseV2(shortlist);
  const adjusted=s=>s.style+s.adjustment;
  const preferred=shortlist.reduce((a,b)=>adjusted(b)>adjusted(a)?b:a);
  // Keep the baseline on close calls. Delete compares separate two-piece pools.
  if(ctx.aid!=='delete'&&adjusted(preferred)-adjusted(base)<2)return base;
  for(const s of shortlist)s.style+=s.adjustment;
 }
 return chooseV2(shortlist);
}

function pickBest(finals,mode,ctx){
 if(ctx.v2&&finals.length)return pickV2(finals,ctx);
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
 markSafe(options);const chosen=ctx.v2&&options.length?chooseV2(options):chooseAmong(options,mode);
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
 ctx.v3=!!options?.patternV3;ctx.aid=assist;
 ctx.aided=assist!=='none';
 if(options?.patternV2)ctx.v2={
  fast:{count:8,samples:40,budget:400},accurate:{count:24,samples:96,budget:800},deep:{count:32,samples:240,budget:2000}
 }[search];
 const board=maskFromGrid(boardGrid);ctx.start=board;
 for(let r=0;r<8;r++){const byte=r<4?(board.lo>>>(8*r))&255:(board.hi>>>(8*(r-4)))&255;if(byte===255)throw Error('Có hàng hoặc cột đã đầy sẵn. Chụp sau khi game xóa đường hoặc sửa bàn cờ.');}
 for(let c=0;c<8;c++){const m=COL_HALF[c];if(((board.lo&m)>>>0)===m&&((board.hi&m)>>>0)===m)throw Error('Có hàng hoặc cột đã đầy sẵn. Chụp sau khi game xóa đường hoặc sửa bàn cờ.');}
 const pieces=rawPieces.map(canonicalPiece);
 const beam={fast:4500,accurate:32000,deep:110000}[search];
 let best=null,visited=0,exact=true,usedAid=assist,deletedPiece=null,pieceIndex=null,aidSkipped=false;
 const base=ctx.v2&&assist!=='none'?{finals:[],visited:0,exact:true}:solveOrdinary(board,pieces,mode,beam,assist==='none'?progress:null);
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
  if(assistedBest&&(ctx.forceAid||ctx.v2||aidWorthIt(assistedBest,baseBest,ctx)))best=assistedBest;
  else if(baseBest&&!ctx.v2){best=baseBest;usedAid='none';aidSkipped=true;}
 }
 if(!best)return {found:false,complete:false,exact,states:visited,suggest_assists:assist==='none'?['bomb','single','delete']:[],
  message:ctx.v2?(ctx.v3?'Theo mẫu V3':'Theo mẫu V2')+' chưa tìm được cách đặt hết các khối với lựa chọn này. Hãy thử phương án khác.':assist==='none'?'Không thể đặt đủ 3 khối khi không dùng trợ. Không vẽ nước đi dở dang vì có thể thua ngay.':assist==='delete'?'Không tìm được cách đặt đủ 2 khối còn lại sau khi xóa một khối.':'Không tìm được chuỗi đặt đủ các khối với trợ đã chọn.'};
 if(ctx.v3)twoTrayV3(best,ctx.v2);
 let actions=pathOf(best);
 if(ctx.v3||ctx.v2&&(usedAid==='single'||usedAid==='bomb'))
  actions=orderStyleAid(board,pieceIndex?pieceIndex.map(i=>pieces[i]):pieces,actions,best,ctx.v3);
 if(ctx.v3&&usedAid==='none')actions=canonicalOrigins(board,pieces,actions,best);
 // Interchangeable pieces use the leftmost remaining tray slot first.
 if(ctx.v3){
  const shapes=(pieceIndex?pieceIndex.map(i=>pieces[i]):pieces).map(styleShape);
  const available=new Set(shapes.keys());
  actions=actions.map(a=>{
   if(a.type!=='piece')return a;
   const i=shapes.findIndex((shape,j)=>available.has(j)&&shape===shapes[a.i]);
   available.delete(i);
   return {...a,i};
  });
 }
 const deleteLast=!!ctx.v2&&deletedPiece!==null&&placements(pieces[deletedPiece]).some(m=>free(best.lo,best.hi,m));
 if(deletedPiece!==null)actions.splice(deleteLast?actions.length:0,0,{type:'delete',deletedPiece});
 const steps=[];let cur=board;
 const remaining=new Set(pieces.map((_,i)=>i));if(deletedPiece!==null&&!deleteLast)remaining.delete(deletedPiece);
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
  if(type==='delete')remaining.delete(deletedPiece);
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
  had_combo:ctx.hasCombo,combo_kept:!noLines||deleteLast,...(ctx.v2?{delete_last:deleteLast}:{}),
  deleted_piece:usedAid==='delete'?deletedPiece+1:null,offered_shapes:usedAid==='delete'?pieces.map(shape=>shape.map(pt=>pt.slice())):null,
  requirements_met:unmet.length===0,unmet_requirements:unmet,has_3x3:a.count3>0,has_horizontal_5:a.countH>0,has_vertical_5:a.countV>0,
  empty3_count:a.count3,empty3_locations:empty3,horizontal5_count:a.countH,horizontal5_locations:horizontal5,
  vertical5_count:a.countV,vertical5_locations:vertical5,longest_horizontal:a.longestH,longest_vertical:a.longestV,
  longest_empty_line:Math.max(a.longestH,a.longestV),empty_cells:a.empty,isolated_empty:-a.minusIsolated,transitions:a.transitions,near_lines:a.nearLines,
  next_fit_count:futureFitCount(a),next_fit_total:CATALOG.length,
  ...nextTurnFields(best.next||nextTurnStats(best.lo,best.hi,ctx.mc)),mc_samples:ctx.v2?.samples||ctx.mc.samples,...(best.v2?{pattern_v2:best.v2}:{}),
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
   // be used — that is how a dealt set that cannot all be placed is rescued. Never after the last piece: the next tray is
   // dealt at once (V12.50.51, user).
   // The search therefore finds the order "aid before the piece that would leave the rest stuck".
   if(!(s.used&8)&&(usedPieces===0||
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
 if(mode==='pattern3'||mode==='pattern2')return {...classic106.solve(boardGrid,rawPieces,'score',assist,search,progress,deleteChoice,{...options,patternV2:true,patternV3:mode==='pattern3'}),mode};
 if(mode==='route'||mode==='anti-trap')return routeSolve(boardGrid,rawPieces,assist,options?.win,deleteChoice,progress,search,mode);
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
function adviseOption(boardGrid,rawPieces,mode,aid,search='accurate',win=null,progress=null){
  let r;
  try{r=solve(boardGrid,rawPieces,mode,aid,search,progress,'auto',{forceAid:mode!=='pattern3'&&mode!=='pattern2'&&mode!=='pattern'&&aid!=='none',win});}
  catch(e){r={found:false,message:e.message};}
  const used=r.found?r.assist_used:null;
  // "Không trợ" that falls back to an automatic Xóa is not a no-aid option.
  const o={aid,found:!!r.found&&used===aid,result:r};
  // V12.55 (repo aid rules): can all 3 pieces go down with no aid at all? ("Không trợ" without a line falls back to Xóa.)
  if(aid==='none'){try{const m=maskFromGrid(boardGrid);o.placeable=trayOutcomeFast(m.lo,m.hi,rawPieces.map(catalogId))>0;}catch(e){}}
  if(o.found){
   const m=maskFromGrid(r.final_board),a=assess(m.lo,m.hi),d=disjointSquares(m.lo,m.hi);
   if((mode==='route'||mode==='anti-trap')&&r.routeRun)o.routeRun=r.routeRun;
    o.points=r.total_points;o.lines=r.total_lines;o.keepsChain=r.line_points>0||!!r.delete_last;o.deleteLast=!!r.delete_last;o.zones=a.met;o.empty3=a.count3;
   o.disjoint3=d;o.nearLines=a.nearLines;o.empty=a.empty;
   o.boardClass=a.met<3?'missing':(d>=2&&a.nearLines<=1)?'easy':'normal';
   o.freeTurns=ADVICE_FREE_TURNS[o.boardClass];
   o.value=o.points+Math.round(ADVICE_TURN_POINTS*o.freeTurns);
  }
  return o;
}
function adviseAids(boardGrid,rawPieces,mode='default',available={single:1,bomb:1,delete:1},search='accurate',win=null){
 const context=(mode==='route'||mode==='anti-trap')&&!win?{score:null,aids:available}:win;
 const options=adviseAidList(rawPieces,available).map(aid=>adviseOption(boardGrid,rawPieces,mode,aid,search,context));
 return adviseCombine(boardGrid,options,mode,available,win);
}
function adviseCombine(boardGrid,options,mode='default',available={single:1,bomb:1,delete:1},win=null){
 if(mode==='route'||mode==='anti-trap')return routeCombine(options.filter(o=>o.aid==='none'||available[o.aid]>0),mode);
 if(['pattern','pattern2','pattern3'].includes(mode))return {mode,options:options.filter(o=>o.aid==='none'||available[o.aid]>0),recommended:null,reasons:[(mode==='pattern3'?'Theo mẫu V3':mode==='pattern2'?'Theo mẫu V2':'V10.6.0')+' · Tự chọn phương án đặt gạch bên dưới.']};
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
// V12.50.27 (user): every end board of one aid choice, so the user can look at all of them and pick one.
// Exhaustive (no beam). One entry per distinct end board, keeping the highest-scoring way to reach it.
const CHAIN=s=>s.linePts>0||!!(s.deleteInfo&&s.deleteInfo.last);
// Every end board of one aid: Map key -> best state (chain kept first, then points).
// keptOnly: once a board that keeps the chain is found, boards that lose it are no longer stored (millions on open boards).
function collectFinals(boardGrid,rawPieces,aid,keptOnly=false){
 if(!['none','bomb','single','delete'].includes(aid))throw Error('Chế độ trợ không hợp lệ.');
 if(!Array.isArray(rawPieces)||rawPieces.length<1||rawPieces.length>3)throw Error('Cần nhập 1–3 khối.');
 if(aid==='delete'&&rawPieces.length!==3)throw Error('Trợ Xóa yêu cầu đúng 3 khối được cho.');
 const board=maskFromGrid(boardGrid),pieces=rawPieces.map(canonicalPiece),byBoard=new Map();let paths=0,chained=false;
 const add=s=>{paths++;if(keptOnly){if(CHAIN(s)){if(!chained){chained=true;byBoard.clear();}}else if(chained)return;}const k=s.lo+':'+s.hi,prev=byBoard.get(k);
  if(!prev){byBoard.set(k,s);return;}
  if(CHAIN(s)>CHAIN(prev)||CHAIN(s)===CHAIN(prev)&&s.score>prev.score)byBoard.set(k,s);};
 if(aid==='bomb'||aid==='single')solveAssisted(board,pieces,aid,'open-space',Infinity,null,add);
 else if(aid==='delete')collectDeleteBoards(board,pieces,[0,1,2],{add});
 else solveOrdinary(board,pieces,'open-space',Infinity,null,add);
 return {byBoard,paths};
}
function allFinals(boardGrid,rawPieces,aid='none',lostLimit=300){
 const {byBoard,paths}=collectFinals(boardGrid,rawPieces,aid);
 // Boards that lose the chain can run to 200,000 on an open board with an aid: send only the best few hundred.
 const kept=[],lost=[];for(const s of byBoard.values())(CHAIN(s)?kept:lost).push(s);
 lost.sort((x,y)=>y.score-x.score);
 const boards=[];
 for(const s of [...kept,...lost.slice(0,lostLimit)]){const a=assess(s.lo,s.hi);
  boards.push({rows:gridFromMask(s).map(r=>r.map(v=>v?1:0).join('')),points:s.score,lines:s.lines,chain:CHAIN(s),
   zones:a.met,e3:a.count3,h5:a.countH,v5:a.countV,path:pathOf(s).map(x=>[x.type,x.i,x.r,x.c]),
   del:s.deleteInfo?[s.deleteInfo.deleted,s.deleteInfo.last?1:0]:null});}
 boards.sort((x,y)=>y.chain-x.chain||y.points-x.points||y.zones-x.zones||y.e3-x.e3||(y.h5+y.v5)-(x.h5+x.v5));
 return {aid,paths,boards,total:byBoard.size,kept:kept.length,lost:lost.length};
}
// Rebuilds one board of allFinals as a full step-by-step solution.
function describePath(boardGrid,rawPieces,aid,path,del=null){
 const board=maskFromGrid(boardGrid),pieces=rawPieces.map(canonicalPiece);
 const indices=del?[0,1,2].filter(i=>i!==del[0]):null,sub=indices?indices.map(i=>pieces[i]):pieces;
 let s=startState(board);
 for(const [type,i,r,c] of path){
  if(type==='piece'){
   const pl=placements(sub[i]).find(p=>p.r===r&&p.c===c);
   if(!pl||!free(s.lo,s.hi,pl))throw Error('Đường đi không hợp lệ.');
   const n=applyMask(s.lo,s.hi,pl.lo,pl.hi,pl.rows,pl.cols);
   s=child(s,1<<i,{type,i,r,c,rows:PL_ROWS,cols:PL_COLS,lo:PL_LO,hi:PL_HI,cellPts:sub[i].length},n);
  }else if(type==='single'){
   const m=CELL_MASKS[r*8+c],n=applyMask(s.lo,s.hi,m.lo,m.hi,1<<r,1<<c);
   s=child(s,8,{type,i:null,r,c,rows:PL_ROWS,cols:PL_COLS,lo:PL_LO,hi:PL_HI,cellPts:1},n);
  }else if(type==='bomb'){
   const m=HELP_MASKS[r*8+c];PL_LO=(s.lo&~m.lo)>>>0;PL_HI=(s.hi&~m.hi)>>>0;PL_ROWS=0;PL_COLS=0;
   s=child(s,8,{type,i:null,r,c,rows:0,cols:0,lo:PL_LO,hi:PL_HI,cellPts:0},0);
  }else throw Error('Đường đi không hợp lệ.');
 }
 if(del)s.deleteInfo={deleted:del[0],indices,last:!!del[1]};
 return describeSolution(s,board,pieces,{mode:'pattern',assist:aid,usedAid:aid,aidSkipped:false,
  ctx:{hasCombo:false,forceAid:true,mc:MC_LEVELS.accurate},visited:0,exact:true,
  aidNote:del?(del[1]?'Đặt hai khối rồi xóa khối cuối.':`Xóa khối ${del[0]+1} trước rồi đặt hai khối còn lại.`):''});
}
// V12.50.44: the tray dealer at the game's hardest level, rewritten from the rules in the public game page (2026-12-25).
// It matches 566 of 571 recorded deals. Given a board it lists the trays that can come next with their chances.
// No random seed is read from the game: every tray listed here is only a possibility.
// Built by analysis/build_release_dealer.py; boards are two signed 32-bit halves, bit r*8+c.
function makeTrayDealer(){
const SHAPES={
 "11_1":[1],"11_2":[1,2],"11_3":[2,1],"11_4":[1,2,4],"11_5":[4,2,1],"21_1":[3],"12_1":[1,1],"31_1":[7],"13_1":[1,1,1],
 "41_1":[15],"14_1":[1,1,1,1],"51_1":[31],"15_1":[1,1,1,1,1],"22_1":[2,3],"22_2":[3,2],"22_3":[1,3],"22_4":[3,1],
 "22_5":[6,3],"22_6":[3,6],"22_7":[2,3,1],"22_8":[1,3,2],"22_9":[3,3],"32_1":[4,7],"32_2":[1,7],"32_3":[7,4],"32_4":[7,1],
 "32_5":[2,7],"32_6":[7,2],"32_7":[7,7],"23_1":[3,1,1],"23_2":[1,1,3],"23_3":[3,2,2],"23_4":[2,2,3],"23_5":[1,3,1],
 "23_6":[2,3,2],"23_7":[3,3,3],"33_1":[4,4,7],"33_2":[7,4,4],"33_3":[1,1,7],"33_4":[7,1,1],"33_5":[7,7,7],
 "32_8":[5,7],"32_9":[7,5],"23_8":[3,1,3],"23_9":[3,2,3],"33_6":[2,2,7],"33_7":[7,2,2],"33_8":[1,7,1],"33_9":[4,7,4]};
const NAMES=Object.keys(SHAPES), ID=Object.fromEntries(NAMES.map((n,i)=>[n,i]));
const ids=s=>s.split(" ").map(x=>{if(!(x in ID))throw Error(x);return ID[x];});
const P=NAMES.map(n=>{
  const sh=SHAPES[n],w=Math.max(...sh).toString(2).length,h=sh.length,at=(r,c)=>sh[r]>>(w-1-c)&1;
  const row={},col={};let rr=0,cr=0,cells=0;
  for(let r=0;r<h;r++){let runs=[],s=-1;for(let c=0;c<=w;c++){if(c<w&&at(r,c)){cells++;if(s<0)s=c;}else if(s>=0){runs.push([s,c-s]);s=-1;}}
    for(const[,l]of runs)rr=Math.max(rr,l);if(runs.length===1)(row[runs[0][1]]=row[runs[0][1]]||[]).push([-r,-runs[0][0]]);}
  for(let c=0;c<w;c++){let runs=[],s=-1;for(let r=0;r<=h;r++){if(r<h&&at(r,c)){if(s<0)s=r;}else if(s>=0){runs.push([s,r-s]);s=-1;}}
    for(const[,l]of runs)cr=Math.max(cr,l);if(runs.length===1)(col[runs[0][1]]=col[runs[0][1]]||[]).push([-runs[0][0],-c]);}
  return{n,sh,w,h,cells,row,col,rr,cr,count:Object.keys(row).length+Object.keys(col).length,str:sh.map(v=>v.toString(2).padStart(w,"0").replace(/1/g,"#").replace(/0/g,".")).join("/")};
});
const B33=ID["33_5"],H5=ID["51_1"],V5=ID["15_1"];
const T3=ids("32_1 32_2 32_3 32_4 32_5 32_6"),U3=ids("23_1 23_2 23_3 23_4 23_5 23_6"),L2=ids("22_1 22_2 22_3 22_4");
const FILL={row:{1:[...ids("12_1 13_1 11_2 11_3"),...L2,...ids("22_7 22_8"),...T3,...U3],2:[ID["21_1"],...L2,...ids("22_5 22_6 22_7 22_8 22_9"),...U3],3:[...T3,ID["31_1"]],4:[ID["41_1"]],5:[H5]},
 col:{1:[...ids("21_1 31_1"),...L2,...ids("11_2 11_3 22_5 22_6"),...T3,...U3],2:[ID["12_1"],...L2,...ids("22_5 22_6 22_7 22_8 22_9"),...T3],3:[ID["13_1"],...U3],4:[ID["14_1"]],5:[V5]}};
const C33=ids("33_1 33_2 33_3 33_4"),X33=ids("33_6 33_7 33_8 33_9"),U5=ids("32_8 32_9 23_8 23_9"),DG=ids("11_4 11_5");
const REQ={row:[...T3,...ids("31_1 32_7 32_8 32_9"),...C33,B33,...X33],col:[...U3,...ids("23_8 23_9 13_1 23_7"),...C33,B33,...X33]};
const SP22=[...L2,...ids("22_5 22_6 22_7 22_8 22_9")];
const BREAK=[B33,...C33,...X33,...U5,...DG,...ids("23_7 32_7 22_5 22_6 22_7 22_8"),...U3,...T3,ID["22_9"]];
const HARDSET=[...BREAK.slice().reverse(),H5,V5];

function make(rnd){
  const ri=(a,b)=>Math.floor(rnd()*(b-a+1))+a;
  const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=ri(0,i);[a[i],a[j]]=[a[j],a[i]];}return a;};
  const can=(p,r,c,b)=>{const q=P[p];if(r<0||c<0||c+q.w>8||r+q.h>8)return false;for(let i=0;i<q.h;i++)if(q.sh[i]<<(8-c-q.w)&b[r+i])return false;return true;};
  const put=(p,pos,b)=>{const q=P[p];for(let i=0;i<q.h;i++)b[pos[0]+i]|=q.sh[i]<<(8-pos[1]-q.w);};
  const full=b=>{const rows=[],cols=[];let a=255;for(let r=0;r<8;r++){if(b[r]===255)rows.push(r);a&=b[r];}for(let c=0;c<8;c++)if(a>>(7-c)&1)cols.push(c);return{rows,cols,n:rows.length+cols.length};};
  const clear=(f,b)=>{let m=255;for(const c of f.cols)m&=~(1<<(7-c));for(let r=0;r<8;r++)b[r]&=m;for(const r of f.rows)b[r]=0;};
  // Pure layout lookup for all 256 row/column patterns. Column gaps are emitted in
  // the exact old order: ending row first, then column (including trailing gaps).
  const GAP_INFO=Array.from({length:256},(_,mask)=>{let gaps=[],n=0,start=0,empty=0,max=0;
   for(let k=0;k<=8;k++){if(k===8||mask&(1<<(7-k))){if(n){gaps.push([start,n]);max=Math.max(max,n);n=0;}}else{if(!n)start=k;n++;empty++;}}
   return{gaps,max,empty};
  });
  const RINFO=Array.from({length:8},(_,r)=>GAP_INFO.map(q=>({gaps:q.gaps.map(([c,n])=>({r,c,n})),max:q.max,empty:q.empty})));
  const CINFO=Array.from({length:8},(_,c)=>GAP_INFO.map(q=>{const ends=Array(9),gaps=q.gaps;for(const [r,n]of gaps)ends[r+n]={r,c,n};return{ends,count:gaps.length,max:q.max};}));
  function info(b){
   const lo=(REV[b[0]]|REV[b[1]]<<8|REV[b[2]]<<16|REV[b[3]]<<24),hi=(REV[b[4]]|REV[b[5]]<<8|REV[b[6]]<<16|REV[b[7]]<<24);
   const row=[],col=[],rc=Array(8),cc=Array(8),columns=Array(8);let rm=0,cm=0,tot=0;
   for(let r=0;r<8;r++){const q=RINFO[r][b[r]];rc[r]=q.gaps.length;row.push(...q.gaps);rm=Math.max(rm,q.max);tot+=q.empty;}
   for(let c=0;c<8;c++){const q=CINFO[c][REV[colB(lo,hi,c)]];columns[c]=q.ends;cc[c]=q.count;cm=Math.max(cm,q.max);}
   for(let r=0;r<=8;r++)for(let c=0;c<8;c++){const x=columns[c][r];if(x)col.push(x);}
   return{row,col,rc,cc,rm,cm,tot,lo,hi};
  }
  const line=(d,s)=>d==="row"?s.r:s.c, cnt=(d,i,s)=>d==="row"?i.rc[s.r]:i.cc[s.c];
  const gaps=(d,i,k,f)=>i[d].filter(s=>cnt(d,i,s)===k&&f(s.n));
  const fillAll=(p,s,d,b,one)=>{const t=P[p][d][s.n];if(!t)return[];const o=[];for(const[a,c]of t)if(can(p,s.r+a,s.c+c,b)){o.push([s.r+a,s.c+c]);if(one)break;}return o;};
  const fill1=(p,s,d,b)=>fillAll(p,s,d,b,true)[0]||null;
  function slide(p,s,d,b,one){const q=P[p],k=d==="row"?q.rr:q.cr;if(s.n<k)return[];const o=[];for(const[a,c]of q[d][k])for(let t=0;t<=s.n-k;t++){const r=s.r+a+(d==="col"?t:0),cc=s.c+c+(d==="row"?t:0);if(can(p,r,cc,b)){o.push([r,cc]);if(one)return o;}}return o;}
  function places(p,b,i,one){
    const q=P[p];if(q.rr>i.rm||q.cr>i.cm||!any(p,i.lo,i.hi))return[];
    const sel=(d,k)=>{const cache=i._sorted||(i._sorted={row:[],col:[]}),l=cache[d];if(!l[k])l[k]=i[d].filter(s=>s.n>=k).sort((x,y)=>x.n-y.n);return l[k];};
    const cost=(d,k,l)=>l.reduce((a,s)=>a+(s.n-k)*q[d][k].length,0);let d,l;
    if(q.rr>q.cr){d="row";l=sel("row",q.rr);}else if(q.rr<q.cr){d="col";l=sel("col",q.cr);}
    else{const a=sel("row",q.rr),c=sel("col",q.cr);if(cost("row",q.rr,a)<=cost("col",q.cr,c)){d="row";l=a;}else{d="col";l=c;}}
    if(one){for(const s of l){const a=slide(p,s,d,b,true);if(a.length)return a;}return[];}const o=[];let lo=0,hi=0;for(const s of l)for(const x of slide(p,s,d,b,false)){const k=x[0]*8+x[1],bit=1<<(k&31);if(k<32){if(lo&bit)continue;lo|=bit;}else{if(hi&bit)continue;hi|=bit;}o.push(x);}return o;
  }
  const first=(p,b,i)=>{const a=i._first||(i._first=[]);if(a[p]!==undefined)return a[p];return a[p]=places(p,b,i,true)[0]||null;};
  const canClear=(p,b,i)=>gaps("row",i,1,n=>P[p].row[n]).some(s=>fill1(p,s,"row",b))||gaps("col",i,1,n=>P[p].col[n]).some(s=>fill1(p,s,"col",b));
  // Pieces of l that have no legal place on board b (the bit test gives the same answer as first()).
  const word=(b,k)=>REV[b[k]]|REV[b[k+1]]<<8|REV[b[k+2]]<<16|REV[b[k+3]]<<24;
  const misfits=(l,b)=>{const lo=word(b,0),hi=word(b,4);return l.filter(p=>!any(p,lo,hi));};
  function noClear(b,i,bl=BREAK,z){
    const R=i.row.filter(s=>!(z&&(z[0]>0&&s.r<z[0]||z[2]>0&&s.r>z[2]))&&i.rc[s.r]===1&&s.n<6),C=i.col.filter(s=>!(z&&(z[1]>0&&s.c<z[1]||z[3]>0&&s.c>z[3]))&&i.cc[s.c]===1&&s.n<6);
    return bl.filter(p=>!R.some(s=>fill1(p,s,"row",b))&&!C.some(s=>fill1(p,s,"col",b)));
  }
  function hug(p,b,i){
    const o=[],h=new Set();
    for(const d of["row","col"]){const t=P[p][d],k=Object.keys(t).map(Number),lo=Math.min(...k),hi=Math.max(...k),l=[],two=[],mx={};
      for(const s of i[d]){const n=cnt(d,i,s);if(n===1){if(s.n<=3+hi&&s.n>=1+lo)l.push(s);}else if(n===2){const q=line(d,s);mx[q]=Math.max(mx[q]||0,s.n);two.push(s);}}
      for(const s of two)if(mx[line(d,s)]<=3&&t[s.n])l.push(s);
      for(const s of l){const c=[];for(const e of k){if(e===s.n)c.push(s);if(e<s.n){c.push({...s,n:e});c.push(d==="row"?{r:s.r,c:s.c+s.n-e,n:e}:{r:s.r+s.n-e,c:s.c,n:e});}}
        for(const s2 of c)for(const x of fillAll(p,s2,d,b)){const q=x[0]*8+x[1];if(!h.has(q)){h.add(q);o.push(x);}}}}
    return o;
  }
  function anyPiece(b,i,ok){
    if(i.rm===1&&i.cm===1){const s=i.row.find(s=>s.n===1);return[ID["11_1"],[s.r,s.c]];}
    if(i.rm<=2&&i.cm<=2){const d0=[];if(i.rm===2)d0.push("row");if(i.cm===2)d0.push("col");const d=d0[ri(0,d0.length-1)],n=i[d].filter(s=>s.n===2),l=SP22.slice();shuf(l);shuf(n);
      for(const s of n)for(const p of l){const x=slide(p,s,d,b,true);if(x.length)return[p,x[0]];}
      return[d==="row"?ID["21_1"]:ID["12_1"],[n[0].r,n[0].c]];}
    const d0=[];if(i.rm>2)d0.push("row");if(i.cm>2)d0.push("col");const d=d0[ri(0,d0.length-1)],l=i[d].filter(s=>s.n>=3),s=l[ri(0,l.length-1)],u=[...REQ[d],ID["22_9"]];shuf(u);
    let alt=null;for(const p of u){if(ok&&alt&&!ok.includes(p))continue;const x=slide(p,s,d,b,true);if(x.length){if(!ok||ok.includes(p))return[p,x[0]];alt=[p,x[0]];}}
    return alt;
  }
  const small=[...REQ.row,...REQ.col].filter(p=>P[p].cells<=4);
  function easy(b0){let b=b0.slice(),o=[];while(o.length<3){const x=anyPiece(b,info(b),small);o.push(x[0]);put(x[0],x[1],b);}return o;}
  function roomy(b,i,l){shuf(l);for(const p of l){const x=places(p,b,i);if(x.length>1)return[p,x[0]];}return null;}
  function dull(b0,i,l){l=l||noClear(b0,i);let b=b0.slice(),o=[];while(o.length<3){const x=roomy(b,i,l)||anyPiece(b,i,l);put(x[0],x[1],b);i=info(b);o.push(x[0]);}return o;}
  function bigFirst(b,i){
    if(i.rm<3&&i.cm<3)return easy(b);
    const s=noClear(b,i).filter(p=>first(p,b,i));if(!s.length)return easy(b);
    const c=ids("33_5 32_7 23_7");
    for(let n=0;n<s.length;n++){const r=s[n];let l=s.slice(n);const u=hug(r,b,i),B=[],I=[];let dead=false;
      for(const t of u){const e=b.slice();put(r,t,e);const f=info(e);B.push(e);I.push(f);l=noClear(e,f,l,[t[0],t[1],t[0]+P[r].h,t[1]+P[r].w]);if(!l.length){dead=true;break;}}
      if(c.includes(r))l=l.filter(p=>!c.includes(p));if(!l.length)continue;
      if(!u.length){const e=first(r,b,i);if(!e)continue;const t=b.slice();put(r,e,t);B.push(t);I.push(info(t));}
      l.reverse();
      for(let o=0;o<B.length;o++)for(let k=0;k<l.length;k++)for(const x of places(l[k],B[o],I[o])){const e=B[o].slice();put(l[k],x,e);const f=info(e),q=shuf(l.slice(k)).find(p=>first(p,e,f));if(q!==undefined)return[r,l[k],q];}
    }
    return dull(b,i,s);
  }
  function trap33(b,i){
    let big=HARDSET.slice();const pl=shuf(places(B33,b,i)),A=[];
    for(const e of pl){const o=b.slice();put(B33,e,o);clear(full(o),o);const f=info(o);A.push([e,o,f]);big=big.filter(p=>!first(p,o,f));}
    if(!big.length)return null;
    const G={};
    for(const[e,o,f]of A)for(const d of["row","col"])for(const s of gaps(d,f,1,n=>n<4)){const at=line(d,s),z=d==="row"?e[0]:e[1],thru=at>=z&&at<z+3;
      for(const p of FILL[d][s.n]){const w=fillAll(p,s,d,o);if(!w.length)continue;const g=G[p]=G[p]||{w:new Set(),s:new Set()};
        for(const x of w){const a=o.slice();put(p,x,a);clear(full(a),a);const m=info(a);for(const q of big)if(first(q,a,m)){if(thru){if(!g.s.has(q))g.w.add(q);}else{g.w.delete(q);g.s.add(q);}}}}}
    const k=shuf(Object.keys(G).map(Number));for(const p of k){const l=[...G[p].w].sort((a,b)=>a-b);if(l.length)return[p,B33,l[ri(0,l.length-1)]];}
    return null;
  }
  const single=i=>({row:gaps("row",i,1,n=>n<6),col:gaps("col",i,1,n=>n<6)});
  function solo(p,b,sg,memo,big){
    if(memo[p])return memo[p];const m=memo[p]={canClear:false,big};
    for(const d of["row","col"])for(const s of sg[d]){const l=fillAll(p,s,d,b);if(l.length){m.canClear=true;for(const x of l){const t=b.slice();put(p,x,t);clear(full(t),t);m.big=misfits(m.big,t);}}if(!m.big.length)return m;}
    return m;}
  function pairLine(b,i,big){
    const plan=i._pair||(i._pair=pairPlan(b,i,big)),yes=shuf(plan.yes.slice()),no=shuf(plan.no.slice());let w=null;
    const least=c=>c[ri(0,c.length-1)];
    // Within one draw the first order a pair is tried in decides its large pieces, so that part is per draw.
    const seen=new Map();
    for(const n of[...yes,...no])for(const c of n.pairs||(n.pairs=plan.pairs(n))){
      let x=seen.get(c.key);if(!x)seen.set(c.key,x=plan.need(c));if(!x.length)continue;
      const t=n.l.length?n.l.filter(p=>x.includes(p)):[];if(t.length)return[c.p,c.q,least(plan.small(t))];if(!w)w=[c.p,c.q,least(plan.small(x))];}
    return w;
  }
  function pairPlan(b,i,big,accurateCache=false){
    const sg=single(i),memo={},PM={},CM={},RM={};
    const two=d=>{const m={};for(const s of gaps(d,i,2,n=>n<=3))(m[line(d,s)]=m[line(d,s)]||[]).push(s);return Object.values(m).filter(t=>t.length>1).map(spaces=>({d,spaces}));};
    const near=(b2,p,pos,all)=>{const q=P[p],o=[],i2=info(b2);for(const s of i2.row)if((all||s.r>=pos[0]&&s.r<pos[0]+q.h)&&i2.rc[s.r]===1&&s.n<4)o.push([s,"row"]);for(const s of i2.col)if((all||s.c>=pos[1]&&s.c<pos[1]+q.w)&&i2.cc[s.c]===1&&s.n<4)o.push([s,"col"]);return o;};
    const cut=(L,p,bg)=>{let n=bg;for(const{b:o,s}of L)for(const[sp,d]of s){for(const x of fillAll(p,sp,d,o)){const t=o.slice();put(p,x,t);clear(full(t),t);n=misfits(n,t);if(!n.length)return n;}}return n;};
    const clr=p=>{if(CM[p])return CM[p];const c=[];for(const d of["row","col"])for(const s of gaps(d,i,1,n=>P[p][d][n]))for(const x of fillAll(p,s,d,b)){const o=b.slice();put(p,x,o);const f=full(o);if(f.n){clear(f,o);c.push({b:o,s:near(o,p,x,true)});}}return CM[p]=c;};
    const plc=p=>{if(PM[p])return PM[p];const c=[];for(const x of hug(p,b,i)){const o=b.slice();put(p,x,o);c.push({b:o,s:near(o,p,x)});const f=full(o);if(f.n){const z=o.slice();clear(f,z);c.push({b:z,s:near(z,p,x)});}}return PM[p]=c;};
    const rem=(e,o,bg)=>{const k=e+"_"+o+(accurateCache?"_"+bg.join(","):"");if(RM[k])return RM[k];let f=cut([...plc(e),...clr(e)],o,bg);if(f.length)f=cut(clr(o),e,f);return RM[k]=f;};
    const inter=(a,c)=>a.filter(x=>c.includes(x));
    const small=l=>{const m=Math.min(...l.map(p=>P[p].cells));return l.filter(p=>P[p].cells===m);};
    const yes=[],no=[];for(const e of[...two("row"),...two("col")]){const t=b.slice(),o=line(e.d,e.spaces[0]);clear(e.d==="row"?{rows:[o],cols:[]}:{rows:[],cols:[o]},t);const f=info(t),l=big.filter(p=>first(p,t,f));(l.length?yes:no).push({...e,l});}
    // The piece pairs that fill one two-gap line, and the large pieces that need both of a pair.
    const pairs=n=>{const d=n.d,[E,W]=n.spaces,out=[];
      for(const p of FILL[d][E.n]){if(!fill1(p,E,d,b))continue;const v=solo(p,b,sg,memo,big);if(!v.big.length)continue;
        for(const q of FILL[d][W.n]){if(!fill1(q,W,d,b))continue;const x=inter(v.big,solo(q,b,sg,memo,big).big);if(x.length)out.push({p,q,x,key:p<q?p*64+q:q*64+p});}}
      return out;};
    const need=c=>c.need||(c.need=rem(c.p,c.q,c.x));
    return{yes,no,pairs,need,small};
  }
  function impossible(b,i){
    const o=i._miss||(i._miss=[...BREAK,H5,V5].filter(p=>!first(p,b,i)));if(!o.length)return trap33(b,i)||bigFirst(b,i);
    if(o.some(p=>p!==H5&&p!==V5)){const x=pairLine(b,i,o);if(x)return x;}
    const e=i._end||(i._end=lastResort(b,i,o)),pick=a=>a[ri(0,a.length-1)];
    if(e.k)return[e.p,pick(e.k),pick(e.k)];
    return[pick(e.l),pick(o),pick(o)];
  }
  function lastResort(b,i,o){
    const c=[...BREAK,ID["31_1"],ID["13_1"]].filter(p=>!o.includes(p)).filter(p=>BREAK.includes(p)||first(p,b,i)),l=noClear(b,i,c);
    const t=[...c.filter(p=>!l.includes(p)),...NAMES.map((_,k)=>k).filter(p=>!BREAK.includes(p)&&!o.includes(p))];
    for(const p of t){let k=o.slice();for(const d of["row","col"])for(const s of gaps(d,i,1,n=>P[p][d][n]))for(const x of fillAll(p,s,d,b)){const n=b.slice();put(p,x,n);clear(full(n),n);k=misfits(k,n);}
      if(k.length)return{p,k};}
    return{l};
  }
  function deal(b,i=info(b)){return i.tot/64>.7?bigFirst(b,i):impossible(b,i);}
  function distTrap(b,i){
    let big=HARDSET.slice();const pl=places(B33,b,i),A=[];
    for(const e of pl){const o=b.slice();put(B33,e,o);clear(full(o),o);const f=info(o);A.push([e,o,f]);if(big.length)big=big.filter(p=>!first(p,o,f));}
    if(!big.length)return null;const G={};
    for(const[e,o,f]of A)for(const d of["row","col"])for(const s of gaps(d,f,1,n=>n<4)){const at=line(d,s),z=d==="row"?e[0]:e[1],thru=at>=z&&at<z+3;
      for(const p of FILL[d][s.n]){const w=fillAll(p,s,d,o);if(!w.length)continue;const g=G[p]=G[p]||{w:new Set(),s:new Set()};
        for(const x of w){const a=o.slice();put(p,x,a);clear(full(a),a);const m=info(a);for(const q of big){if(g.s.has(q)||thru&&g.w.has(q))continue;if(first(q,a,m)){if(thru)g.w.add(q);else{g.w.delete(q);g.s.add(q);}}}}}}
    const k=Object.keys(G).map(Number).filter(p=>G[p].w.size);if(!k.length)return null;const M=new Map();
    for(const p of k)for(const q of G[p].w)add(M,[p,B33,q],1/k.length/G[p].w.size);return M;
  }
  function add(M,t,p){const k=t.slice().sort((x,y)=>x-y).join();M.set(k,(M.get(k)||0)+p);}
  // Enumerate the fallback generators in the detailed Impossible forecast.
  // Each returned branch carries its probability and deterministic first placement.
  function anyPieceDist(b,i,ok){
    const out=[],push=(p,pos,w)=>{if(pos)out.push([p,pos,w]);};
    if(i.rm===1&&i.cm===1){const q=i.row.find(q=>q.n===1);if(q)push(ID["11_1"],[q.r,q.c],1);return out;}
    if(i.rm<=2&&i.cm<=2){
      const dirs=[];if(i.rm===2)dirs.push("row");if(i.cm===2)dirs.push("col");
      for(const d of dirs){
        const gaps2=i[d].filter(q=>q.n===2);
        const valid=gaps2.map(q=>({q,choices:SP22.flatMap(p=>{const pos=slide(p,q,d,b,true)[0];return pos?[[p,pos]]:[];})})).filter(x=>x.choices.length);
        if(valid.length){for(const x of valid)for(const[p,pos]of x.choices)push(p,pos,1/dirs.length/valid.length/x.choices.length);}
        else for(const q of gaps2)push(d==="row"?ID["21_1"]:ID["12_1"],[q.r,q.c],1/dirs.length/gaps2.length);
      }
      return out;
    }
    const dirs=[];if(i.rm>2)dirs.push("row");if(i.cm>2)dirs.push("col");
    for(const d of dirs){
      const spaces=i[d].filter(q=>q.n>=3),pool=[...REQ[d],ID["22_9"]];
      for(const q of spaces){
        const available=pool.flatMap(p=>{const pos=slide(p,q,d,b,true)[0];return pos?[[p,pos]]:[];});
        const preferred=ok?available.filter(([p])=>ok.includes(p)):available;
        const selected=preferred.length?preferred:available;
        for(const[p,pos]of selected)push(p,pos,1/dirs.length/spaces.length/selected.length);
      }
    }
    return out;
  }
  function fallbackBigDist(board,info0){
    const allowed=noClear(board,info0).filter(p=>first(p,board,info0));
    const isEasy=info0.rm<3&&info0.cm<3||!allowed.length,preferred=isEasy?small:allowed;
    const M=new Map();let visits=0,limited=false;
    const walk=(b,tray,w)=>{
      if(limited)return;
      if(++visits>250000){limited=true;return;}
      if(tray.length===3){add(M,tray,w);return;}
      const i=info(b);let choices=[];
      if(!isEasy){const a=allowed.flatMap(p=>{const pos=places(p,b,i);return pos.length>1?[[p,pos[0]]]:[];});
        choices=a.map(([p,pos])=>[p,pos,1/a.length]);}
      if(!choices.length)choices=anyPieceDist(b,i,preferred);
      if(!choices.length){limited=true;return;}
      for(const[p,pos,q]of choices){const c=b.slice();put(p,pos,c);walk(c,[...tray,p],q*w);if(limited)return;}
    };
    walk(board,[],1);return limited||!M.size?null:M;
  }
  function distBig(b,i){
    if(i.rm<3&&i.cm<3)return null;const s=noClear(b,i).filter(p=>first(p,b,i));if(!s.length)return null;const c=[B33,ID["32_7"],ID["23_7"]];
    for(let n=0;n<s.length;n++){const r=s[n];let l=s.slice(n);const u=hug(r,b,i),B=[],I=[];
      for(const t of u){const e=b.slice();put(r,t,e);const f=info(e);B.push(e);I.push(f);l=noClear(e,f,l,[t[0],t[1],t[0]+P[r].h,t[1]+P[r].w]);if(!l.length)break;}
      if(c.includes(r))l=l.filter(p=>!c.includes(p));if(!l.length)continue;
      if(!u.length){const e=first(r,b,i);if(!e)continue;const t=b.slice();put(r,e,t);B.push(t);I.push(info(t));}
      l.reverse();
      for(let o=0;o<B.length;o++)for(let k=0;k<l.length;k++)for(const x of places(l[k],B[o],I[o])){const e=B[o].slice();put(l[k],x,e);const f=info(e),q=l.slice(k).filter(p=>first(p,e,f));if(q.length){const M=new Map();for(const p of q)add(M,[r,l[k],p],1/q.length);return M;}}
    }
    return null;
  }
  // Exact support for the blocking branch (Impossible, current classic board).
  // The pair search shuffles two disjoint groups independently; every permutation
  // is included OR certified by terminating a branch as soon as a preferred pair wins.
  // Uniform per-choice weights are model probabilities, not server/account probabilities.
  function blockingDist(b,i,limit=100000){
    const miss=[...BREAK,H5,V5].filter(p=>!first(p,b,i));
    if(!miss.length)return null;
    const M=new Map(),large=miss.filter(p=>p!==H5&&p!==V5);
    let nodes=0,limited=false;
    const addChoice=(p,q,choices,w)=>{for(const x of choices)add(M,[p,q,x],w/choices.length);};
    let fallback=null;
    const last=w=>{
      if(!fallback)fallback=lastResort(b,i,miss);
      const e=fallback;
      if(e.k&&e.k.length){for(const q of e.k)for(const x of e.k)add(M,[e.p,q,x],w/e.k.length/e.k.length);}
      else if(e.l?.length){for(const p of e.l)for(const q of miss)for(const x of miss)add(M,[p,q,x],w/e.l.length/miss.length/miss.length);}
      else limited=true;
    };
    if(!large.length){last(1);return limited?null:M;}
    const plan=pairPlan(b,i,large,true);
    // Pair cache is per shuffled traversal; first occurrence decides the
    // intersection for subsequent occurrences of that unordered pair.
    // Merge all equivalent states; a shuffle is just choosing the next line
    // uniformly from the remaining group. Ignore pair-cache values that cannot
    // be encountered again and skip lines that have no candidate pairs.
    const lines=[...plan.yes,...plan.no].filter(n=>(n.pairs||(n.pairs=plan.pairs(n))).length);
    const Y=lines.reduce((m,n,k)=>m|(n.l.length?1<<k:0),0),all=(1<<lines.length)-1;
    const relevance=new Map();
    const keysFor=mask=>{let keys=relevance.get(mask);if(!keys){keys=new Set();for(let j=0;j<lines.length;j++)if(mask&(1<<j))for(const c of lines[j].pairs)keys.add(c.key);relevance.set(mask,keys);}return keys;};
    const fbKey=fb=>fb?[Math.min(fb.p,fb.q),Math.max(fb.p,fb.q),...fb.choices.slice().sort((a,b)=>a-b)].join(","):"";
    let layer=new Map([["start",{mask:all,memo:new Map(),fb:null,w:1}]]);
    while(layer.size&&!limited){
      const next=new Map();
      const queue=(mask,memo,fb,w)=>{
        if(!(mask&Y)&&fb){addChoice(fb.p,fb.q,fb.choices,w);return;}
        if(!mask){last(w);return;}
        const rel=keysFor(mask),keep=new Map([...memo].filter(([k])=>rel.has(k)));
        const k=mask+"|"+fbKey(fb)+"|"+[...keep].sort((a,b)=>a[0]-b[0]).map(([p,a])=>p+":"+a.slice().sort((x,y)=>x-y).join(",")).join(";");
        const prev=next.get(k);if(prev)prev.w+=w;else next.set(k,{mask,memo:keep,fb,w});
      };
      for(const state of layer.values()){
        if(++nodes>limit){limited=true;break;}
        const {mask,memo,fb,w}=state;
        if(!(mask&Y)&&fb){addChoice(fb.p,fb.q,fb.choices,w);continue;}
        if(!mask){last(w);continue;}
        const group=mask&Y||mask,prob=w/pc(group);
        for(let j=0;j<lines.length;j++)if(group&(1<<j)){
          const n=lines[j],cache=new Map(memo);let fallback=fb,win=false;
          for(const c of n.pairs){
            let x=cache.get(c.key);if(!x)cache.set(c.key,x=plan.need(c));
            if(!x.length)continue;
            const t=n.l.filter(p=>x.includes(p));
            if(t.length){addChoice(c.p,c.q,plan.small(t),prob);win=true;break;}
            if(!fallback)fallback={p:c.p,q:c.q,choices:plan.small(x)};
          }
          if(!win)queue(mask&~(1<<j),cache,fallback,prob);
        }
      }
      layer=next;
    }
    if(limited)return null;
    return M.size?M:null;
  }
  function dist(b,N=200){const i=info(b),h=[...BREAK,H5,V5].every(p=>first(p,b,i));let M=null,kind="mau";
    if(i.tot/64<=.7&&h){M=distTrap(b,i);kind="bay";}
    if(!M&&(h||i.tot/64>.7)){M=distBig(b,i);kind="lon";}
    if(!M&&N>=40&&i.tot/64<=.7&&!h){M=blockingDist(b,i);if(M)kind="lietke";}
    if(!M&&N>=40&&(h||i.tot/64>.7)){M=fallbackBigDist(b,i);if(M)kind="fallback-exact";}
    if(!M){M=new Map();kind="mau";for(let k=0;k<N;k++)add(M,deal(b,i),1/N);}
    return{kind,full3:h,M};}
  return{dist};
}
let rs=0;const rnd=()=>{rs=rs+0x6D2B79F5|0;let t=Math.imul(rs^rs>>>15,1|rs);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const seed=(lo,hi)=>{rs=Math.imul(lo,0x9E3779B1)^Math.imul(hi,0x85EBCA77);};const G=make(rnd); // same board, same answer
const PL=P.map(p=>{const o=[];for(let r=0;r+p.h<=8;r++)for(let c=0;c+p.w<=8;c++){let lo=0,hi=0;for(let i=0;i<p.h;i++)for(let j=0;j<p.w;j++)if(p.sh[i]>>(p.w-1-j)&1){const k=(r+i)*8+c+j;if(k<32)lo|=1<<k;else hi|=1<<(k-32);}o.push([lo,hi,r,c]);}return o;});
const RL=[],CL=[];for(let k=0;k<8;k++){RL.push(k<4?[255<<(8*k),0]:[0,255<<(8*(k-4))]);CL.push([0x01010101<<k,0x01010101<<k]);}
const REV=Array.from({length:256},(_,v)=>{let x=0;for(let i=0;i<8;i++)if(v>>i&1)x|=1<<(7-i);return x;});
const rows=(lo,hi)=>[0,1,2,3].map(k=>REV[lo>>>(8*k)&255]).concat([0,1,2,3].map(k=>REV[hi>>>(8*k)&255]));
let XL=0,XH=0;
function clr(lo,hi){let n=0,ml=0,mh=0;for(let k=0;k<8;k++){const r=RL[k];if((lo&r[0])===r[0]&&(hi&r[1])===r[1]){n++;ml|=r[0];mh|=r[1];}const c=CL[k];if((lo&c[0])===c[0]&&(hi&c[1])===c[1]){n++;ml|=c[0];mh|=c[1];}}XL=lo&~ml;XH=hi&~mh;return n;}
// Exact legal anchors, in row-major order as PL.
const ANCHOR=PL.map(l=>{let a=0,b=0;for(const m of l){const k=m[2]*8+m[3];if(k<32)a|=1<<k;else b|=1<<(k-32);}return[a,b];});
const OFF=P.map(q=>{const a=[];for(let r=0;r<q.h;r++)for(let c=0;c<q.w;c++)if(q.sh[r]>>(q.w-1-c)&1)a.push(r*8+c);return a;});
let AL=0,AH=0;
function anchors(p,lo,hi){let a=ANCHOR[p][0],b=ANCHOR[p][1],l=~lo,h=~hi;for(const d of OFF[p]){
 if(d===0){a&=l;b&=h;}else if(d<32){a&=(l>>>d)|(h<<(32-d));b&=h>>>d;}else{a&=h>>>(d-32);b=0;}if(!(a|b))break;
}AL=a;AH=b;return a|b;}
const any=(p,lo,hi)=>anchors(p,lo,hi)!==0;
const num=(p,lo,hi)=>{anchors(p,lo,hi);return pc(AL)+pc(AH);};
const SQ=ID["33_5"],H=ID["51_1"],V=ID["15_1"];
const zones=(lo,hi)=>any(SQ,lo,hi)&&any(H,lo,hi)&&any(V,lo,hi);
const pc=x=>{x>>>=0;x-=x>>>1&0x55555555;x=(x&0x33333333)+(x>>>2&0x33333333);return Math.imul(x+(x>>>4)&0x0F0F0F0F,0x01010101)>>>24;};
const open=(lo,hi)=>{const e=64-pc(lo)-pc(hi);const tr=pc((lo^lo>>>1)&0x7F7F7F7F)+pc((hi^hi>>>1)&0x7F7F7F7F)+pc((lo^lo>>>8)&0xFFFFFF)+pc((hi^hi>>>8)&0xFFFFFF)+pc((lo>>>24^hi)&255);return e*4-tr*2;};
const clear3=(a,b)=>[clr(a,b),XL,XH];
const HS=HARDSET;
const AT=PL.map(l=>{const a={};for(const m of l)a[m[2]*8+m[3]]=m;return a;});
const RF=[[],[],[],[]],CF=[[],[],[],[]];
for(const d of["row","col"])for(let n=1;n<4;n++)for(const p of FILL[d][n])for(const[a,c]of P[p][d][n]||[])(d==="row"?RF:CF)[n].push([p,a,c]);
const GAP=Array.from({length:256},(_,v)=>{const e=~v&255;if(!e)return null;let s=0;while(!(e>>s&1))s++;let n=0;while(e>>(s+n)&1)n++;return e>>(s+n)?null:[s,n];});
const rowB=(lo,hi,r)=>(r<4?lo>>>(8*r):hi>>>(8*(r-4)))&255;
const colB=(lo,hi,c)=>{let v=0;for(let r=0;r<4;r++){v|=(lo>>>(8*r+c)&1)<<r;v|=(hi>>>(8*r+c)&1)<<(r+4);}return v;};
// Exact deterministic cache; collisions overwrite, never return another board's value.
const FN=1<<19,FMASK=FN-1,FLK=new Int32Array(FN),FHK=new Int32Array(FN),FVA=new Int32Array(FN),FVB=new Int32Array(FN),FUSED=new Uint8Array(FN);
function fitBits(lo,hi){
  let k=(Math.imul(lo,0x9E3779B1)^Math.imul(hi,0x85EBCA77));k=(k^k>>>15)&FMASK;
  if(FUSED[k]&&FLK[k]===lo&&FHK[k]===hi)return [FVA[k],FVB[k]];
  let a=0,b=0;for(let i=0;i<HS.length;i++)if(any(HS[i],lo,hi)){if(i<32)a|=1<<i;else b|=1<<(i-32);}
  FUSED[k]=1;FLK[k]=lo;FHK[k]=hi;FVA[k]=a;FVB[k]=b;return[a,b];}
function trap(lo,hi){
  const A=[];let na=0,nb=0;for(const m of PL[SQ]){if(m[0]&lo||m[1]&hi)continue;const x=clear3(lo|m[0],hi|m[1]);const f=fitBits(x[1],x[2]);na|=f[0];nb|=f[1];A.push([m[2],m[3],x[1],x[2]]);}
  const ba=~na,bb=~nb&((1<<(HS.length-32))-1);if(!ba&&!bb)return null;
  const G=new Map();
  const put=(p,m,l,h,thru)=>{if(!m||m[0]&l||m[1]&h)return;let g=G.get(p);if(!g)G.set(p,g=[0,0,0,0]);const x=clear3(l|m[0],h|m[1]),f=fitBits(x[1],x[2]),a=f[0]&ba,b=f[1]&bb;if(thru){g[0]|=a;g[1]|=b;}else{g[2]|=a;g[3]|=b;}};
  for(const[er,ec,l,h]of A)for(let q=0;q<8;q++){
    let g=GAP[rowB(l,h,q)];if(g&&g[1]<4){const t=q>=er&&q<er+3;for(const[p,a,c]of RF[g[1]]){const r=q+a,k=g[0]+c;if(r>=0&&k>=0)put(p,AT[p][r*8+k],l,h,t);}}
    g=GAP[colB(l,h,q)];if(g&&g[1]<4){const t=q>=ec&&q<ec+3;for(const[p,a,c]of CF[g[1]]){const r=g[0]+a,k=q+c;if(r>=0&&k>=0&&k<8)put(p,AT[p][r*8+k],l,h,t);}}}
  const K=[];for(const[p,g]of G){const a=g[0]&~g[2],b=g[1]&~g[3];if(a||b)K.push([p,a,b]);}
  if(!K.length)return null;const M=new Map();
  for(const[p,a,b]of K){const n=pc(a)+pc(b);for(let i=0;i<HS.length;i++)if(i<32?a>>>i&1:b>>>(i-32)&1){const k=[p,SQ,HS[i]].sort((x,y)=>x-y).join();M.set(k,(M.get(k)||0)+1/K.length/n);}}
  return M;}
const DC=new Map();
function dist(lo,hi,N=30){const boardKey=(lo>>>0)*2097152+((hi>>>0)%2097152)+"|"+((hi>>>0)>>>21),k=boardKey+"|"+N;let v=(N>=40?DC.get(boardKey+"|exact"):DC.get(boardKey+"|fast-exact"))||DC.get(k);if(v)return v;
  const f=fitBits(lo,hi),full=f[0]===-1&&f[1]===(1<<(HS.length-32))-1,e=64-pc(lo)-pc(hi);let M=full&&e/64<=.7?trap(lo,hi):null,kind="bay";
  if(!M){const r=(seed(lo,hi),G.dist(rows(lo,hi),N));M=r.M;kind=r.kind;}
  if(DC.size>200000)DC.clear();v={M,kind,full};DC.set(kind==="mau"?k:boardKey+(N>=40?"|exact":"|fast-exact"),v);return v;}
const FL=PL.map(l=>{const a=new Int32Array(l.length*2);l.forEach((m,i)=>{a[2*i]=m[0];a[2*i+1]=m[1];});return a;}),CE=P.map(p=>p.cells);
function clearLines(l,h){let n=0,a=0,b=0;
  if((l&255)===255){n++;a|=255;}if((l&0xFF00)===0xFF00){n++;a|=0xFF00;}if((l&0xFF0000)===0xFF0000){n++;a|=0xFF0000;}if(l>>>24===255){n++;a|=0xFF000000;}
  if((h&255)===255){n++;b|=255;}if((h&0xFF00)===0xFF00){n++;b|=0xFF00;}if((h&0xFF0000)===0xFF0000){n++;b|=0xFF0000;}if(h>>>24===255){n++;b|=0xFF000000;}
  let c=l&h;c&=c>>>16;c&=c>>>8;c&=255;if(c){let m=c,k=0;while(m){m&=m-1;k++;}n+=k;const q=Math.imul(c,0x01010101);a|=q;b|=q;}
  XL=l&~a;XH=h&~b;return n;}
const PT=[0,300,400,600,800,1000,1200,1200,1200];
const HB=18,HN=1<<HB,HM=HN-1,hl=new Int32Array(HN),hh=new Int32Array(HN),hp=new Int32Array(HN),hc=new Uint8Array(HN),he=new Int32Array(HN),ord=new Int32Array(HN);let ep=0,cntH=0;
function put(l,h,p,c){let i=(Math.imul(l,0x9E3779B1)^Math.imul(h,0x85EBCA77));i=(i^i>>>15)&HM;for(;;){if(he[i]!==ep){if(cntH>200000)return;he[i]=ep;hl[i]=l;hh[i]=h;hp[i]=p;hc[i]=c;ord[cntH++]=i;return;}if(hl[i]===l&&hh[i]===h){if(c>hc[i]||c===hc[i]&&p>hp[i]){hc[i]=c;hp[i]=p;}return;}i=i+1&HM;}}
function walk(t,n,l,h,mask,p,c,last){
  for(let i=0;i<n;i++){if(mask>>i&1)continue;let dup=false;for(let j=0;j<i;j++)if(!(mask>>j&1)&&t[j]===t[i])dup=true;if(dup)continue;const id=t[i],ce=CE[id],m2=mask|1<<i,end=m2===(1<<n)-1;anchors(id,l,h);let low=AL,high=AH;
    while(low||high){let k;if(low){k=31-Math.clz32(low&-low);low&=low-1;}else{k=63-Math.clz32(high&-high);high&=high-1;}const L=AT[id][k];const q=clearLines(l|L[0],h|L[1]),a=XL,b=XH;if(!q&&last>i)continue;if(end)put(a,b,p+ce+PT[q],c||q?1:0);else walk(t,n,a,b,m2,p+ce+PT[q],c||q?1:0,q?-1:i);}}}
function collect(l,h,t){walk(t,t.length,l,h,0,0,0,-1);}
const begin=()=>{ep++;cntH=0;};
const take=(add,ch,tag)=>{const o=[];for(let k=0;k<cntH;k++){const i=ord[k];o.push([hl[i],hh[i],hp[i]+add,hc[i]||ch?1:0,tag]);}return o;};
function finals(l,h,t){begin();collect(l,h,t);return take(0,0);}
let bst=-1;
function rec(t,n,l,h,mask,c,last){
  // Only one piece remains: the maximum outcome is independent of traversal order.
  // Test each anchor once rather than doing separate clear/no-clear passes.
  const remain=((1<<n)-1)^mask;
  if((remain&(remain-1))===0){
    const i=31-Math.clz32(remain),id=t[i];anchors(id,l,h);let low=AL,high=AH;
    while(low||high){let k;if(low){k=31-Math.clz32(low&-low);low&=low-1;}else{k=63-Math.clz32(high&-high);high&=high-1;}
      const L=AT[id][k],q=clearLines(l|L[0],h|L[1]);if(!q&&last>i)continue;
      const v=c||q?(zones(XL,XH)?2:1):0;if(v>bst){bst=v;if(v===2)return true;}
    }return false;
  }
  for(let pass=0;pass<2;pass++)for(let i=0;i<n;i++){if(mask>>i&1)continue;let dup=false;for(let j=0;j<i;j++)if(!(mask>>j&1)&&t[j]===t[i])dup=true;if(dup)continue;const id=t[i],m2=mask|1<<i,end=m2===(1<<n)-1;anchors(id,l,h);let low=AL,high=AH;
    while(low||high){let k;if(low){k=31-Math.clz32(low&-low);low&=low-1;}else{k=63-Math.clz32(high&-high);high&=high-1;}const L=AT[id][k];const q=clearLines(l|L[0],h|L[1]);if((q>0)===(pass===1))continue;const a=XL,b=XH;if(!q&&last>i)continue;
      if(end){const v=c||q?(zones(a,b)?2:1):0;if(v>bst){bst=v;if(v===2)return true;}}else if(rec(t,n,a,b,m2,c||q?1:0,q?-1:i))return true;}}
  return false;}
const OC=new Map(),outcomeKey=(l,h,t)=>l+','+h+'|'+t.join(',');
function rememberOutcome(l,h,t,v){if(OC.size>200000)OC.clear();OC.set(outcomeKey(l,h,t),v);}
function outcome(l,h,t){const key=outcomeKey(l,h,t),hit=OC.get(key);if(hit!==undefined)return hit;bst=-1;rec(t,t.length,l,h,0,0,-1);const v=bst;rememberOutcome(l,h,t,v);return v;}
const FC=new Map();
// Chance that the next tray stays open, for any board (openChance is 0 without the 3 zones). With a floor it may stop
// early and return a value that is still an upper limit. 0 means every tray is blocked: no later points at all.
const NC=new Map();
function nextOpen(l,h,floor=-1){if(zones(l,h))return f1(l,h,floor);const k=l+","+h;let v=NC.get(k);if(v!==undefined)return v;v=0;let left=1;
  for(const[t,p]of dist(l,h,8).M){if(v+left<floor-1e-6)return v+left;left-=p;if(outcome(l,h,t.split(",").map(Number))===2)v+=p;}
  if(NC.size>600000)NC.clear();NC.set(k,v);return v;}
function f1(l,h,floor=-1){const k=l+","+h;let v=FC.get(k);if(v!==undefined)return v;v=0;if(zones(l,h)){const r=dist(l,h,8);let left=1;for(const[t,p]of r.M){if(v+left<floor-1e-6)return v+left;left-=p;if(outcome(l,h,t.split(",").map(Number))===2)v+=p;}}if(FC.size>600000)FC.clear();FC.set(k,v);return v;}
function aids(l,h,t,a){const O={};
  if(a.single){begin();for(let k=0;k<64;k++){const x=k<32?1<<k:0,y=k<32?0:1<<(k-32);if(x&l||y&h)continue;const q=clearLines(l|x,h|y),A=XL,B=XH;walk(t,t.length,A,B,0,1+PT[q],q?1:0,-1);}O.single=take(0,0,"single");}
  if(a.bomb){begin();const S=new Set();for(let r=0;r<8;r++)for(let c=0;c<8;c++){let x=0,y=0;for(const[i,j]of[[r,c],[r-1,c],[r+1,c],[r,c-1],[r,c+1]])if(i>=0&&i<8&&j>=0&&j<8){const k=i*8+j;if(k<32)x|=1<<k;else y|=1<<(k-32);}const A=l&~x,B=h&~y,s=A+","+B;if(A===l&&B===h||S.has(s))continue;S.add(s);collect(A,B,t);}O.bomb=take(0,0,"bomb");}
  if(a.delete){const M=[];for(let i=0;i<3;i++){begin();collect(l,h,t.filter((_,j)=>j!==i));for(const f of take(0,0,"delete")){if(!f[3]&&any(t[i],f[0],f[1]))f[3]=1;M.push(f);}}O.delete=M;}
  return O;}
const NM=["33_5","51_1","15_1","32_7","23_7","41_1","14_1","22_9","33_1","33_2","33_3","33_4"],PC=NM.map(n=>ID[n]);
function cheap(lo,hi){const v=PC.map(p=>Math.sqrt(num(p,lo,hi)));let one=0,one3=0,two=0,full0=0,iso=0;const vis=[0,0];
  for(let k=0;k<8;k++)for(const b of[rowB(lo,hi,k),colB(lo,hi,k)]){if(b===0){full0++;continue;}const g=GAP[b];if(g){if(g[1]<3)one++;else if(g[1]===3)one3++;}else{const e=8-pc(b);if(e<=4)two++;}}
  for(let i=0;i<64;i++){const bit=(r,c)=>r<0||c<0||r>7||c>7||((r<4?lo>>>(r*8+c):hi>>>((r-4)*8+c))&1);const r=i>>3,c=i&7;if(!bit(r,c)&&bit(r-1,c)&&bit(r+1,c)&&bit(r,c-1)&&bit(r,c+1))iso++;}
  const e=64-pc(lo)-pc(hi),tr=(e*4-open(lo,hi))/2;
  return[...v,one,one3,two,full0,iso,e,tr,e*e/64,v[0]*v[0]>1?1:0,Math.min(v[1],v[2]),v[0]*Math.min(v[1],v[2]),one*one];}
const OPEN_W=[0.01785, 0.08562, 0.09504, 0.0435, -0.01319, -0.10689, -0.08181, 0.08518, 0.01836, 0.0067, 0.0167, 0.0278, -0.02059, 0.02926, 0.00146, -0.00772, -0.01942, -0.0957, -0.01128, 0.07305, 0.00981, 0.00477, -0.00777, 0.0056],OPEN_B=2.36905,SC=new Map();
// quick guess of the chance that the next tray stays open, to choose which boards get the exact count
function guess(lo,hi,features=null){const k=lo+","+hi;let v=SC.get(k);if(v!==undefined)return v;v=OPEN_B;(features||cheap(lo,hi)).forEach((x,i)=>{v+=x*OPEN_W[i];});if(SC.size>400000)SC.clear();SC.set(k,v);return v;}
const shapeOf=p=>P[p].sh.map(v=>v.toString(2).padStart(P[p].w,"0").replace(/1/g,"#").replace(/0/g,".")).join("|");
return{dist,outcome,rememberOutcome,finals,aids,zones,openChance:f1,nextOpen,guess,cheap,shapeOf,shapes:P.map((_,p)=>shapeOf(p))};
}
let TRAY_DEALER=null;const trayDealer=()=>TRAY_DEALER||(TRAY_DEALER=makeTrayDealer());
// Next-tray forecast of an end board: every tray that can come (most likely first) and how it can end.
// ok = clears a line and keeps the 3 zones, trap = clears but always loses a zone, cut = no line, dead = cannot place all.
const TRAY_END={'2':'ok','1':'trap','0':'cut','-1':'dead'};
function trayForecast(grid,samples=400){
 const m=maskFromGrid(grid),lo=m.lo|0,hi=m.hi|0,D=trayDealer(),r=D.dist(lo,hi,samples),trays=[],n={ok:0,trap:0,cut:0,dead:0},p={ok:0,trap:0,cut:0,dead:0};
 for(const [key,chance] of r.M){const ids=key.split(',').map(Number),end=TRAY_END[D.outcome(lo,hi,ids)];
  n[end]++;p[end]+=chance;trays.push({pieces:ids.map(D.shapeOf),chance,end});}
 trays.sort((x,y)=>y.chance-x.chance);
 // The list is exact unless the game picks at random among many plays (kind 'mau'): then 40 draws stand in for it.
 const exact=r.kind!=='mau',seen=new Set(trays.flatMap(t=>t.pieces));
 return {known:true,exact,method:r.kind,samples:exact?0:samples,difficulty:"Impossible",zones:D.zones(lo,hi),total:trays.length,...n,chance:p,trays,excluded:exact?D.shapes.filter(x=>!seen.has(x)):[]};
}
// V12.50.50 (user): one next tray for "Dùng bàn cuối", drawn with the chances of the game's own rules.
function drawNextTray(grid,random=Math.random){
 const trays=trayForecast(grid).trays;let left=random()*trays.reduce((sum,t)=>sum+t.chance,0),pick=trays[trays.length-1];
 for(const t of trays){left-=t.chance;if(left<0){pick=t;break;}}
 return {end:pick.end,chance:pick.chance,pieces:pick.pieces.map(p=>p.split('|').flatMap((row,r)=>[...row].flatMap((v,c)=>v==='#'?[[r,c]]:[])))};
}
// "Về 30k": points of the move + worth of the next tray staying open, two trays ahead for the best boards.
// Keeping the chain is mandatory (user, 2026-12-25): a board that loses it is used only when nothing keeps it.
// V12.50.49: a bad next tray is worth what the aids left can make of it, and Xóa counts 1,000 points cheaper than Nhét/Bom.
const ROUTE={aid:3000,next:4}; // worth of an open next tray, and how many moves of a tray are compared exactly
// How long the game keeps giving open trays from an end board: play on without aids, trays drawn with the
// dealer's chances, until a tray cannot clear a line and keep the 3 zones. Points average only runs with a successful first tray.
// Information only: adding these points to the pick won 58% vs 67% of 72 simulated games (2026-12-26).
function openRunner(L,H,cap=10,memo=null,conditional=false){
 const D=trayDealer(),deals=memo?.deals||new Map(),moves=memo?.moves||new Map();let s=(Math.imul(L,0x9E3779B1)^Math.imul(H,0x85EBCA77))>>>0;
 const rnd=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
 const deal=(lo,hi)=>{const k=lo+','+hi;let v=deals.get(k);if(!v){let c=0;v=[...D.dist(lo,hi,8).M].map(([key,q])=>[key,c+=q]);if(deals.size>70000)deals.clear();deals.set(k,v);}const u=rnd()*v[v.length-1][1];return(v.find(x=>x[1]>=u)||v[v.length-1])[0];};
 const move=(lo,hi,key)=>{const k=lo+','+hi+'|'+key;let r=moves.get(k);if(r!==undefined)return r;r=null;if(memo)memo.work++;
  const ids=key.split(',').map(Number),all=D.finals(lo,hi,ids);let list=all.filter(f=>f[3]&&D.zones(f[0],f[1]));if(list.length)D.rememberOutcome(lo,hi,ids,2);else if(all.length<=200000)D.rememberOutcome(lo,hi,ids,all.some(f=>f[3])?1:all.length?0:-1);
  if(list.length>ROUTE.next){const best=[];for(const f of list){f[5]=f[2]+ROUTE.aid*D.guess(f[0],f[1]);let j=best.length;while(j>0&&best[j-1][5]<f[5])j--;if(j<ROUTE.next){best.splice(j,0,f);if(best.length>ROUTE.next)best.pop();}}list=best;}
  let top=-1e9;for(const f of list){if(f[2]+ROUTE.aid*1.000001<top)continue;const v=f[2]+ROUTE.aid*D.openChance(f[0],f[1],(top-f[2])/ROUTE.aid);if(v>top){top=v;r=f;}}
  if(moves.size>100000)moves.clear();moves.set(k,r);return r;};
 const run={games:0,openGames:0,turns:0,two:0,points:0,squares:0,
  // Play on to `games` in total. Stopping and going on later gives the same figures as one long run.
  to(games){for(;run.games<games;run.games++){let lo=L,hi=H,n=0,p=0;while(n<cap){const f=move(lo,hi,deal(lo,hi));if(!f)break;n++;p+=f[2];lo=f[0];hi=f[1];}run.turns+=n;run.points+=p;run.squares+=p*p;if(n>0)run.openGames++;if(n>=2)run.two++;}return run;},
  result:()=>({turns:run.turns/run.games,two:run.two/run.games,points:conditional?(run.openGames?run.points/run.openGames:0):run.points/run.games,...(conditional?{openGames:run.openGames,games:run.games}:{})})};
 return run;
}
function openRun(grid,games=200,cap=10,memo=null,mode="route"){const m=maskFromGrid(grid);return openRunner(m.lo|0,m.hi|0,cap,memo,mode==="anti-trap").to(games).result();}
// V12.50.55 all-board search. All eligible distinct boards get a predicted continuation score.
// The offline model was calibrated against openRun on 130 stratified boards, input-board grouped split.
// The model is an estimate, never a proof of a global optimum. Equal score bands each get finalists.
const TOTAL_MODEL={"kind":"boost","bias":124.94166666666666,"rate":0.12,"trees":[[[10,22,-2,-2,19,-2,-2],[3.081138849258423,1.5731321573257446,-2.0,-2.0,39.8515625,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[349.6032646048109,30.423507462686604,-97.83092592592592,292.76212121212126,1062.4380555555558,838.6901515151515,1313.976754385965]],[[10,22,-2,-2,19,-2,-2],[3.081138849258423,1.5731321573257446,-2.0,-2.0,41.4453125,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[303.60726682451195,26.772686567164147,-86.09121481481482,257.6306666666667,921.8711627325888,748.5869546783625,1172.5093635477583]],[[7,22,-2,-2,24,-2,-2],[3.673604369163513,0.5,-2.0,-2.0,0.8476509749889374,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[265.79693605748196,-32.83403184135364,-100.93497374174173,84.3078435127212,709.9147857531864,502.40250295385994,1007.9773751087188]],[[8,10,-2,-2,1,-2,-2],[3.081138849258423,3.081138849258423,-2.0,-2.0,4.0615527629852295,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[232.26621910947625,11.241998797109416,-16.82320134218402,725.5905241578981,702.8339139680637,484.43767449085175,892.8859011577563]],[[8,22,-2,-2,24,-2,-2],[3.081138849258423,0.5,-2.0,-2.0,1.0260027647018433,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[201.98769985605784,7.879320626095393,-88.76021729060507,141.00857560312778,615.2507007972681,505.78165415627745,935.3195878474913]],[[18,7,-2,-2,7,-2,-2],[29.5,5.787757158279419,-2.0,-2.0,3.673604369163513,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[177.78808307509766,596.9046353979664,515.3521946017935,911.0609721542771,24.308782224469724,-32.2592007380449,277.3555664074361]],[[18,7,-2,-2,22,-2,-2],[29.5,5.787757158279419,-2.0,-2.0,0.5,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[155.90861622432928,529.866880045199,453.50993124957824,801.7336554957639,18.966153416686872,-75.21561797078438,127.55767423326199]],[[18,24,-2,-2,7,-2,-2],[29.5,1.0687322616577148,-2.0,-2.0,3.673604369163513,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[135.0146956250516,466.63866984073417,405.41886023664523,732.1205573124628,13.574930419308764,-31.342395190046673,220.54714176075322]],[[8,7,-2,-2,7,-2,-2],[3.534826397895813,3.673604369163513,-2.0,-2.0,5.958039999008179,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[117.29293635585054,17.43262850534338,-29.25890305097893,189.255833714419,438.5826224835693,396.03296497437015,707.27823329211]],[[8,22,-2,-2,7,-2,-2],[3.534826397895813,0.5,-2.0,-2.0,5.787757158279419,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[98.2531791751407,10.572184925073998,-60.40307520552359,84.50271085814173,380.35724763187727,331.4367863817357,551.704324494159]],[[24,22,-2,-2,15,-2,-2],[0.6433990299701691,0.5,-2.0,-2.0,5.5,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[82.28388812050065,-1.5848075472149779,-53.154706180860764,55.18469457979671,311.309941674647,222.9552616321335,415.97445658126105]],[[24,7,-2,-2,9,-2,-2],[0.8476509749889374,3.673604369163513,-2.0,-2.0,5.147585868835449,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[69.30618649012192,6.785316251181824,-28.901303583267143,114.25431425071913,310.0115369100414,282.18643258338966,601.3100812097922]],[[14,7,-2,-2,21,-2,-2],[1.5,5.958039999008179,-2.0,-2.0,2.1180340051651,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[59.716933778090166,246.3442012678033,219.5549654241327,457.10308452393224,-5.084200766949083,-39.73509181202695,48.370341377709174]],[[5,21,-2,-2,9,-2,-2],[4.9494898319244385,2.1180340051651,-2.0,-2.0,5.147585868835449,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[48.82860362896065,-0.9930695776967897,-37.086601064958344,46.93250266563384,240.64204547459175,218.4834464236726,483.8024260857371]],[[24,25,-2,-2,7,-2,-2],[0.8476509749889374,0.5,-2.0,-2.0,5.958039999008179,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[43.22565907832013,-1.7931998925757233,-42.886453991225046,37.15430808940878,216.54826611626922,184.32394571491355,363.2973897864406]],[[14,9,-2,-2,21,-2,-2],[1.5,5.147585868835449,-2.0,-2.0,2.1180340051651,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[38.70407107895108,173.0410745726233,156.4070591649541,389.309385943937,-7.940721800796224,-32.05032358713282,26.698162736470614]],[[15,21,-2,-2,9,-2,-2],[5.5,2.1180340051651,-2.0,-2.0,5.288122653961182,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[33.410711066118544,2.548250789500813,-32.27171149766048,49.54629025066751,202.12549391162878,182.95700347641184,396.3663741286923]],[[15,24,-2,-2,22,-2,-2],[5.5,0.4284108132123947,-2.0,-2.0,22.134791374206543,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[30.542720809946612,2.854126207712511,-24.158623410193307,52.09813487319628,181.90703796882627,161.00216305924243,348.80240923324914]],[[8,11,-2,-2,10,-2,-2],[3.081138849258423,2.3427789211273193,-2.0,-2.0,2.737089157104492,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[26.41456920859041,-13.44614540979745,11.163733705542805,-89.50279484767665,111.27931646064195,-307.22167543328703,138.17130538794044]],[[14,9,-2,-2,24,-2,-2],[1.5,5.147585868835449,-2.0,-2.0,0.49709226191043854,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[22.428480747144476,111.42879024394011,94.79074858403933,262.3324233102018,-8.474404494798458,2.305752135677359,-111.56831955865637]],[[8,11,-2,-2,18,-2,-2],[3.081138849258423,2.3427789211273193,-2.0,-2.0,34.0,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[18.00149843885409,-15.326669101122736,6.083533517106641,-82.6287205510588,88.95824223364345,72.75738837579263,400.5366551913964]],[[15,21,-2,-2,9,-2,-2],[5.5,2.1180340051651,-2.0,-2.0,5.288122653961182,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[15.314685921775416,-4.250600139005369,-29.69976029484848,22.638888360305017,122.27158305404375,106.90042334710256,250.15478607638715]],[[15,13,-2,-2,8,-2,-2],[5.5,3.5,-2.0,-2.0,4.9494898319244385,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[11.783671442558855,-5.452015649696576,-1.098327766570593,-123.3353531222583,106.00542754688855,85.90017527519032,198.27134723229915]],[[1,13,-2,-2,9,-2,-2],[4.182873010635376,3.5,-2.0,-2.0,5.147585868835449,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[10.377169038929638,-7.415583756169765,-3.796039018216021,-108.53511074758731,83.42110156617981,67.35329910345848,185.38593281943827]],[[24,10,-2,-2,18,-2,-2],[0.4284108132123947,2.1180340051651,-2.0,-2.0,37.5,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[9.25343641219344,-20.97985007407178,6.019187843374132,-82.61264111768129,47.220819441456726,38.96846133532456,698.2579624019329]],[[7,10,-2,-2,13,-2,-2],[3.673604369163513,2.3427789211273193,-2.0,-2.0,1.5,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[9.456029328058593,-16.238270748250972,2.3250475718349826,-110.54333423444336,47.668065338980526,33.9482063580417,314.18757926423126]],[[15,22,-2,-2,6,-2,-2],[5.5,0.5,-2.0,-2.0,2.2247449159622192,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[8.894628822761904,-3.4631628250703765,-29.503553213064063,19.36879448006345,76.45055649757838,317.14431474721096,62.15580300800433]],[[3,21,-2,-2,6,-2,-2],[4.9494898319244385,2.1180340051651,-2.0,-2.0,2.2247449159622192,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[8.570667281841061,-1.8974152528094304,-22.480878218269837,19.044545959668106,76.21058519804423,279.0869969775456,59.319687240446015]],[[9,13,-2,-2,12,-2,-2],[5.147585868835449,3.5,-2.0,-2.0,0.5,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[7.124146467309137,2.834788090652886,6.1442160908857435,-95.02003888771334,141.52404226920513,111.39259047647738,201.78694585466064]],[[24,9,-2,-2,18,-2,-2],[0.4284108132123947,3.3131896257400513,-2.0,-2.0,37.5,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[6.415410935260139,-14.632946948852329,-20.35546837974683,263.27930616667174,32.84823246414556,23.64850290954358,590.7234784433667]],[[15,4,-2,-2,10,-2,-2],[5.5,3.8708287477493286,-2.0,-2.0,3.807320475578308,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[6.280138175386272,-2.948656681047532,3.882345046289478,-82.84803755557337,56.73088339055771,242.02143106018866,43.49584427129835]],[[24,24,-2,-2,18,-2,-2],[0.4284108132123947,0.41050316393375397,-2.0,-2.0,37.5,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[5.603841078987205,-13.406139469388258,-5.014776987222682,-163.6199981675123,29.476839907179663,19.770944959326776,519.3707796246081]],[[8,13,-2,-2,2,-2,-2],[4.9494898319244385,3.5,-2.0,-2.0,4.527355909347534,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[5.665577903659518,0.84091954726561,4.147167763682274,-89.29384937100693,94.43929166130742,167.14267729528092,76.26344525281405]],[[0,7,-2,-2,19,-2,-2],[0.5,3.924095869064331,-2.0,-2.0,15.5078125,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[5.092320394828407,-21.02968658067881,-16.910808382878532,-161.07154530588826,19.83861465519539,241.4036386611675,11.002014462486626]],[[21,22,-2,-2,8,-2,-2],[2.1180340051651,2.63895845413208,-2.0,-2.0,2.1180340051651,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[4.643395375985718,-13.39062930649727,3.6134531195387645,-120.17025837580667,23.828528016925077,391.2133817338889,9.990628336562217]],[[8,13,-2,-2,7,-2,-2],[4.9494898319244385,3.5,-2.0,-2.0,5.743902921676636,-2.0,-2.0],[1,2,-1,-1,5,-1,-1],[4,3,-1,-1,6,-1,-1],[2.877186452469973,-1.3461979537036435,1.4179746647994111,-76.81024746797948,80.5874595260645,14.85803479942797,97.01981570772364]]]};
function fastFuture(D,lo,hi){
 const f=D.cheap(lo,hi);f.push(D.guess(lo,hi,f),Number(D.zones(lo,hi)));const m=TOTAL_MODEL;
 const tree=t=>{let k=0;while(t[0][k]>=0)k=f[t[0][k]]<=t[1][k]?t[2][k]:t[3][k];return t[4][k];};
 let v=m.kind==='ridge'?m.bias+f.reduce((s,x,i)=>s+x*m.w[i],0):m.kind==='boost'?m.bias+m.rate*m.trees.reduce((s,t)=>s+tree(t),0):m.trees.reduce((s,t)=>s+tree(t),0)/m.trees.length;
 return Math.max(0,v);
}
// V12.50.62: one mode. Every eligible end board is judged, but a board stops being played as soon as even its ceiling is
// below the leader, so nearly all of the 200-game runs are saved. Checked against 200 games for every board: same picks.
const RACE={low:50,lowTop:650,predTop:2400,openTop:2300,openAdd:250,openMean:1000,sdAdd:100,sdOpen:400,scout:24,lead:3,z:3.3,sd:750,prior:6,rounds:[4,8,16,32,64,120],
 // Near-empty boards only: up to 170,000 end boards that are all about as good, so none can be dropped early. Every board
 // still gets the quick forecast; the best of them are checked exactly and played until `work` moves have been worked out.
 // Small limit: at most 12 blocks before the move, or over 20,000 end boards.
 empty:12,limit:{check:3000,race:600,work:16000},emptyLimit:{check:1500,race:300,work:8000}};
const boardTotal=(points,run)=>Math.round((points+Math.round(run.points))/100)*100;
// Probabilities are sums of fractional weights; differences below numerical precision are ties.
const compareOpen=(a,b)=>Math.round(b*1e9)-Math.round(a*1e9);
// search: 'accurate' = the race; 'exhaustive-total' = 200 games for every board (slow, reference for the tests);
// 'part:i:n' = the race over every n-th board, to share one aid between workers (join the results with adviseMerge).
// Anti-trap is deliberately a separate mode. Detailed Impossible support
// is computed per candidate; 5-percentage-point risk bands preserve score ties.
const ANTI_LIMIT=3000;
function antiRisk(D,lo,hi){
 const d=D.dist(lo,hi,400),p={open:0,trap:0,cut:0,dead:0};
 for(const [k,w] of d.M){const v=D.outcome(lo,hi,k.split(",").map(Number));p[v===2?"open":v===1?"trap":v===0?"cut":"dead"]+=w;}
 const exact=d.kind!=="mau",hard=p.cut+p.dead,allOpen=exact&&p.open>=1-1e-8;
 const tier=allOpen?0:exact&&hard<=1e-8?1:exact?2:3;
 return {...p,hard,exact,allOpen,total:d.M.size,tier,hardBand:Math.ceil(Math.max(0,hard-1e-8)*20),openBand:Math.floor(Math.min(1,p.open+1e-8)*20)};
}
function antiCompare(a,b){return a.tier-b.tier||a.hardBand-b.hardBand||b.openBand-a.openBand;}
function totalBoardSearch(boardGrid,rawPieces,aid,win=null,deleteChoice='auto',progress=null,search='accurate',mode='route'){
 const D=trayDealer(),{byBoard,paths}=collectFinals(boardGrid,rawPieces,aid,true),reference=search==='exhaustive-total';
 const part=/^part:(\d+):(\d+)$/.exec(search),partAt=part?+part[1]:0,parts=part?+part[2]:1;
 const only=aid==='delete'&&deleteChoice!=='auto'?Number(deleteChoice):null;
 let total=0,kept=0;for(const b of byBoard.values()){if(only!==null&&b.deleteInfo.deleted!==only)continue;total++;if(CHAIN(b))kept++;}
 if(!total)return null;
 // No minimum score and no 3-zone cutoff: every board that keeps the chain is eligible. If none keeps it, all boards are.
 let boards=[];let order=0;
 for(const b of byBoard.values()){
  if(only!==null&&b.deleteInfo.deleted!==only||kept&&!CHAIN(b))continue;
  if(order%parts===partAt)boards.push({b,lo:b.lo|0,hi:b.hi|0,order,run:null,forecast:null,open:null,chance:0,top:Infinity,near:0});
  order++;
 }
 if(!boards.length)return null;
 const eligible=boards.length,anti=mode==='anti-trap',stats={paths,eligible,estimated:0,played:0,simulated:0,exactAll:reference,limited:false};
 const notify=done=>{if(progress)progress({eligible,done});};
 if(anti){
  const need=win&&win.score!=null?(win.target||30000)-win.score:Infinity;
  const direct=boards.filter(x=>x.b.score>=need);
  // If the goal can be reached immediately, preserve all higher score choices,
  // i.e. 30k is a minimum rather than a scoring cap.
  if(direct.length){const max=Math.max(...direct.map(x=>x.b.score));boards=direct.filter(x=>x.b.score===max);}
  else{
   if(!reference&&boards.length>ANTI_LIMIT){
    // This explicit cap is a responsiveness fallback, not proof of optimality.
    // Retain candidates from every score band before filling by cheap prediction.
    const buckets=new Map();
    for(const x of boards){x.antiGuess=D.guess(x.lo,x.hi);const k=Math.round(x.b.score/100)*100;let a=buckets.get(k);if(!a)buckets.set(k,a=[]);a.push(x);}
    const selected=[],remaining=[];for(const a of buckets.values()){a.sort((x,y)=>y.antiGuess-x.antiGuess||y.b.score-x.b.score);selected.push(...a.slice(0,Math.min(6,a.length)));remaining.push(...a.slice(6));}
    remaining.sort((x,y)=>y.antiGuess-x.antiGuess||y.b.score-x.b.score);boards=selected.concat(remaining).slice(0,ANTI_LIMIT);stats.limited=true;
   }
  }
  let best=null,chosen=[],n=0;
  for(const x of boards){x.anti=antiRisk(D,x.lo,x.hi);if(!best||antiCompare(x.anti,best)<0){best=x.anti;chosen=[x];}else if(antiCompare(x.anti,best)===0)chosen.push(x);
   if(++n%25===0)notify(n);}
  stats.antiChecked=n;stats.antiRanked=chosen.length;stats.antiDirect=direct.length>0;boards=chosen;
  if(!boards.length)return null;
 }

 const memo={deals:new Map(),moves:new Map(),work:0},hundreds=v=>Math.round(v/100)*100;
 const totalOf=x=>boardTotal(x.b.score,x.forecast),chanceOf=x=>x.anti?x.anti.open:x.open??(x.open=D.openChance(x.lo,x.hi));
 const better=(a,b)=>totalOf(b)-totalOf(a)||compareOpen(chanceOf(a),chanceOf(b))||b.forecast.turns-a.forecast.turns||b.b.score-a.b.score||a.order-b.order;
 let pick=null;
 const play=(x,games)=>{if(!x.run){x.run=openRunner(x.lo,x.hi,10,memo,anti);stats.played++;}x.run.to(games);};
 const full=x=>{play(x,200);x.forecast=x.run.result();stats.simulated++;if(!pick||better(x,pick)<0)pick=x;};
 if(reference){for(const x of boards){full(x);if(stats.simulated%20===0)notify(stats.simulated);}stats.estimated=eligible;}
 else if(!anti){
  // Ceilings, loosest first: quick forecast, exact chance that the next tray stays open, then the games played so far.
  for(const x of boards){const f=fastFuture(D,x.lo,x.hi);x.pred=x.b.score+f;x.top=x.b.score+(f<RACE.low?RACE.lowTop:f+RACE.predTop);stats.estimated++;}
  const ceiling=(x,floor)=>{const p=x.anti?x.anti.open:D.nextOpen(x.lo,x.hi,floor);x.top=Math.min(x.top,x.b.score+(p>0?RACE.openTop*p+RACE.openAdd:0));x.chance=p;x.near=x.b.score+RACE.openMean*p;return x;};
  // Later points follow the exact chance closely (about 1,000 x chance). Games played so far are weighed against that.
  const reach=x=>{const r=x.run,n=r.games,m=r.points/n,s0=(RACE.sdAdd+RACE.sdOpen*x.chance)**2,
    v=(Math.max(0,r.squares-n*m*m)+RACE.prior*RACE.sd*RACE.sd)/(n+RACE.prior-1),vn=v*(1/n-1/200)+1,mean=(RACE.openMean*x.chance/s0+m/vn)/(1/s0+1/vn);
   return hundreds(Math.min(x.top,x.b.score+mean+RACE.z*Math.sqrt(1/(1/s0+1/vn))));};
  let live=[...boards].sort((x,y)=>y.pred-x.pred||y.b.score-x.b.score||x.order-y.order);
  // The leader comes from the best quick forecasts, checked with the exact chance.
  for(const x of live.slice(0,RACE.scout).map(x=>ceiling(x)).sort((x,y)=>y.near-x.near).slice(0,RACE.lead))full(x);
  const wanted=()=>totalOf(pick),limit=order>20000||boardGrid.flat().filter(Boolean).length<=RACE.empty?RACE.emptyLimit:RACE.limit;
  live=live.filter(x=>!x.forecast&&hundreds(x.top)>=wanted());stats.quick=live.length;
  if(live.length>limit.check){live.length=limit.check;stats.limited=true;}
  let seen=0;const kept2=[],out=eligible-live.length;notify(out);
  for(const x of live){ceiling(x,(wanted()-50-x.b.score-RACE.openAdd)/RACE.openTop);if(hundreds(x.top)>=wanted())kept2.push(x);if(++seen%50===0)notify(out+seen-kept2.length);}
  live=kept2.sort((x,y)=>y.near-x.near);stats.checked=live.length;
  if(live.length>limit.race){live.length=limit.race;stats.limited=true;}
  const mean=x=>x.b.score+x.run.points/x.run.games;
  for(const games of RACE.rounds){
   const next=[];let i=0;notify(eligible-live.length);
   for(const x of live){i++;if(memo.work>limit.work){stats.limited=true;break;}if(hundreds(x.top)<wanted())continue;play(x,games);if(reach(x)>=wanted())next.push(x);if(i%10===0)notify(eligible-live.length+i-next.length);}
   live=(stats.limited&&memo.work>limit.work?live.filter(x=>x.run&&reach(x)>=wanted()):next).sort((x,y)=>mean(y)-mean(x));
   if(memo.work>limit.work){live.length=Math.min(live.length,2);break;}
   if(live.length&&live[0].b.score+live[0].run.points/games>=wanted()-50){full(live[0]);live=live.slice(1).filter(x=>reach(x)>=wanted());}
  }
  for(const x of live)if(reach(x)>=wanted())full(x);
 }
 else{
  // Conditional continuation score: first-tray failures are excluded from the
  // points denominator. Keep risk metrics separate from conditional points.
  const limit=order>20000||boardGrid.flat().filter(Boolean).length<=RACE.empty?RACE.emptyLimit:RACE.limit;
  for(const x of boards){const f=fastFuture(D,x.lo,x.hi),p=Math.max(.05,Math.min(1,D.guess(x.lo,x.hi)));x.pred=x.b.score+f/p;stats.estimated++;}
  let live=[...boards].sort((x,y)=>y.pred-x.pred||y.b.score-x.b.score||x.order-y.order);
  stats.quick=live.length;
  if(live.length>limit.check){live.length=limit.check;stats.limited=true;}
  const zero=[];
  for(const x of live){x.chance=D.nextOpen(x.lo,x.hi);if(x.chance===0)zero.push(x);}
  zero.sort((a,b)=>b.b.score-a.b.score||a.order-b.order);
  if(zero.length)for(const x of zero){if(hundreds(x.b.score)!==hundreds(zero[0].b.score))break;full(x);}
  live=live.filter(x=>x.chance>0);
  stats.checked=live.length;
  if(stats.limited&&live.length>limit.race){live.length=limit.race;stats.limited=true;}
  for(const x of live.slice(0,RACE.lead))full(x);
  live=live.filter(x=>!x.forecast);
  const wanted=()=>totalOf(pick);
  const mean=x=>x.b.score+(x.run.openGames?x.run.points/x.run.openGames:0);
  // Race using successful sample counts, not the total number of attempts.
  // Low-success samples are retained for more draws rather than ranked as zero.
  const reach=x=>{
   const r=x.run,n=r.openGames;if(r.games>=200)return hundreds(mean(x));
   if(n<12)return Infinity;
   const m=r.points/n,v=(Math.max(0,r.squares-n*m*m)+RACE.prior*RACE.sd*RACE.sd)/(n+RACE.prior-1);
   return hundreds(x.b.score+m+RACE.z*Math.sqrt(v/n));
  };
  for(const games of RACE.rounds){
   const next=[];let i=0;notify(eligible-live.length);
   for(const x of live){i++;if(memo.work>limit.work){stats.limited=true;break;}play(x,games);if(reach(x)>=wanted())next.push(x);if(i%10===0)notify(eligible-live.length+i-next.length);}
   live=(stats.limited&&memo.work>limit.work?live.filter(x=>x.run&&reach(x)>=wanted()):next).sort((x,y)=>mean(y)-mean(x));
   if(memo.work>limit.work){live.length=Math.min(live.length,2);break;}
   if(live.length&&mean(live[0])>=wanted()-50){full(live[0]);live=live.slice(1).filter(x=>reach(x)>=wanted());}
  }
  for(const x of live)if(reach(x)>=wanted())full(x);
 }
 stats.work=memo.work;notify(eligible);
 const b=pick.b,tier=!CHAIN(b)?2:D.zones(pick.lo,pick.hi)?0:1,need=win&&win.score!=null?(win.target||30000)-win.score:Infinity;
 let saved=0,goodSaved=0,rescueScore=0;const left={...(win?.aids||{single:3,bomb:3,delete:3})};if(aid!=='none')left[aid]=Math.max(0,(left[aid]||0)-1);
 // Evaluate blocked next trays using only remaining aids. A good rescue keeps combo and all 3 zones, and earns >= 300 points.
 for(const [k,p] of D.dist(pick.lo,pick.hi,anti?400:8).M){const ids=k.split(',').map(Number);if(D.outcome(pick.lo,pick.hi,ids)===2)continue;
  if(!Object.values(left).some(n=>n>0))continue;
  const O=D.aids(pick.lo,pick.hi,ids,left);let best=-1;
  for(const list of Object.values(O))for(const f of list)if(f[3]&&f[2]>best&&D.zones(f[0],f[1]))best=f[2];
  if(best>=0){saved+=p;rescueScore+=p*best;if(best>=300)goodSaved+=p;}}

 return {path:pathOf(b).map(x=>[x.type,x.i,x.r,x.c]),del:b.deleteInfo?[b.deleteInfo.deleted,b.deleteInfo.last?1:0]:null,tier,
  order:pick.order,value:totalOf(pick),wins:b.score>=need,open:chanceOf(pick),saved,goodSaved,rescuePoints:saved?Math.round(rescueScore/saved):0,run:pick.forecast,search:stats,anti:pick.anti||null};
}
function routeSolve(boardGrid,rawPieces,aid,win,deleteChoice,progress,search,mode="route"){
 const r=totalBoardSearch(boardGrid,rawPieces,aid,win,deleteChoice,progress,search,mode);
 if(!r)return {found:false,complete:false,mode,suggest_assists:aid==='none'?['bomb','single','delete']:[],message:aid==='none'?'Không thể đặt đủ các khối khi không dùng trợ.':'Không tìm được cách đặt đủ các khối với trợ đã chọn.'};
 const s=describePath(boardGrid,rawPieces,aid,r.path,r.del);
 s.route={order:r.order,tier:r.tier,value:r.value,wins:r.wins,open:r.open,saved:r.saved,goodSaved:r.goodSaved,rescuePoints:r.rescuePoints,search:r.search,...(r.anti?{anti:r.anti}:{})};s.routeRun=r.run;
 return s;
}
// Joins the results of one aid that was searched in parts. Same order of comparison as inside one search.
function adviseMerge(list){
 const found=list.filter(o=>o.found);if(!found.length)return list[0];
 const R=o=>o.result.route,T=o=>boardTotal(o.points,o.routeRun);
 const best=[...found].sort((a,b)=>(R(a).anti&&R(b).anti?(Number(R(b).wins)-Number(R(a).wins)||(R(a).wins&&R(b).wins?b.points-a.points:0)||antiCompare(R(a).anti,R(b).anti)):0)||T(b)-T(a)||compareOpen(R(a).open,R(b).open)||b.routeRun.turns-a.routeRun.turns||b.points-a.points||R(a).order-R(b).order)[0];
 const sum=k=>found.reduce((n,o)=>n+R(o).search[k],0);
 R(best).search={...R(best).search,limited:found.some(o=>R(o).search.limited),eligible:sum('eligible'),estimated:sum('estimated'),played:sum('played'),simulated:sum('simulated'),...(R(best).anti?{antiChecked:sum('antiChecked'),antiRanked:sum('antiRanked')}:{})};
 return best;
}
function routeCombine(options,mode='route'){
 const found=options.filter(o=>o.found&&o.result.route),R=o=>o.result.route,pct=x=>Math.round(x*100)+'%',name={none:'Không trợ',single:'Nhét',bomb:'Bom',delete:'Xóa'},vi=n=>n.toLocaleString('vi-VN');
 if(!found.length)return {mode,options,recommended:null,reasons:['Không có lựa chọn nào đặt được với các trợ đang còn.']};
 // V12.50.54: total points = current move + mean points from the following open trays (200 games, max 10 turns).
 // The page precomputes these in parallel forecast workers. Node/worker callers can compute them here.
 const key=o=>o.result.final_board.map(row=>row.map(Number).join('')).join('/'),runs=new Map();
 const valid=r=>r&&Number.isFinite(r.points)&&Number.isFinite(r.turns);
 for(const o of found)if(valid(o.routeRun))runs.set(key(o),o.routeRun);
 for(const o of found){
  const k=key(o);if(!valid(o.routeRun)){if(!runs.has(k))runs.set(k,openRun(o.result.final_board,200,10,null,mode));o.routeRun=runs.get(k);}
  o.expectedPoints=Math.round(o.routeRun.points);
  o.totalExpected=o.points+o.expectedPoints;
  o.totalHundreds=Math.round(o.totalExpected/100)*100;
 }
 // Compare the already-selected end boards; do not change any individual card's exhaustive ranking.
 // Initial, tunable policy thresholds: 70% likely open; >=80% of blocked trays can be rescued for >=300;
 // spending Nhét/Bom rather than a viable Xóa needs >=500 rounded expected points of additional value.
 const MIN_OPEN=.70,MIN_RESCUE=.80,STRONG_GAIN=500;
 const chance=o=>Number.isFinite(R(o).open)?Math.max(0,Math.min(1,R(o).open)):0;
 const rescue=o=>{const blocked=1-chance(o);return blocked>1e-9?Math.min(1,Math.max(0,(R(o).goodSaved||0)/blocked)):0;};
 const safe=o=>!!o&&o.keepsChain&&(o.zones===3||o.zones==null&&R(o).tier===0)&&chance(o)>=MIN_OPEN-1e-9&&(mode!=='anti-trap'||R(o).anti?.exact&&R(o).anti.hard<=1e-8);
 const recoverable=o=>!!o&&o.keepsChain&&rescue(o)>=MIN_RESCUE-1e-9;
 const playable=o=>safe(o)||recoverable(o);
 const rank=(a,b)=>(mode==="anti-trap"&&R(a).anti&&R(b).anti?antiCompare(R(a).anti,R(b).anti):0)||b.totalHundreds-a.totalHundreds||compareOpen(chance(a),chance(b))||b.routeRun.turns-a.routeRun.turns||AID_COST[a.aid]-AID_COST[b.aid];
 const best=l=>[...l].sort(rank)[0];
 const none=found.find(o=>o.aid==='none'),del=found.find(o=>o.aid==='delete');
 const chain=found.filter(o=>o.keepsChain),pool=chain.length?chain:found;
 const strong=best(pool.filter(o=>(o.aid==='single'||o.aid==='bomb')&&playable(o)));
 let pick,why;
 const finish=found.filter(o=>R(o).wins);
 if(finish.length){pick=[...finish].sort((a,b)=>AID_COST[a.aid]-AID_COST[b.aid]||(mode==='anti-trap'?b.points-a.points:0)||rank(a,b))[0];why='Đạt mục tiêu ngay: ưu tiên dùng ít trợ nhất.';}
 else if(safe(none)){pick=none;why='Không trợ vẫn giữ combo, đủ 3 vùng và tỷ lệ thả thoáng '+pct(chance(none))+'. Để dành trợ.';}
 else if(recoverable(none)){pick=none;why='Không trợ giữ combo; nếu khay sau bị chặn, khoảng '+pct(rescue(none))+' trường hợp có trợ còn lại cứu được, giữ 3 vùng và ăn ít nhất 300 điểm. Để dành trợ cho lúc cần.';}
 else if(safe(del)&&(!strong||strong.totalHundreds-del.totalHundreds<STRONG_GAIN)){
  pick=del;why='Xóa giữ combo, đủ 3 vùng, tỷ lệ thả thoáng '+pct(chance(del))+'. Nhét/Bom chưa hơn Xóa ít nhất '+vi(STRONG_GAIN)+' điểm tổng (hoặc bàn không đủ an toàn).';
 }else if(safe(del)&&strong){
  pick=strong;why=name[pick.aid]+' hơn Xóa '+vi(pick.totalHundreds-del.totalHundreds)+' điểm tổng và vẫn có khả năng đi tiếp tốt.';
 }else{
  const viable=pool.filter(playable);pick=best(viable.length?viable:pool);
  why=viable.length?'Không trợ không đủ an toàn; chọn bàn còn khả năng đi tiếp tốt với tổng điểm cao nhất.':'Chưa có bàn đủ an toàn; chọn tổng điểm cao nhất trong các phương án '+(chain.length?'giữ combo':'còn lại')+'.';
 }
 const reasons=[why,name[pick.aid]+': '+vi(pick.points)+' điểm hiện tại + '+vi(pick.expectedPoints)+' điểm thả dự kiến = '+vi(pick.totalExpected)+' điểm tổng → '+vi(pick.totalHundreds)+' (làm tròn hàng trăm).'];
 if(!R(pick).wins&&pick.aid!=='none'){
  if(!none)reasons.unshift('Không trợ: không có lời giải cho khay hiện tại.');
  else if(!none.keepsChain)reasons.unshift('Không trợ: mất combo.');
  else reasons.unshift('Không trợ: '+none.zones+'/3 vùng, khay sau thoáng '+pct(chance(none))+'; cứu tốt '+pct(rescue(none))+' số khay bị chặn.');
 }
 if(R(pick).wins)reasons.push('Đủ điểm về đích ngay lượt này.');
 if(!pick.keepsChain)reasons.push('Lưu ý: phương án này chưa giữ combo.');
 if(mode==='anti-trap'&&R(pick).anti){const a=R(pick).anti;reasons.push('Chống bẫy Impossible: '+(a.exact?'':'ước lượng · ')+'thoáng '+pct(a.open)+' · kẹt '+pct(a.trap)+' · cắt/không đặt '+pct(a.hard)+'.');}
 return {mode,options,recommended:pick.aid,reasons};
}
root.BlockPuzzleSolver={version:VERSION,totalBoardSearch,trayForecast,openRun,adviseMerge,drawNextTray,
 boardRisk:g=>{const m=maskFromGrid(g);return boardRisk({lo:m.lo,hi:m.hi});},
 zoneTrapRisk:g=>{const m=maskFromGrid(g);return zoneTrapRisk({lo:m.lo,hi:m.hi});},
 trayOutcome:(g,pieces,exhaustive=false)=>{const m=maskFromGrid(g);return (exhaustive?trayOutcome:trayOutcomeFast)(m.lo,m.hi,pieces.map(catalogId));},
 winChance,optionWinChance,winState:g=>{const m=maskFromGrid(g);return winState(m.lo,m.hi);},adviseAids,adviseAidList,adviseOption,allFinals,describePath,adviseCombine,deleteFirst,pocketCells:g=>{const m=maskFromGrid(g);return pocketCells(m.lo,m.hi);},zoneSpareKey:g=>zoneSpareKey(maskFromGrid(g)),solve,samplePracticeTray,maskFromGrid,gridFromMask,canonicalPiece,pointsForLines,assess,futureFit,place,placements,catalog:CATALOG_SRC,mcLevels:MC_LEVELS,mcPolicy:MC_POLICY,survivalCount,nextTurnStats,pieceWeights:CATALOG.map(p=>p.weight)};
// V12.54/12.50.7: the page opened from a file (file://) cannot load solver-worker.js, so it builds a Blob worker from this source.
root.BlockPuzzleSolver.engineSource=()=>'('+blockSolverEngine.toString()+')(self);';
if(typeof module!=='undefined'&&module.exports)module.exports=root.BlockPuzzleSolver;
})(typeof self!=='undefined'?self:globalThis);
