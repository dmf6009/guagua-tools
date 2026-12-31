const fs=require('fs'),{wall,score}=require('./judge.cjs')
require('./ammo.cjs')({wasmBinary:fs.readFileSync('ammo.wasm.wasm')}).then(A=>{
function play(shots,save){
 const conf=new A.btDefaultCollisionConfiguration(),disp=new A.btCollisionDispatcher(conf),world=new A.btDiscreteDynamicsWorld(disp,new A.btDbvtBroadphase(),new A.btSequentialImpulseConstraintSolver(),conf)
 const vec=(...p)=>new A.btVector3(...p),dt=1/120,gravity=22
 world.setGravity(vec(0,-gravity,0))
 function make(shape,m,x,y,z){
 let t=new A.btTransform();t.setIdentity();t.setOrigin(vec(x,y,z))
 let l=vec(0,0,0);if(m)shape.calculateLocalInertia(m,l)
 let b=new A.btRigidBody(new A.btRigidBodyConstructionInfo(m,new A.btDefaultMotionState(t),shape,l))
 b.setFriction(.55);b.setRestitution(.07);b.setDamping(.08,.13)
 world.addRigidBody(b);return b
 }
 const box=(w,h,d)=>new A.btBoxShape(vec(w/2,h/2,d/2))
 make(box(180,1,180),0,0,-.5,0)
 let start=wall(),blocks=start.map(p=>make(box(p.w,p.h,p.d),p.w/2,p.x,p.y,0))
 let rounds=[],all=[...blocks]
 function pose(b){let t=b.getWorldTransform(),v=t.getOrigin(),q=t.getRotation();return [v.x(),v.y(),v.z(),q.x(),q.y(),q.z(),q.w()]}
 const positions=()=>blocks.map(b=>{let [x,y,z]=pose(b);return {x,y,z}})
 for(let i=0;i<120;i++)world.stepSimulation(dt,0)
 for(let [x,y] of shots){
 let frames=[],ball=make(new A.btSphereShape(.83),7.5,0,7,24)
 ball.setDamping(0,0);ball.setLinearVelocity(vec(x/1.2,(y-7)/1.2+gravity*(1.2+dt)/2,-22.7/1.2))
 all.push(ball)
 for(let i=0;i<=504;i++){
 if(i)world.stepSimulation(dt,0)
 if(save&&!(i%2))frames.push(all.map(b=>pose(b).map(f=>Math.round(f*10000)/10000)))
 }
 const now=positions(),moved=score(start,now)
 rounds.push({x,y,moved,frames,standing:start.filter((_,i)=>!moved.includes(i)).map(p=>[p.x,p.y])})
 }
 if(save)fs.writeFileSync(save,JSON.stringify({start,rounds}))
 console.log(JSON.stringify(rounds.map(r=>r.moved.length)))
}
if(process.argv[2])play(JSON.parse(process.argv[2]),process.argv[3])
else for(let s of [[0,1],[0,4],[0,7],[-6,2],[2,2],[4,5],[18,4]])play([s,[-5,2],[5,2]])
})
