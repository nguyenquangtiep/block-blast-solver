/* Dedicated worker: heavy searches never block taps/scrolling on iPhone. */
importScripts('./solver-engine.js');
self.onmessage=(event)=>{
  const {id,board,pieces,mode,assist,search,deleteChoice}=event.data;
  try{
    const result=self.BlockPuzzleSolver.solve(board,pieces,mode,assist,search,info=>self.postMessage({id,type:'progress',info}),deleteChoice);
    self.postMessage({id,type:'result',result});
  }catch(error){self.postMessage({id,type:'error',error:error?.message||String(error)});}
};
