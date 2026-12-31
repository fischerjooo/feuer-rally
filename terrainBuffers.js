// Preserve the seeded sequence used by roadside placement. The entire tile
// is opaque, so these integer pixels need no per-pixel canvas compositing.
export function mineralBase(ctx,rand){
 const image=ctx.createImageData(128,128),pixels=image.data
 for(let i=0;i<pixels.length;i+=4){
  const tone=145+Math.floor(110*rand())
  pixels[i]=pixels[i+1]=pixels[i+2]=tone
  pixels[i+3]=255
 }
 ctx.putImageData(image,0,0)
}

// Pack once into the final normalized RGB buffer, including mobile baked light.
export function packRGB(colors){
 const bytes=new Uint8Array(colors.length)
 for(let i=0;i<bytes.length;i++)
  bytes[i]=Math.round(255*Math.max(0,Math.min(1,colors[i])))
 return bytes
}
