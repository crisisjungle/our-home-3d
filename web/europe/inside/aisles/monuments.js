// Wall monuments are built in a visitor's local frame: X to the right,
// Y up, D from the inner face of the stone wall towards the spectator.
// Guide coordinates refer to the photographic plates at 500 px wide.
import north from './north.json' with {type:'json'}
import {sites} from './register.js'

export function pierPlate(k,number,material,atlas,key,camera,sourceRect,gain=1.18,offset=0){
  const site=sites.find(s=>s.n===number)
  const {x,z,dx,dz,ox,oz}=site
  const [cx,h,L,t,f,i,j]=camera
  const co=Math.cos(t),si=Math.sin(t)
  const point=(u,y,d)=>[x+dx*(u+offset)+ox*d,y,z+dz*(u+offset)+oz*d]
  const at=(s,r,d)=>{
    const v=(j-r)/f
    const y=h+(L-d)*(si+v*co)/(co-v*si)
    return [cx+(s-i)/f*((L-d)*co+(y-h)*si),y,d]
  }
  const uv=(name,u,v,l=gain)=>{
    const [a,b,w,h]=atlas[name]
    return [a+w*Math.max(.0001,Math.min(.9999,u)),b+h*Math.max(.0001,Math.min(.9999,v)),l]
  }
  const front=(s,r,d,l=gain)=>[...point(...at(s,r,d)),...uv(key,(s-sourceRect[0])/sourceRect[2],1-(r-sourceRect[1])/sourceRect[3],l)]
  const skin=(a,b,R,r,d,l)=>{
    k.grid(material,1,1,(u,v)=>front(a+(b-a)*u,r+(R-r)*v,d,l))
  }
  function slab(a,b,R,r,d,lo=-.016,c=0xd5c6b2,l=gain){
    const A=at(a,r,d),B=at(b,r,d),C=at(b,R,d),D=at(a,R,d)
    // Preserve parallel edges in the projected photograph. The four
    // returns fill the space right back to the supporting masonry.
    const outline=[A,B,C,D,A]
    for(let p=0;p<4;p++){
      const [x,y]=outline[p],[xx,yy]=outline[p+1]
      k.quad('stone',point(x,y,d),point(x,y,lo),point(xx,yy,lo),point(xx,yy,d),c,
        (d-lo)/1.35,Math.hypot(x-xx,y-yy)/2.31)
    }
    skin(a,b,R,r,d,l)
  }
  function timbre(a,b,R,r,d,name,l=gain){
    k.grid(material,2,2,(u,v)=>{
      const s=a+(b-a)*u,t=r+(R-r)*v
      return [...point(...at(s,t,d)),...uv(name,u,v,l)]
    })
  }
  const strip=(u,y,d,w,H,D,col=0xd6c2af,m='stone')=>{
    const [xx,,zz]=point(u,y,d-D/2)
    k.box(m,xx,y,zz,w,H,D,col,Math.atan2(dz,dx))
  }
  return {front,skin,at,point,slab,timbre,uv,strip}
}

const arcCamera=[.007075,1.595203,6.193296,.051337,641.1582,249.3509,401.8995]
function arcimboldi(k){
  const p=pierPlate(k,37,'naveNorth',north,'archbishops',arcCamera,[49,86,410,545],1.53)
  const {slab,timbre,at,point,uv}=p
  // Lower plinth, obelisks flanking the inscription and the three
  // cornices match Dall'Orto no.3487. Depth is estimated from no.3488.
  slab(65,444,534,624,.749)
  slab(87,417,534,623,.774,.535)
  slab(101,402,536,622,.79,.597)
  slab(176,338,537,620,.812,.675)
  slab(78,432,525,536,.811)
  slab(80,430,513,526,.721)
  slab(84,426,382,517,.519)
  slab(103,406,383,516,.607)
  slab(174,340,389,515,.684)
  slab(176,338,394,507,.696)
  timbre(185,325,400,501,.701,'epigraph',1.466)
  slab(174,340,504,515,.717)
  slab(172,338,378,396,.717)
  for(const [x,s] of [[139,-1],[373,1]]){
    // The two obelisks taper to spheres just below the architrave.
    const [xx,y]=at(x,518,.73),[u,Y]=at(x,388,.73)
    const r=view=>.027+.057*(1-view)
    const pos=(view,a)=>point(xx+(u-xx)*view+r(view)*Math.cos(a),
      y+(Y-y)*view,.707-r(view)*Math.sin(a))
    k.grid('naveNorth',4,5,(a,b)=>{
      const t=a*2*Math.PI+Math.PI/4
      return [...pos(b,t),...uv('archbishops',(x-49+(9-b*6)*Math.cos(t))/410,(631-518+130*b)/545,1.627)]
    })
    const [X,,Z]=point(u,Y,.707)
    k.lathe('baseCourse',X,Z,[[Y,.022],[Y+.016,.035],[Y+.048,.043],[Y+.083,.003]],8,0xd2bba0)
    const lo=s<0?75:396
    slab(lo,lo+35,378,520,.651)
    slab(lo+3,lo+11,378,522,.717)
    slab(lo+21,lo+30,378,522,.717)
    slab(x-15,x+16,511,531,.826,.546)
  }
  for(const row of [[73,434,368,386,.682],[76,435,356,369,.76],[79,430,344,358,.655],
    [76,432,333,346,.72],[65,445,322,335,.803],[59,450,311,324,.885],
    [55,452,305,312,.934],[77,431,297,307,.698],[86,425,210,301,.328],
    [86,422,204,222,.517],[81,429,198,207,.609]])slab(...row)
  for(const [left,right] of [[96,169],[340,411]]){
    slab(left,right,208,298,.603)
    for(const cx of [left+14,right-15]){
      slab(cx-10,cx+10,217,288,.674)
      slab(cx-7,cx+7,217,288,.702)
      for(const [y,Y,a,d] of [[281,294,13,.706],[290,298,16,.721],[212,224,13,.711],
        [204,214,15,.733]])slab(cx-a,cx+a,y,Y,d)
    }
  }
  // Each bust gets the portrait in its own part of the second plate.
  // X ranges in the plate are per-portrait, because cropping all three
  // as identical thirds cuts the beard off the rightmost figure.
  const portraits=[
    [198,84,1.013,-.013,[.64,.88,.98,.95,.79,.44,.34,.368,.41,.424,.328,.14]],
    [255,277,.943,-.004,[.77,.99,.96,.89,.68,.35,.305,.397,.45,.432,.313,.087]],
    [311,472,1.03,.012,[.68,.97,.951,.93,.748,.456,.411,.419,.449,.395,.284,.116]]
  ]
  const heights=[0,.043,.217,.308,.381,.459,.526,.636,.741,.831,.913,.977]
  const radii=[.093,.153,.176,.178,.159,.115,.118,.122,.113,.115,.104,.057]
  for(const [column,head,scale,slope,outline] of portraits){
    const [x,y]=at(column,293,.554)
    const [xx,,zz]=point(x,y,.562)
    k.lathe('baseCourse',xx,zz,[[2.74,.085],[2.756,.093],[2.764,.067],
      [2.801,.076],[2.814,.095],[2.831,.084],[y+.035,.069]],12,0xcc8565)
    const place=(u,v)=>{
      const a=u*Math.PI*2
      const i=Math.round(v*(heights.length-1)),h=heights[i]
      const across=Math.cos(a)*outline[i]
      const curvature=Math.sin(a)
      const nose=.036*Math.max(0,curvature)**9*(i===7?1:i===8?.57:0)
      const d=.571+curvature*radii[i]+nose
      const front=.84+.16*curvature
      const s=head+80*across+(head===84?-6:head===472?6:0)*h
      return [...point(x+across*.208*scale+slope*h,2.828+h*.561*scale,d),
        ...uv('busts',s/540,h,front*2.14)]
    }
    k.grid('naveNorth',24,heights.length-1,place)
  }
  for(const row of [[127,380,171,201,.395],[116,395,153,172,.639],
    [112,398,143,156,.713],[111,399,130,144,.645],[106,403,111,132,.692],
    [100,411,105,113,.747],[108,401,97,106,.691],[122,390,94,98,.561]])slab(...row)
  for(const [a,b] of [[120,169],[339,390]]){
    slab(a,b,166,202,.614)
    slab(a-6,b+6,141,172,.742)
    slab(a-9,b+8,184,199,.654)
  }
}

export function monuments(k){
  arcimboldi(k)
}
