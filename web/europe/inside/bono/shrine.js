// South shrine. The upper figures are four distinct statues, with two
// seated children above the centre. Coordinates from tr80/54/0/84, with
// tr16 at the crest and the low tr75 view for the front of the altar.
import {pos,ivory,warm,night,coal,rose,mix,metal} from './space.js'
import {tau} from '../stone.js'

function altar({panel,block,spool,surface}){
  // Altar set forward of the plinth. The three steps are part of rail().
  block(0,.634,41.875,5.36,.636,1.551,0x77553c)
  block(0,1.074,40.987,4.832,.211,1.173,0x725141)
  block(0,1.247,41.477,5.265,.758,1.636,0xb38c72)
  block(0,1.283,40.868,3.397,.692,.814,warm)
  panel('mensa',0,1.268,40.451,3.331,.664,1.12)
  for(const a of [-1,1]){
    const x=1.994*a
    block(x,1.226,40.897,.662,.752,.503,ivory)
    panel('spiral',x,1.235,40.627,.637,.707,1.16,0xffffff,a<0)
    spool(x,40.616,[[1.356,.038],[1.418,.078],[1.511,.049]],warm,8)
    block(2.458*a,1.225,41.141,.62,.777,.586,warm)
    panel('socleR',a*2.461,1.245,40.84,.584,.69)
  }
  for(const [y,w,h,d,depth,c] of [
    [1.956,3.53,.044,40.793,.877,warm],[1.999,5.611,.102,41.465,1.941,ivory],
    [2.085,5.674,.043,41.455,2.051,warm],[2.126,5.444,.046,41.542,1.78,rose]
  ])block(0,y,d,w,h,depth,c)
  panel('sill',0,1.995,40.477,5.614,.113,1.09)
  block(0,2.141,42.377,5.514,1.331,1.493,0xc2a488)
  block(0,2.154,41.837,2.017,1.258,.608,warm)
  panel('inset',0,2.48,41.517,1.947,.649,1.243)
  for(const a of [-1,1]){
    for(const [x,w,d,u,v] of [[1.148,.494,41.466,.287,.401],[1.828,.697,41.253,.078,.202],[2.514,.588,41.722,.004,.062]]){
      const edge=a*x
      block(edge,2.156,d+.48,w,1.132,.951,ivory)
      for(const [y,h,f] of [[2.147,.095,.081],[2.242,.045,.048],[3.268,.07,.066],[3.341,.052,.094]])
        block(edge,y,d+.44,w+f,h,.949+f,warm)
      surface('base',1,1,(s,t)=>[edge+(s-.5)*w,2.295+t*.99,d-.021,
        a<0?mix(u,v,s):1-mix(v,u,s),.016+t*.941,1.06])
    }
  }
  for(const [y,w,h,c]of [[2.165,5.77,.063,ivory],[2.239,5.54,.046,warm],
    [3.186,2.025,.062,ivory],[3.245,2.101,.071,warm],[3.325,2.18,.121,night]])
    block(0,y,42.127,w,h,1.374,c)
}

function shrinePillars({surface,spool,block,panel}){
  for(const side of [-1,1])for(const back of [true,false]){
    const rr=back?.213:.256
    const x=side*(back?2.501:1.83),z=back?42.112:41.69
    const top=back?7.06:7.181,end=top+.501
    spool(x,z,[[3.348,rr*1.528],[3.42,rr*1.437],[3.443,rr*1.239],[3.472,rr*1.276],
      [3.507,rr*1.084],[3.529,rr]],coal,16,'baseCourse')
    for(const [key,lo,hi,shape] of [
      ['columnS',3.505,top,[1,1.038,1.036,1.017,.991,.952,.934]],
      ['acanthus',top-.009,end,[.966,1.061,1.081,1.187,1.359,1.516,1.481,1.555]]
    ])for(let j=0;j<3;j++)surface(key,7,shape.length-1,(u,v)=>{
      const a=(u+j-.5)*tau/3
      const r=rr*shape[Math.round(v*(shape.length-1))]
      return [x+Math.sin(a)*r,mix(lo,hi,v),z-Math.cos(a)*r,u,v,
        (key==='columnS'?1.145:1)*(.846+.374*Math.cos(a))*(back?.66:1)]
    })
    for(const [y,w,h,c] of [[end-.021,.699,.086,warm],[end+.063,.654,.278,rose],
      [end+.337,.854,.112,ivory],[end+.429,.973,.094,warm],[end+.517,1.107,.134,ivory]])
      block(x,y,z,w,h,w,c)
    const w=back?1.075:1.19
    const key=back?(side<0?'ledge':'ledgeR'):(side<0?'mould':'mouldR')
    panel(key,x,end+.041,z-.577,w,back?.893:.623,1.11)
    for(let i=0;i<8;i++)block(x+(i-3.5)*w/8,end+.341,z-.577,.052,.086,.109,ivory)
  }
}

function niche({k,block,spool,pipe,curve,panel,surface,figure}){
  // Real concave rear wall. A black marble arch rounds over the mitre.
  block(0,3.359,42.966,5.431,5.775,.814,0x4b392a)
  const radius=.928,spring=6.414
  k.grid('stone',22,2,(u,v)=>{
    const a=(u-.5)*Math.PI
    return [...pos(Math.sin(a)*radius,3.409+v*4.014,41.661+Math.cos(a)*.876),u*.947,v*1.139,.288+.221*Math.cos(3*a)]
  },0x453325)
  for(const a of [-1,1]){
    block(a*1.166,3.313,42.123,.487,4.259,.915,ivory)
    block(a*1.157,3.434,41.589,.388,4.049,.159,warm)
    panel(a<0?'pilasterL':'pilasterR',a*1.162,4.86,41.499,.381,2.689,1.27)
    for(const [x,r,shade] of [[.858,.065,coal],[.926,.028,night],[.987,.029,warm],[1.364,.034,ivory]]){
      const base=x<.943?41.579:41.49
      pipe([[x*a,3.411,base],[x*a,x<.94?spring:7.548,base]],r,shade)
    }
    // The winged heads interrupt the carved vertical strips.
    surface(a<0?'pilasterL':'pilasterR',9,8,(u,v)=>{
      const lift=Math.sin(Math.PI*v)*Math.sin(Math.PI*u)
      return [a*1.162+.381*(u-.5),5.917+.814*v,41.491-.138*lift,u,.394+.303*v,1.064+.18*lift]
    })
    const x=a*1.188
    for(const [y,w,h,d,c]of [[7.475,.494,.104,41.537,warm],[7.579,.602,.085,41.515,ivory],
      [7.664,.641,.063,41.49,warm]])block(x,y,d,w,h,.477,c)
    for(const [r,y] of [[.051,7.671],[.084,7.738],[.039,7.791]])
      pipe([[a*1.446,y,41.251],[a*.431,y+.335,41.269]],r,ivory,7)
    figure(a<0?'attendantL':'attendantR',a*1.159,3.392,41.265,a<0?1.11:.827,1.598,.168,1.33)
  }
  for(const [r,t,d,c]of [[.859,.065,41.579,coal],[.926,.031,41.579,night],[.974,.027,41.544,warm]])
    curve(25,u=>[r*Math.cos(Math.PI*u),spring+r*Math.sin(Math.PI*u),d],t,c,8)
  surface('spandrel',24,2,(u,v)=>{
    const x=(u-.5)*1.883
    const y=mix(spring+Math.sqrt(Math.max(0,.94**2-x*x)),7.552,v)
    return [x,y,41.597,u,(y-spring)/1.138,1.011]
  })
  for(const h of [7.552,7.656,7.718])block(0,h,41.946,2.663,.076,.957,ivory)
  figure('foot',-.013,3.442,41.868,1.544,1.645,.264,1.65)
  figure('Sbishop',-.043,4.081,41.995,1.522,2.829,.347,1.187)
  // Crozier follows the inclined staff in the saint's raised hand.
  pipe([[.246,3.831,41.502],[.483,6.677,41.506],[.562,6.813,41.509]],.015,0xc29d56,8,metal)
  curve(25,u=>{
    const angle=-1.867-u*5.593,r=.155-.079*u*u
    return [.568+Math.cos(angle)*r,6.944+Math.sin(angle)*r,41.508+.032*u]
  },.023,0xcfa856,7,metal)
  spool(.511,41.508,[[6.724,.023],[6.745,.047],[6.773,.043],[6.805,.021]],0xcf9e47,8,metal)
}
function pediment({block,panel,surface,curve,figure}){
  block(0,7.752,42.202,3.778,1.341,.981,0x835e41)
  block(0,8.214,42.169,5.917,.458,.689,0x927151)
  block(0,8.203,41.837,1.673,.901,.617,night)
  block(0,8.962,41.935,2.928,.278,.674,warm)
  // Segmental cornice. All three edges use the same circle and chord.
  const outline=(t,v=1)=>{
    const x=t*2-1
    const y=6.606+Math.sqrt(3.5**2-(2.553*x)**2)
    return [2.553*x,y-.541*(1-v),41.227+.071*x*x+.096*(1-v)]
  }
  surface('arc',40,5,(u,v)=>{
    const a=(2*u-1)**2
    const y=mix(270+56*a,215+103*a,v)
    return [...outline(u,v),u,(333-y)/122,1.14]
  })
  // Marbled tympanum and the shadowed landings of the brackets.
  surface('stone',24,1,(s,t)=>{
    const [x,y,d]=outline(s,0)
    return [x,mix(8.362,y,t),41.747,s,t,.617]
  },0xa8876e)
  surface('arc',36,2,(u,v)=>{
    const [x,y,d]=outline(u,0)
    return [x,y-.028*v,d+v*.594,u,.089+.056*v,.533]
  })
  for(const [v,r,c] of [[1,.064,ivory],[.834,.027,warm],[.263,.038,warm],[0,.048,ivory]])
    curve(36,t=>outline(t,v),r,c,7)
  for(let i=0;i<27;i++){
    const [x,y,d]=outline((i+.5)/27,.507)
    block(x,y-.073,d-.037,.067,.128,.111,ivory)
  }
  figure('friezeFace',0,9.021,41.214,.561,.553,.119,1.42)
  figure('cherub',0,7.434,41.142,1.146,.71,.184,1.48)
  figure('ribbon',0,7.809,41.301,3.106,1.451,.094,1.68)
  // The small platforms stand behind the curved line. Their statues
  // have an open outline against the masonry and centre light.
  for(const a of [-1,1])for(const outside of [true,false]){
    const x=(outside?2.521:1.862)*a,h=outside?10.182:10.213,z=outside?42.057:41.779
    const base=outside?8.762:8.728
    block(x,base,z,.376,h-base,.394,warm)
    block(x,base+.063,z-.213,.247,h-base-.198,.042,rose)
    for(const [delta,w,l]of [[-.138,.414,.064],[-.074,.464,.044],[-.03,.507,.053]])
      block(x,h+delta,z,w,l,w,ivory)
    const code=(a<0?'left':'right')+(outside?'Arm':'Mitre')
    figure(code,x+(outside?.026:-.016)*a,h+.011,z,outside?.878:.763,outside?1.808:2.282,
      outside?.153:.193,1.388,a*.127)
  }
  block(0,9.971,41.768,.868,1.174,.476,warm)
  block(0,11.078,41.709,1.141,.146,.677,ivory)
  figure('scrolls',0,9.946,41.395,2.304,1.314,.141,1.28)
  figure('putti',0,11.242,41.598,1.449,1.391,.181,1.77)
}

function flank({block,panel,spool,figure}){
  for(const a of [-1,1]){
    const x=a*3.324,z=40.5
    block(x,.616,z,1.116,.199,1.135,0x8a6446)
    block(x,.799,z,.981,1.585,1.013,0xb79b7f)
    panel(a<0?'socleL':'socleR',x,1.018,z-.519,.912,1.156,1.153)
    for(const [h,w,r,c]of [[.79,1.108,.205,rose],[.995,1.053,.076,warm],
      [2.178,1.049,.071,warm],[2.242,1.144,.136,ivory],[2.376,1.055,.084,warm]])
      block(x,h,z,w,r,w,c)
    panel('sill',x,2.241,z-.576,1.114,.127,1.153)
    spool(x,z,[[2.452,.469],[2.512,.413],[2.607,.409]],ivory,12)
    figure(a<0?'Sleft':'Sright',x+(a<0?.035:.06),2.469,z+.122,a<0?1.534:1.192,a<0?2.666:2.781,.341,1.274)
  }
}
export function shrine(scene){
  altar(scene)
  shrinePillars(scene)
  niche(scene)
  pediment(scene)
  flank(scene)
}
