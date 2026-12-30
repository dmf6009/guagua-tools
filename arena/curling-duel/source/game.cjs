const fs=require('fs'),F=require('./fields.json'),D=require('./judge.cjs'),assert=require('assert')
const dist=Math.hypot,round=x=>+x.toFixed(5)
function curl(P,first,mirror){
 let stones=[],rounds=[],{r,rest}=F.curl
 for(let j=0;j<6;j++){
  let team=(first+j)%2,[x,z]=P[team].curl[j>>1];x*=mirror
  const h=1/240,acc=2.3,v=Math.sqrt(2*acc/dist(x,z-6))
  stones.push({team,x:0,z:6,u:x*v,w:(z-6)*v})
  let frames=[],hits=[]
  for(let n=0;n<2400;n++){
   if(n%4==0)frames.push(stones.map(s=>[round(s.x),round(s.z)]))
   if(!stones.some(s=>s.u||s.w))break
   for(let s of stones){
    let a=dist(s.u,s.w);if(!a)continue
    let dt=Math.min(h,a/acc),k=dt*(1-acc*dt/(2*a))
    s.x+=s.u*k;s.z+=s.w*k;s.u*=Math.max(0,1-acc*h/a);s.w*=Math.max(0,1-acc*h/a)
   }
   for(let i=0;i<j;i++)for(let l=i+1;l<=j;l++){
    let a=stones[i],b=stones[l],dx=b.x-a.x,dz=b.z-a.z,q=dist(dx,dz)
    if(q>=2*r)continue
    dx/=q;dz/=q;let e=r-q/2
    a.x-=dx*e;a.z-=dz*e;b.x+=dx*e;b.z+=dz*e
    let impulse=((a.u-b.u)*dx+(a.w-b.w)*dz)*(1+rest)/2
    if(impulse<=0)continue
    if(impulse>.06)hits.push([round(n/240),i,l])
    a.u-=dx*impulse;a.w-=dz*impulse;b.u+=dx*impulse;b.w+=dz*impulse
   }
  }
  frames.push(stones.map(s=>[round(s.x),round(s.z)]))
  let score=[0,1].map(t=>Math.min(99,...stones.filter(s=>s.team===t).map(s=>dist(s.x,s.z))))
  rounds.push({team,frames,hits,score:score.map(round),leader:D.closest(...score)})
 }
 return rounds
}
function simulate(P,first=0,mirror=1){
 let out={curl:curl(P,first,mirror)}
 for(let key of ['kick','kart','sand','raft']){
  let R=out[key]=[],score=[0,0],plans=P.map(p=>p[key])
  for(let j=0;j<(key=='kick'||key=='sand'?6:5);j++){
   let item={},winner
   if(key=='kick'||key=='sand'){
    let team=(first+j)%2,s=plans[team],g=plans[1-team],i=j>>1,k=key=='kick'
    let a=(k?s.shot:s.hit)[i]*mirror,b=(k?g.guard:g.block)[i]*mirror
    let save=k?D.saved(a*2.35,b*2.35,F.kick.reach):D.block(a,b)
    winner=save?(k?-1:1-team):team
    item={team,a,b,save}
   }else{
    let bid=plans.map(p=>p.bid[j]),power=plans.map(p=>p.power[j]),inside=D.winner(...bid),kart=key=='kart'
    let diff=kart?F.kart.grip[j]:F.raft.gaps[j]
    let time=power.map((p,i)=>kart?D.bend(p,diff,inside==i):D.jump(p+(inside==i),diff))
    winner=D.winner(-time[0],-time[1])
    item={bid,power,inside,diff,time:time.map(round),turn:kart?F.kart.bends[j]*mirror:0}
    if(kart)time.forEach((t,i)=>score[i]=round(score[i]+t))
   }
   if(key!='kart'&&winner>=0)score[winner]++
   let leader=D.winner(...score.map(t=>key=='kart'?-t:t))
   R.push({...item,winner,score:[...score],leader})
  }
 }
 return out
}
let seed=4862,rand=()=>((seed=seed*16807%2147483647)/2147483647)
let ar=(n,f)=>Array.from({length:n},(_,j)=>f(j)),dir=()=>ar(3,()=>Math.floor(3*rand())-1)
function perm(a){let p=ar(5,i=>i+a);return ar(5,()=>p.splice(Math.floor(rand()*p.length),1)[0])}
function plan(){return {curl:ar(3,()=>[rand()*1.2-.6,rand()*2-1.8]),kick:{shot:dir(),guard:dir()},sand:{hit:dir(),block:dir()},kart:{power:perm(1),bid:perm(0)},raft:{power:perm(1),bid:perm(0)}}}
function validate(p){
 for(let k of ['kart','raft'])for(let a of ['power','bid'])assert.equal([...p[k][a]].sort().join(''),a=='power'?'12345':'01234')
 for(let [k,aa] of [['kick',['shot','guard']],['sand',['hit','block']]])for(let a of aa)assert(p[k][a].length==3&&p[k][a].every(x=>[-1,0,1].includes(x)))
 assert(p.curl.length==3&&p.curl.every(([x,z])=>Math.abs(x)<=1.5&&z>=-3&&z<=1))
}
let stats={},test=process.argv[2]=='neutral'
for(let n=0;n<(test?100:1);n++){
 let plans=test?[plan(),plan()]:require('./entries.json')
 plans.forEach(validate)
 let A=simulate(plans),B=simulate([...plans].reverse(),1,-1)
 for(let [key,R] of Object.entries(A)){
  R.forEach((r,j)=>{
   let t=B[key][j];assert.deepEqual([...r.score].reverse(),t.score);assert.equal(r.leader<0?-1:1-r.leader,t.leader)
   if(r.frames)assert.deepEqual(r.frames.map(l=>l.map(([x,z])=>[-x,z])),t.frames)
  })
  let s=stats[key]??=[0,0,0];s[R.at(-1).leader+1]++
  if(!test)console.log(key,JSON.stringify(R.map(({frames,...r})=>({...r,n:frames?.length}))))
 }
 if(n==0)fs.writeFileSync('../film/'+(test?'test':'match')+'.json',JSON.stringify(A))
}
console.log('mirror OK [draw,blue,orange]',stats)
