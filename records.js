// Serialize improvement checks across same-origin tabs when Web Locks is available.
export function bestTime(store,key){
 const value=Number(store[key])
 return Number.isFinite(value)&&value>0?value:0
}
export async function finishTime(key,time,env=globalThis){
 const write=()=>{
  const store=env.localStorage
  const previous=bestTime(store,key)
  if(!previous||time<previous)store[key]=time
  return {previous,best:bestTime(store,key)}
 }
 const locks=env.navigator?.locks
 return locks?locks.request('feuer:'+key,write):write()
}
