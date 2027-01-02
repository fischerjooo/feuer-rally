import {DataTexture} from 'three'

// Fixed light, periodic central differences on the actual aggregate. Keep
// the large-scale albedo and any packed limestone in alpha exactly in place.
// This approximates facet response, not a view-dependent BRDF.
export function* facets(source,wet,half){
  const {width:w,height:h,data:p}=source.image
  const out=new Uint8ClampedArray(p)
  const height=(x,y)=>p[4*(((y+h)%h)*w+(x+w)%w)+1]/255
  for(let y=0;y<h;y++){
    if(y && y%4===0)yield
    for(let x=0;x<w;x++){
      const i=4*(y*w+x)
      const a=height(x-1,y),b=height(x+1,y),c=height(x,y-1),d=height(x,y+1)
      const z=height(x,y),ridge=z-(a+b+c+d)*.25
      const nx=a-b,ny=c-d
      const light=(-.8*nx-.45*ny)/(1+nx*nx+ny*ny)
      const rough=Math.min(1,Math.abs(ridge)*2+nx*nx+ny*ny)
      const facet=Math.max(0,light-.09)
      const glint=facet*facet*(1-.65*rough)
      const value=(wet?128:146)*ridge+(wet?92:117)*light
      for(let k=0;k<3;k++)out[i+k]+=value+glint*(wet?185+35*k:34)
      if(half)for(let k=0;k<3;k++)half[i+k]=(p[i+k]+out[i+k]+1)>>1
    }
  }
  return texture(source,out)
}

function texture(source,out){
  const {width:w,height:h}=source.image
  const tile=new DataTexture(new Uint8Array(out.buffer),w,h)
  for(const key of ['flipY','wrapS','wrapT','generateMipmaps','minFilter','magFilter','colorSpace'])tile[key]=source[key]
  tile.needsUpdate=true
  return tile
}

export function adaptiveRelief(material,wet,resources){
  const original=material.map
  resources?.add(original)
  let raised,mid,job,half
  let target=original,remaining=0
  return level=>{
    if(level>=4&&!raised){
      if(!job){
        half=original.image.data.slice()
        job=facets(original,wet,half)
      }
      const next=job.next()
      if(next.done){
        raised=next.value
        mid=texture(original,half)
        resources?.add(raised);resources?.add(mid)
        job=half=null
      }
    }
    if(!raised)return
    // Hold through level 4. Cross half strength for three submitted
    // frames in either direction without changing the shader or sampler.
    const next=level>=5?raised:level<=3?original:target
    if(next!==target){
      target=next
      if(material.map!==mid)remaining=3
    }
    if(remaining>0){material.map=mid;remaining--}
    else if(material.map!==target)material.map=target
  }
}
