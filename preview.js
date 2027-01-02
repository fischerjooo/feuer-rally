// Only the newest preparation owns the menu. Even a non-cancellable
// completion (e.g. a GPU upload) must release its result if superseded.
export function previews({prepare,commit,signalState,delay=90}){
 let pending
 function cancel(){
   if(!pending)return
   clearTimeout(pending.timer)
   pending.controller.abort()
   pending=null
 }
 function select(choice){
   cancel()
   const controller=new AbortController()
   const job=pending={controller}
   signalState('loading',choice)
   job.timer=setTimeout(async()=>{
     let next
     try{
       next=await prepare(choice,controller.signal)
       if(pending!==job)return
       commit(next,choice,()=>{next=null})
       next=null
       pending=null
       signalState('ready',choice)
     }catch(error){
       if(pending===job){
         pending=null
         signalState('error',choice,error)
       }
     }finally{next?.dispose()}
   },delay)
 }
 return {select,cancel,get busy(){return !!pending}}
}
