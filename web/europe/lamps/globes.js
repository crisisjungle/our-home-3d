// Staroměstské náměstí. Locations from the MHMP inventory, head counts
// from matching OSM nodes and Elekes Andor's films of 2 November 2022.
// The measurements are of the luminous centres, not the tops of the bulbs.
import * as T from 'three'
import {tau,workshop} from '../inside/stone.js'
import rows from './globes.json'
import sign from './directory.webp'

const iron=0x1e302f,trim=0x303e3c
// The line at 603–604 is lower. 103963 / 4 are estimated at
// 4.111 / 4.093 m to the glass centres. Apply the same bracket
// to 103962 (see southRow_lamps.py and tyn/six-globes.py).
const eastern=id=>id>=103962&&id<=103964
// 103971 is shorter. Ray through the bottom and the spherical heads
// in sro2L, with the height cross-checked from the wide view sro8L.
// 103979. Keep the inventory key to relocate the point light as well as
// the mesh. Estimate from the 2023 aerial, A10/A33 and the 2022 film.
export const globeHeights=rows.map(([id,x,z,count])=>id===103979?
  [722.32,-107.2,4.85,x,z]:[x,z,
  eastern(id)?4.101:id===103971?3.886:id===103973?4.352:id===103972?4.212:count===8?4.638:4.572])
export async function globes(prague,parent,metal,bases,lights){
  const directory=await new T.TextureLoader().loadAsync(sign)
  directory.colorSpace=T.SRGBColorSpace
  const props={side:T.DoubleSide,vertexColors:true}
  const m={
    metal,
    opal:new T.MeshPhongMaterial({...props,shininess:44,specular:0xe7f0ff,emissive:0xffe8ca}),
    globe:new T.MeshPhongMaterial({...props,transparent:true,opacity:.29,shininess:153,specular:0xfbffff,
      color:0xcedeef,depthWrite:false,emissive:0xffdfb5}),
    filament:new T.MeshLambertMaterial({...props,emissive:0xfff0d6}),
    directory:new T.MeshLambertMaterial({...props,map:directory})
  }
  const group=new T.Group()
  const k=workshop(m,'老城广场 · 乳白灯球与玻璃灯罩')
  for(const [i,[id,,,count]] of rows.entries()){
    const [x,z]=globeHeights[i]
    const bottom=prague.walk(x,z)
    const y=bottom+globeHeights[i][2]
    // 103973 uses the outline of the opal glass in the 2022 film.
    // The footing remains at the inventory point. See squareFilm.heads.
    const white=count===4,near=id===103973
    const east=eastern(id)
    const r=near?.2364:white?.286:east?.22:.221
    const arms=near?.336:white?.391:east?.651:count===6?.661:.825
    const hub=y-r-(east?.122:.112)
    const post=[[-.168,.147],[.091,.147],[.12,.131],[.152,.114],[.677,.108],
      [.72,.097],[.743,.082],[.952,.077],[1.13,.076],[1.151,.064]]
    k.lathe('metal',x,z,[...post.map(([a,b])=>[a+bottom,b]),
      [hub-.18,.051],[hub-.173,.079],[hub-.142,.079],[hub-.13,.052],
      [hub-.053,.052],[hub-.048,.093],[hub+.053,.093],[hub+.078,.012]],12,iron)
    bases.push([x,z,.366,false])
    for(let i=0;i<count;i++){
      const a=i*tau/count+(east?id===103964?.0332:.86224:near?.3209:.294),dx=Math.cos(a)*arms,dz=Math.sin(a)*arms
      const u=x+dx,v=z+dz+(near?.1535:0)
      const centre=y+(near?[-.0639,.0465,.0639,-.0465][i]:0)
      const neck=centre-r-.112
      if(east){
        k.rib('metal',[[x,hub,z],[u,hub,v]],.019,trim,8)
        k.lathe('metal',u,v,[[hub-.084,.033],[hub-.071,.039],[neck+.031,.039],[neck+.063,.033]],9,iron)
      }else k.rib('metal',[[x,hub,z],[u,neck,v]],.024,trim,7)
      k.lathe('metal',u,v,[[neck-.061,.027],[neck-.052,.043],[neck+.105,.043],
        [centre-r+.019,.13],[centre-r+.045,.141],[centre-r+.063,.13]],10,iron)
      if(!white){
        k.lathe('filament',u,v,[[y-r+.049,.05],[y+.038,.05],[y+.063,.042],
          [y+.073,.02],[y+.075,.002]],9,0xf4eee0)
      }
      // Share vertices across the parallels to keep a smooth highlight
      // on the opaline glass. The base is seated in the metal cup.
      k.grid(white?'opal':'globe',white?28:16,white?18:11,(s,h)=>{
        const t=-1.003+h*2.57379,f=-tau*s,rr=r*Math.cos(t)
        return [u+rr*Math.cos(f),centre+r*Math.sin(t),v+rr*Math.sin(f),s,h,.939+.061*Math.sin(t)]
      },0xf7f4ea)
      lights.push([u,centre,v,.28,4])
    }
    if(id===103978){
      // Four upper direction plates, two below, small sign on the collar.
      // This is the stack at 00:10 of Old Town Square (2), not the
      // separate station labelled Meeting Point in ŠJů's close-up.
      const angle=-.58,offset=[-Math.sin(angle),Math.cos(angle)]
      const cards=[[0,101],[119,173],[182,204]]
      for(const [a,b]of cards){
        const z0=bottom+3.976-b*.00719,h=(b-a)*.00719
        k.box('metal',x+offset[0]*.102,z0,z+offset[1]*.102,.842,h,.044,trim,angle)
        k.panel('directory',x+offset[0]*.125,z0+.005,z+offset[1]*.125,.835,h-.01,angle,
          0xffffff,[1,(b-a)/204,0,1-b/204])
      }
    }
  }
  k.finish(group)
  parent.add(group)
  return {update(n,camera){
    const {x,z}=camera.position
    group.visible=Math.abs(x-680)<320&&Math.abs(z+130)<284
    const light=T.MathUtils.smoothstep(n,.066,.66)
    m.opal.emissiveIntensity=.032+light*1.67
    m.filament.emissiveIntensity=.107+light*6.715
    m.globe.emissiveIntensity=.027+light*1.587
    m.globe.opacity=.287+light*.19
  },count:rows.length}
}
