import {angle,point} from './parking-plan.js'

// Length and width are half extents, in metres. The four summer car
// silhouettes are estimates. The shorter touring coach fits an 11.2 m
// berth including the overhang at each end. No licence numbers or brands.
const models=[
  //  L      W      H    belt  tyre  rear/front axle (fraction of L)
  [2.064,.869,1.476,.875,.313,-.628,.643], // hatchback
  [2.27,.931,1.701,1.028,.36,-.608,.633], // SUV
  [3.231,1.013,2.63,1.162,.379,-.576,.67], // camper
  [5.143,1.241,3.284,1.399,.482,-.557,.587], // coach
  [2.317,.911,1.508,.914,.329,-.588,.605], // estate
  [2.195,.895,1.452,.872,.321,-.617,.617] // saloon
]
const tyre=0x242322,shadow=0x161918,rubber=0x2e3031,glass=0x26353d
const alloy=0xbfc2bf,chrome=0xd8dad4,red=0xc22a24,tail=0x762423
const tau=Math.PI*2
const sides=[-1,1]

export function vehicle(b,ground,shades,obstacle,x,z,rot,kind,color){
  placeVehicle(b,ground,shades,obstacle,...point(x,z),angle+rot,kind,color)
}

export function placeVehicle(b,ground,shades,obstacle,e,n,A,kind,color){
  const [L,W,H,belt,r,rear,front]=models[kind]
  const coach=kind===3,camper=kind===2,suv=kind===1,estate=kind===4,saloon=kind===5
  const C=Math.cos(A),S=Math.sin(A)
  const world=(u,v)=>[e+C*u-S*v,n+S*u+C*v]
  const h=(u,v)=>ground.elevation(...world(u,v))
  const axles=[rear*L,front*L],gauge=W-r*.435
  // Fit the body plane through the axle midpoints. Adjust each contact
  // independently on the rendered terrain, including the slight camber.
  const feet=axles.map(v=>sides.map(k=>h(k*gauge,v)))
  const [a,d]=feet.map(([l,r])=>(l+r)*.5)
  const dx=feet.reduce((s,[l,r])=>s+r-l,0)/(4*gauge)
  const dz=(d-a)/(axles[1]-axles[0]),root=a-dz*axles[0]
  let top=root,halfWidth=W,halfLength=L
  function at([u,y,v]){
    const [p,q]=world(u,v),t=root+y+dx*u+dz*v
    top=Math.max(top,t)
    halfWidth=Math.max(halfWidth,Math.abs(u))
    halfLength=Math.max(halfLength,Math.abs(v))
    return [-p,t,q]
  }
  function panel(a,b1,c,d,col,lit=1,style=0){
    // The body material varies gently from sill to window. Restarting
    // the gradient for every arch segment would read as vertical ribs.
    if(style===-.5){
      return b.facet([a,b1,c,d].map(p=>[...at(p),.06+.82*p[1]/belt,0]),col,lit,style)
    }
    b.quad(at(a),at(b1),at(c),at(d),col,lit,1,1,style)
  }
  function side(u,y,z,w,t,col,lit=1,style=0){
    panel([u,y,z],[u,y,z+w],[u,y+t,z+w],[u,y+t,z],col,lit,style)
  }
  function end(v,x,y,w,t,col,lit=1,style=0){
    panel([x,y,v],[x+w,y,v],[x+w,y+t,v],[x,y+t,v],col,lit,style)
  }
  function box(u,y,v,w,t,l,col,lit=1){
    const low=u-w*.5,high=u+w*.5,start=v-l*.5,finish=v+l*.5
    end(start,low,y,w,t,col,lit*.86)
    end(finish,low,y,w,t,col,lit*.89)
    for(const h of [low,high])side(h,y,start,l,t,col,lit*.74)
    panel([low,y+t,start],[high,y+t,start],[high,y+t,finish],[low,y+t,finish],col,lit)
    panel([low,y,start],[high,y,start],[high,y,finish],[low,y,finish],col,lit*.36)
  }
  function wheel(k,v,y){
    const u=gauge*k,R=u+k*(W-gauge-.012),Q=u-k*r*.294
    const pt=(a,w,t)=>[w,y+Math.cos(a)*t,v+Math.sin(a)*t]
    const slices=coach||camper||suv||estate?16:12
    for(let i=0;i<slices;i++){
      const a=i*tau/slices,t=(i+1)*tau/slices
      const arc=(p,q,u,w,col,lit=1)=>panel(pt(a,p,u),pt(t,p,u),pt(t,q,w),pt(a,q,w),col,lit)
      arc(Q,R-k*.018,r,r,tyre,.59)
      arc(R-k*.018,R+k*.009,r,.681*r,tyre,.79)
      arc(R+k*.009,R+k*.018,.681*r,.602*r,alloy,.89)
      b.tri(at(pt(a,R+k*.018,.602*r)),at(pt(t,R+k*.018,.602*r)),at([R,y,v]),0x343637,.79)
    }
    const spoke=R+k*.026
    for(let i=0;i<(coach?8:5);i++){
      const a=tau*i/(coach?8:5)
      panel(pt(a-.52,spoke,.124*r),pt(a+.52,spoke,.124*r),
        pt(a+.21,spoke,.619*r),pt(a-.112,spoke,.619*r),alloy,.91)
    }
    const hub=r*(coach?.56:.35)
    side(R+k*.032,y-hub*.5,v-hub*.5,hub,hub,0x8d928f)
    const [x,z]=world(u,v)
    shades.ambient(x,z,r*.71,r*.81,A,.996,.228)
  }

  // Use a common shell from bumper to belt. The sill turns up into two
  // real wheel openings, with a dark reveal behind the exposed sidewalls.
  const base=coach?.269:camper?.243:suv?.208:.16
  const arch=r+.046
  const flare=suv||camper||coach
  const edge=v=>Math.max(0,(Math.abs(v/L)-(coach?.95:.815))/(coach?.05:.185))
  const width=v=>W*(1-(coach?.059:camper?.078:.118)*edge(v)**2.31)
  const waist=v=>belt-(coach?0:.051*v/L+.069*edge(v)**1.37)
  // The shoulder and roof share the very same belt contour. Keep the
  // narrow returns around the convex bonnet and hatch watertight.
  const lip=.956*width(L)/W
  const profile=coach?
    [[-1,belt,lip],[-.989,H-.292,.93],[-.949,H-.083,.971],
      [.859,H-.083,.971],[.958,H-.196,.941],[1,belt,lip]]:
    camper?[[-1,waist(-L),lip],[-.979,H-.125,.931],[-.909,H-.041,.92],
      [.284,H-.05,.91],[.48,H-.105,.895],[.719,belt+.067,.94],[1,waist(L),lip]]:
    [[-1,waist(-L),lip],[saloon?-.849:-.957,belt+.126,.911],
      [saloon?-.487:estate?-.781:-.728,H-.115,.793],[-.346,H-.05,.808],
      [.017,H-.038,.803],[estate?.159:.176,H-.084,.789],
      [suv?.555:.591,belt+.056,.952],[.861,waist(.861*L)+.027,.947],[1,waist(L),lip]]
  const shoulder=(v,curve)=>{
    const i=profile.findIndex(p=>p[0]*L>=v)
    if(i<1)return curve(v)
    const a=profile[i-1][0]*L,t=profile[i][0]*L
    return curve(a)+(curve(t)-curve(a))*(v-a)/(t-a)
  }
  const cuts=[...profile.map(([p])=>p*L),-.982*L,.954*L,.982*L]
  for(const p of axles){
    cuts.push(p-arch-.028,p+arch+.028)
    for(let j=0;j<=8;j++)cuts.push(p+arch*Math.cos(j*Math.PI/8))
  }
  cuts.sort((a,b)=>a-b)
  for(const k of sides){
    for(const [i,v] of axles.entries()){
      const y=feet[i][+(k===1)]-root-dx*k*gauge-dz*v+r-.007
      wheel(k,v,y)
    }
    const cross=v=>{
      const u=k*width(v),y=shoulder(v,waist)
      const gap=Math.min(...axles.map(p=>Math.abs(p-v)))
      const low=gap>arch+.00001?base:r+Math.sqrt(Math.max(0,arch**2-gap**2))
      return [[u*.754,low,v],[u*1.003,low,v],[u*1.012,low+.064,v],
        [u*1.009,.466*low+.534*y,v],[u,y-.056,v],[.956*k*shoulder(v,width),y,v]]
    }
    let last
    for(const v of cuts){
      const part=cross(v)
      if(last){
        for(let i=0;i<5;i++){
          const dark=i===0||i===1&&flare
          panel(last[i],part[i],part[i+1],last[i+1],dark?rubber:color,
            [.46,.65,.839,.957,1.066][i],dark?0:-.5)
        }
      }
      last=part
    }
    side(.765*k*W,base,-L*.955,L*1.91,2*r+.081-base,shadow,.44)
  }
  panel([-W*.86,base,-L],[W*.86,base,-L],[W*.86,base,L],[-W*.86,base,L],shadow,.47)
  // Roof crown, curved glass, bonnet and rear deck. Keep continuous UVs
  // across the windscreen so the environment reflection has one gasket.
  function finish([s,y,w],t){
    return [t*w*W,y+.055*(1-t*t),s*L]
  }
  const split=[-1,-.912,-.678,0,.678,.912,1]
  for(const k of sides){
    const v=k*L,w=width(v),cap=profile.at(k<0?0:-1)
    const edge=u=>[[u*1.003,base,v],[u*1.012,base+.064,v],[u*1.009,base*.466+waist(v)*.534,v],[u,waist(v)-.056,v]]
    const rim=[...edge(-w),...split.map(t=>finish(cap,t)),...edge(w).reverse()]
    b.facet(rim.map(p=>[...at(p),.06+.82*p[1]/belt,0]),color,.887,-.5)
    end(v+k*.004,-w,base,2*w,.114,rubber,.76)
  }
  for(let i=1;i<profile.length;i++){
    const back=profile[i-1],next=profile[i]
    const window=coach?i===5||i===1:camper?i===5:i===2||i===6
    for(let j=1;j<split.length;j++){
      const a=split[j-1],b1=split[j]
      const glazed=window&&j!==1&&j!==split.length-1
      const ends=[[back,a,0],[back,b1,0],[next,b1,1],[next,a,1]]
      b.facet(ends.map(([p,t,v])=>[...at(finish(p,t)),.5+t*(glazed?.548:.5),v]),
        glazed?glass:color,j===1||j===split.length-1?.91:1,glazed?-2:-.5)
    }
  }
  // Slightly stagger the wipers along the lower edge of the windscreen.
  const wind=camper||coach?5:6
  function screen(u,t){
    const bottom=finish(profile[wind],u),top=finish(profile[wind-1],u)
    return bottom.map((a,k)=>a+(top[k]-a)*t+[0,.008,.012][k])
  }
  for(const k of sides){
    const h=k===1?.087:.066,u=k*.419
    panel(screen(u-.381,h),screen(u+.339,h+.039),screen(u+.339,h+.062),
      screen(u-.381,h+.023),shadow)
    panel(screen(u-.296,0),screen(u-.267,0),screen(u+.048,h+.045),
      screen(u+.01,h+.045),rubber)
  }
  // Black pillars, body-colour surrounds and door glass occupy separate
  // faces. A side window cannot protrude beyond the sloping roof.
  function pane(a,c,d,e,paint,border,amount=.058){
    const centre=a.map((x,j)=>(x+c[j]+d[j]+e[j])*.25)
    const outer=[a,c,d,e],inner=outer.map(p=>p.map((t,j)=>t+(centre[j]-t)*amount))
    for(let j=0;j<4;j++){
      const i=(j+1)%4
      panel(outer[j],outer[i],inner[i],inner[j],border,.94)
    }
    panel(...inner,paint,.943,coach?-2:-2.1)
  }
  for(const k of sides){
    for(let i=1;i<profile.length;i++){
      const a=profile[i-1],t=profile[i]
      const sill=p=>[.956*k*width(p[0]*L),waist(p[0]*L),p[0]*L]
      const A=sill(a),B=sill(t),U=finish(t,k),V=finish(a,k)
      const glazed=coach?i===3||i===4:camper?i===4||i===5:i>=3&&i<=6
      if(!glazed)panel(A,B,U,V,color,.947,-.5)
      else if(coach&&i===3){
        for(let j=0;j<8;j++){
          const low=A[2]+(B[2]-A[2])*j/8,high=A[2]+(B[2]-A[2])*(j+1)/8
          const edge=v=>[k*.957*W,belt,v],cap=v=>[k*.971*W,H-.083,v]
          pane(edge(low),edge(high),cap(high),cap(low),glass,0x22272a,.051)
        }
      }else{
        const wind=camper?i===5:i===6
        pane(A,B,U,V,glass,wind?color:rubber,wind?.167:.078)
      }
    }
    if(coach){
      side(k*W*1.006,1.163,-.94*L,1.846*L,.126,0x315960)
      side(k*W*1.006,1.111,-.94*L,1.846*L,.027,0x69817a)
      for(let i=-2;i<=2;i++){
        side(k*W*1.009,.397,i*.997,.019,.684,trimColor)
        side(k*W*1.012,.928,i*.997+.108,.227,.039,shadow)
      }
      if(k===1){
        const u=W*1.018
        side(u,.364,.746*L,L*.175,2.659,rubber,.9)
        for(let i=0;i<2;i++)side(u+.012,.557,L*(.753+i*.087),L*.076,2.37,glass,1,-2)
      }
      for(let j=0;j<6;j++)side(k*W*1.014,.53+j*.081,-.923*L,1.024,.045,0x454946)
    }else if(camper){
      // Sliding door, rear compartment and two roof ventilators.
      const u=W*k
      side(u*1.011,.871,-L*.879,L*1.16,.118,0x465762)
      side(u*1.011,.838,-L*.879,L*1.16,.026,0xb0634b)
      side(u*1.012,.4,.073*L,.017,.724,trimColor)
      side(u*1.016,1.006,.113*L,.179,.061,shadow)
      const window=(v,t)=>[u*(.958-.018*t),belt+t,v]
      pane(window(-1.634,.184),window(-.061,.184),window(-.061,.891),
        window(-1.634,.891),glass,rubber,.055)
    }else{
      const u=k*W
      for(const [v,y] of [[-.136*L,base+.052],[.408*L,.57]]){
        side(u*1.012,y,v,.011,waist(v)-.057-y,shadow,.9)
      }
      for(const v of [-.469*L,-.057*L]){
        const y=waist(v)-.119
        side(u*1.014,y-.018,v-.024,.218,.053,trimColor,.762)
        side(u*1.02,y,v,.178,.033,chrome,.847)
      }
      side(u*1.017,base+.066,-.402*L,.803*L,.028,flare?0x84888b:rubber,.844)
      // Black roof footings extend down to the roof at both ends.
      if(suv||estate){
        const u=k*W*.706
        box(u,H-.117,-.237*L,.066,.129,L*.729,rubber)
        box(u,H+.01,-.237*L,.058,.036,L*.682,0x7d8282)
      }
    }
    const y=coach?2.46:belt+.054,v=(coach?.926:camper?.509:.426)*L
    const l=coach?.29:camper?.227:.177,h=coach?.427:camper?.254:.124
    box(k*W*1.017,y,v,.226,.074,.101,rubber)
    box(k*(W+l*.58),y+.031,v-.034,l,h,.129,coach||camper?rubber:color)
    end(v-.104,k*(W+l*.58)-l*.401,y+.042,l*.802,h*.817,glass,.87,-2)
  }
  if(coach||camper){
    const w=coach?1.69:.87,depth=coach?2.62:.71
    box(0,H-.064,-.182*L,w*.94,.117,depth,rubber)
    box(0,H+.038,-.182*L,w,.083,depth,0xe6e3da)
    for(let i=-3;i<=3;i++)box(0,H+.119,-.182*L+.097*depth*i,w*.74,.005,depth*.042,0x888781)
    box(0,H-.067,-.722*L,w*.634,.169,.526,0xa5a8a7)
    box(0,H+.083,-.722*L,w*.517,.036,.418,0x424546)
  }

  // Recessed intake and registration blanks, lamp pairs with coloured
  // outer returns. Plates carry no readable registration information.
  const frontY=coach?.813:camper?.836:suv?.763:.662
  const backY=coach?.638:camper?.802:suv?.882:.746
  const nx=width(L)
  panel([-nx*.421,frontY-.271,L+.007],[nx*.421,frontY-.271,L+.007],
    [nx*.571,frontY+.049,L+.007],[-nx*.571,frontY+.049,L+.007],rubber)
  for(let j=0;j<3;j++)end(L+.012,-nx*.498,frontY-.065*j,nx*.996,.015,alloy,.82)
  end(L+.015,-.049,frontY-.121,.098,.082,chrome)
  end(L+.008,-nx*.87,base+.067,nx*1.74,.102,shadow)
  end(-L-.008,-nx*.737,base+.072,nx*1.474,.071,trimColor,.84)
  if(!coach&&!camper){
    // A shadow line under the hatch catch and two short corner returns.
    const y=backY-.058
    end(-L-.008,-nx*.582,y,nx*1.164,.046,trimColor,.77)
    end(-L-.012,-.166,y-.038,.332,.054,shadow)
    end(-L-.013,-.079,y+.027,.158,.05,chrome)
    end(-L-.009,-nx*.89,base+.116,nx*1.78,.041,shadow)
    for(const side of sides){
      const x=side*nx
      panel([.76*x,base+.138,-L-.01],[.955*x,base+.161,-L-.01],
        [.941*x,base+.19,-L-.01],[.719*x,base+.188,-L-.01],red)
    }
  }
  if(coach){
    end(-L-.017,-nx*.758,.796,nx*1.516,.516,0x908f8a)
    for(let j=0;j<7;j++)end(-L-.031,-nx*.697,.832+j*.067,nx*1.394,.041,trimColor)
  }else if(camper){
    end(-L-.008,-.011,.44,.022,H-.764,rubber)
    for(const k of sides){
      const u=k*.441
      end(-L-.014,u-.344,belt+.111,.688,.75,glass,.79,-2)
    }
  }
  for(const k of sides){
    const u=nx*k
    panel([u*.493,frontY-.111,L+.009],[u*.988,frontY-.059,L+.009],
      [u*.996,frontY+.084,L+.009],[u*.499,frontY+.051,L+.009],trimColor)
    panel([u*.527,frontY-.084,L+.017],[u*.965,frontY-.044,L+.017],
      [u*.977,frontY+.06,L+.017],[u*.536,frontY+.028,L+.017],0xe8ecdb,1.317)
    panel([u*.99,frontY-.046,L+.016],[k*width(.918*L)*1.014,frontY+.034,.918*L],
      [k*width(.918*L)*1.014,frontY+.095,.918*L],[u*.99,frontY+.067,L+.016],0xbac1bb)
    panel([u*.594,base+.061,L+.015],[u*.861,base+.062,L+.015],
      [u*.917,base+.231,L+.015],[u*.731,base+.214,L+.015],rubber,.8)
    end(L+.019,Math.min(u*.941,u*.858),frontY-.021,nx*.083,.038,0xe88f39,1.29)
    end(L+.024,Math.min(u*.796,u*.634),base+.107,nx*.162,.043,chrome,.88)
    const low=backY-(coach?.209:.109)
    panel([u*.6,low+.03,-L-.015],[u,low,-L-.015],
      [u,low+(coach?.499:.163),-L-.015],[u*.547,low+(coach?.499:.127),-L-.015],tail)
    end(-L-.021,Math.min(u*.612,u*.967),low+.057,nx*.355,.052,red,1.38)
    end(-L-.024,Math.min(u*.651,u*.874),low+.033,nx*.223,.023,0xe5d4ae)
    const wrap=(f,y)=>[k*width(L*f)*1.017,y,-f*L]
    panel([u,low,-L-.014],wrap(.953,low+.027),wrap(.953,low+.162),[u,low+.163,-L-.014],tail)
    panel(wrap(.953,low+.027),wrap(.886,low+.11),wrap(.891,low+.171),wrap(.953,low+.162),red)
    const y=coach?.462:camper?.47:.364
    end(k*L+k*.023,-.257,y-.016,.514,.132,shadow)
    end(k*L+k*.028,-.241,y,.482,.103,0xd5d7d3,1.17)
    end(k*L+k*.033,-.239*k-.011,y,.025,.104,0x244976)
  }
  shades.project(e,n,W*1.726,L*1.82,A,H,false,true)
  shades.ambient(e,n,W*1.815,L*1.888,A,.982,.386)
  obstacle(e,n,halfWidth*2+.006,halfLength*2+.006,top,C,S)
}
const trimColor=0x505153
