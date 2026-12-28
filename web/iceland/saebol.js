import {streetLots,townEN,streetAngle,streetSin as S,streetCos as C} from './saebol-plan.js'

// The layer names refer to measured groups, not to a procedural colour
// choice. Individual rear openings and the pitches between known eaves
// are estimates. All dimensions here and on the chart are in metres.
const roofs={ice:0xe5eaed,white:0xe3e6e1,silver:0xb1baba,pearl:0xc8caca,
  ash:0x89908e,coal:0x535760,basalt:0x3b3b3f,red:0x993532,rose:0xa23540,
  cherry:0x972d37,blue:0x216798,chalk:0xc2ccc1}
const walls={ivory:0xe0dcca,linen:0xc9c2a7,milk:0xe6e3d9,sand:0xbdb49f,
  slate:0xc3bfae,mist:0xa6afa9,white:0xe8e6dc,primrose:0xecc451,cream:0xe6dfcd,brick:0x92473d}
const clean=0xeeeae1,frame=0xe6e7de,iron=0x494b49,zinc=0x767d7c,stone=0x938c7f
const V=(u,h,v)=>[-u,h,v]
const span=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1])
const middle=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2]
const around=(p,t)=>p.map((a,i)=>t(a,p[(i+1)%p.length],i))

// Clockwise when seen from the room. Draw the reveals as solid strips,
// allowing for the viewing angle on foot. No room or photo behind glass.
function elevation(b,a,z,base,H,color,kind,letters='',hue=iron,pattern,grade){
  const L=span(a,z),c=(z[0]-a[0])/L,s=(z[1]-a[1])/L
  const at=(x,y,t=0)=>V(a[0]+x*c+t*s,base+y,a[1]+x*s-t*c)
  const wall=(x,y,w,h,d,tint,shade=1,tag=0)=>{
    if(tag===-804){
      // Keep a single room light per whole opening. Interpolating an
      // integer in the fractional cell would slice a window diagonally.
      const id=2*(1+Math.abs(Math.round(a[0]*19+a[1]*3+x*5+y*17))%97)
      return b.facet([[...at(x,y,d),id,0],[...at(x+w,y,d),id+1,0],
        [...at(x+w,y+h,d),id+1,1],[...at(x,y+h,d),id,1]],tint,shade,tag)
    }
    b.quad(at(x,y,d),at(x+w,y,d),at(x+w,y+h,d),at(x,y+h,d),tint,shade,
      w,h,tag)
  }
  const strip=(x,y,w,h,d,tint,tag=0)=>{
    wall(x,y,w,h,d,tint,1,tag)
    if(d<=.032)return
    for(const q of [x,x+w])b.quad(at(q,y),at(q,y,d),at(q,y+h,d),at(q,y+h),tint,.66)
    b.quad(at(x,y+h),at(x+w,y+h),at(x+w,y+h,d),at(x,y+h,d),tint,1.09)
    b.quad(at(x,y),at(x+w,y),at(x+w,y,d),at(x,y,d),tint,.49)
  }
  wall(0,-2.4,L,2.46,0,stone,.82,-806)
  wall(0,.06,L,H-.06,0,color,1,kind)
  wall(0,.06,L,.063,.016,iron,.88)
  wall(0,H-.112,L,.106,.008,0x695948,.76)
  for(const x of [.004,L-.093])wall(x,.063,.089,H-.07,.019,clean,.91)
  // The two-storey flats have tall wine-red window panels and a white
  // horizontal joint between storeys. The western end has wider panes.
  let openings
  if(pattern==='flats'||pattern==='end'){
    openings=pattern==='flats'?
      [['s',.113,1.05],['s',.319,1.04],['s',.63,1.04],['s',.838,1.05]]:
      [['a',.19,3.29],['s',.443,.86],['s',.582,.86],['a',.824,3.13]]
    for(const [key,center,width] of openings){
      if(key==='s'){
        const x=L*center-width*.5
        wall(x-.228,.08,width+.456,H-.18,.012,0x893949)
        wall(x-.206,.12,.049,H-.3,.017,0x54242a)
      }
    }
    wall(.094,2.788,L-.188,.026,.022,0x877f78,.79)
    wall(.094,2.814,L-.188,.049,.024,0xeee8df)
    strip(-.032,H-.147,L+.064,.153,.209,clean)
  }else if(pattern==='yellow'){
    // West-facing photograph taken across Sæból, read left to right.
    openings=[['a',.227,3.31],['d',.493,1.13],['w',.676,1.27],['w',.924,.96]]
  }else if(pattern==='garage38'){
    // Only the front 3.5 m of this wall is exposed beside the entry.
    openings=[['g',.296,2.81]]
  }
  if(openings)letters=openings.map(p=>p[0]).join('')
  if(!letters)return
  const floor=H>5?2:1,unit=L/letters.length
  for(let j=0;j<floor;j++)for(let i=0;i<letters.length;i++){
    let key=letters[i]
    if(key==='-')continue
    if(j&&key==='d')key='w'
    const mid=openings?openings[i][1]*L:(i+.5)*unit
    const top=j*2.83+(key==='h'?2.17:openings?2.371:2.19)
    const door=key==='d'||key==='g',gate=key==='g',screen=key==='p'
    let sill=j*2.83+(door?.075:screen?.226:key==='h'?1.54:openings?.814:key==='s'?1.09:key==='a'?.57:.82)
    const w=openings?openings[i][2]:Math.min(unit-(gate?.45:.363),L-.86,
      ({w:1.69,o:2.71,a:2.34,p:2.25,d:1.036,g:3.183,s:.696,h:1.08})[key])
    if(w<.39)continue
    const x=mid-w/2,trim=gate?.096:.07
    // On the uphill side the ground can rise above the lintel. Keep
    // the top line, raise the sill, or continue the solid plinth.
    if(grade&&!j&&!door){
      for(let t=0;t<=4;t++){
        const [u,,v]=at(x-.12+t*(w+.24)/4,0,.19)
        sill=Math.max(sill,grade(...townEN(-u,v))-base+.23)
      }
      sill=Math.ceil(sill*20)/20
      if(top-sill<.47)continue
    }
    const h=top-sill
    wall(x-.076,sill-.05,w+.152,h+.16,.031,0x292825,.58)
    strip(x-trim,sill,trim,h,.093,frame)
    strip(x+w,sill,trim,h,.093,frame)
    strip(x-trim,top,w+2*trim,.079,.123,frame)
    strip(x-.111,sill-.04,w+.222,.054,.156,door?stone:0xacaaa2)
    if(gate){
      wall(x,sill,w,h,.049,0xc5c5bd,1,-805)
      wall(x+.067,sill+.078,w-.134,.083,.06,iron)
      strip(mid-.123,sill+.875,.246,.042,.119,iron)
    }else if(door){
      wall(x,sill,w,h,.046,hue,1,-802)
      if(pattern==='yellow'){
        wall(x+.061,sill+.193,w-.122,h-.29,.075,iron,1,-804)
        for(let j=1;j<=2;j++)strip(x+.061+(w-.122)*j/3-.016,sill+.193,.032,h-.29,.131,frame)
        strip(x+.064,sill+1.06,w-.128,.045,.135,frame)
        strip(x-.56,top+.164,w+1.12,.17,1.348,clean)
        for(const i of [-.42,w+.29])strip(x+i,.038,.116,top+.161,1.24,0xc6993a,-802)
      }else{
        wall(x+.207,sill+.878,w-.414,.968,.06,clean)
        wall(x+.252,sill+.925,w-.504,.878,.075,iron,1,-804)
        strip(x-.209,top+.204,w+.418,.089,.442,hue)
      }
      strip(x+.069,sill+.968,.165,.033,.159,zinc)
      wall(x-.265,top-.336,.124,.183,.084,iron)
      wall(x-.251,top-.302,.096,.113,.091,0xffdfae)
    }else{
      const panes=key==='a'?3:w>1.17?2:1
      for(let pane=0;pane<panes;pane++){
        const width=w/panes,X=x+pane*width
        wall(X+.012,sill+.028,width-.024,h-.057,.05,iron,1,-804)
        if(pane)strip(X-.028,sill,.056,h,.098,frame)
        if(key==='a'&&pane===2||key==='s'&&h>.93)
          strip(X,top-.34,width,.039,.079,frame)
      }
      wall(x,sill,w,.037,.09,frame)
    }
  }
}

// A compact roof surface consists of two pitches or four hips, each
// closed with a fascia, barge boards and an overhanging soffit.
function cover(b,box,level,colour,paint){
  const [l,r,s,n,shape,,rise]=box
  const w=r-l,d=n-s,p=[ [l,s],[r,s],[r,n],[l,n] ]
  const ridgeN=shape==='n'||shape==='hip'&&d>=w
  const hip=shape==='hip',lean=['east','west','flat'].includes(shape)
  const plain=(a,z,y=level)=>V(a[0],y,z??a[1])
  const high=level+rise
  const edge=(a,z,ya,yb,tint,fall)=>{
    b.quad(plain(a,undefined,ya),plain(z,undefined,yb),plain(z,undefined,yb-fall),
      plain(a,undefined,ya-fall),tint,.89,span(a,z),fall,-806)
  }
  const A=ridgeN?[(l+r)*.5,s+(hip?w*.5:0)]:[l+(hip?d*.5:0),(s+n)*.5]
  const B=ridgeN?[(l+r)*.5,n-(hip?w*.5:0)]:[r-(hip?d*.5:0),(s+n)*.5]
  if(lean){
    const up=shape==='west'?0:1
    const height=i=>level+((i===1||i===2?1:0)===up?rise:0)
    b.quad(...p.map((a,i)=>V(a[0],height(i),a[1])),colour,1,w,d,-801)
    around(p,(a,z,i)=>{
      edge(a,z,height(i),height((i+1)%4),shape==='flat'?iron:clean,.178)
      if(height(i)>level||height((i+1)%4)>level){
        b.quad(V(a[0],level-.178,a[1]),V(z[0],level-.178,z[1]),
          V(z[0],height((i+1)%4)-.178,z[1]),V(a[0],height(i)-.178,a[1]),paint,.72,span(a,z),rise,-802)
      }
    })
  }else{
    around(p,(a,z,i)=>{
      const left=i<2?A:B,right=i<2?B:A
      const k=i===0||i===3?A:B
      if((i%2===1)===ridgeN){
        const X=ridgeN?left:(i===0?A:B),Y=ridgeN?right:(i===0?B:A)
        const m=span(a,z),q=hip?Math.min(w,d)*.5:0
        const pitch=Math.hypot(rise,(ridgeN?w:d)/2)
        b.facet([[...plain(a),0,0],[...plain(z),m,0],[...V(Y[0],high,Y[1]),m-q,pitch],
          [...V(X[0],high,X[1]),q,pitch]],colour,1,-801)
        // Meet the drip edge at its underside. Two coplanar strips
        // here make a dashed black line as the walker turns.
        edge(a,z,level-.038,level-.038,clean,.117)
        edge(a,z,level+.012,level+.012,iron,.05)
      }else if(hip){
        b.facet([[...plain(a),0,0],[...plain(z),span(a,z),0],
          [...V(k[0],high,k[1]),span(a,z)*.5,rise*2]],colour,1,-801)
        edge(a,z,level,level,clean,.159)
      }else{
        const g=middle(a,z),rakeA=middle(a,[(l+r)*.5,(s+n)*.5])
        const dx=(rakeA[0]-a[0])*(i%2===1?.36/(r-l):0)
        const dz=(rakeA[1]-a[1])*(i%2===0?.36/(n-s):0)
        b.facet([[...V(a[0]+dx,level-.14,a[1]+dz),0,0],[...V(z[0]+dx,level-.14,z[1]+dz),span(a,z),0],
          [...V(g[0]+dx,high-.05,g[1]+dz),span(a,z)*.5,rise]],paint,.91,-802)
        edge(a,g,level,high,clean,.177)
        edge(g,z,high,level,clean,.177)
      }
    })
    b.slab(-(A[0]+B[0])*.5,high-.043,(A[1]+B[1])*.5,Math.abs(B[0]-A[0])+.138,.104,
      Math.abs(B[1]-A[1])+.138,colour)
  }
  b.slab(-(l+r)/2,level-.147,(s+n)/2,w-.044,.062,d-.044,0xb4afa3)
}

// Six irregular sides. KartaView 115/122/139 resolve the unusually
// high, upturned tips which disappear in an orthophoto. The ridge is
// lower between them. The midpoints and soffit depth are inferred.
function seaHouse(b,base){
  const corners=[[-17.1,57.24],[-11.28,57.24],[-8.15,63.06],[-11.07,69.62],[-17.27,69.62],[-20.58,63.23]]
  const ridge=[-14.21,62.63]
  const edge=corners.map(([x,z])=>[x+(x-ridge[0])*.057,z+(z-ridge[1])*.057])
  const H=[2.97,2.96,5.89,4.56,4.57,5.71]
  const P=(k,t=0)=>V(edge[k][0],base+H[k]+t,edge[k][1])
  const L=V(-17.3,base+5.34,62.81),R=V(-11.08,base+5.34,62.81)
  const uv=p=>[...p,-p[0],p[2]]
  for(const f of [[P(0),P(1),R,L],[P(1),P(2),R],[P(2),P(3),R],[P(3),P(4),L,R],
    [P(4),P(5),L],[P(5),P(0),L]]){
    b.facet(f.map(uv),roofs.ice,1,-801)
  }
  b.slab(14.19,base+5.296,62.81,6.29,.106,.157,roofs.ice)
  around(corners,(a,q,i)=>{
    const w=span(a,q)
    const shape=['-','wsd','sss','sw','o','wd'][i]
    const h=i>1&&i<5?3.01:2.78
    elevation(b,a,q,base,h,0xe4ddd0,-803,shape,0x835037)
    const j=(i+1)%6
    const at=k=>V(corners[k][0],base+H[k]-.153,corners[k][1])
    b.quad(P(i),P(j),P(j,-.155),P(i,-.155),clean)
    b.quad(P(i,-.154),P(j,-.154),at(j),at(i),0x857966,.671)
    b.facet([[...V(a[0],base+h-.031,a[1]),0,h],[...V(q[0],base+h-.031,q[1]),w,h],
      [...at(j),w,H[j]-.153],[...at(i),0,H[i]-.153]],0xe8e5dc,1,-803)
    b.slab(-a[0],base-.16,a[1],.134,H[i],.134,clean)
  })
  b.slab(15.33,base+4.37,65.5,.57,1.7,.53,stone)
  b.slab(15.33,base+6.02,65.5,.67,.122,.64,iron)
  b.tube(11.08,base+5.32,63.15,.023,.014,1.34,iron,5)
  b.slab(11.08,base+6.46,63.15,.637,.019,.017,zinc)
}

// Rounded glass end to the small conservatory visible between the white
// pitched roof and the seaward deck. A distinct structure, not a facade decal.
function glassBay(b,base){
  const cx=16.32,v=72,top=base+2.39
  const ends=[[18.58,70.69],...[0,1,2,3,4,5,6,7,8].map(i=>
    [cx+Math.cos(i*Math.PI/8)*2.26,v+Math.sin(i*Math.PI/8)*2.61]),[14.06,70.69]]
  for(let i=1;i<ends.length;i++){
    const [a,c]=ends[i-1],[x,z]=ends[i]
    const A=h=>V(a,h,c),B=h=>V(x,h,z)
    b.quad(A(base-.63),B(base-.63),B(base+.48),A(base+.48),0xc8bb9c,.89)
    b.quad(A(base+.48),B(base+.48),B(top),A(top),iron,1,1,1,-804)
    b.slab(-a,base+.373,c,.093,top-base-.228,.093,clean)
    for(const y of [top,base+1.8,base+.43])
      b.quad(A(y),B(y),B(y+.069),A(y+.069),clean)
    b.tri(A(top+.08),B(top+.08),V(cx,top+.68,71.77),i%2?0xcfd8d9:0xb3bebc)
  }
}

function flatBase(q,ground){
  const [l,r,s,n]=q
  const heights=[[l,s],[r,s],[r,n],[l,n],[(l+r)/2,(s+n)/2]].map(p=>ground.elevation(...townEN(...p)))
  heights.sort((a,b)=>a-b)
  return Math.max(heights[2]+.063,heights[4]-.037)
}
function house(b,base,q,site,k,grade){
  const [w,e,s,n,kind,h,rise,key,col,N,E,S,W]=q
  if(kind==='hex')return seaHouse(b,base)
  const r=e-.23,l=w+.23,t=n-.23,bot=s+.23
  const exterior=walls[col],paint=col==='mist'||col==='primrose'||col==='slate'||col==='ivory'?-802:-803
  around([[l,bot],[r,bot],[r,t],[l,t]],(a,f,i)=>{
    const special=site==='35'&&k<3?(i===2?'flats':i===3&&k===0?'end':null):
      site==='46'&&k===0&&i===1?'yellow':site==='38'&&k===2&&i===1?'garage38':null
    elevation(b,a,f,base,h,exterior,paint,[S,E,N,W][i],site==='46'?clean:roofs[key],special,i!==2&&grade)
  })
  cover(b,q,base+h,roofs[key],exterior)
  const side=k%2===0?r:l
  for(const v of [bot+.061,t-.061]){
    // Roof drain over the corner strip and an outward elbow.
    b.tube(-side+(k%2===0?-.082:.082),base-.017,v,.046,.046,h-.072,zinc,6)
    b.slab(-side,base+h-.183,v,.34,.071,.103,zinc)
  }
  if(!k&&site!=='26'&&site!=='46'&&h<4&&n-s>9){
    const u=(l+r)*.5-.486,v=t-2.597,top=base+h+rise
    b.slab(-u,base+h-.08,v,.472,rise+.583,.514,0xb2aca1)
    b.slab(-u,top+.48,v,.583,.113,.613,0x585754)
    b.tube(-u,top+.586,v,.105,.105,.21,0x5d5e5c,7)
  }
}

export function saebolVillage(b,ground,shades,glows,obstacle,lots=streetLots){
  // b.frame maps west, up, north into Three's axes. Geometry is kept
  // unmerged until this rigid transform so foot rays use the exact skins.
  const levels=new Map()
  const add=(u,v,w,d,top,rise)=>{
    const [e,n]=townEN(u,v)
    obstacle(e,n,w,d,top,C,S)
    shades.project(e,n,w,d,streetAngle,rise)
  }
  b.frame([-2146,-78],C,-S,()=>{
    for(const {site,parts} of lots){
      // The three southerly blocks are cut into the hillside. Their
      // lower storey opens onto the parking court facing the highway.
      const [west,east,,north]=parts[0]
      const slope=site==='road985'||site==='road964'||site==='road942'
      const base=slope?ground.elevation(...townEN((west+east)/2,north-.25))+.128:flatBase(parts[0],ground)
      levels.set(site,base)
      for(const [k,q] of parts.entries()){
        const [l,r,s,n,kind,H,rise]=q
        const y=k===0?base:flatBase(q,ground),x=(l+r)/2,z=(s+n)/2
        house(b,y,q,site,k,slope&&ground.elevation)
        add(x,z,r-l,n-s,y+(kind==='hex'?6.71:H+rise+(!k?.9:.15)),H+.51*rise)
        const doors=q.slice(9)
        if(doors.some(t=>t.includes('d'))){
          const side=doors.findIndex(t=>t.includes('d'))
          const [e,v]=townEN(side===1?r:side===3?l:x,side===0?n:side===2?s:z)
          glows.push([-e,y+1.78,v,.58])
          shades.light(e,v,4.28)
        }
      }
      if(site==='34'){
        glassBay(b,base)
        add(16.32,72.36,4.63,4.73,base+3.08,2.7)
      }
    }
  })
  return levels
}
