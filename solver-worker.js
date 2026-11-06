/* Dedicated worker: heavy searches never block taps/scrolling on iPhone. */
importScripts('./solver-engine.js?v=10.5.1');
self.onmessage=(event)=>{
  const {id,board,pieces,mode,assist,search,deleteChoice}=event.data;
  try{
    if(self.BlockPuzzleSolver?.version!=='10.5.1')throw Error('Bộ giải đang dùng phiên bản cũ. Hãy tải lại trang.');
    const result=self.BlockPuzzleSolver.solve(board,pieces,mode,assist,search,info=>self.postMessage({id,type:'progress',info}),deleteChoice);
    self.postMessage({id,type:'result',result});
  }catch(error){self.postMessage({id,type:'error',error:error?.message||String(error)});}
};
