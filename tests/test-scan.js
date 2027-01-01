const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const picture={width:440,height:160};
const context=vm.createContext({picture});
const scanScript=html.slice(html.indexOf('function rgbaAt('),html.indexOf("$('scanBtn').onclick"));
vm.runInContext(scanScript,context);

const tray={x:.02,y:.08,w:.92,h:.82};
const background=[23,35,68,255];
const red=[231,66,113,255],blue=[50,160,211,255],purple=[150,77,194,255];
const line=[[true,true,true,true,true]];
const elbow=[[true,false],[true,false],[true,true]];
const square=[[true,true],[true,true]];

function imageWith(pieces,frame=false){
 const {width,height}=picture,data=new Uint8ClampedArray(width*height*4);
 for(let i=0;i<data.length;i+=4)data.set(background,i);
 if(frame){
  for(let y=20;y<=137;y++)for(let x=14;x<=405;x++){
   if(x<18||x>401||y<24||y>133)data.set([51,93,133,255],(y*width+x)*4);
  }
 }
 for(const {shape,x,y,color,pitch=29,size=26} of pieces){
  shape.forEach((row,r)=>row.forEach((filled,c)=>{
   if(!filled)return;
   for(let yy=y+r*pitch;yy<y+r*pitch+size;yy++){
    for(let xx=x+c*pitch;xx<x+c*pitch+size;xx++)data.set(color,(yy*width+xx)*4);
   }
  }));
 }
 return {width,height,data};
}
function splitAndRead(pieces,frame=false){
 const image=imageWith(pieces,frame);
 const regions=context.splitTrayRegions(image,tray);
 return Array.from(regions,region=>{
  try{
   const {shape}=context.scanPiece(image,region);
   return JSON.parse(JSON.stringify(shape));
  }catch(error){
   if(error.message.includes('Không nhận thấy màu khối'))return null;
   throw error;
  }
 });
}

const left={shape:line,x:14,y:50,color:red};
const middle={shape:elbow,x:197,y:35,color:blue};
const right={shape:square,x:323,y:57,color:purple};
assert.deepEqual(splitAndRead([left,middle,right]),[line,elbow,square]);
assert.deepEqual(splitAndRead([left,{...middle,color:red},{...right,color:red}]),[line,elbow,square]);
assert.deepEqual(splitAndRead([left,right]),[line,null,square]);
assert.deepEqual(splitAndRead([middle]),[null,elbow,null]);
assert.deepEqual(splitAndRead([]),[null,null,null]);
assert.throws(()=>context.splitTrayRegions(imageWith([]),{...tray,w:.04}));

// A wide piece can extend past the first notional third of the crop.
assert.deepEqual(splitAndRead([{...left,x:58},{...middle,x:218},right]),[line,elbow,square]);
assert.deepEqual(splitAndRead([{...left,x:58},right]),[line,null,square]);

// At phone resolution, neighboring cells can have no visible seam.
const mergedSquare=Array.from({length:3},()=>[true,true,true]);
assert.deepEqual(splitAndRead([
 {shape:mergedSquare,x:24,y:38,color:red,pitch:28,size:28},
 {...middle,pitch:28,size:28},
 {...right,pitch:28,size:28}
]),[mergedSquare,elbow,square]);
const shortBar=[[true,true,true]];
assert.deepEqual(splitAndRead([
 {shape:mergedSquare,x:36,y:39,color:red,pitch:28,size:28},
 {shape:mergedSquare,x:176,y:39,color:blue,pitch:28,size:28},
 {shape:shortBar,x:312,y:66,color:purple,pitch:28,size:28}
],true),[mergedSquare,mergedSquare,shortBar]);

const saved=new Map();
context.game={};
context.localStorage={getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value)};
const regionsScript=html.slice(html.indexOf('const regionStorageKey='),html.indexOf('function drawImage('));
vm.runInContext(regionsScript,context);
saved.set('blockPuzzleSolverRegionsV9',JSON.stringify({
 ratio:picture.width/picture.height,
 regions:{
  board:{x:.05,y:.1,w:.9,h:.4},
  p0:{x:.04,y:.7,w:.25,h:.12},p1:{x:.35,y:.72,w:.25,h:.12},p2:{x:.65,y:.71,w:.27,h:.12}
 }
}));
context.loadRegions();
assert.deepEqual(Object.keys(context.game.regions),['board','tray']);
assert.equal(context.game.regions.tray.x,.04);
assert.ok(Math.abs(context.game.regions.tray.w-.88)<1e-10);
context.saveRegions();
assert.ok(saved.has('blockPuzzleSolverTrayRegions'));

console.log('TRAY SCAN TESTS PASS — uneven positions, merged cells, tray borders, mixed colors, empty slots and saved calibration');
const regressionRows=["01011111","11011111","11101111","10100010","10101110","11110000","00000000","11100000"];
const regressionTray=["010/111","111/111/111","111/100/100"];
const S=require('../solver-engine');
function checkOffsetScan(W,H){
 picture.width=W;picture.height=H;
 const scale=W/859,rect=(a)=>a.map(v=>Math.round(v*scale));
 const img={width:W,height:H,data:new Uint8ClampedArray(W*H*4)};
 const fill=(x0,y0,x1,y1,color)=>{for(let y=Math.max(0,y0);y<Math.min(H,y1);y++)for(let x=Math.max(0,x0);x<Math.min(W,x1);x++)img.data.set(color,(y*W+x)*4)};
 const box=(coords,color)=>fill(...rect(coords),color);
 box([0,0,859,1908],[17,45,82,255]);
 box([24,500,835,1310],[100,209,140,255]);
 box([30,507,828,1303],[19,55,52,255]);
 for(let r=0;r<8;r++)for(let col=0;col<8;col++)if(regressionRows[r][col]==='1')box([32+col*99.5,509+r*99.5,126+col*99.5,603+r*99.5],[229,160,25,255]);
 box([634,148,840,545],[135,30,20,255]); // top edge partly covered
 box([22,1322,836,1548],[67,97,133,255]);
 box([29,1328,829,1541],[10,25,53,255]);
 regressionTray.forEach((p,i)=>{const rows=p.split('/'),pitch=46,x=136+i*278-rows[0].length*pitch/2,y=1436-rows.length*pitch/2;rows.forEach((row,r)=>[...row].forEach((v,c)=>{if(v==='1')box([x+c*pitch,y+r*pitch,x+c*pitch+43,y+r*pitch+43],[[233,183,33,255],[230,45,118,255],[243,123,39,255]][i]);}));});
 context.game={board:Array.from({length:8},()=>Array(8).fill(false)),regions:{}};context.drawBoard=()=>{};
 const found=context.detectGameRegions(img);assert(found?.board&&found?.tray,'Detect displaced board and tray');
 context.game.regions=found;context.scanBoard(img);
 const observed=context.game.board.map(row=>row.map(Number).join(''));assert.deepEqual(JSON.parse(JSON.stringify(observed)),regressionRows);
 const actual=Array.from(context.splitTrayRegions(img,found.tray),region=>context.scanPiece(img,region).shape.map(r=>r.map(Number).join('')).join('/'));
 assert.deepEqual(actual,regressionTray);
 const p=actual.map(s=>s.split('/').flatMap((r,i)=>[...r].flatMap((v,j)=>v==='1'?[[i,j]]:[]))),b=regressionRows.map(r=>[...r].map(v=>v==='1'));
 for(const m of ['route','anti-trap']){const o=S.adviseOption(b,p,m,'none','accurate',{score:19884,target:30000,aids:{single:3,bomb:3,delete:3}});assert(o.found);assert.equal(o.points,918);}
}
checkOffsetScan(859,1908);checkOffsetScan(720,1600);
console.log('OFFSET REGRESSION PASS - 19884 board, exact 3 shapes, both modes 918 points');
