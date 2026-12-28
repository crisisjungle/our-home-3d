// Metres and seconds. The lift track is the free-flight equilibrium. Each
// submerged shoe adds a restoring force and a damper at its own lever arm.
const {sin,cos,exp,min,max,sqrt}=Math
export const cruise=17.5,waterY=-405,g=9.81
export const shoes=[[-3.15,5.15],[3.15,5.15],[-3.15,-5.15],[3.15,-5.15]]
export const waves=[[.53,.28,.062],[-.22,.74,.036],[1.32,.81,.018],[2.4,-1.19,.009],[.74,-3.1,.006]]
for(const w of waves)w.push(sqrt(g*Math.hypot(w[0],w[1])))
export function level(x,z,t){
 let y=0
 for(const [a,b,h,omega] of waves)y+=h*sin(x*a+z*b-omega*t)
 return y
}
const steps=240,dt=1/steps,table=[]
function solve(){
 let roll=0,pitch=0,heave=0,vr=0,vp=0,vy=0
 const previous=shoes.map(()=>0)
 for(let n=-6*steps;n<=10*steps;n++){
   const t=n/steps,lead=Math.min(0,t-.42),rise=Math.max(0,t-4.32)
   const lift=.507+1.6*lead*lead/(1-.24*lead)+.89*rise*rise
   const y=lift+heave+.04*sin(t*2.1)
   const r=roll-.033*cos((t-.35)*1.63)+.012*sin(3*t),p=pitch+.027*cos(t*1.8)+.011*sin(3.6*t)
   let fy=-8.9*heave-3.5*vy,torque=-5.2*roll-2.2*vr,moment=-8.1*pitch-3.1*vp
   const pressure=[]
   for(const [i,[x,b]] of shoes.entries()){
     const z=t*cruise+b
     const depth=level(x,z,t)-(y-.91+r*x-p*b)
     const plunge=(depth-previous[i])/dt
     previous[i]=depth
     const force=max(0,min(.5,max(0,depth))*3.7+min(1,max(0,depth*19))*min(2,plunge)*.51)
     fy+=force;torque+=force*x/19;moment-=force*b/28
     pressure.push(min(1,sqrt(min(1,max(0,depth*5.7)))*(.84+.43*min(1,max(0,plunge)))))
   }
   table.push([y,p,r,...pressure])
   vy+=fy*dt;vp+=moment*dt;vr+=torque*dt
   heave+=vy*dt;roll+=vr*dt;pitch+=vp*dt
 }
}
solve()
// The front and rear shoes enter different parts of the swell. Freeze the
// source in the sea frame so that the expanding ring stays behind the hull.
export const entries=shoes.map(([x,z],i)=>{
 const index=table.findIndex(a=>a[3+i]>0)
 const time=index/steps-6
 return [x,cruise*time+z,time,Math.max(...table.slice(index,index+16).map(a=>a[3+i]))]
})
export function ride(t){
 const q=max(0,min(table.length-1.001,(t+6)*steps)),i=Math.floor(q)
 return table[i].map((a,j)=>a+(table[i+1][j]-a)*(q-i))
}
export function seaFlight(t){return [0,waterY+ride(t)[0],cruise*t]}

// Find the descending intersection of a drop with the same moving swell
// used for the skids. Match the closed form evaluated by the spray shader.
export function returnToSea(x,y,z,vx,vy,vz,stamp,k){
 const altitude=t=>{
    const tau=(1-exp(-k*t))/k
    return y-waterY+vy*tau-g*(t-tau)/k-level(x+tau*vx,z+tau*vz,stamp+t)
 }
 let lo=vy>0?Math.log1p(vy*k/g)/k:0,hi=1.95
 if(lo>=hi||altitude(lo)<=0||altitude(hi)>0)return
 for(let n=0;n<14;n++){
   const mid=(lo+hi)*.5
   if(altitude(mid)>0)lo=mid
   else hi=mid
 }
 const tau=(1-exp(-k*hi))/k
 const speed=g*tau-vy*exp(-k*hi)
 return [x+tau*vx,z+tau*vz,stamp+hi,speed]
}
