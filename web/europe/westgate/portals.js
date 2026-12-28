import {line} from '../inside/stone.js'
import {landings} from './grade.js'
import {edging} from './steps.js'

export function doors({k,face,plate,relief,slab}){
  for(const s of landings){
    const central=!s.x,x=s.x,d=central?.41:.963,sign=Math.sign(x)
    const img=central?'main':x<0?'north':'south'
    const ww=central?5.44:5.0,hh=central?9.68:10.1,w=s.w,h=central?5.414:4.32
    // Maintain continuous photo registration across the projecting lintels.
    const patch=(l,r,b,t,z,gain=1,n=1,m=1)=>{
      face(img,n,m,(u,v)=>{
        const a=l+(r-l)*u,b0=typeof b==='number'?b:b(a),b1=typeof t==='number'?t:t(a)
        const y=b0+(b1-b0)*v
        return [x+a,y,d+(typeof z==='number'?z:z(a,y)),a/ww+.5,y/hh,gain]
      })
    }
    const surround=central?.211:.212
    k.box('rock',x,-.18,d-.435,ww,hh+.19,.852,0xd0c9be)
    for(const side of [-1,1]){
      const center=(w+ww*.5)*.5
      const l=(side>0?w: -ww*.5),r=l+ww*.5-w
      k.box('rock',x+side*center,-.058,d-.063,ww*.5-w,h+.06,.181,0xd9d1c6)
      patch(l,r,0,h,.039,central?.95:1.12)
      // Recessed timber leaves and the returned stone jambs.
      k.box('rock',x+side*(w+.38),0,d+.109,.75,h,.151,0xb0a796)
      const p=side>0?w:-w-.78
      patch(p,p+.78,0,h,surround,1.1)
      for(const [off,thick,depth] of [[.045,.026,.031],[.122,.032,.042],[.62,.049,.03],[.721,.058,.047]]){
        k.box('rock',x+side*(w+off),0,d+surround+depth*.5,thick,h,depth,0xb9ad9b)
      }
      k.box('rock',x+side*(w+.392),-.077,d+.14,.82,.585,.239,0x978c7d)
      face('base',1,1,(u,v)=>[x+side*(w-.018+.818*u),-.069+v*.567,d+.263,u,v,.964])
      const cap=side>0?w-.032:-w-.783
      patch(cap,cap+.825,h-.194,h+.272,.274,1.056)
      for(const dy of [-.223,.255])k.box('rock',x+side*(w+.382),h+dy,d+.214,.84,.054,.165,0xbcb2a1)
    }
    patch(-w,w,0,h,.008,central?.914:1.065)
    if(!central){
      for(const side of [-1,1])face('main',1,1,(u,v)=>{
        const a=side*w*(.989-.969*u)
        return [x+a,.022+(h-.037)*v,d+.011,.5+(a/w)*1.285/5.44,(.091+5.295*v)/9.68,.815]
      })
    }
    for(const side of [-1,1]){
      for(const a of [.013,.987])k.box('iron',x+side*w*a,0,d+.02,.027,h,.028)
    }
    k.box('iron',x,h*.692,d+.023,w*2,.049,.034)
    const rise=central?.423:.39
    const curved=a=>h+(central?.894:.73)+rise*Math.max(0,1-(a/(central?.934:.813))**2)
    const peg=central?.25:.195
    patch(-ww/2,ww/2,h,hh,.024,central?.957:1.06)
    patch(-ww/2,ww/2,h,curved,(a,y)=>peg+.044*Math.sin((y-h)*3),1.04,68,2)
    k.box('rock',x,h-.018,d+.123,2*w,.14,.201,0xa1988e)
    for(const [off,r,col] of [[-.086,.04,0xa09483],[0,.075,0xb9ae9b],[.138,.043,0xc2b6a5]]){
      const pts=line(64,t=>{const a=ww*(t-.5);return [x+a,curved(a)+off,d+peg+.049]})
      k.rib('rock',pts,r,col)
    }
    if(central){
      k.box('rock',0,6.64,.54,3.99,1.81,.19,0xb2a999)
      patch(-2.195,2.195,curved,8.723,.254,1,46,2)
      // Kolowrat inscription. The green trapezoid below the carved eagle
      // is a separate, more legible plate from VitVit's frontal photograph.
      face('letter',8,1,(u,v)=>[(u-.5)*(2.52-.75*v),7.303+.945*v,.687+.024*Math.cos((u-.5)*Math.PI),u,v,.90])
      relief('arms',0,8.204,1.052,2.652,.315,1.05)
    }else{
      const p=a=>8.91+.699*Math.sqrt(Math.max(0,1-(a/1.039)**2))
      patch(-1.058,1.058,a=>curved(a)+.296,p,-.003,1.02,24,2)
      for(const side of [-1,1]){
        const l=side>0?1.075:-1.931
        k.box('rock',x+side*1.504,5.34,d+.072,.811,3.604,.138,0xbdb4a6)
        patch(l,l+.856,5.369,9.13,.148,1.03)
      }
      // The southern grille is registered to W57 in prague/svSouth/entrance.js.
      if(x<0){
        for(let j=-7;j<=7;j++)k.box('iron',x+j*.129,5.602,d+.122,.019,p(j*.129)-5.602,.016)
        for(let j=0;j<4;j++)k.box('iron',x,5.788+j*.944,d+.146,2.094,.022,.02)
      }
      for(const [rad,bot,ry,th] of [[1.102,8.948,.73,.054],[1.994,9.117,.947,.065],[2.01,9.234,.956,.049]]){
        k.rib('rock',line(36,t=>[x+rad*Math.sin((t-.5)*Math.PI),bot+ry*Math.cos((t-.5)*Math.PI),d+.166]),th,0xc5bbaa)
      }
    }
    edging(s,k,face)
  }
}
