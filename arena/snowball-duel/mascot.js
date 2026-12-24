// Two little snow sentries. All poses are evaluated directly from the supplied clock.
export function mascot(T, team) {
  const {sin,cos,PI,sqrt,abs,pow}=Math, tau=2*PI, side=team ? 1:-1
  const v=(...xyz)=>new T.Vector3(...xyz)
  const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();if(p)p.add(g);g.position.set(x,y,z);return g}
  const root=group(),body=group(root),head=group(body,0,1.165,.01),cap=group(head)
  root.name=team?'Orange aviator':'Blue pompom'
  const release=v(side*.47,1.36,.64)
  const blue=0x0864de, sky=0x30cffa,navy=0x102851,white=0xfffcdf,snow=0xf5fcff
  const bright=team?0xff730b:blue, shade=team?0xb52c12:0x072d86, trim=team?0xffbc26:sky
  const ink=0x101933,pink=0xff8180
  // Each rigid piece is baked into a single mesh with vertex colors. Keep the
  // small glossy pieces separate so the snow and the knit stay diffuse.
  const matt=new T.MeshStandardMaterial({roughness:.78,vertexColors:true})
  const gloss=new T.MeshStandardMaterial({roughness:.26,vertexColors:true})
  const lit=new T.MeshBasicMaterial({vertexColors:true})
  const geos=[new T.SphereGeometry(1,32,20),new T.SphereGeometry(1,16,12),new T.SphereGeometry(1,10,7)]
  const unit=new T.Object3D(),pt=v(),nm=v(),normal=new T.Matrix3(),rgb=new T.Color()
  const groups=new Map()
  function shape(parent,src,col,x,y,z,a=1,b=1,c=1,rx=0,ry=0,rz=0,mat=matt){
    if(!groups.has(parent))groups.set(parent,new Map())
    const parts=groups.get(parent)
    if(!parts.has(mat))parts.set(mat,{pos:[],norm:[],color:[],idx:[]})
    const {pos,norm,color,idx}=parts.get(mat),base=pos.length/3
    unit.position.set(x,y,z);unit.rotation.set(rx,ry,rz,'YXZ');unit.scale.set(a,b,c)
    unit.updateMatrix();normal.getNormalMatrix(unit.matrix)
    const P=src.attributes.position,N=src.attributes.normal
    rgb.setHex(col)
    for(let i=0;i<P.count;i++){
      pt.fromBufferAttribute(P,i).applyMatrix4(unit.matrix)
      nm.fromBufferAttribute(N,i).applyNormalMatrix(normal)
      pos.push(pt.x,pt.y,pt.z);norm.push(nm.x,nm.y,nm.z);color.push(rgb.r,rgb.g,rgb.b)
    }
    if(src.index)for(const i of src.index.array)idx.push(base+i)
    else for(let i=0;i<P.count;i++)idx.push(base+i)
  }
  function puff(parent,col,x,y,z,a,b=a,c=a,rx=0,ry=0,rz=0,mat=matt){
    shape(parent,geos[a>.24?0:a>.056?1:2],col,x,y,z,a,b,c,rx,ry,rz,mat)
  }
  function cord(p,col,r,points,mat=matt){
    const line=new T.CatmullRomCurve3(points.map(a=>v(...a)))
    shape(p,new T.TubeGeometry(line,12,r,8,false),col,0,0,0,1,1,1,0,0,0,mat)
    for(const [x,y,z] of [points[0],points.at(-1)])puff(p,col,x,y,z,r,r,r,0,0,0,mat)
  }
  function band(p,col,pts,depth=1,n=52){
    shape(p,new T.LatheGeometry(pts.map(([r,h])=>new T.Vector2(r,h)),n),col,0,0,0,1,1,depth)
  }
  function bake(){
    for(const [parent,parts] of groups)for(const [mat,data] of parts){
      const geo=new T.BufferGeometry()
      for(const [k,attr] of [['position','pos'],['normal','norm'],['color','color']])
       geo.setAttribute(k,new T.Float32BufferAttribute(data[attr],3))
      geo.setIndex(data.idx)
      const m=new T.Mesh(geo,mat);m.receiveShadow=m.castShadow=mat!==lit;parent.add(m)
    }
    groups.clear()
  }
  // Body, felt boots, buttons and striped scarf.
  puff(body,snow,0,.483,0,.397,.431,.387)
  for(const s of [-1,1]){
    puff(body,shade,s*.197,.088,.093,.185,.087,.247,0,s*.15,0)
    puff(body,bright,s*.197,.131,.102,.176,.107,.233,0,s*.15,0)
    puff(body,trim,s*.218,.203,.235,.104,.023,.047,.41,s*.15,0)
  }
  for(const y of [.376,.57]){
    puff(body,ink,0,y,.387,.057,.057,.031,0,0,0,gloss)
    puff(body,0x829cb7,-.014,y+.016,.414,.013,.011,.005)
  }
  band(body,shade,[[.25,.70],[.338,.708],[.385,.75],[.394,.796],[.363,.878],[.21,.88]],.97)
  band(body,bright,[[.31,.712],[.386,.726],[.406,.776],[.402,.832],[.375,.863],[.26,.86]],.97)
  band(body,trim,[[.395,.748],[.408,.774],[.408,.796]],.97)
  const scarf=group(body,-side*.217,.788,.31)
  puff(scarf,bright,0,-.185,0,.092,.238,.05)
  puff(scarf,trim,0,-.336,.004,.077,.038,.046)
  puff(scarf,white,0,-.28,.005,.089,.02,.05)
  for(let a=-2;a<=2;a++)puff(scarf,shade,a*.028,-.415,.01,.017,.057,.02)
  puff(body,bright,-side*.214,.805,.323,.114,.099,.093)
  // Rounded face, blush, carrot and a few freckles.
  puff(head,snow,0,0,0,.45,.407,.429)
  const surf=(x,y)=>.429*sqrt(Math.max(0,1-(x/.45)**2-(y/.407)**2))
  for(const s of [-1,1]){
    puff(head,pink,s*.278,-.101,surf(.278,-.101)-.002,.083,.046,.018,.27,s*.678,0)
    for(let j=0;j<2;j++){
      const x=s*(.256+j*.034),y=-.102+.018*j
      puff(head,0xffc7ab,x,y,surf(x,y)+.018,.01,.009,.01)
    }
  }
  const carrot=new T.LatheGeometry([[0,0],[.069,.008],[.079,.041],[.066,.086],[.032,.196],[.018,.216],[0,.223]].map(a=>new T.Vector2(...a)),26)
  shape(head,carrot,0xff630a,0,-.065,.398,1,1,1,PI/2-.09,0,0)
  for(const z of [.487,.54])puff(head,0xff9c18,-.016,-.016,z,.023,.012,.011,.28,.15,.3)
  const eyes=[],brows=[],smile=group(head),shocked=group(head),frown=group(head)
  function faceLine(parent,col,r,points,mat=matt){
    cord(parent,col,r,points.map(([x,y])=>[x,y,surf(x,y)+.01]),mat)
  }
  for(const s of [-1,1]){
    const eye=group(head,s*.166,.005,surf(.166,.005)-.008)
    eye.rotation.y=s*.37
    const open=group(eye),closed=group(eye),cross=group(eye)
    puff(open,ink,0,0,0,.061,.084,.041,0,0,0,gloss)
    puff(open,0x274d72,.002,-.026,.026,.042,.042,.014,0,0,0,gloss)
    puff(open,0x091329,.002,.007,.031,.045,.061,.013,0,0,0,gloss)
    puff(open,0xffffff,-.013,.028,.045,.02,.023,.008,0,0,0,lit)
    puff(open,0xffffff,.018,-.024,.044,.008,.008,.005,0,0,0,lit)
    cord(closed,ink,.014,[[-.057,-.017,.017],[0,.021,.019],[.057,-.017,.017]])
    for(const j of [-1,1])cord(cross,ink,.014,[[-.043,-.043*j,.017],[.043,.043*j,.017]])
    const brow=group(head,s*.172,.128,surf(.172,.128)+.007);brow.rotation.y=s*.38
    puff(brow,ink,0,0,0,.059,.013,.017)
    eyes.push({open,closed,cross});brows.push({brow,s})
  }
  faceLine(smile,ink,.014,[[-.099,-.146],[-.05,-.175],[.002,-.184],[.059,-.17],[.101,-.139]])
  puff(shocked,ink,0,-.177,surf(0,-.177)-.003,.048,.056,.021,.42)
  faceLine(frown,ink,.013,[[-.086,-.199],[0,-.154],[.082,-.196]])
  // Ribbed stocking cap with a stitched six-ray star, or a pilot's helmet.
  const pom=group(cap,-.04,.567,-.04)
  if(team===0){
    band(cap,blue,[[0,.143],[.393,.144],[.434,.245],[.408,.351],[.347,.425],[.235,.488],[.12,.523],[0,.535]],.972)
    band(cap,sky,[[.405,.34],[.402,.369],[.378,.397],[.358,.415]],.978)
    band(cap,shade,[[.33,.155],[.426,.147],[.46,.175],[.459,.274],[.44,.294],[.4,.299]],.974)
    for(let j=0;j<48;j++){
      const a=tau*j/48
      puff(cap,blue,.446*sin(a),.224,.435*cos(a),.034,.079,.027,0,a,0)
    }
    puff(cap,navy,0,.235,.453,.095,.094,.019)
    for(let j=0;j<3;j++)puff(cap,white,0,.235,.472,.012,.071,.01,0,0,j*PI/3)
    puff(pom,white,0,0,0,.126)
    for(let j=0;j<32;j++){
      const a=j*2.4,h=(j+.5)/16-1,r=.111*sqrt(1-h*h)
      puff(pom,white,r*cos(a),h*.11,r*sin(a),.036)
    }
  }else{
    band(cap,bright,[[0,.105],[.412,.11],[.45,.183],[.43,.327],[.359,.429],[.205,.507],[.07,.539],[0,.542]],.966)
    puff(cap,trim,0,.54,0,.076,.046,.076)
    band(cap,shade,[[.43,.222],[.456,.227],[.451,.282],[.432,.309]],.97)
    for(const s of [-1,1]){
      puff(cap,white,s*.435,.052,-.005,.091,.213,.159)
      puff(cap,bright,s*.471,.075,-.014,.098,.178,.14)
      puff(cap,trim,s*.558,.075,-.014,.028,.081,.081)
      const frame=group(cap,s*.162,.285,.367);frame.rotation.order='YXZ'
      frame.rotation.y=s*.385;frame.rotation.x=-.335
      puff(frame,shade,0,0,0,.189,.132,.062)
      puff(frame,trim,0,.006,.019,.178,.119,.056)
      puff(frame,navy,0,.007,.031,.161,.103,.057,0,0,0,gloss)
      puff(frame,0x236597,0,.004,.05,.149,.092,.047,0,0,0,gloss)
      puff(frame,sky,-.049,.011,.093,.017,.067,.009,0,0,-.49)
      puff(frame,white,-.011,.015,.099,.01,.059,.006,0,0,-.49)
    }
    puff(cap,trim,0,.291,.444,.059,.031,.028)
  }
  const arms=[]
  for(const s of [-1,1]){
    const hand=group(root),sleeve=group(root),anchor=v(s*.295,.675,0)
    puff(sleeve,shade,0,0,0,.078,.54,.078)
    puff(hand,bright,0,0,0,.132,.146,.135)
    puff(hand,trim,-s*.095,.033,.051,.059,.083,.073,0,0,s*.46)
    puff(hand,white,0,-.10,0,.132,.05,.131)
    puff(hand,trim,0,-.073,0,.134,.021,.131)
    arms.push({s,hand,sleeve,anchor})
  }
  const held=group(root);puff(held,snow,0,0,0,.15)
  bake()
  const axis=v(0,1,0),vec=v(),a=v(),d=v()
  const trajectory=new T.CatmullRomCurve3([[.47,.6,.26],[.58,1.03,.17],[.65,1.24,-.185],[.605,1.54,.11],[.47,1.36,.64],[.355,1.02,.83],[.49,.64,.47],[.46,.45,.17]].map(([x,y,z])=>v(side*x,y,z)),false,'catmullrom',.5)
  function pose(t,{throwing=0,hit=0,win=0,lose=0}={}){
    const q=Math.max(0,Math.min(1,throwing)),phase=team*1.4
    const breath=sin(t*3.85+phase),jiggle=sin(t*8.1+phase)
    const wind=sin(PI*Math.min(1,q/.51)),pitch=sin(PI*Math.max(0,(q-.44)/.56))
    const cheer=win*pow(abs(jiggle),1.5)
    body.position.set(side*(wind*.037-pitch*.026),.009+.006*breath+.154*cheer,-.082*wind+.084*pitch)
    body.rotation.set(-.085*wind+.168*pitch-.21*hit+.1*lose,side*(-.32*wind+.24*pitch),.021*breath+.09*side*hit+.065*jiggle*win)
    body.scale.y=1+.008*breath-.052*wind-.10*lose-.047*hit
    head.rotation.set(-.067+.02*sin(t*2.5)-.084*wind-.14*hit+.13*lose,-body.rotation.y*.65+.045*sin(t*2.6+phase),.038*sin(t*2.1+phase)+side*(.09*wind-.095*pitch+.13*lose))
    cap.rotation.z=-.03*side+.018*breath-.11*hit*side
    pom.rotation.z=.12*jiggle
    pom.position.x=-.04+.014*breath+.037*side*(pitch-wind)
    scarf.rotation.z=-side*(.22+.092*breath+.28*pitch+.31*hit)
    scarf.rotation.x=-.106-.065*jiggle-.28*cheer
    const blink=pow(Math.max(0,cos(2.63*t+phase+.88)),140)
    for(const {open,closed,cross} of eyes){
      cross.visible=hit>.42;closed.visible=!cross.visible&&win>.42
      open.visible=!cross.visible&&!closed.visible;open.scale.y=Math.max(.087,1-.96*blink-.26*wind-.31*lose)
    }
    for(const {brow,s} of brows){
      brow.rotation.z=s*(.108+.34*wind+.45*pitch-.56*lose+.065*breath)
      brow.position.y=.126-.017*wind-.009*pitch
    }
    shocked.visible=hit>.22||q>.445&&q<.64;frown.visible=lose>.28&&!shocked.visible
    smile.visible=!frown.visible&&!shocked.visible
    body.updateMatrix()
    held.visible=q>0&&q<.55
    for(const {s,hand,sleeve,anchor} of arms){
      a.copy(anchor).applyMatrix4(body.matrix)
      hand.position.set(s*(.457+.031*breath+.13*hit),.447+.032*breath+.39*hit,.167+.044*jiggle)
      if(s===side&&q>0&&q<1){
        trajectory.getPoint((q<=.55?4*q/.55:4+3*(q-.55)/.45)/7,vec)
        held.position.copy(vec)
        hand.position.copy(vec);hand.position.y-=.151;hand.position.z-=.069
      }else{
        hand.position.y+=.384*wind+.145*pitch
        hand.position.z+=.304*wind-.195*pitch
      }
      hand.position.lerp(d.set(s*(.63+.057*jiggle),1.22+.17*cheer,.25),win)
      hand.position.lerp(d.set(s*.418,.335,.156),lose)
      d.subVectors(hand.position,a)
      sleeve.position.copy(a).addScaledVector(d,.5);sleeve.scale.y=d.length()
      sleeve.quaternion.setFromUnitVectors(axis,d.normalize())
      const rest=1-Math.min(1,3*win+hit+wind+pitch)
      hand.rotation.z=-s*(.37+.42*win+.36*pitch+1.83*rest)
      hand.rotation.x=.18*breath
    }
  }
  pose(0)
  return {root,pose,release,body,cap,head,arms,held}
}
