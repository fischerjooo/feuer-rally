import * as T from 'three'
import {notes,point,finish,road} from './stage.js'

// Fixed survey stations.
// Bias toward the outside shoulder, separate close consecutive calls.
export function stations(list){
 const marks=[]
 let last=-Infinity
 for(const n of list){
  const s=Math.max(8,n.start-Math.min(59,Math.max(24,(n.start-last)*.55)))
  if(s<last+12)continue
  marks.push({s,side:n.dir==='R'?-1:1,grade:n.grade,start:n.start})
  last=s
 }
 return marks
}

// One static atlas, one indexed batch. Lightweight breakaway route markers
// are decorative and add no collision barriers to the drivable shoulder.
export function boards(world,at){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=512
 const c=canvas.getContext('2d')
 const grades=['HP','2','3','4','5']
 for(let j=0;j<10;j++){
  c.save()
  c.translate(j%3*336,Math.floor(j/3)*128)
  c.fillStyle='#101921';c.fillRect(0,0,336,128)
  c.fillStyle=j%5<2?'#ffb635':'#fffde0';c.fillRect(6,6,324,116)
  c.fillStyle='#101921'
  c.font='900 130px sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.fillRect(160,0,176,128)
  c.fillStyle=j%5<2?'#ffcf34':'#ffffff'
  c.fillText(grades[j%5],238,68,157)
  c.fillStyle='#101921'
  if(j>=5){c.translate(160,0);c.scale(-1,1)}
  c.beginPath()
  for(const [x,y] of [[25,112],[25,34],[86,34],[86,12],[147,50],[86,88],[86,65],[56,65],[56,112]])c.lineTo(x,y)
  c.fill();c.restore()
 }
 c.fillStyle='#594a35';c.fillRect(800,408,128,96)
 const pos=[],uv=[],indices=[]
 const marks=stations(notes)
 for(const {s,side,grade} of marks){
  const p=point(s),[x,y,z]=at(p,side*(p.width+2.1))
  const a=p.a+side*.16
  const face=(width,low,high,l,t,r,b)=>{
    const base=pos.length/3
    for(const h of [low,high])for(const d of [-width*.5,width*.5]){
      pos.push(x+d*Math.cos(a),y+h,z+d*Math.sin(a))
      uv.push((d<0?l:r)/1024,1-(h===low?b:t)/512)
    }
    indices.push(base,base+1,base+2,base+2,base+1,base+3)
  }
  const j=grades.indexOf(String(grade))+(side===1?5:0),l=j%3*336,t=Math.floor(j/3)*128
  face(.11,-.25,1,820,430,860,460)
  face(3.22,1,2.85,l+2,t+2,l+334,t+126)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const batch=new T.Mesh(geo,new T.MeshBasicMaterial({map}))
 batch.name='Roadside pace boards';world.add(batch)
 let lo=0,hi=0
 return s=>{
   while(lo>0&&marks[lo-1].s>s-40)lo--
   while(lo<marks.length&&marks[lo].s<s-40)lo++
   while(hi>0&&marks[hi-1].s>s+160)hi--
   while(hi<marks.length&&marks[hi].s<=s+160)hi++
   geo.setDrawRange(lo*12,(hi-lo)*12)
   batch.visible=hi>lo
 }
}

export function routeScreen(car){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=128
 const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter
 const lcd=new T.Mesh(new T.PlaneGeometry(.128,.128),new T.MeshBasicMaterial({map}))
 lcd.name='Navigator';lcd.position.set(-.134,.994,-.354);lcd.rotation.x=-.26
 car.add(lcd)
 let last=-Infinity
 return (s,visible)=>{
  lcd.visible=visible
  if(!visible||Math.abs(s-last)<2)return
  last=s
  c.fillStyle='#131d23';c.fillRect(0,0,128,128)
  c.strokeStyle='#506168';c.lineWidth=5;c.strokeRect(3,3,122,122)
  const origin=point(s),a=origin.a,cs=Math.cos(a),sn=Math.sin(a)
  c.beginPath()
  for(let t=-24;t<=180;t+=3){
    const p=road[Math.min(finish,Math.max(0,Math.round(s+t)))],dx=p.x-origin.x,dy=p.y-origin.y
    c.lineTo(64+.54*(cs*dx-sn*dy),91-.54*(sn*dx+cs*dy))
  }
  c.lineWidth=9;c.lineJoin='round';c.strokeStyle='#89eee2';c.stroke()
  c.fillStyle='#ff8330';c.beginPath();c.moveTo(64,76);c.lineTo(78,103);c.lineTo(50,103);c.fill()
  c.fillStyle='#536675';c.fillRect(8,8,112,8)
  c.fillStyle='#ffbf46';c.fillRect(8,8,112*Math.min(1,Math.max(0,s/finish)),8)
  map.needsUpdate=true
 }
}
