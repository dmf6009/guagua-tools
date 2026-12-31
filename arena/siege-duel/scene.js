import * as T from 'three'
import {RoundedBoxGeometry} from './RoundedBoxGeometry.js'
const R=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
R.shadowMap.enabled=true; R.shadowMap.type=T.PCFSoftShadowMap
const sc=new T.Scene(),cam=new T.PerspectiveCamera(39,1,.15,220),V=(...v)=>new T.Vector3(...v)
sc.background=new T.Color(0x8adaff);sc.fog=new T.FogExp2(0xfff3d6,.010)
sc.add(new T.HemisphereLight(0xfffaff,0xffdbc0,1.62))
const sun=new T.DirectionalLight(0xfff2d7,2.18)
sun.position.set(-24,43,30);sun.target.position.z=12;sc.add(sun,sun.target);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-23,right:23,top:23,bottom:-23,near:2,far:90});sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=.024;sun.shadow.bias=-.00017
const mat=(color,metalness=0)=>new T.MeshStandardMaterial({color,metalness,roughness:.68,flatShading:true})
const team=mat(0x009dff),gold=mat(0xffbc37,.35),wood=mat(0x995024),edge=mat(0xe59343),iron=mat(0x263447,.43),rock=mat(0x313951,.24),cream=mat(0xffedb2),leaf=mat(0x379853)
const group=(p,x=0,y=0,z=0)=>{let o=new T.Group();p.add(o);o.position.set(x,y,z);return o}
const mesh=(p,g,m,x,y,z)=>{let o=new T.Mesh(g,m);p.add(o);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o}
const box=(p,m,x,y,z,w,h,d,r=0)=>mesh(p,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z)
const cyl=(p,m,x,y,z,r,h,t=r,n=12)=>mesh(p,new T.CylinderGeometry(t,r,h,n),m,x,y,z)
function rod(o,a,b){o.position.copy(a).lerp(b,.5);o.scale.y=a.distanceTo(b);o.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());return o}
const rail=(p,m,a,b,w)=>rod(box(p,m,0,0,0,w,1,w),V(...a),V(...b))
let seed=811;function ran(){seed=(seed*16807)%2147483647;return seed/2147483647}
box(sc,mat(0x7fc745),0,-.34,4,190,.6,170)
box(sc,mat(0xe5ac60),0,-.09,10,22,.17,47)
for(let s of [-1,1]){
 for(let k=0;k<18;k++){
  let z=-12+k*2.7
  box(sc,mat([0xffce85,0xe6b16c,0xdf985d][k%3]),s*11,-.12,z,.66,.54,2.64,.08)
  if(k%3===0){cyl(sc,wood,s*12,1,z,.11,2.6);box(sc,team,s*12,1.95,z,.8,.8,.1);box(sc,gold,s*12,1.62,z,.81,.11,.11)}
 }
 for(let i=0;i<22;i++){
  let x=s*(15+ran()*22),z=ran()*48-20,h=1.2+ran()*4
  cyl(sc,wood,x,h*.29,z,.25,h*.6);for(let j=0;j<2;j++)cyl(sc,j?leaf:mat(0x166a50),x,h*(.66+.33*j),z,h*(.41-j*.08),h*.81,0,7)
 }
 for(let z of [-17,-4,13,33]){
  let x=s*(z===-4?15:23),h=8+ran()*6
  cyl(sc,cream,x,h/2,z,2.4,h,2.05);cyl(sc,edge,x,h,z,2.5,.65);cyl(sc,mat(0x266191),x,h+2.8,z,2.9,5.3,.05)
  cyl(sc,gold,x,h+6,z,.08,3);box(sc,team,x+.94,h+6.8,z,1.9,.89,.08)
  for(let j=0;j<8;j++){let a=j*Math.PI/4;box(sc,iron,x+2.12*Math.sin(a),h-2,z+2.12*Math.cos(a),.5,1.4,.23).rotation.y=a}
 }
}
for(let k=0;k<36;k++){
 const a=k*.58,r=55+ran()*20
 cyl(sc,mat(k%2?0x628faf:0x528d92),Math.sin(a)*r,-1,Math.cos(a)*r,9+ran()*12,15+ran()*27,2,7)
}
for(let k=0;k<50;k++){
 let x=ran()*120-60,y=17+ran()*16,z=ran()*50-43
 mesh(sc,new T.IcosahedronGeometry(1,1),mat(0xfffefa),x,y,z).scale.set(3+ran()*6,1+ran()*2,3)
}
for(let i=0;i<210;i++){
 let x=ran()*23-11.5,z=ran()*40-7
 mesh(sc,new T.DodecahedronGeometry(.028+ran()*.09),i%2?cream:edge,x,.006,z).scale.y=.39
}
const rig=group(sc,0,0,26.5)
for(let s of [-1,1]){
 let x=s*1.38
 box(rig,wood,x,.73,0,.52,.58,6.45,.06)
 for(let j of [-1,1]){
 rail(rig,edge,[x,.83,j*2.57],[x,3.72,0],.42)
 box(rig,iron,x,.75,j*2.52,.58,.62,.61,.06)
 for(let [m,r,off,width] of [[iron,.83,.5,.5],[edge,.71,.51,.53],[wood,.55,.54,.53],[gold,.24,.65,.51]]){
 cyl(rig,m,s*(1.38+off),.84,j*2.32,r,width).rotation.z=1.571
 }
 box(rig,wood,0,.72,j*2.4,3.5,.35,.38)
 }
 box(rig,team,x,2.2,0,.48,3.35,.59,.06)
 cyl(rig,iron,x,3.6,0,.55,.66).rotation.z=1.571
 cyl(rig,gold,x+s*.28,3.6,0,.31,.4).rotation.z=1.571
 box(rig,team,x+s*.31,1.93,0,.16,1.2,1.52,.07)
 box(rig,cream,x+s*.42,1.93,0,.09,.62,.62).rotation.x=.785
}
cyl(rig,iron,0,3.6,0,.19,3.8).rotation.z=1.571
let arm=group(rig,0,3.6,0)
box(arm,wood,0,.91,0,.48,5.97,.45,.05)
box(arm,edge,0,1.81,0,.5,3.9,.22)
for(let y of [-1.78,-.44,.46,2.74,3.51,3.72])box(arm,iron,0,y,0,.55,.16,.53,.025)
let weight=group(arm,0,-1.84,0)
box(weight,team,0,-.61,0,1.9,1.45,1.68,.14)
for(let y of [-1.18,-.05])box(weight,gold,0,y,0,1.99,.18,1.77,.045)
for(let x of [-.67,.67])box(weight,iron,x,-.63,0,.14,1.5,1.73,.03)
let cords=[-1,1].map(()=>cyl(rig,cream,0,0,0,.061,1)),balls=[]
for(let j=0;j<3;j++){
 let b=group(sc);balls.push(b)
 mesh(b,new T.IcosahedronGeometry(.83,1),rock,0,0,0)
 for(let a of [0,1.571])mesh(b,new T.TorusGeometry(.806,.063,5,24),team,0,0,0).rotation.y=a
}
let bricks=[],stone=[0xffedc9,0xf4d19b,0xe1c091,0xffe2a8,0xecc287].map(c=>mat(c))
const dust=Array.from({length:48},(_,i)=>mesh(sc,new T.DodecahedronGeometry(.15+ran()*.19),stone[i%5],0,0,0))
const clamp=x=>Math.min(1,Math.max(0,x))
function world(d,i,j,t){
 team.color.set(i?0xff5408:0x008bff)
 if(!bricks.length)bricks=d.start.map((p,n)=>box(sc,stone[n%5],0,0,0,p.w-.026,.98,.97,.068))
 let r=d.rounds[j],maxF=r.frames.length-1,f=clamp(t/4.2)*maxF,n=Math.floor(f),a=r.frames[n],b=r.frames[Math.min(maxF,n+1)]
 function move(o,k){o.position.fromArray(a[k]).lerp(V().fromArray(b[k]),f-n);o.quaternion.fromArray(a[k],3).slerp(new T.Quaternion().fromArray(b[k],3),f-n)}
 bricks.forEach(move)
 balls.forEach((o,k)=>{o.visible=k<=j;if(k<=j)move(o,bricks.length+k)})
 const u=clamp(1+t/.84),ang=2.18-3.21*u*u-.66*Math.sin(clamp(t/.66)*Math.PI)*Math.exp(-2*Math.max(0,t))
 arm.rotation.x=ang;weight.rotation.x=-ang
 let tip=V(0,3.6+3.76*Math.cos(ang),3.76*Math.sin(ang))
 let phi=-.38+1.50*u**4
 let end=tip.clone().add(V(0,1.626*Math.sin(phi),1.626*Math.cos(phi)))
 if(t<0){
 end.y=Math.max(.88,end.y)
 balls[j].position.copy(end).add(rig.position)
 }else{
 phi=1.12+3.59*clamp(t/.52)
 end=tip.clone().add(V(0,1.626*Math.sin(phi),1.626*Math.cos(phi)))
 }
 cords.forEach((c,k)=>rod(c,tip,end.clone().add(V(k?.42:-.42,0,0))))
 let e=t-1.204
 dust.forEach((o,k)=>{o.visible=e>0&&e<.66;if(o.visible){let a=k*2.4,h=e*(3+k%7);o.position.set(r.x+h*Math.cos(a),r.y+h*Math.sin(a)-6*e*e,.65+e*(k%9));o.scale.setScalar(1-e/.66);o.rotation.set(a,e*k,0)}})
 return balls[j].position
}
export function shot(d,i,j,t,mode,w,h,alt=0){
 let ball=world(d,i,j,t),x=ball.x,y=ball.y,z=ball.z,u=clamp(t/1.2),v=clamp((t-1.2)/2),r=d.rounds[j]
 let eye,at,fov=39
 if(mode==='rig'){eye=[12-1.2*u,5.5,33+alt];at=[0,4.51,27];fov=45}
 if(mode==='back'){eye=[7.8+alt,7.4,38];at=[0,4.41,23];fov=42}
 if(mode==='fly'){eye=[x+4.9+alt,y+1.7,z+7.9];at=[x*.76,y-.54,z-2.7];fov=37}
 if(mode==='hit'){eye=[r.x*.65+4-8*alt,6.8,14+v*7];at=[r.x*.85*(1-v),4.1+(r.y-4)*.57*(1-v),0];fov=41}
 if(mode==='wide'){let k=clamp((t-3.88)/.32);eye=[-2+4*alt+k*2.7,7.5+4*k,26-2*k];at=[0,3.76-.8*k,0];fov=36}
 if(mode==='side'){eye=[22,9.5,15];at=[0,4.6,13];fov=54}
 if(mode==='card'){eye=[12+alt,5.3,34+alt*4];at=[0,4.34,26.7];fov=40}
 if(mode==='hero'){eye=[10.8,5.32,35.5];at=[0,4.43,26.8];fov=44}
 cam.position.set(...eye);cam.fov=fov;cam.aspect=w/h;cam.lookAt(...at);cam.updateProjectionMatrix()
 if(R.domElement.width!==w||R.domElement.height!==h)R.setSize(w,h,false)
 R.render(sc,cam)
 return {img:R.domElement,project:(x,y,z)=>{let p=V(x,y,z).project(cam);return [(p.x+1)*w/2,(1-p.y)*h/2]}}
}
