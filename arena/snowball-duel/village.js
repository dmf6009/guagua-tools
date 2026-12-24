// Snow-day diorama. Geometry, texture and motion are deterministic at any frame.
export function village(T, world) {
  let seed=54067
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const range=(a,b)=>a+(b-a)*random(), pick=a=>a[Math.floor(random()*a.length)]
  const PI=Math.PI, V=(...v)=>new T.Vector3(...v), color=c=>new T.Color(c)
  const box=new T.BoxGeometry(), ball=new T.SphereGeometry(1,12,8), cone=new T.ConeGeometry(1,1,10)
  const tube=new T.CylinderGeometry(1,1,1,10), rock=new T.DodecahedronGeometry(1)
  const dark=0x1a3951, frost=0xe2f5ff, snow=0xfffaff, pine=0x126153, oak=0x935535
  const solid=new T.MeshStandardMaterial({roughness:.89}), flat=new T.MeshStandardMaterial({roughness:.92,flatShading:true})
  const glow=new T.MeshBasicMaterial()
  const group=(parent,x=0,y=0,z=0,scale=1)=>{
    let o=new T.Group();o.position.set(x,y,z);o.scale.setScalar(scale);parent.add(o);return o
  }
  function add(p,geo,c,x,y,z,a,b,d,material=solid){
    let o=new T.Mesh(geo,material);o.position.set(x,y,z);o.scale.set(a,b,d)
    o.userData.tint=c;p.add(o);return o
  }
  const B=(p,c,x,y,z,a,b,d,m)=>add(p,box,c,x,y,z,a,b,d,m)
  const S=(p,c,x,y,z,a,b=a,d=a,m)=>add(p,ball,c,x,y,z,a,b,d,m)
  const C=(p,c,x,y,z,r,h,m)=>add(p,tube,c,x,y,z,r,h,r,m)
  const beam=(p,c,a,b,r)=>{
    const m=C(p,c,...a.clone().lerp(b,.5).toArray(),r,a.distanceTo(b))
    m.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize())
  }
  function batch(p,shadow=false){
    let bins=new Map()
    p.updateMatrixWorld(true)
    const inv=p.matrixWorld.clone().invert()
    p.traverse(o=>{if(!o.isMesh)return
      const k=o.geometry.uuid+o.material.uuid
      if(!bins.has(k))bins.set(k,[])
      bins.get(k).push(o)
    })
    p.clear()
    for(const list of bins.values()){
      let inst=new T.InstancedMesh(list[0].geometry,list[0].material,list.length)
      list.forEach((o,i)=>{inst.setMatrixAt(i,o.matrixWorld.clone().premultiply(inv));inst.setColorAt(i,color(o.userData.tint))})
      inst.castShadow=shadow && list[0].material!==glow;inst.receiveShadow=shadow;p.add(inst)
    }
  }
  const near=group(world), far=group(world)
  world.background=color(0xbde5ff)
  if(!world.fog)world.fog=new T.FogExp2(0xbce6fc,.0195)
  const sky=new T.Mesh(new T.SphereGeometry(48,36,18),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,depthTest:false,
    vertexShader:`varying vec3 d;void main(){d=position;
      gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;}`,
    fragmentShader:`varying vec3 d; void main(){vec3 v=normalize(d);
      vec3 col=mix(vec3(.76,.91,1.),vec3(.022,.38,.91),smoothstep(-.06,.39,v.y));
      col=mix(col,vec3(.006,.11,.47),smoothstep(.32,.86,v.y));
      float sun=max(dot(v,normalize(vec3(-.45,.34,-1.))),0.);
      col+=vec3(1.,.85,.58)*(.64*pow(sun,23.)+pow(sun,280.));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
  }))
  sky.frustumCulled=false;sky.renderOrder=-100;world.add(sky)
  // A soft blue vignette, tiny ice crystals and shallow wind streaks in a repeating atlas.
  const atlas=document.createElement('canvas');atlas.width=atlas.height=768
  const ctx=atlas.getContext('2d');ctx.fillStyle='#e7f5ff';ctx.fillRect(0,0,768,768)
  for(let j=0;j<6200;j++){
    let x=range(0,768),y=range(0,768),r=random()
    ctx.fillStyle=pick(['#4482bf16','#437faf0f','#ffffffce','#ffffff88','#ffffffc6'])
    ctx.beginPath();ctx.ellipse(x,y,.4+r*r*2.2,.42+r*.82,-.2,0,PI*2);ctx.fill()
  }
  for(let j=0;j<220;j++){
    ctx.fillStyle='#ffffff42';ctx.beginPath();ctx.ellipse(range(0,768),range(0,768),range(4,18),range(.3,1.4),-.23,0,PI*2);ctx.fill()
  }
  const map=new T.CanvasTexture(atlas);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(15,15);map.anisotropy=4
  const plane=new T.PlaneGeometry(96,96,150,150),q=plane.attributes.position,cols=[]
  for(let i=0;i<q.count;i++){
    let x=q.getX(i),z=-q.getY(i),d=Math.hypot(x*.105,z*.174)
    let k=Math.min(1,Math.max(0,d*.65+.05*Math.sin(x*1.38+Math.cos(z))+.04*Math.cos(z*1.6+x*.5)-.10))
    cols.push(...color(0xfffbfa).lerp(color(0x93bee6),k).toArray())
    if(z<-7)q.setZ(i,Math.sin(.44*x)*.07*Math.sin(z)*Math.min(1,-z-7))
  }
  plane.setAttribute('color',new T.Float32BufferAttribute(cols,3))
  const ground=new T.Mesh(plane,new T.MeshStandardMaterial({map,vertexColors:true,roughness:.97}))
  ground.rotation.x=-PI/2;ground.receiveShadow=true;world.add(ground)
  // Painted backdrop made from linked, jagged ridges with alternating snow and stone faces.
  function mountain(x,z,r,h,shade){
    const rings=[[],[],[],[]],verts=[],colors=[]
    for(let j=0;j<12;j++){
      let a=j*PI/6, dx=Math.cos(a),dz=Math.sin(a)
      for(let [k,radius,y] of [[0,1,-.12],[1,.72,range(.21,.34)],[2,.37,range(.48,.77)],[3,.12,range(.80,.94)]]){
        let s=radius*range(.83,1.22)
        rings[k].push(V(x+r*(s*dx+.16*y),h*y,z+r*(s*dz-.16*y)))
      }
    }
    function tri(a,b,c,tint){
      const light=V().crossVectors(b.clone().sub(a),c.clone().sub(a)).normalize().dot(V(-.6,.6,.6))
      const tone=color(tint).multiplyScalar(.82+.24*light)
      for(let p of [a,b,c]){verts.push(...p.toArray());colors.push(...tone.toArray())}
    }
    for(let j=0;j<12;j++){
      let next=(j+1)%12
      for(let k=0;k<3;k++){
        let a=rings[k][j],b=rings[k+1][j],c=rings[k+1][next],d=rings[k][next]
        tri(a,b,d,k===2?0xe3f4ff:shade);tri(d,b,c,k===2||k===1&&j%3===1?0xf5fbff:shade)
      }
      tri(rings[3][j],V(x+r*.15,h,z-r*.15),rings[3][next],0xfffaff)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    world.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
  }
  for(let j=0;j<18;j++){
    let a=j*PI/9,d=range(27,34);mountain(Math.sin(a)*d,Math.cos(a)*d,range(8,14),range(6,11),pick([0x6c91c3,0x5791b7,0x476c9e]))
  }
  // Amber chalets, winter firs, and rounded banks at the far boundary.
  const pools=[]
  function tree(g,x,y,z,h,decorated=false){
    let p=group(g,x,y,z,h)
    C(p,0x57382c,0,.157,0,.047,.31)
    let leaf=pick([pine,0x0c514c,0x006664,0x146365])
    for(let j=0;j<3;j++){
      let r=.268-j*.054,l=.43-.047*j,base=.135+.212*j
      add(p,cone,leaf,0,base+l*.5,0,r,l,r,flat).rotation.y=j*.45
      add(p,cone,j?frost:0xd5eaff,0,base+.066+l*.51,0,r*.93,l,r*.93,flat).rotation.y=j*.45
      if(g===near)for(let k=0;k<8;k++){
        const a=k*PI/4+j*.35
        S(p,frost,Math.sin(a)*r*.78,base+.082,Math.cos(a)*r*.78,r*.19,.029,r*.20)
      }
      if(decorated)for(let k=0;k<10;k++){
        let a=(k*.628+j*.26)
        S(p,pick([0xffbd2e,0xff3347,0xff6234,0xfdf27e]),Math.sin(a)*r*.91,base+.032+.018*Math.cos(a*3),Math.cos(a)*r*.91,.024,.024,.024,glow)
      }
    }
    if(g===near)pools.push([x,z,h*.37,h*.28])
    if(decorated){
      const star=new T.Shape()
      for(let k=0;k<10;k++){
        const a=k*PI/5,r=k%2?.041:.092
        star[k?'lineTo':'moveTo'](r*Math.sin(a),r*Math.cos(a))
      }
      star.closePath()
      add(p,new T.ExtrudeGeometry(star,{depth:.017,bevelEnabled:false}),0xffbb14,0,1.04,0,1,1,1,glow)
    }
  }
  for(let row=0;row<3;row++)for(let j=-14;j<=14;j++){
    const x=j*1.38+range(-.4,.4),z=-15-row*1.94+random()
    tree(far,x,.08,z,range(1.35,3.35)+row*.68)
  }
  for(let s of [-1,1])for(let j=-8;j<=8;j++)tree(far,s*range(12.8,15.6),0,j*1.62,range(1.84,4.43))
  for(let j=-11;j<=11;j++)S(far,0xb4d5ea,j*1.65,-.32,-14+range(-.8,.8),3.3,range(1.1,2),2.86)
  function house(x,z,yaw,scale,wood,roof){
    const p=group(near,x,.01,z,scale)
    p.rotation.y=yaw
    B(p,wood,0,.91,0,2.96,1.82,2.49)
    for(let k=0;k<8;k++){
      B(p,wood,0,1.92+k*.146,0,2.83-k*.344,.149,2.49)
      B(p,0x743f31,0,.178+k*.207,1.245,2.96,.021,.023)
    }
    for(let k of [-1,1]){
      B(p,roof,k*.857,2.325,0,2.226,.166,3.12).rotation.z=-k*.669
      B(p,snow,k*.857,2.455,0,2.26,.184,3.154).rotation.z=-k*.669
      for(let j=-4;j<=4;j++)S(p,frost,k*1.725,1.782,j*.34,.143,.093,.261)
      for(let j=0;j<6;j++)S(p,j%2?0xffd369:0xff8a46,k*(.185+j*.261),2.785-.203*j,1.587,.044,.044,.044,glow)
      B(p,0x4d3031,k*1.375,.97,1.251,.113,1.92,.083)
      for(let side=0;side<=1;side++){
        let w=group(p,side?k*1.492:k*.921,1.034,side?.092:1.281)
        if(side)w.rotation.y=PI/2*k
        B(w,dark,0,0,0,.617,.822,.093)
        B(w,0xffb04d,0,0,.054,.494,.679,.076,glow)
        B(w,oak,0,0,.103,.046,.68,.04);B(w,oak,0,0,.104,.49,.052,.041)
        B(w,frost,0,-.411,.113,.722,.078,.236)
      }
    }
    B(p,0x64443b,0,.61,1.283,.659,1.22,.07)
    B(p,0xffde76,0,.884,1.334,.371,.368,.04,glow)
    B(p,frost,0,.123,1.432,.802,.248,.346)
    C(p,dark,0,2.169,1.292,.274,.096).rotation.x=PI/2
    C(p,0xffc360,0,2.169,1.349,.202,.066,glow).rotation.x=PI/2
    B(p,0x793e35,.92,2.77,-.432,.338,1.174,.376);B(p,frost,.92,3.377,-.432,.447,.128,.446)
    pools.push([x,z,scale*2.9,scale*2.2])
  }
  house(-5.1,-10.48,.27,1.15,0xb9562b,0x933b2a)
  house(4.98,-10.27,-.21,1.03,0x9a5334,0x105671)
  house(1.51,-13.45,-.12,.89,0xc17538,0xad3032)
  house(-12.14,-8.18,.64,1.09,0xab6233,0x256584)
  house(12.19,-8.54,-.53,1.24,0xb54429,0x9f3232)
  for(let s of [-1,1]){
    for(let [x,z,h] of [[1.6,-9.58,2.19],[2.78,-8.86,3.53],[7.28,-9.21,4.57],[8.71,-8.11,2.76],[9.03,-5.71,3.66],[10.95,-4.3,2.19],[14.25,-12.27,4.3],[15.7,-8.61,3.06]])tree(near,s*x,0,z,h*range(.88,1.08))
  }
  tree(near,0,0,-10.4,4.07,true)
  for(let j=-15;j<16;j++){
    let x=j*.75,z=-6.59+range(-.41,.32)
    S(near,pick([0xd1edff,0xe5f4fa,frost]),x,-.108,z,range(.79,1.86),range(.34,.71),range(.63,1.24))
  }
  const fenceY=.483
  for(let j=-5;j<=5;j++){
    const x=j*1.92,z=-5.46
    C(near,0x824330,x,.36,z,.085,.82);S(near,snow,x,.785,z,.119,.069,.119)
    if(j<5){
      B(near,0xaa6344,x+.96,fenceY,z,1.92,.128,.098)
      B(near,snow,x+.96,fenceY+.084,z,1.918,.063,.146)
      for(let k=0;k<6;k++){
        const pennant=add(near,cone,[0xe93531,0xffac0c,0x1b9b85][(k+j+6)%3],x+.16+.32*k,.38,z+.072,.118,.217,.026)
        pennant.rotation.z=PI
      }
    }
  }
  const fade=document.createElement('canvas');fade.height=fade.width=96
  const p=fade.getContext('2d'),grad=p.createRadialGradient(48,48,0,48,48,48)
  grad.addColorStop(0,'#194170d5');grad.addColorStop(.63,'#21497766');grad.addColorStop(1,'#21497700')
  p.fillStyle=grad;p.fillRect(0,0,96,96)
  const blobMat=new T.MeshBasicMaterial({map:new T.CanvasTexture(fade),transparent:true,opacity:.32,depthWrite:false})
  const poolMesh=new T.InstancedMesh(new T.PlaneGeometry(2,2),blobMat,pools.length)
  pools.forEach(([x,z,w,d],i)=>{
    poolMesh.setMatrixAt(i,new T.Matrix4().makeRotationX(-PI/2).scale(V(w,d,1)).setPosition(x,.011,z))
  })
  world.add(poolMesh)
  // Small ski gondolas on a suspended line above the ridge.
  const cable=x=>V(x,5.25+.029*x+.0068*x*x,-12.28)
  for(let j=-18;j<18;j++)beam(far,dark,cable(j),cable(j+1),.024)
  for(let j of [-11,11]){
    let a=cable(j)
    C(far,0x48647c,j,a.y/2,a.z,.1,a.y);B(far,dark,j,a.y,a.z,1.06,.118,.214)
  }
  const gondolas=[0xe53a23,0x057ad6,0xffa91e].map(c=>{
    const g=group(world)
    C(g,dark,0,-.21,0,.035,.442)
    B(g,c,0,-.807,0,1.047,.745,.7)
    B(g,dark,0,-.694,0,1.068,.419,.717)
    for(let s of [-1,1])B(g,0x5c9fb5,s*.228,-.696,.369,.372,.335,.022)
    B(g,snow,0,-.423,0,1.134,.126,.813)
    batch(g);return g
  })
  for(let dir of [-1,1]){
    for(let j=-7;j<=7;j++){
      const z=j*1.22
      S(near,pick([0xc2ddf8,0xddeffa,0xc5e8fe]),dir*10.49,-.16,z,1.87,range(.43,.81),1.66)
      if(j%3===0)tree(near,dir*10.7,.1,z,range(2.6,4.1))
    }
  }
  batch(near,true);batch(far)
  const positions=new Float32Array(365*3),data=[]
  for(let j=0;j<positions.length;j+=3)data.push([range(-12,12),range(0,13),range(-12,3),range(.4,.89)])
  const fGeo=new T.BufferGeometry()
  fGeo.setAttribute('position',new T.BufferAttribute(positions,3))
  const flakes=new T.Points(fGeo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`void main(){vec4 pos=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*pos;gl_PointSize=clamp(60./max(-pos.z,1.),1.,6.);}`,
    fragmentShader:`void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.96,.99,1.,.82*(1.-smoothstep(.21,.5,d)));}`
  }))
  flakes.frustumCulled=false;world.add(flakes)
  return function update(t,camera){
    gondolas.forEach((g,j)=>g.position.copy(cable(((t*.97+j*12+15)%36)-18)))
    data.forEach(([x,y,z,v],j)=>{
      positions[3*j]=x+.49*Math.sin(t*.85+j*4.2)+.21*Math.cos(t*1.4+j)
      positions[3*j+1]=((y-t*v)%13+13)%13
      positions[3*j+2]=z+.44*Math.sin(t*.75+j)
    })
    fGeo.attributes.position.needsUpdate=true
  }
}
