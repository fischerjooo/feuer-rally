import * as T from 'three'
// Compact only byte-identical attributes. Preserve triangle order and LOD offsets.
export function packer(){
 const slots=new Uint32Array(65536)
 return g=>{
  const {position:p,color:c,uv:t}=g.attributes,n=p.count
  if(n>32768||g.index)return
  const x=p.array,u=t.array,y=c.array,indices=new Uint16Array(n)
  const keys=new Uint32Array(x.buffer,x.byteOffset,x.length)
  let count=0
  slots.fill(0)
  for(let i=0;i<n;i++){
   const a=i*3,b=i*2
   let h=(Math.imul(keys[a],73856093)^Math.imul(keys[a+1],19349663)^Math.imul(keys[a+2],83492791))>>>16
   while(slots[h]){
    const j=slots[h]-1,k=j*3,l=j*2
    if(keys[k]===keys[a]&&keys[k+1]===keys[a+1]&&keys[k+2]===keys[a+2]&&y[k]===y[a]&&y[k+1]===y[a+1]&&y[k+2]===y[a+2]&&Object.is(u[l],u[b])&&Object.is(u[l+1],u[b+1]))break
    h=(h+1)&65535
   }
   if(!slots[h])slots[h]=i+1,indices[i]=count++
   else indices[i]=indices[slots[h]-1]
  }
  if(count*23+2*n>=23*n)return
  for(const attr of [p,c,t]){
   const m=attr.itemSize,out=new attr.array.constructor(count*m)
   let next=0
   for(let i=0;i<n;i++)if(indices[i]===next){
    for(let j=0;j<m;j++)out[next*m+j]=attr.array[i*m+j]
    next++
   }
   attr.array=out;attr.count=count
  }
  g.setIndex(new T.BufferAttribute(indices,1))
 }
}
