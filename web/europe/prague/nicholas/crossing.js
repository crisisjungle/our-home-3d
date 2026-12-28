import {frame,TAU,mix} from '../vitus/mesh.js'
import {vestibule} from './entrance.js'
import {crossing as cx,radius as r,drumBase,drumTop,apex,cornice,archHead,westernArch,easternArch} from './plan.js'
import {radial,wall,relief,arch,trim,samples,pi,half,arc,clamp,wave,colonnade,carving,mensa} from './architecture.js'
const point=(a,y,d)=>[cx+d*Math.cos(a),y,d*Math.sin(a)]

function shell(b){
  // Eight bays, each with a recessed window and the paired vertical
  // members visible in the upright and nadir references.
  const section=[
    [drumBase,r-.18],[27.27,r-.21],[27.46,r+.06],[28.,r+.24],
    [28.62,r+.27],[28.78,r+.01],[29.03,r-.04],[29.17,r+.05],
    [29.23,r+.11],[29.48,r-.14],[29.66,r-.16],[29.92,r],
    [30.12,r],[31.24,r],[31.38,r],[31.84,r],[32.5,r],
    [33,r],[34.,r],[34.92,r],[35.65,r],[36.,r],[36.38,r],
    [36.78,r],[37.15,r],[37.52,r],[37.67,r-.13],
    [37.77,r-.22],[38.01,r-.23],[38.14,r-.08],[38.53,r-.024],
    [38.62,r-.19],[38.91,r-.24],[39.06,r-.07],[39.21,r],
  ]
  const nu=8*72
  b.grid('drum',nu,section.length-1,(u,v,i,j)=>{
    const [y,d]=section[j]
    const a=TAU*u
    const slot=Math.abs(u*8-Math.round(u*8))
    const window=clamp((.174-slot)*66)*clamp((y-31.32)*4)*clamp((36.73+1.1*arc(slot/.174)-y)*4)
    const shaft=clamp((y-29.75)*4)*clamp((37.66-y)*3.5)
    const relief=.27*arc((slot-.331)*18)+.25*arc((slot-.455)*21)
    return point(a,y,d+.43*window-shaft*relief)
  },(u,v,p)=>[u,(p[1]-drumBase)/(drumTop-drumBase)],1.07)
  for(const [y,d,m,l] of [[26.89,r-.209,.065,'gilt'],[27.27,r-.23,.071,'ivory'],
    [29.52,r-.23,.06,'buff'],[29.74,r-.2,.052,'oldGold'],[38.86,r-.218,.084,'gilt']]){
    b.rail(l,samples(180,t=>point(TAU*t,y,d)),m,7)
  }
  // The camera over the crossing looks at the centre of the lantern.
  // UVs are evaluated on a disk registered to the real curved shell.
  const stop=1.89
  const limit=Math.acos(stop/r)
  const capY=drumTop+10.12*Math.sin(limit)
  b.grid('palko',216,91,(u,v)=>point(TAU*u,drumTop+10.12*Math.sin(limit*v),r*Math.cos(limit*v)),
    (u,v,p)=>[.5+p[2]/(2*r),.5-(p[0]-cx)/(2*r)],1.18)
  b.lathe('oldGold',cx,0,0,[[capY-.13,2.16],[capY-.065,1.86],[capY+.06,1.84],[capY+.14,2.02]],96)
  b.lathe('buff',cx,0,0,[[capY+.06,2.02],[apex-.94,2.02]],96)
  b.grid('lantern',72,16,(u,v)=>point(TAU*u,apex-.94+.94*Math.cos(v*half),2.04*Math.sin(v*half)),
    (u,v,p)=>[.5+p[2]/4.08,.5-(p[0]-cx)/4.08],1.43)
}

function haunches(b){
  // At the crossing the four large arches carry a circular ring by
  // means of four pendentives. The aperture stays open through the drum.
  for(let i=0;i<4;i++){
    const theta=half*i
    const edge=6.52
    const f=radial(theta,8.56,edge*2)
    const spring=16.14
    const crown=i===2?archHead:25.39
    const depth=i===2?1.74:.87
    for(let j=0;j<2;j++){
      const width=4.47
      const start=j?edge*2:-width
      b.prism('buff',f,start,start+width,0,26.88,-depth,0,.77,[1.36,8.61])
    }
    // Rise and curve of the underside of each arch.
    const at=(u,v,dy=0,offset=0)=>f(edge-edge*Math.cos(pi*u),
      spring+(crown-spring+dy)*Math.sin(pi*u),-depth*v+offset)
    b.grid('buff',60,8,(u,v)=>at(u,v),(u,v)=>[u*5,v],.96)
    for(const v of [0,.09,.91,1.]){
      b.rail(v===0||v===1?'oldGold':'roseDark',samples(64,u=>at(u,v)),.086,7)
    }
    b.rail('ivory',samples(64,u=>at(u,0,.27,.039)),.138,8)
    for(const v of [0,1]){
      b.grid('rose',60,16,(u,t)=>{
        const p=at(u,v)
        p[1]=mix(p[1],26.92,t)
        return p
      },(u,v)=>[u*6,v])
    }
    b.grid('spandrels',80,30,(u,v)=>{
      const angle=theta+half*u
      const da=half*Math.min(u,1-u)
      const first=Math.min(10.47,8.56/Math.cos(da))
      const d=mix(first,r-.18,v)
      const inset=8.56*Math.tan(da)
      const h=(u<.5?crown:(i===1?archHead:25.39))
      const y0=spring+(h-spring)*arc(Math.min(.893,inset/edge))
      return point(angle,mix(y0,drumBase+.018,v),d-.031*Math.sin(v*pi))
    },(u,v,p)=>{
      const x=p[0]-cx,z=p[2],k=710/(p[1]-1.64)
      return [.5+k*z/640,.5-(k*x-4)/640]
    },1.03)
    // Paired shafts at the diagonal corners. The eastern pair retains
    // complete, separately photographed groups of the Fathers of the Church.
    const corner=(i+.5)*half
    const diagonal=radial(corner,10.25,i===0||i===3?5.03:3.36)
    b.prism('cream',diagonal,0,diagonal.w,0,17.3,-2.1,.0,.86,[1.25,7.85])
    b.prism('rose',diagonal,0,diagonal.w,17.3,20.52,-2.1,-.21,.85,[2.1,1.4])
    const east=i===0||i===3
    if(east){
      const key=i===0?'southFathers':'northFathers'
      const screen=radial(corner,10.14,7.52)
      relief(b,key,screen,0,13.84,(u,v)=>{
        const column=arc((Math.abs(u-.49)-.062)/.055)
        const saint=arc((u-.49)/.142)*arc((v-.438)/.271)
        return .11+.5*column+.574*saint
      },1.07,90,76)
    }else{
      const f=radial(corner,9.41,3.59)
      b.prism('roseDark',f,.07,3.51,0,.83,-1.23,.31)
      b.prism('rose',f,.07,3.51,.83,2.15,-1.22,.31,.88,[2.,1.45])
      wall(b,'base',f.sub(.71,2.87),.874,2.04,.33,.86)
      trim(b,f,2.13,[[0,.31],[.07,.45,'roseDark'],[.1,.47],[.217,.44],[.256,.36],
        [.39,.37,'roseDark'],[.474,.5,'ivory'],[.49,-.38]],.875)
      const statue=f.sub(.36,3.23)
      carving(b,i===1?'westBishop':'basil',statue,2.197,7.16,.316,.675,1.13)
      for(const j of [-1,1]){
        const [x,z]=diagonal.plan(diagonal.w/2+j*.58,.38)
        b.lathe('scagliola',x,0,z,[[0,.59],[2.16,.59],[2.26,.68],
          [2.43,.63],[2.55,.6],[2.61,.47],[12.34,.425],[12.55,.51]],20)
        b.lathe('goldDust',x,0,z,[[12.42,.51],[13.03,.554],[13.41,.68]],20)
      }
    }
    trim(b,diagonal,13.53,[[0,.493],[.21,.58,'roseDark'],[.36,.58],[.77,.56],[.94,.57,'roseDark'],
      [1.21,.71],[1.37,.73,'oldGold'],[1.74,.88,'abacus'],[2.06,1.04],[2.31,1.06,'roseDark'],
      [2.59,1.12]],1.01)
    const crest=radial(theta,8.53,2.46)
    if(i!==2)relief(b,'cartouche',crest,crown-.64,crown+1.54,(u,v)=>.131+.175*arc((u-.5)*2),1.22,14,11)
  }
}

function apse(b,i){
  const theta=i*half
  const east=i===0,lo=16.21
  const depth=east?14.36:12.83
  const w=east?12.67:12.98
  const f=radial(theta,depth,w)
  const apsePoint=(u,y,d=0)=>f(u*w,y, (depth-8.69)*(1-arc(2*u-1))+d)
  b.grid('cream',66,38,(u,v)=>apsePoint(u,mix(0,lo+.45,v)),
    (u,v)=>[u*6,v*2.3],.94)
  for(const [h,dep,key] of [[13.57,.078,'gilt'],[14.31,.11,'roseDark'],[15.71,.147,'buff'],
    [15.85,.19,'roseDark'],[16.23,.25,'buff']]){
    b.rail(key,samples(62,t=>apsePoint(t,h,.088)),dep,8)
  }
  // The axial photograph is registered to transverse ordinate and
  // elevation. The transept paintings were rectified to angular grids.
  const conch=east?'conchEast':i===3?'conchNorth':'conchSouth'
  b.grid(conch,56,26,(u,v)=>{
    const t=half*v
    const d=depth-8.42
    return f(w*.5-w*.5*Math.cos(t)*Math.cos(u*pi),lo+9.22*Math.sin(t),d-d*Math.sin(u*pi)*Math.cos(t))
  },(u,v)=> {
    if(!east)return [u,v]
    const dx=-Math.cos(pi*u)*Math.cos(v*half)
    return [.5+.5*dx,Math.sin(v*half)/Math.max(.001,arc(dx))]
  },east?1.04:1.14)
  if(east){
    relief(b,'eastLight',f.sub(w*.5-5.12,w*.5+5.12),12.63,21.52,(u,v)=>.492+2.65*Math.pow(2*u-1,2)+.83*v*v,.975,74,56)
    const h=15.91
    const g=f.sub(.65,w-.65)
    relief(b,'highAltar',g,.093,h,(u,v)=>{
      const d=2*u-1
      const columns=.55*arc((Math.abs(d)-.642)*10)+.41*arc((Math.abs(d)-.425)*11)
      const emblems=.42*arc(d*4)*arc((v-.65)*2.8)
      const saints=.71*arc((Math.abs(d)-.72)*5)*arc((v-.38)*5.3)
      return .42+2.26*d*d+columns+emblems+saints+.77*clamp((.22-v)*13)
    },1.1,118,96)
    // Actual steps and projecting altar table. The rail and its draped
    // approaches delimit the sanctuary. The public path stops before it.
    for(let k=0;k<4;k++){
      const start=.17*k,end=start+.17
      const d=3.55-.301*k
      b.prism('altarStep',g,2.32+.092*k,g.w-2.32-.092*k,start,end,.94,d)
      // The centre strip follows the risers as well as the treads.
      const at=(u,y,d)=>g(g.w/2+(u-.5)*1.063,y,d)
      b.grid('aisleRunner',14,2,(u,v)=>at(u,mix(start,end+.006,v),d+.006),
        (u,v)=>[u,(k+v*.54)/4],.941)
      b.grid('aisleRunner',14,2,(u,v)=>at(u,end+.006,d+.006-.329*v),
        (u,v)=>[u,(k+.54+v*.46)/4],.963)
    }
    mensa(b,'highAltar',g,.679,2.456,2.484,1.12,4.391)
    for(const d of [-1,1]){
      // The six gilded candlesticks remain in their own photograph.
      // The altar projects in front of them.
      b.rail('brass',samples(30,t=>f(w*.5+d*5.74*t,.901-.144*Math.sin(pi*t),7.33-.217*t*t)),.017)
    }
    b.grid('apseRail',38,8,(u,v)=>f(.42+(w-.84)*u,.91*v,7.09-1.32*(2*u-1)**2))
    b.rail('walnut',samples(42,u=>f(.42+(w-.84)*u,.924,7.11-1.32*(2*u-1)**2)),.046)
  }else{
    const key=i===3?'visitation':'joseph'
    relief(b,key,f.sub(.21,w-.21),.006,17.538,(u,v)=>{
      const d=2*u-1
      const statue=.69*arc((Math.abs(d)-.58)*6)*arc((v-.314)*4.3)
      return 1.+3.86*(1-arc(d))+.457*arc((Math.abs(d)-.421)*16)+statue
    },1.085,78,80)
    for(let j=0;j<3;j++)b.prism('altarStep',f,3.04+.09*j,w-3.04-.09*j,j*.167,(j+1)*.167,.92,3.21-j*.32)
    mensa(b,key,f,.498,1.653,2.48,1.112,4.533)
  }
}

function westernGallery(b){
  const w=13.52,back=radial(pi,0,w,3.02)
  wall(b,'buff',back,0,24.04)
  wall(b,'westEntry',back.sub(.39,w-.39),0,9.433,.018,.811)
  wall(b,'westCove',back.sub(.08,w-.08),9.44,24.4,.017,.594)
  wall(b,'westUpper',back.sub(3.964,w-3.964),9.781,23.31,.044,.923)
  const front=radial(pi,0,w,11.86)
  arch(b,front.sub(.97,w-.97),5.42,9.13,9.91,.87,{band:'rose',lintel:'roseDark'},.39)
  const skirt=front.sub(.97,w-.97)
  b.grid('organSkirt',54,12,(u,v)=>{
    const a=.5-.5*Math.cos(u*pi)
    const start=5.42+3.71*Math.sin(u*pi)
    return skirt(a*skirt.w,mix(start,9.63,v),.102)
  },(u,v)=>[.5-.5*Math.cos(u*pi),v],1.117)
  vestibule(b)
  for(const s of [-1,1]){
    const [px,pz]=front.plan(w/2+s*5.87,.08)
    b.lathe('scagliola',px,0,pz,[[0,.393],[2.17,.393],[2.56,.41],[2.65,.32],[5.33,.32],[5.56,.49]],16)
    b.post('goldDust',px,pz,.366,5.09,5.46)
  }
  b.box('rose',7.48,9.49,0,8.97,.42,13.86,.86,[1.8,2.5])
  b.grid('westConch',39,40,(u,v)=>[2.68+10.21*u,16.09+8.22*Math.sin(v*pi),6.69*Math.cos(v*pi)],
    (u,v)=>[v,u])
  b.grid('cream',26,9,(u,v)=>[2.68+10.25*u,22.4+4.52*v,7.31])
  // Underside of the choir loft. The entrance is visible at its far end.
  b.grid('galleryBarrel',40,44,(u,v)=>[3.02+8.11*u,7.96+1.47*Math.sin(v*pi),6.42*Math.cos(v*pi)],
    (u,v)=>[v,u],.841)
  for(const x of [5.485,7.844,10.218]){
    const bow=samples(44,u=>[x,7.94+1.44*Math.sin(u*pi),-6.41*Math.cos(u*pi)])
    b.rail('rose',bow,.078,8,.731)
  }
  const rail=t=>.139*Math.cos(2*pi*t)+.476*Math.cos(4*pi*t)
  for(let j=0;j<10;j++){
    const u=j/10,v=(j+1)/10
    const railFrame=frame(front.plan(w*u,rail(u)),front.plan(w*v,rail(v)))
    colonnade(b,railFrame,9.92,1.055,5)
    b.prism('roseDark',railFrame,0,railFrame.w,9.61,9.938,-.91,.04)
  }
  for(const [key,a,c] of [['organL',.66,5.09],['organR',8.46,12.91]]){
    const f=front.sub(a,c,-1.3)
    relief(b,key,f,9.87,18.92,(u,v)=>{
      const pipes=clamp((v-.118)*30)*clamp((.704-v)*19)
      return -.045-.361*Math.cos(u*6.1)+pipes*.072*wave(u*12)+.084*arc((v-.124)*22)
    },1.128,90,51)
  }
  relief(b,'positive',front.sub(5.524,8.035,.533),9.19,13.95,(u,v)=>.44*arc(2*u-1),1.17)
  wall(b,'lintel',front.sub(5.54,7.94),9.62,9.76,.594)
}

export function crossing(b){
  shell(b)
  haunches(b)
  for(const angle of [0,1,3])apse(b,angle)
  westernGallery(b)
  // Painted cartouche at the east triumphal arch, below Kracker's scene.
  const f=radial(0,0,14.18,easternArch-.113,0)
  arch(b,f,16.17,archHead,26.02,2.01,{band:'roseDark',lintel:'buff',soffit:'buff'},.59)
  const co=radial(0,0,4.78,easternArch-1.42,0)
  relief(b,'triumph',co,23.48,25.68,(u,v)=>.22*(1+arc(2*u-1)),1.15,19,15)
  const west=radial(pi,0,13.22,westernArch+.17,0)
  arch(b,west,16.03,24.04,25.05,1.12,{band:'roseDark',lintel:'buff'},.57)
  relief(b,'westCrest',west.sub(4.95,8.27,.176),24.076,25.738,(u,v)=>.237*arc(2*u-1),1.049,15,8)
}
