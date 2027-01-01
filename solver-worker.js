/* Dedicated worker: heavy searches never block taps/scrolling on iPhone. */
importScripts('./solver-engine.js?v=12.50.72');
self.onmessage=(event)=>{
  const {id,board,pieces,mode,assist,search,deleteChoice,options,advise,available,adviseAid,win,finals,forecast,run,combineOptions}=event.data;
  try{
    if(self.BlockPuzzleSolver?.version!=='12.50.72')throw Error('Bộ giải đang dùng phiên bản cũ. Hãy tải lại trang.');
    // V12.50.38: tray counts of many end boards, one message per board.
    if(forecast){forecast.forEach((grid,index)=>self.postMessage({id,type:'forecast',index,result:run?self.BlockPuzzleSolver.openRun(grid,200,10,null,mode):self.BlockPuzzleSolver.trayForecast(grid)}));return;}
    // V12.42: one aid of the advisor (the page runs the aids in parallel workers and combines them).
    // V12.50.36: every end board of one aid (finals = the aid).
    const result=combineOptions?self.BlockPuzzleSolver.adviseCombine(board,combineOptions,mode,available,win):finals?self.BlockPuzzleSolver.allFinals(board,pieces,finals):adviseAid?self.BlockPuzzleSolver.adviseOption(board,pieces,mode,adviseAid,search,win,info=>self.postMessage({id,type:'progress',info})):advise?self.BlockPuzzleSolver.adviseAids(board,pieces,mode,available,search,win):
      self.BlockPuzzleSolver.solve(board,pieces,mode,assist,search,info=>self.postMessage({id,type:'progress',info}),deleteChoice,options);
    self.postMessage({id,type:'result',result});
  }catch(error){self.postMessage({id,type:'error',error:error?.message||String(error)});}
};
