import * as T from 'three'
import {Surface,point,tint,turn,shadeBed,finish,rockSurface} from './reef-geometry.js'
import {thicket,corymb,mound,plate,brainCoral,release,fringe} from './reef-colonies.js'
import {worms,tubes,urchin,seaStar} from './reef-invertebrates.js'
import {anemone,fan,kelp,whip} from './reef-fronds.js'
import {footprints,outcrop,anemoneBowl} from './reef-stone.js'
import {seeded} from './chart.js'

const {sin,cos,abs,max,min,hypot}=Math
const {smoothstep}=T.MathUtils

// Heights in the observation frame. The first three metres have a quiet,
// unobstructed swim-through; beyond them the shelves rise at either side.
export function seabed(id){
  if(id===8)return (x,z)=>-16.1+.96*cos(x*.34+z*.2)+.86*sin(z*.37)-.054*hypot(x,z)
  return (x,z)=>{
    const d=hypot(x,z)
    const slope=smoothstep(d,3.5,14)
    const coast=id===9?x:id===5?-x:0
    const rise=smoothstep(abs(x),1.46,4.75)*(.23+.17*sin(z*1.1+x))
    const sand=sin(z*24+2.2*sin(x*2.74+z)+.7*cos(z*4.3+x))*.009
    const surge=.066*sin(z*1.7+x*.41)+.042*cos(x*3.7+z*.97)+.045*cos(z*.68-x*2.13)
    const cliff=smoothstep(coast,1.5,6)*smoothstep(d,2.2,9)
    return -1.26+surge+rise+sand*(1-slope)
      +slope*(.21*sin(z*.92+x*.49)+.35*sin(x*1.41-z*.22)-.42)
      -cliff*(id===9?4.1:1.58)-.077*max(0,d-13)
  }
}
function floor(s,id,random,continuous){
  const n=id===8?52:id===6||id===7?105:123
  if(continuous){
    // Consume the sand colour samples even when the shelf supplies the
    // floor. The same seed must still place the specimens on their marks.
    for(let i=0;i<(n+1)**2;i++)random()
    return seabed(id)
  }
  const base=tint(id===7?0x817c5b:id===9?0x878e87:id===8?0x75959a:0xdecda4)
  // Nonuniform spacing keeps the ripples near the glass, the edge in fog.
  const axis=t=>t*(4.2+8*t**4+42*t**14)
  const bed=seabed(id),width=n+1
  const grid=Float32Array.from({length:width},(_,i)=>axis(2*i/n-1))
  const heights=new Float32Array(width*width)
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const x=grid[i],z=-grid[j],y=bed(x,z)
    const c=.87+.16*sin(z*.91+sin(x*1.28))+.07*cos(z*2.2+x*.93)+random()*.055
    heights[j*width+i]=y
    s.vertex(point(x,y,z),base,c)
    if(i===n&&j)s.join(width,false)
  }
  // Use the very same two triangles for bank placement and camera clearance.
  // Sampling the analytic ripples again would leave gravel floating in troughs.
  function cell(x){
    let lo=0,hi=n
    while(hi-lo>1){
      const mid=(lo+hi)>>1
      if(grid[mid]<=x)lo=mid
      else hi=mid
    }
    return lo
  }
  return (x,z)=>{
    const i=cell(x),j=cell(-z),a=j*width+i,b=a+width
    const u=max(0,min(1,(x-grid[i])/(grid[i+1]-grid[i])))
    const v=max(0,min(1,(-z-grid[j])/(grid[j+1]-grid[j])))
    return u+v<=1
      ?heights[a]*(1-u-v)+heights[a+1]*u+heights[b]*v
      :heights[b+1]*(u+v-1)+heights[b]*(1-u)+heights[a+1]*(1-v)
  }
}

const warmRock=[0x957857,0x9c7757,0xb29a73,0x857466,0x715b59]
const coolRock=[0x72645f,0x5d5c55,0x5c594e,0x62564f,0x6e6554]
const lagoon=[0xe09677,0xc98858,0xd8a868,0x9c9469,0xbda965,0x925484,0x7bb4a4]
const garden=[0x96b26f,0xab78a5,0xd7a994,0xa687bd,0xbf724d,0xcab36b,0xd29c7b]
const plates=[0xbc926a,0x978b6f,0x847889,0xbfa587,0x8d785e]

// Unit-size geometry for the stretches of shelf between detailed colonies.
// Origins are the foot of the stone and the heel of the colony respectively.
export function reefSpecimen(form,random){
  const mesh=new Surface()
  const pick=palette=>palette[Math.floor(random()*palette.length)]
  const p=point(0,0,0)
  if(form==='stone'||form==='basalt'){
    const cool=form==='basalt'
    outcrop(mesh,0,0,0,1,1,.74+.27*random(),tint(pick(cool?coolRock:warmRock)),random()*turn,-2,cool)
  }else if(form==='branch')thicket(mesh,random,p,1,pick(garden),0)
  else if(form==='mound')mound(mesh,random,p,1,pick(lagoon),0)
  else plate(mesh,random,p,1,pick(form==='leaf'?plates:lagoon),0,form)
  return mesh.geometry()
}

export function makeReef(root,id,random,options={}){
  const continuous=options.continuous===true
  const sand=new Surface(),stone=new Surface(),living=new Surface(),soft=new Surface()
  const clock={value:0},ground=floor(sand,id,random,continuous)
  if(id===8&&continuous)return {ground,shade:()=>1,extras:[],tick(){}}
  const shadow=footprints()
  const pick=(palette,draw=random)=>palette[Math.floor(draw()*palette.length)]
  const rockColour=id>=7?coolRock:warmRock
  const colours=id===4?garden:id===9?plates:lagoon
  let subject,brain,bundles
  const extras=[]
  function mark(p,r,name,elevation=.29,azimuth=0){
    const object=new T.Object3D()
    object.name=name;object.position.copy(p)
    root.add(object)
    return {focus:object,radius:r,label:name,elevation,azimuth}
  }
  function hero(...args){subject=mark(...args)}
  // Return an inset foothold rather than the exposed top of each rock.
  function rock(x,z,w,h,lod=0,draw=random){
    const under=ground(x,z)
    const c=tint(pick(rockColour,draw),.83+draw()*.26)
    const d=w*(.76+.28*draw())
    const seed=x*14.41+z*17.23
    const level=lod||((w<.23||hypot(x,z)>7&&w<1.25)?-1:0)
    shadow.add(x,z,w,d)
    const covered=id!==7&&id!==8&&level>=0&&hypot(x,z)<4.1
    const seat=outcrop(stone,x,under,z,w,h,d,c,seed,level,id>=7,ground,covered?living:null)
    if(lod){
      const n=lod===2?12:5
      for(let j=0;j<n;j++){
        const a=seed+j*2.39996,s=.63+draw()*.34,q=w*(.14+.21*draw())
        const H=h*(.19+.24*draw())
        const p=point(x+w*s*cos(a),under+h*(1.05-.92*s)*.86,z+d*s*sin(a))
        stone.oval(p,q,H,q*.93,c.clone().multiplyScalar(.71+.42*draw()),lod===2?13:10,lod===2?7:5,.085)
      }
    }
    return seat
  }
  function clump(kind,x,z,w,h,r,hex,lod=1){
    const p=rock(x,z,w,h,lod)
    if(kind==='bough'||kind==='round')thicket(living,random,p,r,hex,lod,kind==='round')
    else if(kind==='mound')mound(living,random,p,r,hex,lod)
    else plate(living,random,p,r,hex,lod,kind)
    return p
  }
  function debris(n){
    for(let i=0;i<n;i++){
      const a=turn*random(),d=.99+5*random()**1.3
      const x=d*cos(a),z=d*sin(a)-.84
      const w=.009+.088*random()**4,h=w*(.17+.47*random())
      const p=point(x,ground(x,z)+h*.21,z)
      const hex=random()<.24?0xdbc598:pick(rockColour)
      stone.oval(p,w,h,w*(.55+.51*random()),tint(hex,.69+.29*random()),w>.042?10:6,w>.042?5:3,.113)
    }
  }
  // Only the leeward slopes support dense colonies. Open blue water is
  // retained above the window and to one side of every station.
  if(id===8){
    for(let i=0;i<58;i++){
      const x=36*random()-18,z=37*random()-19
      rock(x,z,1.1+random()*3.7,.31+random()*1.57)
    }
    hero(point(0,ground(0,-6),-6),2.4,'开阔海床')
  }else{
    debris(id===7?300:412)
    // Changing the outer draw distance must not change a focal coral or
    // the animal attached to it. The perimeter owns its random stream.
    const bank=seeded(Math.floor(random()*4294967296))
    const clusters=continuous?76:110
    for(let i=0;i<clusters;i++){
      const a=bank()*turn,d=4.62+bank()*(continuous?5.2:12.5)
      const x=cos(a)*d,z=sin(a)*d
      if(abs(x)<1.55&&z<0||id===5&&x<-.35||id===9&&x>1.6)continue
      const w=min(.42+bank()**2*1.89,.63*(d-3.26))
      const h=w*(.43+.59*bank())*(id===7?.55:id===9?1.26:.86)
      const limit=id===1?1.46:id===3?2.1:2.8
      const p=rock(x,z,w,min(h,limit),0,bank)
      if(id===7)continue
      const r=w*(.49+.27*bank())
      if(id===6){
        if(i%9===0)fan(soft,bank,p,r,bank()*turn,0)
        else if(i%2===0)mound(living,bank,p,r,0x9a914d,0)
      }else if(id===9||i%3===0)plate(living,bank,p,r,pick(colours,bank),0,id===9?'leaf':'table')
      else if(i%3===1)mound(living,bank,p,r,pick(colours,bank),0)
      else thicket(living,bank,p,r,pick(colours,bank),0)
    }
  }
  if(id===1){
    const p=rock(1.12,-1.77,.49,.43,2)
    const seats=mound(living,random,p,.49,0xd4b468,2)
    const wormMesh=new Surface()
    hero(worms(wormMesh,seats,stone),.04,'圆丘与管虫',.39,-.47)
    wormMesh.attach(root,'圣诞树管虫 · 双螺旋鳃冠',finish('worms',clock))
    const bough=clump('bough',-1.33,-2.12,.52,.46,.58,0xe1958a,2)
    extras.push(mark(bough.add(point(0,.24,0)),.47,'粉色枝珊瑚',.47,.58))
    clump('round',-.94,-1.46,.29,.26,.29,0x917eae)
    clump('fold',1.64,-2.89,.72,.49,.67,0x89b7a4)
    clump('table',-2.31,-3.41,.94,.77,.99,0xd1a06f)
    clump('mound',1.98,-1.44,.38,.29,.23,0xcb784a)
    clump('bough',.96,-2.93,.43,.77,.37,0xd3865f,1)
    const shelf=clump('tier',-.74,-2.54,.5,.82,.532,0xb6b060,1)
    clump('tier',-.739,-2.06,.32,.47,.318,0xa4b661,1)
    extras.push(mark(shelf.add(point(0,-.061,.204)),.493,'黄绿叠礁',.26,.43))
    clump('fold',-1.42,-1.49,.46,.36,.33,0xd06844,1)
    clump('mound',-2.41,-2.46,.51,.62,.58,0xb27750,1)
    clump('bough',2.34,-2.36,.74,.67,.54,0xbc7089,1)
  }
  if(id===2){
    const x=-.26,z=-1.33
    // The juvenile swimmer writes both vectors in patch-local metres each
    // frame. A detached reef simply keeps the contact point out of reach.
    root.userData.clown=point(0,50,0)
    root.userData.clownAxis=point(1,0,0)
    rock(x,z,.437,(-.574-ground(x,z))/.97,2)
    anemoneBowl(stone,x,z)
    anemone(soft,random,point(x,-.605,z))
    hero(point(x,-.438,z),.234,'奶嘴海葵',.47,.18)
    clump('mound',-.96,-1.67,.483,.455,.324,0xc9a86c,2)
    clump('fold',1.95,-2.2,.36,.25,.28,0xc3b67e)
    clump('bough',2.45,-3.08,.51,.43,.53,0xc89f7a,2)
    clump('mound',-1.91,-3.12,.85,.57,.64,0xbca66f)
    clump('table',2,-3.83,1.23,.91,.93,0xe4a97d)
    rock(1.17,-2.42,.16,.097)
  }
  if(id===3){
    const p=clump('table',-1.36,-2.33,.72,.73,.94,0xe4bf71,2)
    hero(p.add(point(0,.24,0)),.74,'桌形珊瑚',.35,.58)
    clump('table',-.14,-3.22,.61,.37,.59,0xcbab67)
    const rounded=clump('round',1.08,-1.84,.43,.47,.47,0xd29977,2)
    extras.push(mark(rounded.add(point(0,.17,0)),.38,'圆钝枝珊瑚',.45,-.53))
    clump('mound',1.64,-2.13,.63,.52,.58,0xb3804e,2)
    clump('round',.99,-2.71,.37,.44,.32,0xb4b78a)
    clump('fold',-1.09,-1.22,.32,.22,.3,0x969952)
    clump('mound',-.86,-2.93,.48,.26,.38,0x93a399)
  }
  if(id===4){
    const p=clump('bough',-1.056,-1.97,.51,.48,.52,0xc99567,2)
    hero(p.add(point(0,.22,0)),.389,'鹿角珊瑚',.39,.47)
    const table=clump('table',1.64,-2.71,.9,.67,1.07,0xcea363,2)
    extras.push(mark(table.add(point(0,.28,0)),.83,'桌形珊瑚枝梢',.55,-.47))
    clump('fold',.91,-1.26,.39,.31,.36,0xb66645,2)
    clump('round',1.37,-1.95,.47,.36,.38,0xbf778c)
    const shelf=clump('table',-1.91,-2.88,.64,.89,.89,0xb9754e,2)
    clump('mound',-1.51,-1.3,.47,.39,.39,0x84a267)
    clump('bough',.83,-3.38,.68,.28,.39,0x75afa9)
    clump('mound',-1.15,-3.07,.51,.62,.38,0xb4663e)
    const x=-.33,z=-2.385
    const base=rock(x,z,.47,(-.53-ground(x,z))/.931,2)
    corymb(living,random,base,.46)
    extras.push(mark(base.clone().add(point(0,.235,0)),.378,'青绿鱼与短枝',.29,.23))
    clump('tier',-.695,-1.948,.345,.43,.369,0xb87e47)
    // The left bank steps down in russet shelves. On the opposite bank
    // taller, pale axial shoots rise above the back edge of the table.
    const bank=seeded(40937)
    plate(living,bank,shelf.clone().add(point(.08,-.125,.28)),.79,0xae704d)
    plate(living,bank,shelf.clone().add(point(-.16,-.237,.42)),.71,0xba794a)
    thicket(living,bank,table.clone().add(point(.21,-.021,-.33)),.436,0xdfa16e,1,false,.73)
    thicket(living,bank,table.clone().add(point(-.17,-.019,-.29)),.389,0xe2ae85,1,false,.68)
  }
  if(id===5){
    root.userData.shoalShadow=Array.from({length:4},()=>new T.Vector3())
    const p=clump('table',1.45,-2.23,.64,.59,.82,0xb59b75,2)
    hero(p.add(point(0,.18,0)),.64,'沙地边的礁台',.43,-.62)
    clump('round',1.59,-1.64,.53,.36,.42,0xc97964,2)
    clump('mound',.89,-1.36,.29,.19,.26,0xb3b37a)
    clump('bough',1.91,-3.69,.86,.71,.61,0x91a290)
    clump('mound',-1.72,-3.87,.57,.16,.28,0x998970)
  }
  if(id===6){
    const p=rock(1.48,-2.07,.52,.45,2)
    fan(soft,random,p,1.32,.12,2)
    hero(p.clone().add(point(0,.73,0)),.68,'紫海扇',.14,-.34)
    const seat=rock(-1.05,-1.53,.43,.39,2)
    seat.y+=.089
    const seeds=brainCoral(living,random,seat,.349)
    brain=mark(seat.clone().add(point(0,.093,0)),.419,'脑珊瑚',.46,.57)
    bundles=release(root,seeds,random)
    for(const [x,z,r,a] of [[-1.92,-2.53,1.18,-.71],[1.79,-4.17,1.48,.69],[-1.41,-5.13,1.57,.31]]){
      fan(soft,random,rock(x,z,.44,.42,1),r,a)
    }
    for(const [x,z,h] of [[1.31,-1.46,.51],[-1.57,-1.96,.69],[1.42,-2.68,.59],[-1.38,-3.42,.89]]){
      whip(soft,random,rock(x,z,.28,.21),h,0xb38d65)
    }
    clump('mound',1.39,-1.24,.43,.24,.28,0xad815c)
    for(const [x,z,h] of [[.86,-1.58,.34],[-1.58,-2.08,.48],[1.57,-2.73,.39],[-.96,-3.11,.49]]){
      const perch=rock(x,z,.18,.16,1)
      tubes(living,random,perch,h,6)
      if(!extras.length)extras.push(mark(perch.add(point(0,.176,0)),.177,'黄色管海绵',.48,-.44))
    }
  }
  if(id===7){
    for(const [x,z,lod,n] of [[-1.43,-1.91,2,3],[1.57,-2.39,2,3],
      [-2.41,-3.63,1,4],[2.92,-3.73,1,3],[-1.96,-6.24,1,3],[2.34,-7.05,1,3]]){
      const p=rock(x,z,.55,.41,lod)
      kelp(soft,random,p,5.8-p.y,lod,n)
      if(!subject)hero(p.clone().add(point(.08,.86,0)),.49,'巨藻与浮囊',.05,.62)
    }
    for(let i=0;i<19;i++){
      const a=(i+.24*random())*turn/19,d=5.3+random()*(continuous?4.6:8)
      const x=d*cos(a),z=d*sin(a)
      if(abs(x)<1.7&&z<0)continue
      const p=rock(x,z,.46,.34)
      kelp(soft,random,p,5.66-p.y,0,2)
    }
    for(const [x,z,n] of [[-3.1,-8.52,3],[-.97,-9.9,2],[1.24,-10.9,3],[3.4,-8.21,2],[4.05,-9.94,2]]){
      const p=rock(x,z,.61,.37)
      kelp(soft,random,p,5.66-p.y,0,n)
    }
    for(const side of [-1,1])for(let i=0;i<9;i++){
      const x=side*(.62+.91*random()),z=-1.51-random()*2.11
      const r=.053+.051*random()
      urchin(living,random,rock(x,z,r*1.77,r*.74),r,i<4)
    }
    const perch=rock(-.887,-1.624,.23,.37,1)
    const r=.082
    urchin(living,random,perch,r,true,true)
    extras.push(mark(perch.add(point(0,r*.51,0)),r*1.29,'紫海胆',.65,.49))
    rock(.57,-1.15,.345,.473,2)
  }
  if(id===9){
    for(const [x,z,w,h] of [[-1.76,-2.71,.99,1.04],[-1.11,-1.64,.54,.37],
      [-2.21,-4.34,1.4,1.48],[1.39,-2.68,.74,.41],[-3.04,-2.1,.96,.89]]){
      const p=rock(x,z,w,h,2)
      for(let j=0;j<5;j++){
        const toward=-Math.sign(x)
        const origin=p.clone().add(point(toward*w*(.13+.084*j),-h*.198*j,
          w*(.11+.095*j+.192*sin(j*2.4))))
        if(x<0)origin.x=min(origin.x,-.92)
        const r=w*(.54+.34*random())
        plate(living,random,origin,r,pick(plates),j<2?2:1,'leaf')
        if(!subject)hero(origin.add(point(0,.11,0)),r,'薄片珊瑚',.23,.66)
      }
    }
  }
  if(id!==8){
    const n=[0,46,13,40,57,19,21,29,0,29][id]
    for(let j=0;j<n;j++){
      const side=id===5?1:id===2||id===9?-1:random()<.5?-1:1
      const z=-1.35-random()*4.06
      const x=side*(.61+random()*(z< -2.2?2.77:.55)+.16*sin(2*z+id))
      const w=.086+.39*random()**1.3
      if(id===6&&hypot(x-.86,z+1.58)<w+.19)continue
      if(id===7&&hypot(x-.57,z+1.15)<w+.18)continue
      rock(x,z,w,w*(.34+.61*random()))
    }
    fringe(stone,living,soft,id,random,ground)
  }
  const crests=shadeBed([sand,stone,living],id===2?[soft]:[],continuous)
  const names={anemone:'海葵触手',fan:'海扇枝脉',kelp:'巨藻林'}
  const style=id===2?'anemone':id===6?'fan':'kelp'
  if(sand.count)sand.attach(root,'海床 · 水流沙纹',finish('sand',clock,root.userData))
  const bedrock=stone.attach(root,'基岩与碎砾',finish('stone',clock,root.userData))
  const surface=rockSurface(bedrock,ground)
  if(id===7){
    const centre=seaStar(living,random,surface,.57,-1.15,.154)
    extras.push(mark(centre,.151,'巨棘海星',1.27,-.58))
  }
  if(living.count)living.attach(root,'礁盘与活珊瑚',finish('living',clock,root.userData))
  if(soft.count)soft.attach(root,names[style],finish(style,clock,root.userData))
  function tick(t,camera){
    clock.value=t
    bundles?.tick(t)
  }
  return {...subject,extras,ground:surface,crests,shade:shadow.sample,tick,brain,spawn:bundles?.spawn}
}
