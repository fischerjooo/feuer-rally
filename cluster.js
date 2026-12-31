import * as T from 'three'

// Both face artwork and mechanical needle travel use this 246-degree sweep.
export const sweep=fraction=>2.15-4.3*Math.max(0,Math.min(1,fraction))
export const speedAngle=u=>sweep(Math.abs(u)*3.6/200)
export const tachAngle=rpm=>sweep(rpm/8000)

// A single printed insert behind the two independent needles. Static texture,
// attached to the dash rather than the camera. The pod remains a separate LCD.
export function cluster(car){
 const sheet=document.createElement('canvas')
 sheet.width=512
 sheet.height=256
 const c=sheet.getContext('2d')
 c.fillStyle='#101622'
 c.fillRect(0,0,512,256)
 for(const rpm of [true,false]){
  const cx=rpm?128:384,n=rpm?8:10
  function disc(r,color){
   c.beginPath()
   c.arc(cx,128,r,0,Math.PI*2)
   c.fillStyle=color
   c.fill()
  }
  disc(124,'#586571')
  disc(119,'#080e15')
  disc(105,'#192635')
  disc(62,'#101923')
  for(let j=0;j<=n*4;j++){
   const a=sweep(j/(4*n)),major=j%4===0
   const color=rpm&&j>=27?'#ff5a38':major?'#ecfff3':'#799599'
   c.save()
   c.translate(cx,128)
   c.rotate(-a)
   c.fillStyle=color
   c.fillRect(major?-3:-1,-111,major?6:2,major?18:8)
   c.restore()
   if(!major||(!rpm&&j%8))continue
   c.textAlign='center'
   c.textBaseline='middle'
   c.font=rpm?'bold 25px sans-serif':'bold 23px sans-serif'
   c.fillStyle=color
   c.fillText(String(j/4*(rpm?1:20)),cx-75*Math.sin(a),128-75*Math.cos(a))
  }
  c.font='bold 16px monospace'
  c.fillStyle='#94cece'
  c.fillText(rpm?'RPM ×1k':'KM/H',cx,171)
  disc(12,'#818d95')
  disc(8,'#141e28')
 }
 const map=new T.CanvasTexture(sheet)
 map.colorSpace=T.SRGBColorSpace
 const face=new T.Mesh(new T.PlaneGeometry(.354,.177),new T.MeshBasicMaterial({map}))
 face.position.set(-.3685,.819,-.361)
 car.add(face)
 return face
}
