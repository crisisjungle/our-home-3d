// A local shallow-water height field in the *world* XZ plane. Moving the
// window copies overlapping samples, so a turn never rotates the old wake.
// 9 m/s wave speed, 0.65 m cells, fixed 45 Hz steps (Courant number 0.31).
export const gridSize=161,cell=.65
const n=gridSize,half=(n-1)/2,length=n*n,dt=1/45
const k=(9*dt/cell)**2
const {round,abs,max,min,sin,cos}=Math
export function waveField(x,z){
  let h=new Float32Array(length),old=new Float32Array(length),foam=new Float32Array(length)
  const scratch=new Float32Array(length),sponge=new Float32Array(length)
  let cx=round(x/cell),cz=round(z/cell),prevX=x,prevZ=z,left=0,time=0
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const d=min(i,j,n-1-i,n-1-j)
    sponge[j*n+i]=1-.22*max(0,1-d/12)**2
  }
  function move(dx,dz){
    cx+=dx;cz+=dz
    for(const data of [h,old,foam]){
      scratch.fill(0)
      if(abs(dx)<n-2&&abs(dz)<n-2){
        const start=max(1,1-dx),end=min(n-1,n-1-dx)
        for(let row=max(1,1-dz);row<min(n-1,n-1-dz);row++){
          const base=(row+dz)*n+dx
          scratch.set(data.subarray(base+start,base+end),row*n+start)
        }
      }
      data.set(scratch)
    }
  }
  function disturb(px,pz,radius,pressure,froth){
    const x=px/cell-cx+half,z=pz/cell-cz+half,r=radius/cell
    for(let j=max(1,Math.floor(z-r));j<=min(n-2,z+r);j++){
      for(let i=max(1,Math.floor(x-r));i<=min(n-2,x+r);i++){
        const d2=((j-z)**2+(i-x)**2)/(r*r)
        if(d2>=1)continue
        const p=j*n+i,weight=(1-d2)**2
        // Push the centre down and its outer rim up, leaving no permanent
        // increase in water volume. Air bubbles persist longer than the jets.
        h[p]+=pressure*weight*(1-4*d2)
        foam[p]=min(1,foam[p]+froth*(1-d2))
      }
    }
  }
  function advance(){
    for(let j=1;j<n-1;j++)for(let i=j*n+1,end=i+n-2;i<end;i++){
      const a=h[i],lap=h[i-1]+h[i+1]+h[i-n]+h[i+n]-4*a
      const velocity=(a-old[i])*.976+k*lap
      old[i]=max(-1.24,min(1.48,(a+velocity)*sponge[i]))
      foam[i]=min(1,foam[i]*.963+max(0,abs(velocity)-.069)*.16)*sponge[i]
    }
    const previous=old;old=h;h=previous
    time+=dt
  }
  function tick(delta,f){
    const {x,z,yaw,speed,motion:m}=f
    let dx=round(x/cell)-cx,dz=round(z/cell)-cz
    if(abs(dx)>=12||abs(dz)>=12)move(dx,dz)
    const s=sin(yaw),c=cos(yaw)
    if(m.splash){
      // Initial impact radiates from the footprint and each outer corner.
      disturb(x,z,8.8,-.76*m.splash,.54*m.splash)
      for(let i=0;i<20;i++){
        const a=i*Math.PI/10,u=4.1*sin(a),v=6.4*cos(a)
        disturb(x+c*u+s*v,z+c*v-s*u,2.2,.31*m.splash,.72*m.splash)
      }
    }
    left+=Math.min(.1,delta)
    const through=min(1,abs(speed)/37)
    while(left>=dt){
      left-=dt
      if(m.wet>.015){
        const a=min(1,left/max(.001,delta)),X=x+(prevX-x)*a,Z=z+(prevZ-z)*a
        const push=min(1,m.wet*1.6)*through
        const v=Math.sign(speed)*5.8
        // Streamline the bow. Two off-centre pressure sources trace curved
        // Kelvin arms and the lower pressure astern draws a trough between.
        for(const sign of [-1,1]){
          const u=sign*(3.39+.33*sin(time*8)+.27*cos(1.7*sign+time*15))
          const spray=push*(.82+.18*cos(sign*1.4+time*11)+.12*sin(time*17+sign))
          disturb(X+c*u+s*v,Z+c*v-s*u,2.72,.128*spray,.16*spray)
          disturb(X+c*u-s*v*.78,Z-s*u-c*v*.78,2.15,-.064*spray,.078*spray)
        }
        disturb(X,Z,5.2,-.036*push+.0016*m.wet*sin(time*3.2),.006*push)
      }
      advance()
    }
    prevX=x;prevZ=z
  }
  function sample(x,z){
    const u=x/cell-cx+half,v=z/cell-cz+half
    const i=Math.floor(u),j=Math.floor(v)
    if(i<0||i>=n-1||j<0||j>=n-1)return 0
    const a=j*n+i,dx=u-i,dz=v-j
    return (h[a]*(1-dx)+h[a+1]*dx)*(1-dz)+(h[a+n]*(1-dx)+h[a+n+1]*dx)*dz
  }
  function output(buffer){
    for(let j=1;j<n-1;j++)for(let i=j*n+1,end=i+n-2;i<end;i++){
      const u=4*i
      buffer[u]=h[i]
      buffer[u+1]=(h[i+1]-h[i-1])/(2*cell)
      buffer[u+2]=(h[i+n]-h[i-n])/(2*cell)
      buffer[u+3]=foam[i]
    }
  }
  return {tick,disturb,sample,output,get x(){return cx*cell},get z(){return cz*cell},get time(){return time}}
}
