import shapes from './carloShapes.json'
import depths from './carlo.bin'

// The photographic samples are calibrated on the front image rays. Move
// the relief vertices along those rays, and return the open contours to
// the marble beneath them. Only the bust uses a telephoto reference.
export function carveFigures(k,t){
  for(const key of ['time','eternal','borromeo']){
    const {W,H,offset,plane,window:[l,b,r,h],centre:[a,c,z]}=shapes[key]
    const bronze=key==='borromeo'
    const value=(x,y)=>x<0||y<0||x>=W||y>=H?0:depths[offset+W*y+x]
    function coord(i,j,d=null){
      const x=l+(r-l)*i/(W-1),y=b+(h-b)*j/(H-1)
      const q=value(i,j)
      const raw=q?(q-44)/290:plane
      // Remove the common slope measured on both black tablets.
      const u=(raw-plane)/(z-plane),X=x+(a-x)*u,Y=y+(c-y)*u
      const dz=raw-.005*(Y-2.22)
      return t.g(X,Y,d??dz)
    }
    if(bronze){
      // Independently fitted left and right silhouette rows. Map the
      // vertical return towards the neck instead of extruding the mitre
      // straight back against the lit surface of the recess.
      const rows=shapes[key].profile,N=rows.length-1
      const body=(u,v,angle=0)=>{
        const [at,L,R,dLeft,dRight]=rows[Math.round(v*N)]
        const p=L+u*(R-L),i=Math.round(p*(W-1)),j0=Math.round(at*(H-1))
        let d=value(i,j0)
        if(!d)for(let s=1;s<4&&!d;s++)d=value(i+s,j0)||value(i-s,j0)||value(i,j0+1)||value(i,j0-1)
        const edge=dLeft+(dRight-dLeft)*u,weight=Math.min(1.,Math.min(u,1.-u)*12.)
        const raw=(d?((d-44)/290):edge)*weight+edge*(1.-weight)
        const y=b+(h-b)*at,x=l+p*(r-l)
        const k=(raw-plane)/(z-plane)
        const X=x+(a-x)*k,Y=y+(c-y)*k
        const half=(R-L)*(r-l)*.5
        const dz=raw-.005*(Y-2.22)
        // Local curve of the back across this section. No surface
        // samples exist there, so close it in unpainted bronze.
        if(angle>0){
          const sag=Math.sin(angle)*Math.min(.155,half*.86)
          const U=(X-(u-.5)*half*2)+(u-.5)*half*2*Math.cos(angle)
          return t.g(U,Y,dz-sag)
        }
        const s=L+(.016+.968*u)*(R-L)
        return [...t.g(X,Y,dz),...t.uv(key,s,at),1.354]
      }
      k.grid('carlo',75,N,(u,v)=>body(u,v))
      k.grid('alloy',24,N,(u,v)=>body(1,v,u*Math.PI),0x766a54)
      for(const v of [0,1])k.grid('alloy',16,3,(u,s)=>{
        const p=body(1,v,u*Math.PI),q=body(.5,v)
        return p.slice(0,3).map((e,i)=>e*(1-s)+s*q[i])
      },0x605443)
      continue
    }
    const rgb=0xb7ab99
    k.grid('carlo',W-1,H-1,(u,v)=>{
      const i=Math.round(u*(W-1)),j=Math.round(v*(H-1))
      return [...coord(i,j),...t.uv(key,u,v),value(i,j)?1.055:0]
    },0xffffff,true)
    const joint=(x,y)=>coord(x,y,.094)
    function close(i,j,u,v){
      k.quad('stone',coord(u,v),coord(i,j),joint(i,j),joint(u,v),rgb,.006,.119,i*.004,j*.004)
    }
    // Seal the two sides of each triangle independently, including
    // the openings between the hands, robes and central pilasters.
    for(let j=0;j<H-1;j++)for(let i=0;i<W-1;i++){
      if(!value(i,j)||!value(i+1,j+1))continue
      const p=value(i+1,j),q=value(i,j+1)
      if(p){
        if(!value(i,j-1))close(i,j,i+1,j)
        if(!value(i+2,j+1))close(i+1,j,i+1,j+1)
        if(!q)close(i+1,j+1,i,j)
      }
      if(q){
        if(!value(i+1,j+2))close(i+1,j+1,i,j+1)
        if(!value(i-1,j))close(i,j+1,i,j)
        if(!p)close(i,j,i+1,j+1)
      }
    }
  }
}
