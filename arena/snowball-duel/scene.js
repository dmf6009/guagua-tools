import * as T from 'three'
import {mascot} from './mascot.js'
import {village} from './village.js'
const PI=Math.PI,sin=Math.sin,cos=Math.cos,cl=x=>Math.min(1,Math.max(0,x)),sm=x=>cl(x)**2*(3-2*cl(x)),mix=(x,y,p)=>x+(y-x)*p
const v=(...a)=>new T.Vector3(...a),cv=document.querySelector('#cv')
const r=new T.WebGLRenderer({canvas:cv,preserveDrawingBuffer:true,antialias:true,powerPreference:'high-performance'})
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
const w=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.12,72),weather=village(T,w)
const sun=new T.DirectionalLight(0xfff0d7,2.28)
sun.position.set(-4,9,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.4,far:29})
sun.shadow.bias=-.00021;sun.shadow.normalBias=.021
w.add(sun,new T.HemisphereLight(0xf0fbff,0x94baff,1.67))
const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();p.add(g);g.position.set(x,y,z);return g}
const mats=new Map()
function solid(p,geo,c,x=0,y=0,z=0,a=1,b=a,d=a){
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.81}))
 const o=new T.Mesh(geo,mats.get(c));p.add(o);o.position.set(x,y,z);o.scale.set(a,b,d);o.castShadow=true;o.receiveShadow=true;return o
}
function rounded(a,b,c,r){
 const geo=new T.BoxGeometry(a,b,c,10,4,12),p=geo.attributes.position,n=geo.attributes.normal,h=v(a/2-r,b/2-r,c/2-r),l=h.clone().negate()
 for(let i=0;i<p.count;i++){
  const q=v().fromBufferAttribute(p,i),center=q.clone().clamp(l,h),u=q.sub(center).normalize()
  n.setXYZ(i,...u.toArray());p.setXYZ(i,...center.addScaledVector(u,r).toArray())
 }
 return geo
}
const snow=0xf8fbff,stem=0x623d37,ink=0x173051,ball=new T.SphereGeometry(1,24,16),cylinder=new T.CylinderGeometry(1,1,1,28),box=new T.BoxGeometry()
const block=rounded(.43,.46,.977,.073),icing=rounded(.476,.099,.99,.047),rock=new T.DodecahedronGeometry(1)
const actors=[0,1].map(i=>{
 const dir=i?-1:1,x=-3*dir,m=mascot(T,i),c=i?0xff6408:0x0570e8,light=i?0xffa253:0x4ab5ff
 w.add(m.root);m.root.rotation.y=dir*.78
 const hat=m.cap.clone(),hand=m.arms.find(a=>a.s===dir).hand.clone()
 w.add(hat,hand)
 const wall=Array.from({length:5},(_,j)=>[0,1,2].map(k=>{
  const b=group(w,-2*dir,.25+.5*k,j-2)
  solid(b,block,(k+j)%2?light:c)
  solid(b,icing,snow,0,.192,0)
  for(let s of [-1,1])solid(b,ball,snow,s*.118,.203,.25*s,.106,.092,.164)
  return b
 }))
 const trail=Array.from({length:13},(_,j)=>solid(w,ball,!j?snow:j<7?c:light))
 const bits=new T.InstancedMesh(rock,new T.MeshStandardMaterial({flatShading:true}),94)
 w.add(bits);bits.frustumCulled=false
 const specs=Array.from({length:94},(_,k)=>{
  bits.setColorAt(k,new T.Color(k%7?snow:c))
  return [Math.random()*PI*2,Math.random()*1.45+.3,Math.random()*2.5+.38,Math.random()**2*.136+.02]
 })
 const pile=group(w)
 for(let k=0;k<16;k++){
  let a=k*2.412,rad=.205*Math.sqrt(k)
  solid(pile,ball,k%3?snow:0xddeeff,rad*cos(a),.052,rad*sin(a),.34,.43-.016*k,.37)
 }
 const carrot=solid(pile,new T.ConeGeometry(.114,.45,14),0xff5d00,.1,.455,.51)
 carrot.rotation.x=1.1;carrot.rotation.z=-.81
 for(let s of [-1,1])solid(pile,ball,ink,.21*s,.309,.625,.076)
 solid(pile,ball,c,.71,.164,.28,.16,.186,.16)
 return {m,x,dir,wall,hat,hand,trail,bits,specs,c,pile}
})
const dummy=new T.Object3D()
export function view(t,log,u,width,height,o){
 const j=Math.max(0,Math.min(log.length-1,Math.floor(u))),q=u-j,{before,next,actions,shots}=log[j],last=j===log.length-1
 const flight=(q-.2)/.62,progress=cl(flight),impact=i=>actions[i].kind==='lob'?.82:.448
 const elapsed=i=>q-impact(i)
 const lost=next.p.findIndex(a=>a.hits>=3)
 for(const [i,A] of actors.entries()){
  const {dir,x,m,wall,hat,hand}=A,opp=1-i,p=before.p[i],end=next.p[i],s=shots[opp],delta=elapsed(opp)
  const z=mix(p.z,end.z,progress),h=p.hits+(delta>=0&&s.result==='hit'?1:0)
  const f=cl(delta*2.5),dead=h===3,fall=dead?sm(delta*2.65):0,hit=s.result==='hit'&&delta>=0?sin(PI*cl(delta*3.4)):0
  A.pile.visible=fall>0;A.pile.position.set(x,0,z)
  A.pile.scale.setScalar(fall)
  m.root.position.set(x,.055*Math.abs(z-p.z)*sin(progress*PI*2)**2,z)
  m.root.rotation.z=-dir*.11*hit;m.root.rotation.x=(end.z-p.z)*.12*sin(PI*progress)
  m.pose(t,{throwing:q<0?o.pose||0:cl(q*.55/.2),hit:dead?1:hit,win:last&&lost===opp?sm((q-.82)*3):0,lose:dead?1:0})
  m.cap.visible=h===0;m.head.position.set(-.36*fall,1.165-.79*fall,.01+.83*fall)
  m.head.rotation.z+=fall*2.27;m.body.scale.y*=1-.18*fall
  m.body.rotation.z+=dir*.47*fall
  m.body.position.y-=.53*fall;m.body.scale.x=m.body.scale.z=1-.89*fall**3;m.body.scale.y*=1-.89*fall**3
  for(let a of m.arms)a.hand.visible=a.sleeve.visible=a.s===dir?h<2:!dead
  m.held.visible=m.held.visible&&!dead
  if(dead){m.head.position.y+=.33*fall;m.head.visible=fall<.97;m.body.visible=fall<.97}
  else m.body.visible=m.head.visible=true
  for(let [n,obj] of [hat,hand].entries()){
   obj.visible=h>n
   if(!obj.visible)continue
   let a=j
   while(a>0&&log[a].before.p[i].hits>n)a--
   let v0=log[a].shots[opp].zAtHit,dt=Math.max(0,u-a-(log[a].actions[opp].kind==='lob'?.82:.448))
   const fly=cl(dt*1.52),sg=n?1:-1
   obj.position.set(x-dir*(fly*1.31+n*.12),mix(n?.67:1.25,n?.15:.12,fly)+4*fly*(1-fly)*(n?.57:1.12),v0+sg*(fly*1.32+.18))
   obj.rotation.set(fly*(n?3:5.14),dir*(.98+fly*3),dir*fly*4.31)
  }
  let count=0
  for(let k=0;k<3;k++)for(let b=0;b<5;b++){
   let obj=wall[b][k],exists=k<(delta>=0?end:p).wall[b]
   let a=cl(((o.build??1)-count*.092)/.31)
   if(k<p.wall[b])count++
   obj.visible=exists&&a>0;obj.position.y=.25+.5*k+2.84*(1-a*a)
   obj.rotation.z=dir*(1-a)*.32
  }
 }
 for(const [i,A] of actors.entries()){
  const {dir,x,m,trail,bits,specs}=A,opp=1-i,shot=shots[i],a=actions[i],delta=elapsed(i)
  const wall=shot.result==='wall',miss=shot.result==='miss',lob=a.kind==='lob',dead=next.p[opp].hits===3
  const start=m.release.clone().applyAxisAngle(v(0,1,0),dir*.78).add(v(x,0,before.p[i].z))
  const end=v(dir*(wall?1.86:miss?3.75:2.71),wall?.5*before.p[opp].wall[shot.col]-.12:miss?.11:1.26,wall?shot.col-2:miss?a.aim:mix(shot.zAtHit,a.aim,.46))
  const f=(q-.2)/(impact(i)-.2)
  trail.forEach((obj,k)=>{
   const s=f-k*.012
   obj.visible=s>=0&&s<=1&&f<1.08
   if(!obj.visible)return
   obj.position.copy(start).lerp(end,s)
   obj.position.y+=4*s*(1-s)*(lob?2.5:wall?.69:.54)
   obj.scale.setScalar(k?.126*(1-k/13):.19)
  })
  const d=cl(delta*(dead?1.32:lob?5.5:2.37))
  bits.visible=delta>=0&&(d<1||dead)
  if(!bits.visible)continue
  specs.forEach(([a,r,vy,size],k)=>{
   const s=(dead?1.55:1)*r*d
   dummy.position.copy(end)
   dummy.position.x+=cos(a)*s+dir*d*.44;dummy.position.z+=sin(a)*s
   dummy.position.y=Math.max(size*.52,end.y+vy*d*(dead?3.4:2.25)-d*d*(dead?8.8:5))
   dummy.rotation.set(18*d,a+7*d,6*d)
   dummy.scale.setScalar(size*(dead?2.14-d*.68:1-d*d)*(miss?.72:1))
   dummy.updateMatrix();bits.setMatrixAt(k,dummy.matrix)
  });bits.instanceMatrix.needsUpdate=true
 }
 const {eye,look,span}=o.camera(actors),eyeV=v(...eye),lookV=v(...look)
 cam.position.copy(eyeV);cam.lookAt(lookV)
 cam.aspect=width/height;cam.fov=2*Math.atan(.5*span/cam.aspect/eyeV.distanceTo(lookV))*180/PI;cam.updateProjectionMatrix()
 if(cv.width!==width||cv.height!==height)r.setSize(width,height,false)
 weather(t,cam);r.render(w,cam)
 return cv
}
