import * as T from 'three'
import {workshop} from '../inside/stone.js'
import {d,mix,oct,lift} from './shape.js'

// Front photo ke92L: post centres at 145 and 549. Successive inner
// bars at 161, 178, 195, 212 ... on the 720-pixel plate. The shorter
// returns use 16 of the same panels, with a small change in pitch.
export function ironwork(group,near,materials){
  const rail=workshop(materials,'Karel IV. · zábradlí')
  const stars=workshop(materials,'Karel IV. · čtyřlist')
  const rods=workshop(materials,'Karel IV. · pruty')
  const posts=oct(d.iron,d.half,d.lip)
  const panelMatrices=[],barMatrices=[]
  const metal=0x39383b,edge=0x504e51,shade=0x29282a
  const pitch=d.half/12
  for(let i=0;i<8;i++){
    const a=posts[i],b=posts[(i+1)%8],n=i%2?16:24
    const theta=Math.atan2(a[2]-b[2],b[0]-a[0])
    const stretch=Math.hypot(a[2]-b[2],a[0]-b[0])/(pitch*n)
    const place=t=>new T.Matrix4().makeRotationY(theta)
      .scale(new T.Vector3(stretch,1,1)).setPosition(...mix(a,b,t))
    for(let h=0;h<n;h++){
      panelMatrices.push(place((h+.5)/n))
      if(h)barMatrices.push(place(h/n))
    }
    for(const [height,r] of [[.08,.011],[.226,.011],[1.174,.009],[1.297,.008],[1.407,.008]]){
      rail.rib('plain',[lift(a,height),lift(b,height)],r,metal,5)
    }
    const profile=[
      [0,.057],[.052,.057],[.062,.047],[.161,.047],[.174,.042],
      [1.313,.042],[1.321,.046],[1.343,.046],[1.352,.057],[1.37,.057],
      [1.377,.045],[1.406,.048],[1.415,.057],[1.431,.057],[1.45124,.013],[1.45124,0],
    ].map(([y,r])=>[y+d.lip,r])
    rail.lathe('plain',a[0],a[2],profile,8,metal,Math.PI/8,true)
  }
  // Sleek uprights, with small cast flanges at the three crossbars.
  rods.lathe('plain',0,0,[[0,.011],[.073,.011],[.23,.012],[.302,.011],
    [.319,.019],[.331,.011],[1.388,.011],[1.402,.016],[1.414,.01],[d.fence,.002]],5,metal)
  const arm=(x,path,r=.008,color=metal)=>stars.rib('plain',path.map(([u,y])=>[x*u,y,0]),r,color,4)
  const h=pitch/2
  for(const side of [-1,1]){
    const link=(p,r,c)=>arm(side,p,r,c)
    // The bottom openwork has a pointed spur at the centre of each
    // quadrant. Its clear openings are real holes, never alpha masks.
    for(const v of [-1,1]){
      const y=.153
      link([[h,y],[h-.026,y],[h-.007,y+.011*v],[h-.003,y+.029*v]], [.009,.004,.009,.008])
      link([[h,y+v*.048],[h-.008,y+v*.063],[.019,y+.064*v],[0,y+.04*v]], [.008,.011,.011,.005])
      link([[h,y+v*.097],[h-.007,y+v*.079],[.022,y+v*.08],[0,y+.106*v]], [.008,.011,.009,.003])
    }
    link([[h,.296],[h-.005,.314],[h-.031,.319],[h,.331]], [.008,.015,.006,.01],edge)
    // Splitting arches on the upper rail, with pierced lozenges.
    link([[h,.972],[h-.004,1.009],[h-.018,1.039],[0,1.084],
      [h-.022,1.115],[h-.004,1.152],[h,1.177]], [.009,.009,.01,.008,.01,.009,.008])
    link([[h,.997],[h-.015,1.012],[h-.034,1.008]], [.009,.008,.003])
    link([[h-.009,1.151],[h-.029,1.155],[h-.053,1.171]], [.009,.01,.004])
    link([[h,1.29],[h-.018,1.277],[h-.039,1.285]], [.008,.011,.004],shade)
    link([[h,1.403],[h-.023,1.39],[h-.045,1.398],[h-.056,1.412]], [.01,.012,.007,.003],edge)
  }
  rail.finish(group)
  rods.finish(group,barMatrices)
  stars.finish(near,panelMatrices)
}
