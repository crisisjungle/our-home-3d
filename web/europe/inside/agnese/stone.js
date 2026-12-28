// South aisle, east wall. X points east and U grows towards the right in
// the photographs. Both altars use the same plan and marble units as the
// northern pair, but the stones have independent photographic registers.
import {station,clamp,ivory,soft,mix} from '../tecla/stonework.js'

export function makeStone(k,z,material,study,depths,gain){
  const {plates,profiles,fields}=study
  const a=station(k,z,material,plates,gain)
  const {point,at,block,face,rib}=a
  function depth(tag,u,v){
    const [w,h,offset,base,pitch]=fields[tag]
    const x=clamp(u)*(w-1),y=clamp(1-v)*(h-1)
    const i=Math.min(w-2,Math.floor(x)),j=Math.min(h-2,Math.floor(y))
    const index=offset+i+j*w
    const f=lo=>mix(depths[index+lo],depths[index+lo+1],x-i)
    return base+pitch*mix(f(0),f(w),y-j)
  }
  function portrait(tag,n=16,lum=1,extra=.013){
    const [back,rows]=profiles[tag],m=rows.length-1
    const surf=(u,v,rear=false)=>{
      const t=(1-v)*m,i=Math.min(m-1,Math.floor(t))
      const row=j=>mix(rows[i][j],rows[i+1][j],t-i)
      const phi=(u-.5)*Math.PI,s=.5+.5*Math.sin(phi),c=Math.cos(phi)
      const x=mix(row(1),row(2),s),y=row(0),U=mix(row(5),row(6),s),V=row(7)
      if(rear)return [...point(x,y,row(3)-back*c),u,v]
      const d=row(3)+(row(4)-row(3)+depth(tag,U,V))*c
      return at(tag,x,y,d,U,V,lum*(.786+.221*c+extra*Math.sin(2*phi)))
    }
    k.grid(material,n,m*2,(u,v)=>surf(u,v))
    k.grid('dusk',7,m,(u,v)=>surf(u,v,true),soft)
    for(const side of [0,1])k.grid('dusk',n,1,(u,v)=>{
      const p=surf(u,side),q=surf(u,side,true)
      return [mix(p[0],q[0],v),p[1],mix(p[2],q[2],v),u,v]
    },ivory)
  }
  function tablet(tag,x,X,y,Y,d,lum=1,back=d-.13){
    block(x,X,y,Y,back,d-.007,soft)
    face(tag,x,X,y,Y,d,[0,1,0,1],lum)
  }
  function shaft(tag,x,d,r,start,end,tint=0xffffff){
    k.grid(material,24,11,(u,v)=>{
      const phi=2*Math.PI*u,dx=Math.sin(phi),dz=Math.cos(phi)
      const rad=r*(1-.126*v+.032*Math.sin(v*Math.PI))
      return at(tag,x+rad*dx,mix(start,end,v),d+rad*dz,.5+.466*dx,v,1.052+.284*dz)
    },tint)
  }
  function capital(tag,x,d,start,end,scale=1){
    const H=end-start
    const P=(r,y,t)=>[x+r*scale*Math.sin(t),start+H*y,d+r*scale*Math.cos(t)]
    k.grid(material,24,6,(u,v)=>{
      const t=u*Math.PI*2,r=.151+.091*v*v
      return at(tag,...P(r,v,t),.5+.457*Math.sin(t),v,1.03+.25*Math.cos(t))
    })
    // Double tiers of curled leaves, reeded collar, horn and return.
    for(let j=0;j<8;j++)for(let h=0;h<2;h++){
      const s=(j+h*.5)*Math.PI/4,y=h*.271
      rib([P(.157,y+.122,s),P(.177,y+.266,s),P(.201,y+.398,s+.033),
        P(.224,y+.425,s+.066),P(.252,y+.372,s+.043)],
      [.012,.031,.039,.029,.016],0x392e28,'dusk',6)
    }
    const r=scale*.244
    block(x-r,x+r,end-.058,end-.019,d-r,d+r,0x453730)
    block(x-r-.022,x+r+.022,end-.019,end+.01,d-r-.014,d+r+.019,0x3a322f)
  }
  return {...a,depth,portrait,shaft,tablet,capital}
}
