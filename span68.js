// Lab only. Merge straight panel runs within a bounded error at every original ring.
export function spans(vertices,indices){
 const rails=[[],[]],posts=[]
 let offset=0,i=0
 while(offset<vertices.length){
  rails[i%2].push(vertices.slice(offset,offset+24))
  offset+=24
  if(Math.floor(i/2)%3===0){posts.push(vertices.slice(offset,offset+24));offset+=24}
  i++
 }
 if(offset!==vertices.length||indices.length!==i*24+posts.length*36)throw Error('unexpected topology')
 vertices.length=indices.length=0
 let worst=0,count=0
 for(const rows of rails){
  for(let j=0;j<rows.length;){
   const start=rows[j].slice(0,12)
   let k=j
   while(k+1<rows.length&&k-j<4){
    const end=rows[k+1].slice(12)
    let err=0
    for(let m=j;m<=k;m++){
     const u=(m-j+1)/(k+2-j)
     for(let a=0;a<12;a+=3){
      const d=l=>rows[m][12+l]-start[l]*(1-u)-end[l]*u
      err=Math.max(err,Math.hypot(d(a),d(a+1),d(a+2)))
     }
    }
    if(err>.01)break
    worst=Math.max(worst,err);k++
   }
   const base=vertices.length/3
   vertices.push(...start,...rows[k].slice(12))
   for(let n=0;n<4;n++){const a=base+n,b=base+(n+1)%4;indices.push(a,b,a+4,a+4,b,b+4)}
   count++;j=k+1
  }
 }
 for(const post of posts){
  const k=vertices.length/3;vertices.push(...post)
  for(const [a,b,c] of [[1,2,4],[2,4,1],[4,1,2]])for(const d of [k,k+c])indices.push(d,d+a,d+b,d+b,d+a,d+a+b)
 }
 console.error({before:i,count,worst,posts:posts.length})
}
