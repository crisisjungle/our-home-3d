// North aisle, bay 2. In wall coordinates +x is to the visitor's right.
// Restoring the earlier central white retable would put it in the modern joint.
import apostles from './apostles.webp'
import samples from './panels.bin'
import layout from './order.json' with {type:'json'}

export const fonteOil={veronaReliefs:apostles}
const {height,width,split,front,bottom,tiles:[nu,nv]}=layout
const x0=16-(width+layout.gap)/2
const wall=-28.8

// The collars and drooping acanthus leaves below the stone were clipped
// in the 2015 photographs. Plate 38 shows the profile in full. Five per side,
// including separate supports either side of the opening, align with a shaft
// or a pair of shafts. No columns extend down to the pavement.
function corbel(k,x,leaves,depth,light){
  const w=leaves===3?.284:.194
  const lip=front-.018,cap=0xfff7e6
  const ledge=(drop,h,wide,d,c)=>{
    const z=lip+d
    k.box('baseCourse',x,bottom-drop,(wall+z)*.5,wide,h,z-wall,c)
  }
  ledge(.018,.019,w+.015,-.006,cap)
  ledge(.032,.015,w+.008,-.017,light)
  ledge(.054,.023,w-.014,-.03,0xe4d3c5)
  const shape=[
   // distance below top, width fraction and front setback
   [.05,.84,.046],[.083,.96,.053],[.154,.88,.057],
   [.237,.79,.083],[.273,.77,.103],[.297,.69,.138],[.308,.5,.173]
  ]
  const edge=(t,i)=>{
    const [drop,span,s]=shape[i]
    return [x+t*span*w,bottom-drop*depth,lip-s]
  }
  k.grid('stone',1,shape.length-1,(u,v)=>edge(u-.5,Math.round(v*(shape.length-1))),0x8c7e6c)
  for(let i=1;i<shape.length;i++){
    for(const t of [-.5,.5]){
      const a=edge(t,i-1),b=edge(t,i)
      k.quad('stone',a,[a[0],a[1],wall],[b[0],b[1],wall],b,0xc4b297)
    }
  }
  const last=shape.length-1,a=edge(-.5,last),b=edge(.5,last)
  k.quad('stone',a,b,[b[0],b[1],wall],[a[0],a[1],wall],0xb4a189)
  for(let j=0;j<leaves;j++){
    // Concave hollows between paired, rounded leaf margins.
    const centre=(j+.5)/leaves-.5
    const bands=[
      [.055,.9,.023,.052],[.062,.98,-.004,.053],
      [.082,1.01,-.011,.052],[.104,1,.008,.048],
      [.127,.98,.021,.042],[.208,.87,.047,.039],
      [.262,.79,.071,.032],[.284,.74,.099,.027],
      [.297,.71,.129,.013],[.305,.65,.151,.004]
    ]
    function leaf(u,v){
      const [drop,span,d,r]=bands[Math.round(v*(bands.length-1))]
      const t=u*2-1
      const folded=Math.max(0,Math.sin(Math.PI*v/.905))
      const tip=Math.exp(-((v-.195)**2)/.011)
      const z=lip-d+r*(.34*Math.sin(t*Math.PI)**2*folded+.28*tip*(1-t*t)-.43*t*t)
      return [x+centre*w*span+t*r,bottom-drop*depth,z,u*.034,v*.108,1.23+1.21*Math.max(0,1-t*t)]
    }
    k.grid('stone',10,bands.length-1,leaf,light)
    const outline=[]
    for(let i=2;i<bands.length;i++)outline.push(leaf(.21,i/(bands.length-1)).slice(0,3))
    for(let i=bands.length-2;i>=2;i--)outline.push(leaf(.79,i/(bands.length-1)).slice(0,3))
    k.rib('baseCourse',outline,.0078,light,6)
  }
}

export function saints(k){
  const [g,h]=layout.uv
  for(let side=0;side<2;side++){
    const w=side?width-split:split
    const centre=x0+(side?split+layout.gap:0)+w/2
    const [cx,cy,cz]=layout.eye[side]
    const start=side*(nu+1)*(nv+1)
    // Project along the actual lens rays: moving the hand forward must
    // not slide the engraved letters or the book cover across the image.
    k.grid('veronaReliefs',nu,nv,(u,v)=>{
      const i=Math.round(u*nu),j=Math.round((1-v)*nv)
      const x=w*(u-.5),y=height*v
      // At a grazing angle the ray can leave the block on the way
      // to a dark groove. Stop before the edge of that individual slab.
      const gap=w*Math.min(u,1-u,Math.abs(u-layout.joints[side]))
      const rear=-.86*gap*cz/Math.max(.01,Math.abs(cx-x))
      const z=Math.max(rear,(samples[start+j*(nu+1)+i]-189)*.001)
      return [centre+x+(cx-x)*z/cz,bottom+y+(cy-y)*z/cz,front+z,
        (side+g+(1-2*g)*u)/2,h+(1-2*h)*v,1.87]
    })
    // Back, edges and underside retain the break between adjacent stones.
    const joint=layout.joints[side]
    for(const [a,b] of [[0,joint],[joint,1]]){
      const x=centre+w*((a+b)*.5-.5),s=w*(b-a)-.004
      const returnFace=front-.21
      k.box('baseCourse',x,bottom+.003,(wall+returnFace)*.5,s,height-.006,returnFace-wall,0x836952)
      for(const q of [-1,1]){
        const xx=x+q*s*.5,lo=bottom+(q+1)*height*.5
        k.quad('baseCourse',[xx,bottom,front],[xx,bottom,wall],
          [xx,bottom+height,wall],[xx,bottom+height,front],0x9e7f6e,.14,.73)
        k.quad('baseCourse',[x-s*.5,lo,front],[x+s*.5,lo,front],
          [x+s*.5,lo,wall],[x-s*.5,lo,wall],q>0?0xdbbeae:0xd1ac94,.68,.18)
      }
    }
  }
  const east=split+layout.gap
  for(const [x,leaves,depth] of [
    [.091,2,.98],[.691,2,1.01],[1.377,3,.99],[2.029,2,1.01],
    [split-.003,3,1.03],[east+.004,3,1.02],[east+.663,2,1],[east+1.348,3,1.02],
    [east+2.056,2,1],[width+layout.gap-.104,2,.98]
  ])corbel(k,x0+x,leaves,depth,leaves===3?0xfff4e5:0xf9e8db)
}

// V38. The 2015 photographs place the lower moulding returns at
// x ≈ -2.88 and +2.94 when the 1.2 m separation is restored.
export function lowerMoulding(k){
  const levels=[[0,.13],[.014,.146],[.031,.148],[.041,.117],
    [.056,.106],[.065,.112],[.081,.145],[.094,.162],[.126,.169],
    [.146,.157],[.149,.142],[.183,.142],[.19,.176],[.199,.183],[.219,.181]]
  const origin=16.032,y0=4.505
  const edge=(t,i,back=false)=>{
    const [h,d]=levels[i]
    return [origin+t*(2.311+layout.gap*.5+(d-.13)*.71),y0+h,wall+(back?-.009:d)]
  }
  const cl=0xf1dfc9
  k.grid('stone',4,levels.length-1,(u,v)=>[
    ...edge(2*u-1,Math.round(v*(levels.length-1))),u*1.95,v*.105,1.77
  ],cl)
  for(const t of [-1,1]){
    k.grid('stone',1,levels.length-1,(u,v)=>[
      ...edge(t,Math.round(v*(levels.length-1)),!u),u*.064,v*.105,1.61
    ],cl)
  }
  for(const i of [0,levels.length-1]){
    k.grid('stone',5,1,(u,v)=>[...edge(2*u-1,i,!v),u*1.95,v*.115,1.92],cl)
  }
}
