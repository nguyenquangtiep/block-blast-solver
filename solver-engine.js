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
