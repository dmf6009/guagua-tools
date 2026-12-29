module.exports=function({ball:b,me:m,opp:o,time,round,us,them}){
let A=Math.abs,H=Math.hypot,L=Math.min,G=Math.max,C=(x,a,d)=>G(a,L(d,x)),F=y=>3.11-A(((y+3.11)%12.44+12.44)%12.44-6.22);
let x=b.x,y=b.y,u=b.vx,v=b.vy,P=[],dt=1/60;
for(let i=0;i<48;i++){
x+=u*dt;y+=v*dt;
if(A(y)>3.11){y=Math.sign(y)*6.22-y;v*=-.975}
if(A(x)>6){
if(A(y)<=1.61)break;
x=Math.sign(x)*12-x;u*=-.975
}
P.push([x,y,u,v])
}
let T=b.vx<-.1?G(0,(-4.35-b.x)/b.vx):0;
let R=[-4.43,C(b.vx<-.1?F(b.y+b.vy*T):b.y*.52,-1.85,1.85)],B=-1e6;
for(let i=1;i<P.length;i+=2){
let [a,c,h,k]=P[i],t=(i+1)*dt;
if(a>.04||a< -5.8)continue;
for(let j=-2;j<=2;j++){
let g=j===2?5.8:j===-2?-5.8:j*1.32;
let q=Math.atan2(g-c,6-a),nx=16*Math.cos(q)-h,ny=16*Math.sin(q)-k,d=H(nx,ny)||1;
nx/=d;ny/=d;
let X=C(a-.57*nx,-4.74,-1.01),Y=C(c-.82*ny,-2.14,2.14);
let p=m.x,r=m.y,s=m.vx,w=m.vy;
for(let z=0;z<=i;z++){
let l=X-p,n=Y-r,D=H(l,n)||.00001,f=L(9.5,Math.sqrt(104*D),20*D)/D;
l=l*f-s;n=n*f-w;
let e=L(1,52*dt/(H(l,n)||1));
s+=l*e;w+=n*e;p+=s*dt;r+=w*dt;
let [xx,yy,U,V]=P[z],dx=xx-p,dy=yy-r,M=H(dx,dy)||.001;
if(M>.95)continue;
dx/=M;dy/=M;
let I=1.94*((s-U)*dx+(w-V)*dy);
if(I<=0)continue;
U+=I*dx;V+=I*dy;
let S=U*1.3-z*.36;
if(U>1){
let end=A(F(yy+V*(6-xx)/U)),ot=G(0,(o.x-xx)/U),gap=A(F(yy+V*ot)-C(o.y+o.vy*L(.16,ot),-2.14,2.14));
S+=(end<1.58?25:0)-end*2+L(2,gap)*6-L(12,ot*5)
}else S-=35;
if(S>B){B=S;R=[X,Y]}
break
}
}
}
return R
}