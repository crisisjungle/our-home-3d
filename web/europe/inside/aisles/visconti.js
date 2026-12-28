// South aisle, second bay. In the local wall frame positive U is west
// and D measures from the face of the wall towards the observer.
import atlas from './visconti.json' with {type:'json'}
import survey from './ottone.json' with {type:'json'}
const mat='visconti',lerp=(a,b,t)=>a+(b-a)*t
// Tile coordinates below run top to bottom in the source photographs.
export function viscontiUV(tag,u,v,gain=1){
  const [x,y,w,h]=atlas.regions[tag]
  const c=t=>Math.min(1,Math.max(0,t))
  return [(x+c(u)*w)/atlas.width,1-(y+c(v)*h)/atlas.height,gain]
}
// The two collars and axes remain vertical. Locations are estimated
// from 6926, 3303 and 6927 in visconti_review.py (metres).
export const {supports,rodDepth}=survey
export const viscontiLip=4.707
const lip=viscontiLip,seat=5.905
// In IMG 6926, between columns 132 and 364 of the 500-wide guide,
// the band above the effigy is uninscribed, mottled grey sill stone.
export function viscontiReveal(k,p,top,rise){
  // Each entry marks a roll or a recess where the jamb dies into the
  // sloping sill: distance from centre, offset from wall, height (m).
  const knots=[
    [1.31704,-.511,seat],[1.328,-.39,5.789],[1.338,-.312,5.691],
    [1.363,-.273,5.66],[1.378,-.231,5.617],[1.401,-.218,5.583],
    [1.42,-.228,5.557],[1.439,-.207,5.528],
    [1.465,-.165,5.468],[1.471,-.107,5.436],[1.48,-.075,5.421],
    [1.501,-.048,5.399],[1.54,-.023,5.364],[1.574,-.028,5.32],
    [1.607,-.045,5.289],[1.62,-.037,5.279],[1.637,-.008,5.263],
    [1.65,.02,5.247],[1.673,.026,5.213],[1.68,.048,5.195],
    [1.691,.123,5.157],[1.724,.182,5.11],[1.775,.196,5.066],
    [1.818,.189,5.027],[1.858,.145,4.974],[1.878,.093,4.918],
    [1.895,.074,4.897],[1.91,.09,4.872],[1.925,.158,4.833],
    [1.951,.198,4.801],[1.99,.207,4.781],[2.019,.188,4.749],
    [2.041,.12,4.721],[2.08,.109,lip]]
  const end=knots.length-1
  k.grid(mat,24,end,(u,v)=>{
    const [r,d,y]=knots[Math.round(v*end)]
    const depth=lerp(-.511,.277,(seat-y)/(seat-lip))
    // The central surface is smooth. The stepped outside edges
    // inherit the small returns at the foot of the moulding.
    const z=lerp(depth,d,Math.abs(2*u-1)**7)
    return [...p((2*u-1)*r,y,z),...viscontiUV('sill',u,(seat-y)/(seat-lip),3.59+.38*v)]
  })
  // Radial section through both legs and up to the crown. Each joint
  // continues over all the rolls and into the inner arris. Above the
  // observed courses the spacing is inferred. Use the Duomo stone
  // material kept for the other interior bays on these oblique faces.
  for(const side of [-1,1]){
    const station=u=>knots[Math.round(end*u)]
    const courses=[6.038,6.747,7.522,8.276,9.06,9.82,10.62,11.33,12.12,12.87,13.64,
      14.37,15.145,15.928,16.703,17.48,top]
    const blocks=[[null,0,1]]
    for(const y of courses){
      blocks.push([y-.011,0,1],[y-.004,-.003,.898],[y,-.006,.75],[y+.005,0,1])
    }
    const n=blocks.length-1,count=26
    k.grid('stone',end,n+count,(u,v)=>{
      const [r,d,base]=station(u)
      const i=Math.round(v*(n+count)),j=Math.max(0,i-n)/count
      const h=rise+(r-1.31704)*.965,R=(r*r+h*h)/(2*r)
      const t=j*Math.atan2(h,R-r)
      const [y,groove,value]=i<=n?blocks[i]:[top+.005+R*Math.sin(t),0,1]
      const x=side*(r+R*(Math.cos(t)-1)),Y=y??base
      const edge=Math.sin(u*12.6-.52)**2
      const depth=lerp(.815,1.135,Math.min(1,Math.max(0,(Y-5.21)/3.44)))
      return [...p(x,Y,d+groove),u*.427+.32,Y*.352,
          value*depth*(.75+.22*u+.19*edge)]
    },0xa9a89b)
    // Terminate the shoulder on the wall even where the outer surface
    // of the moulding projects furthest. Close its curved return too.
    const [r,d]=knots[end]
    const h=rise+(r-1.31704)*.965,R=(r*r+h*h)/(2*r)
    k.grid('stone',1,count+1,(u,v)=>{
      const i=Math.round(v*(count+1)),j=Math.max(0,i-1)/count
      const t=j*Math.atan2(h,R-r)
      return [...p(side*(r+R*(Math.cos(t)-1)),i===0?lip:top+R*Math.sin(t),
                    lerp(-.015,d,u)),u*.06,v*3.4]
    },0x9c907c)
  }
  // Round the front edge over the narrow, projecting band of stone.
  const rolls=[[4.471,.074,.69],[4.508,.078,.71],[4.526,.128,.86],
    [4.536,.142,1.17],[4.541,.137,.93],[4.558,.161,.89],[4.58,.17,.81],
    [4.601,.18,.95],[4.628,.222,1.14],[4.645,.248,1.21],[4.671,.257,.97],
    [4.681,.26,.84],[4.699,.277,1.04],[lip,.277,1.12]]
  const n=rolls.length-1
  k.grid(mat,22,n,(u,v)=>{
    const [y,d,a]=rolls[Math.round(n*v)]
    return [...p(5.61*(u-.5),y,d),...viscontiUV('sill',u,.75-.27*v,3.94*a)]
  })
  for(const s of [-1,1])k.grid(mat,1,n,(u,v)=>{
    const [y,d,a]=rolls[Math.round(n*v)]
    return [...p(2.805*s,y,lerp(-.014,d,u)),...viscontiUV('sill',.57+.13*u,.75-.27*v,3.41*a)]
  })
  k.grid(mat,22,1,(u,v)=>{
    const x=5.61*(u-.5)
    const d=lerp(.277,.109,Math.min(1,Math.abs(x/2.08))**7)
    return [...p(x,lip,lerp(Math.abs(x)>2.08?-.021:d,.277,v)),...viscontiUV('sill',u,.994-.035*v,4.13)]
  })
  k.grid('stone',1,1,(u,v)=>p(5.61*(u-.5),4.471,.082*v-.008),0x787167)
}

// The inner face of the sill conceals the foot of the opening. Match
// the first biblical panel and its bar on plate 3303. Keep the glass
// plane, head, outer edges and higher scenes in their existing places.
export function viscontiLight(k,b,p){
  const {plate:[l,t,du,dv],bottom,apex,rise,width:w,height}=b
  const a=apex-rise-bottom,r=(w*w/4+rise*rise)/w
  // An unseen strip of leaded glass continues behind the stone ledge.
  k.grid('aisle',6,1,(u,v)=>[...p((u-.5)*w,lerp(bottom,seat,v),-.511),
    l+du*u,t+(seat-bottom)/height*dv*v,1])
  // The lowest row survives at higher resolution in 3303. Sample each
  // lancet only between its own mullions. The 3-D bars stay in front.
  const joins=6.955
  // Reproject in the physical glass plane. The edges hidden by lead
  // and stone in the photo are limited to the visible part of each cell.
  const sides=[[396,531,417,537],[573,704,578,705],[755,886,747,872]]
  for(const [i,[l0,r0,l1,r1]] of sides.entries()){
    k.grid('lowGlass2',14,10,(u,v)=>{
      const x=(i+u-1.5)*w/3,Y=lerp(seat,joins,v)
      const dot=r=>r[0]*x+r[1]*Y-.511*r[2]+r[3]
      const D=dot(plate3303[2]),U=dot(plate3303[0])/D,V=dot(plate3303[1])/D
      const low=lerp(l0,l1,v),high=lerp(r0,r1,v)
      const s=U<low?low+.71*(low-U):U>high?high-.71*(U-high):U
      const edge=Math.min(1,8*u,8*(1-u),Math.max(0,1.+.14*Math.min(U-low,high-U)))
      return [...p(x,Y,-.511),(s-384)/528,1-V/210,.119+.87*edge]
    })
  }
  const mark=[[joins-bottom,.78],[2.08,1.308],[2.81,2.278],[3.608,3.608]]
  k.grid('aisle',42,5,(u,v)=>{
    const j=Math.round(v*5),x=(u-.5)*w
    const hi=a+Math.sqrt(Math.max(0,r*r-(Math.abs(x)+r-w/2)**2))
    const end=lerp(a,hi,j-4)
    const [h,row]=mark[j]??[end,end]
    return [...p(x,bottom+h,-.511),l+du*u,t+row/height*dv,1]
  })
}

// In the photograph by Antonio Paoletti (SIRBeC IMM-3a060-0000143)
// the bishop lies between two rows of flutes. Coordinates on his mantle
// are hand measurements of positive SUP-3a060-0000146 (1280 x 1008).
// Only the existing colour images are sampled, never the archival print.
export const lidSection={...survey.lid,eave:4.197,front:1.011,width:2.846,x:.04}
export function viscontiLid(k,{point,at}){
  const {back,ridge,eave,front,width}=lidSection,run=front-back
  const clay=0xb47053
  const X=u=>lidSection.x+width*(u-.5)
  // The top surface including all the pleats is one mesh in ottone.js.
  k.grid('stone',2,1,(u,v)=>point(X(u),lerp(4.188,ridge,v),v*back),clay)
  for(const x of [X(0),X(1)])for(const side of [0,1]){
    k.grid('stone',1,1,(u,v)=>{
      const d=side?back+run*u:back*u
      const y=side?lerp(ridge,eave,u):lerp(4.188,ridge,u)
      return point(x,lerp(4.151,y,v),d)
    },clay)
  }
  // Thirty-eight concave channels between eagle and angel. Keep the arrises
  // in the plane of the front, separate from the bishop above them.
  const n=38,div=8
  k.grid(mat,div*n,6,(u,v)=>{
    const a=Math.round(u*n*div)%div/div
    const wave=Math.sin(Math.PI*a)**1.4*Math.sin(Math.PI*v)**.6
    const crook=Math.sin(Math.PI*v)*(.22+.15*v)
    const cut=Math.min(1,v*6,(1-v)*6,u*n*div,(1-u)*n*div)
    const relief=(.022-.019*wave)*cut
    const s=lerp(-1.163,1.118,u)-crook*.013-.016*Math.sin(Math.PI*u)
    return [...point(s,lerp(4.1968,4.074,v),1.01095+relief),
      ...viscontiUV('reeding',u,v,1.97*(1-.48*wave))]
  })

  for(const side of [-1,1])attendant(k,point,side)
}

// Row matrices in wall coordinates, generated by visconti_review.py.
const {plate6926,plate6927,plate3303}=survey

// Each section is transverse to the figure. H is measured above 4 m,
// A from the outer edge towards the bishop, and D from the wall (mm).
// At the feet of the bishop the drapery sweeps across the front lip.
// At his head the corresponding pleats descend almost vertically.
function attendant(k,point,side){
  const L=side<0,pi=Math.PI
  const p=(a,h,d)=>point(lidSection.x+side*(lidSection.width*.5-a*.001),4+h*.001,d*.001)
  const marble=(u,v,g)=>viscontiUV('breccia',u,v,g)
  const wash=(x,y,g)=>L?viscontiUV('eagle',(x-195)/164,(y-189)/146,g):
                        viscontiUV('angelR',(x-936)/163,(y-194)/146,g)
  // Fixed projection onto Dall'Orto 3303. The shaded returns take
  // plain marble from the same stone. Use separate limits for each
  // part to avoid the neighbouring window or the grey sill.
  const registered=(a,h,d)=>{
    const w=.04+side*(1.423-a*.001),y=4+h*.001,t=d*.001
    const dot=r=>r[0]*w+r[1]*y+r[2]*t+r[3]
    const D=dot(plate3303[2])
    return [dot(plate3303[0])/D,dot(plate3303[1])/D]
  }
  const breast=(a,h,d,gain)=>{
    const w=a*.001-1.383,y=4+h*.001,t=d*.001
    const dot=r=>r[0]*w+r[1]*y+r[2]*t+r[3]
    const depth=dot(plate6926[2])
    return viscontiUV('plumage',(dot(plate6926[0])/depth-146)/63,
      (dot(plate6926[1])/depth-122)/106,gain)
  }
  const lerp01=(x,a,b)=>Math.max(a,Math.min(b,x<a?a+(a-x)*.65:x>b?b-(x-b)*.65:x))
  const tint=0xffbc8f
  function shell(n,rows,region,shape,gain=2.39){
    const top=rows.length-1
    for(const front of [true,false]){
      const steps=front?n:Math.max(5,n>>1)
      k.grid(mat,steps,top,(u,v)=>{
        const i=Math.round(v*top),[h,a,ra,d,rd]=rows[i]
        const theta=(u+(front?-.5:.5))*pi,s=Math.sin(theta),c=Math.cos(theta)
        const [da,dh,dd,exposure]=shape?.(s,c,h,theta,i)??[0,0,0,1]
        const x=a+ra*s+da,y=h+dh,z=d+rd*c+dd
        const pos=p(x,y,z)
        // In close view the angel's forehead would only sample a few
        // foreshortened pixels. Lay the measured grain of the blank
        // marble margin around the entire carving, following its rings.
        if(region==='profile'){
          const V=.06+.86*v
          return [...pos,...marble(.5+.46*Math.sin(theta+.23),V,gain*exposure)]
        }
        if(!front||!region){
          return [...pos,...marble(.124+.43*u+.216*v,.13+.76*v,
            exposure*(region?1.38:gain)*(.96+.12*c))]
        }
        if(region==='plumage')return [...pos,...breast(x,y,z,gain*exposure*(.85+.15*c))]
        const [minX,minY,maxX,maxY]=region
        let [U,V]=registered(x,y,z)

        U=lerp01(U,minX,maxX)
        V=lerp01(V,minY,maxY)
        return [...pos,...wash(U,V,gain*exposure*(.759+.241*c))]
      },region==='profile'?0xffba99:front&&region?0xffffff:tint)
    }
  }
  const exp=x=>Math.exp(-x*x)
  // Rounded leaf knob behind each head and the short rear scroll.
  shell(17,[[318,171,0,782,0],[422,167,65,811,97],
     [518,170,81,816,89],[571,174,66,824,73],
     [605,176,69,825,76],[635,180,75,820,80],[659,184,68,819,68],
     [672,183,51,816,54],[679,183,24,812,36],[680,184,0,814,0]],
     L?[277,205,300,227]:[993,214,1016,238],
     (s,c,h,t,i)=>{
       const f=(i===0||i===9)?0:Math.cos(t*6)*exp((h-627)/49)
       return [s*f*5+(L?19:2),L?-14:-5,c*f*7+(L?48:15),.94+.35*f+.007*(h-614)*(h>614?1:0)]
     },L?2.81:2.29)
  shell(10,[[246,319,0,758,0],[333,348,73,782,96],
    [438,374,81,774,92],[493,379,71,782,68],[515,382,33,786,57],
    [523,388,0,792,0]],L?[324,250,342,276]:[946,241,962,277],
     (s,c,h,t,i)=>[L?-11:-63,L?-9:-4,L?69:37,.78+.23*c+.12*Math.sin(7*t)],2.44)
  // The bird of John seen from above in Paoletti SUP-3a060-0000146.
  // On 3303 the hook of the bill and the book are only a few pixels
  // across. Use that plate for the stone, the high view for the outline.
  function eagle(){
    const mantle=[[144,126,0,951,0],[173,127,113,952,68],[191,121,118,965,58],
      [207,135,112,967,72],[239,130,106,963,65],[271,122,102,951,61],
      [304,116,96,953,60],[338,117,93,967,61],[364,119,91,960,67],
      [387,121,89,956,69],[406,121,88,951,72],[421,119,86,946,70],
      [439,116,79,944,68],[458,108,75,944,66],[473,106,67,943,65],
      [485,101,63,942,63],[498,96,59,944,60],[509,91,55,947,56],
      [525,85,48,949,52],[536,81,43,953,47],[547,78,42,959,44],
      [558,75,42,960,41],[569,72,43,961,39],[582,68,44,961,40],
      [597,65,43,960,40],[608,62,39,959,35],[618,57,33,962,30],
      [625,53,24,965,24],[630,50,14,968,13],[632,49,0,971,0]]
    const plume=(s,c,h,t)=>{

      const level=(h-386+23*(.93*s+.363*c))/39
      const tip=Math.abs(Math.sin(7*t+.37*level))
      const plume=Math.sin(pi*(level+.66*tip))**2
      const edge=exp((h-443)/113)
      const breast=(4*plume-1.34*tip)*edge
      const eye=exp((s+.42)/.208)*exp((h-599)/6.5)*Math.max(0,c)
      const brow=exp((s+.42)/.32)*exp((h-608)/5.2)*Math.max(0,c)
      const projection=breast-3*eye+2.5*brow
      return [s*projection,0,c*projection,.875+(.56*plume-.26*tip)*edge-.99*eye+.69*brow]
    }
    // Interpolate the profile before cutting the crossed rows of feathers.
    const fuller=mantle.flatMap((row,j)=>{
      if(!j)return [row]
      const n=Math.ceil((row[0]-mantle[j-1][0])/6)
      return Array.from({length:n},(_,k)=>row.map((x,l)=>lerp(mantle[j-1][l],x,(k+1)/n)))
    })
    shell(48,fuller,'plumage',(s,c,h,t,i)=>{
      if(i===0||i===fuller.length-1)return [0,0,0,1]
      return plume(s,c,h,t)
    },2.43)
    // The beak turns down just short of the upper rim of the book.
    // Two short lobes follow the dark cut in the lower mandible.
    shell(14,[[567,17,0,979,0],[575,21,7,978,9],[580,23,13,979,14],
      [585,28,20,978,19],[592,30,22,978,20],[598,32,19,977,20],
      [605,36,15,976,14],[611,41,0,974,0]],'plumage',
      (s,c,h,t,i)=>[0,0,0,.77+.25*c+.26*(h-567)/44],2.16)
    shell(12,[[567,34,0,972,0],[572,33,8,971,12],[579,34,13,973,16],
      [585,46,0,971,0]],'plumage',null,1.68)
    // Tall fold between chest and flight feathers, flaring out at
    // the cornice. The folded tips on the front edge turn down here.
    const sweep=[[161,248,0,996,0],[195,242,43,992,49],
      [207,241,47,993,58],[224,237,41,996,55],[246,234,34,999,43],
      [266,232,31,997,45],[289,225,33,993,51],[321,216,37,984,48],
      [361,201,36,977,45],[396,188,32,965,46],
      [421,177,30,961,47],[457,160,26,959,49],[491,138,20,949,42],
      [512,127,0,943,0]]
    shell(26,sweep,'plumage',(s,c,h,t,i)=>{
      const r=h<180?0:Math.cos(t*5+h/190)*2.1
      return [s*r,0,c*r,.87+.38*c+.13*r]
    },2.69)
    // Surviving book rim, recessed panel and page block. Its pale
    // upper arris, at 216–244 / 251 on 3303, also shows on Paoletti.
    const rim=[[24,362,1017],[119,362,1017],[120,222,1023],[21,222,1025]]
    const cover=(u,v,r)=>{
      const value=i=>lerp(lerp(rim[0][i],rim[1][i],u),lerp(rim[3][i],rim[2][i],u),v)
      const border=Math.min(u,1-u,.86*v,.86*(1-v))
      const lip=1-Math.min(1,Math.max(0,(border-.055)*26))
      const a=value(0),h=value(1),d=value(2)+7*lip-49*r
      const [A,B]=registered(a,h,d)
      return [...p(a,h,d),...wash(lerp01(A,214,244),lerp01(B,251,280),r?1.39:2.11+2.38*lip)]
    }
    k.grid(mat,14,18,(u,v)=>cover(u,v,0))
    k.grid(mat,3,3,(u,v)=>cover(u,v,1))
    for(const edge of [0,1]){
      k.grid(mat,2,9,(u,v)=>cover(edge,v,u))
      k.grid(mat,9,2,(u,v)=>cover(u,edge,v))
    }
    // Foot and talons, with the curved shank crossing the book from
    // its lower right. Their reverse and depth are inferred.
    const bend=[[62,259,1056,0],[60,273,1058,6],[66,285,1055,11],
      [76,292,1053,12],[90,285,1049,13],[99,274,1046,15],
      [112,264,1042,15],[135,259,1036,14],[158,264,1030,15],
      [171,279,1018,16],[184,302,996,18],[189,324,971,0]]
    function toe(path,width){
      k.grid(mat,16,path.length-1,(u,v)=>{
        const i=Math.round(v*(path.length-1))
        const l=path[Math.max(i-1,0)],r=path[Math.min(i+1,path.length-1)]
        const [x,h,d,rad]=path[i],t=2*pi*u,c=Math.cos(t),s=Math.sin(t)
        const norm=Math.hypot(r[0]-l[0],r[1]-l[1])
        const X=x-s*rad*(r[1]-l[1])/norm,Y=h+s*rad*(r[0]-l[0])/norm
        const z=d+width*rad*c
        const [U,V]=registered(X,Y,z)
        return [...p(X,Y,z),...wash(lerp01(U,214,263),lerp01(V,258,276),2.54+.84*c-.48*s*s)]
      })
    }
    toe(bend,.97)
    for(let i=0;i<3;i++){
      const a=25+14*i,h=275-4*Math.abs(1-i)
      toe([[a-1,h-23,1046,0],[a-2,h-15,1051,4],[a+1,h-7,1054,7],
           [a+8,h,1051,8],[a+12,h+3,1048,7],[a+18,h+3,1046,5],
           [a+28,h,1032,0]],.93)
    }
  }
  if(L)eagle()
  else {
    // The body broadens into the front fillets. At the right end its
    // several ridges turn up into the raised forearm.
    const lower=[
      [65,116,0,989,0],[70,124,124,991,41],[87,132,128,989,47],
      [124,141,135,993,45],[166,149,141,987,51],[195,167,158,982,58],
      [214,177,157,978,72]]
    shell(36,[...lower,[234,164,139,959,86],[257,172,133,948,90],
      [279,174,131,941,91],[305,172,120,927,97],[326,164,115,929,102],
      [345,161,112,933,102],[367,153,105,936,93],[392,149,102,935,82],
      [418,141,97,926,78],[437,129,96,917,82],[455,124,88,913,72],
      [467,118,68,924,62],[483,101,49,940,55],[497,90,37,953,35],
      [501,86,0,957,0]],[970,239,1087,333],
      (s,c,h,t,i)=>{
        if(i===0||i===21)return [0,0,0,.89]
        const turn=1.91*Math.max(0,Math.min(1,(h-115)/263))
        const line=t+turn*(.51+.52*s)
        const stripes=11*line
        const ridge=(.45*Math.cos(stripes)+.54*Math.sin(.72*stripes))*
          (h<212?1:.78)*Math.max(0,c)
        const drape=Math.cos((h-90)*.061-2.49*s)*exp((h-184)/105)*Math.max(0,c)
        const wave=9.3*ridge+9.6*drape
        return [s*wave,0,c*wave,.935+.28*ridge+.21*drape]
      },2.12)

  }
  // The reeding stops where the robe crosses the cornice. At the
  // right corner its last two ridges turn into the wide skirt folds.
  // A separate convex sweep continues over the entire return.
  const edgeCloth=(u,v,returning=0)=>{
    const bottom=L?2:182
    const end=L?239:378
    const a=lerp(lerp(bottom,end,u),lerp(bottom,end-10,u),v)
    const r=Math.sin(pi*u),curl=Math.sin((L?10:3)*pi*u+.91*v)**2
    const slope=L?1:1-.61*v
    const h=74+125*v+(L?2:-3)*r+2*curl
    const cut=Math.min(1,7*v+.1,(1-v)*7+.16,u*15,(1-u)*15)
    const d=1010.8+cut*((L?6:29)+(L?8:13)*curl+8*r+9*v*slope)
    const [s,t]=registered(a,h,d)
    const [X,Y]=L?[lerp01(s,208,267),lerp01(t,283,321)]:
                   [lerp01(s,965,1034),lerp01(t,294,329)]
    return [...p(a,h,d-76*returning),...wash(X,Y,(L?2.86:2.68)*(.8+.32*curl+.052*v)*(1-.46*returning))]
  }
  const pleats=L?64:32
  k.grid(mat,pleats,9,edgeCloth)
  // Close the thin returns under the talons and along the book edge.
  // The pitched lid and the inscription have slightly different spans.
  for(const edge of [0,1]){
    k.grid(mat,pleats,1,(u,r)=>edgeCloth(u,edge,r))
    k.grid(mat,9,1,(v,r)=>edgeCloth(edge,v,r))
  }
  if(!L){
    // The rounded shoulder flows up to the angel's collar and the
    // sleeve on the side facing the bishop. The curved folds descend
    // from the right ear toward the book (3303).
    shell(32,[[326,116,0,957,0],[350,118,76,948,83],[372,116,88,945,95],
       [391,108,91,944,101],[410,103,85,944,99],[425,98,79,945,93],
       [434,95,72,944,87],[443,90,70,946,80],[452,87,66,945,79],
       [461,87,62,947,71],[468,88,55,947,65],[475,85,51,945,61],
       [485,81,49,944,55],[492,78,42,945,51],[497,76,0,947,0]],
       [1017,236,1064,258],(s,c,h)=>{
         const drape=Math.sin((h+13*c-4*s)*.299)*exp((h-425)/46)*Math.max(c,0)
         return [Math.min(1,Math.max(0,(h-412)/19))*(13-9*s),0,5*drape,1+.42*drape]
       },2.52)
    // Profile, eyes and hair after the angel at the right.
    const head=[
      [417,103,0,924,0],[439,107,39,930,44],[453,101,40,937,46],
      [462,89,45,945,51],[468,83,52,954,56],[472,82,58,962,57],
      [478,78,64,964,63],[485,79,64,965,66],[489,76,63,965,67],
      [494,75,64,967,67],[497,74,66,966,68],[500,73,66,965,68],
      [504,73,65,965,68],[508,73,64,965,69],[513,73,66,966,69],
      [519,73,66,966,69],[525,72,66,966,69],[530,72,65,967,69],
      [534,72,64,969,69],[537,71,64,969,70],[540,71,64,969,70],
      [544,71,65,969,71],[548,71,67,968,72],[552,71,68,967,73],
      [557,71,69,967,73],[562,72,69,966,73],[568,73,70,966,75],
      [574,74,71,966,75],[580,75,71,964,76],[586,75,69,963,74],
      [592,75,66,960,69],[598,77,62,958,63],[604,79,56,956,58],
      [610,82,49,953,53],[616,82,38,951,42],[620,84,24,947,26],
      [623,84,0,944,0]]
    const bust=head.flatMap((row,i)=>{
      if(i===0||i===head.length-1)return [row]
      const steps=Math.ceil((row[0]-head[i-1][0])/2.6)
      return Array.from({length:steps},(_,j)=>row.map((v,a)=>lerp(head[i-1][a],v,(j+1)/steps)))
    })
    shell(80,bust,'profile',(s,c,h,t,i)=>{
      if(i===0||i===bust.length-1)return [0,-4,0,1]
      const face=.392*c-.92*s,q=.392*s+.92*c
      const forward=Math.max(0,face)
      const t0=h-q*3.9
      const u=Math.abs(q),lid=exp((u-.369)/.216)
      const g=(a,b)=>exp((t0-a)/b)
      const brow=5.5*lid*g(550+2*lid,5.9)
      const socket=8*lid*g(541,9.15)
      const eye=6.3*lid*g(537,5.3)
      const line=2.45*lid*g(535+5.59*lid,1.67)
      const cheek=4.63*exp((u-.558)/.204)*g(521,12)
      const nose=exp(q/.159)*(15.23*g(512,8.01)+10.65*g(527,18.5))
      const ala=exp((u-.155)/.08)*6.1*g(511,5.57)
      const nostril=exp((u-.135)/.078)*g(507,2.18)
      const lip=exp(q/.318)*(4.97*g(487,3.49)+4.66*g(495-1.2*exp(q/.16),3.34))
      const mouth=exp(q/.329)*g(491-1.35*lid,1.76)
      const ears=exp((face-.15)/.197)*g(528,18.54)
      const pit=exp((face-.163)/.124)*g(530,12.79)
      const hairline=570+22*forward-38*Math.max(0,-face)-13*(1-forward)+7*Math.sin(t*7)
      const hair=exp((h-hairline)/25)*Math.min(1,(623-h)/7)
      const strand=.5+.5*Math.cos(t*17+(h-568)*.119+Math.sin(5*t))
      const curl=hair*(7.13*strand+2.76*Math.cos(t*9-(h-565)*.13))
      const dr=forward*(brow-socket+eye-line+cheek+nose+ala-2.3*nostril+
        lip-3.43*mouth+9.86*g(471,8.19)*exp(q/.39)+4.98*g(486,21)*exp(q/.51))+14.63*ears-11.01*pit+curl
      const shade=1+.16*c-.13*s-.29*exp((h-457)/14)+
         forward*(.101*brow-.089*socket-.671*line+.042*cheek+.023*nose+
         .041*lip-1.32*mouth-1.24*nostril)+.33*ears-1.35*pit+hair*(strand-.56)*1.41
      const jaw=5.63*g(473,23)*Math.pow(1-forward,2)*Math.min(1,(h-417)/18)
      const chin=g(469,21)*Math.max(0,forward)**2
      return [s*(dr-jaw)-8.7*chin,hair*curl*.28-4-5.87*chin,c*(dr-jaw)-9*c-3.1*chin,
         Math.max(.106,shade)*(.81+.22*Math.min(1,(h-417)/80))]
    },2.09)
  }

  // Irregular fan of long flight feathers. Beyond the coverts there
  // are four distinct tips. Each one changes both outline and depth.
  const featherRows=[
   [198,274,404,984],[219,253,407,982],[253,226,408,979],
   [292,191,414,977],[343,164,416,972],[389,154,413,971],
   [414,152,410,970],[442,166,406,966],[463,191,403,969],
   [487,223,400,968],[513,248,401,965],[537,265,398,966],
   [559,274,395,962],[582,276,393,964],[600,282,388,966],
   [614,293,382,964],[622,309,369,962],[626,331,352,959]]
  const rows=featherRows.flatMap((row,j)=>{
    if(j===0)return [row]
    const div=j===1?2:j<7?3:4
    return Array.from({length:div},(_,i)=>row.map((val,c)=>lerp(featherRows[j-1][c],val,(i+1)/div)))
  })
  const n=40,m=rows.length-1
  const wing=(u,v,rear=0)=>{
    const i=Math.round(v*m),[h,a,b,d]=rows[i]
    const prim=Math.max(0,Math.min(1,(452-h)/63))
    const t=(h-205)/410
    const feather=4*u+.37*Math.sin(3.38*t)*Math.sin(pi*u)
    const fluting=Math.sin(feather*pi)**2
    const secondary=4*u+Math.sin((h-420)/31)*.39
    const scallop=.5+.5*Math.sin(2*pi*secondary)
    const tip=Math.max(0,1-(h-198)/40)*(21-21*fluting+14*(1-u))
    const A0=L?a+49*exp((h-405)/104)-19*exp((h-222)/80)+26*exp((h-547)/48):a-25*exp((h-388)/119)
    const B0=L?b-62*prim*exp((h-214)/160)-15*exp((h-352)/125):b-63*prim*exp((h-212)/147)-16*exp((h-361)/125)
    const spread=lerp(A0,B0,u)+(L?2:-14)*Math.sin(pi*v)+prim*3*fluting
    const y=h+tip+(L?-6*prim:0)+(1-prim)*Math.sin(pi*v)*scallop*11
    const pad=Math.sqrt(Math.max(0,4*u*(1-u)))
    const covert=Math.sin(pi*((h+27*u)/49+.353*Math.abs(Math.cos(pi*secondary))))**2
    const loft=prim*(fluting-.5)*11+(1-prim)*((scallop-.5)*6+11*(covert-.5))
    const turn=-24*(u-.58)-12*Math.sin(2*pi*v)
    const z=d+turn+(L?6+8*prim:-7)+(10*pad+loft)-rear*(21+14*pad)
    const pos=p(spread,y,z)
    if(rear)return [...pos,...marble(.2+.27*u,.9-.74*v,1.23)]
    const [A,B]=registered(spread,y,z)
    const edge=(i===0?.96:1)*(.831+Math.min(1,6*pad)*.169)
    const color=L?wash(lerp01(A,276,334),lerp01(B,196,284),edge*(2.61+.117*loft)):
                  wash(lerp01(A,955,1018),lerp01(B,204,295),edge*(2.27+.112*loft))
    return [...pos,...color]
  }
  k.grid(mat,n,m,(u,v)=>wing(u,v))
  k.grid(mat,n,m,(u,v)=>wing(u,v,1),tint)
  for(const stop of [0,1]){
    const edge=(u,v,r)=>{
      const [x,y,z]=wing(u,v,r)
      return [x,y,z,...marble(.52+.2*u,.17+.7*v,1.66-.53*r)]
    }
    k.grid(mat,n,1,(u,r)=>edge(u,stop,r),tint)
    k.grid(mat,1,m,(r,v)=>edge(stop,v,r),tint)
  }
  if(L)return
  // Projecting sleeve, elbow and closed hand, with their own returns.
  const sleeve=[995,248,1021,272]
  shell(20,[[226,238,0,960,0],[246,236,43,966,57],[264,238,59,978,67],
     [288,241,69,988,69],[315,235,71,991,66],[338,229,72,998,58],
     [358,224,69,998,64],[378,213,61,991,55],[404,206,57,974,64],
     [431,197,61,955,61],[446,187,57,954,57],[456,184,53,944,48],
     [461,175,23,929,24],[462,172,0,926,0]],sleeve,
     (s,c,h,t,i)=>{
        if(i===0||i===13)return [0,0,0,.8]
        const f=Math.sin(8*t+(h-312)/24)
        return [7*s*f,0,6*c*f,.93+.23*f]
     },2.41)
  shell(13,[[305,216,0,1031,0],[315,209,26,1038,23],[327,196,41,1047,31],
    [340,185,49,1052,31],[356,175,44,1051,32],[369,174,38,1049,29],
    [377,178,32,1043,23],[382,182,0,1034,0]],
    [1018,256,1040,276],(s,c,h,t,i)=>{
       const crease=c*exp((h-345)/34)*Math.sin((h-6*s)/2.86)
       return [0,-33,i>0&&i<7?3*crease:0,1+.32*crease]
    },2.46)

  // A series of collars from the right ear down to the shoulder.
  // The high print gives their number and the fall of the sleeve.
  const folds=[
    [[49,443,983],[65,431,1005],[94,426,1024],[127,434,1025],[163,451,997],[181,459,982]],
    [[42,427,996],[58,416,1014],[93,409,1039],[128,417,1041],[158,430,1026],[194,452,993]],
    [[34,410,997],[49,396,1007],[86,386,1045],[122,390,1051],[153,408,1037],[191,441,1006]],
    [[35,391,997],[57,374,1023],[97,368,1048],[123,373,1055],[148,387,1053],[186,424,1016]]
  ]
  const band=(path,radius,gain,stretch=1)=>{
    const n=path.length
    k.grid(mat,(n-1)*4,12,(u,v)=>{
      const t=u*(n-1),a=Math.min(n-2,Math.floor(t)),b=t-a
      const sample=(j,f)=>{
        const p=path[a][j],q=path[a+1][j]
        const r=.5*(q-path[Math.max(a-1,0)][j])
        const s=.5*(path[Math.min(a+2,n-1)][j]-p)
        return p+f*(r+f*(3*(q-p)-s-2*r+f*(2*(p-q)+r+s)))
      }
      const r=radius*Math.min(1.03,.046+u*11,.046+11*(1-u))
      const theta=2*pi*v,c=Math.cos(theta),s=Math.sin(theta)
      const dx=sample(0,b+.01)-sample(0,b-.01),dy=sample(1,b+.01)-sample(1,b-.01)
      const norm=Math.hypot(dx,dy)||1
      const X=sample(0,b)-dy*s*r/norm,H=sample(1,b)+dx*s*r/norm,D=sample(2,b)+stretch*r*c
      const [x,y]=registered(X,H,D)
      return [...p(X,H,D),...wash(lerp01(x,987,1061),lerp01(y,231,267),gain*(.75+.18*s+.29*c))]
    })
  }
  for(const crease of folds)band(crease,8.53,3.31,1.76)
  for(const crease of [
    [[163,367,1041],[184,386,1049],[201,416,1017],[204,446,982],[187,456,952]],
    [[195,360,1043],[234,369,1065],[254,388,1031],[236,421,977],[206,441,944]],
    [[229,345,1061],[265,346,1041],[281,361,1004],[274,388,977],[239,413,959]],
    [[235,338,1059],[259,327,1059],[297,340,1009],[278,369,972]]
  ])band(crease,8.91,2.87,1.19)
  // The fingers on the upturned hand at the folded edge.
  for(let j=0;j<4;j++){
    const h=284+j*13
    band([[147,h,1068],[168,h+4,1081],[192,h+6,1085],[213,h+3,1074],[230,h-4,1056]],6.92,3.31)
  }
  band([[141,321,1066],[147,333,1072],[157,342,1071],[176,348,1054],[185,341,1046]],8.12,3.15)
  // The angel holds a book at the outside of the slab.
  const book=[[1075,255],[1052,255],[1055,287],[1079,289]]
  const corners=[[21,348,1037],[117,351,1034],[121,222,1043],[25,216,1050]]
  const corner=(i,r)=>{
    const [x,h,d]=corners[i]
    return p(x,h,d+3-64*r)
  }
  k.grid(mat,4,5,(u,v)=>{
    const blend=(a,b,c,d)=>lerp(lerp(a,b,u),lerp(d,c,u),v)
    const face=[0,1,2].map(j=>blend(...corners.map(pt=>pt[j])))
    const [x,y]=[0,1].map(j=>blend(...book.map(pt=>pt[j])))
    const high=u===0||u===1||v===0||v===1
    return [...p(face[0],face[1],face[2]+(high?3:0)),...wash(x,y,high?2.9:2.37)]
  })
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    k.grid(mat,1,1,(u,v)=>[...corner(u===0?i:j,v),...marble(.35+.15*u,.49+.2*v,2.38)],tint)
  }
  k.grid(mat,1,1,(u,v)=>[...corner(v===0?u:3-u,1),...marble(.19+.35*u,.23+.46*v,1.55)],tint)
  shell(16,[[197,69,0,1024,0],[201,71,43,1029,26],
     [216,66,58,1043,35],[232,70,51,1054,33],[249,71,46,1056,23],
     [258,65,36,1053,18],[264,73,0,1042,0]],
    [1055,277,1076,287],(s,c,h,t,i)=>[0,-4,-15,.78+.23*c],2.06)
  // Four bent digits support the lower corner of the book. The
  // fingertip on the far side barely clears the rim in the front view.
  for(let j=0;j<4;j++){
    const a=43+17*j,h=[244,254,257,247][j]
    shell(8,[[204,a,0,1052,0],[210,a,9,1065,9],[221,a,10,1072,11],
      [h-9,a+3,9,1073,13],[h-3,a+4,8,1063,12],[h,a+8,0,1055,0]],
      [1058,278,1071,288],(s,c,h,t)=>[0,0,0,1+.25*c-.18*s*s],2.66)
  }
}

// Double course of bent leaves. IMG 6927 resolves the left volutes and
// the two small flowers. The right scrolls and folds are different in
// 3303. Use the calibrated projectors only for the exposed front. The
// wall-facing parts have no independent photograph.
export function viscontiCapital(k,point,x,d,side,neck){
  const L=side<0,pi=Math.PI
  const project=L?plate6927:plate3303
  // The visible silhouette narrows below the two curling leaves. Fold
  // only the obscured return just inside its own contour. In particular
  // the horizontal iron in 6927 must never wrap around a volute.
  const border=L?[[578,188,388],[591,137,436],[608,124,459],[637,104,459],
      [659,105,438],[674,136,432],[705,133,441],[733,139,451],
      [754,156,450],[781,169,425],[815,187,397],[840,199,391]]:
    [[655,905,1020],[662,875,1032],[681,857,1048],[702,861,1057],
     [717,861,1038],[732,861,1036],[752,877,1028],[767,872,1024],
     [780,893,1020],[802,902,1011],[820,902,1011]]
  const fold=(t,a,b)=>t<a?a+.62*(a-t):t>b?b-.62*(t-b):t
  function local(A,B){
    const y=fold(B,border[0][0],border.at(-1)[0])
    for(let j=1;j<border.length;j++){
      const [h,x0,x1]=border[j]
      if(y>h&&j<border.length-1)continue
      const [g,a0,a1]=border[j-1]
      const t=(y-g)/(h-g)
      return [fold(A,lerp(a0,x0,t),lerp(a1,x1,t)),y]
    }
  }
  const face=(u,y,h,gain)=>{
    y+=(neck-2.734)*(3.101-y)/.367
    const pos=point(x+u,y,d+h)
    const row=j=>{
      const r=project[j]
      return (x+u)*r[0]+y*r[1]+(d+Math.abs(h))*r[2]+r[3]
    }
    const [A,B]=local(row(0)/row(2),row(1)/row(2))
    const uv=L?viscontiUV('capL',(A-58)/447,(B-532)/314,gain*3.61):
               viscontiUV('capR',(A-829)/240,(B-622)/208,gain*2.78)
    return [...pos,...uv]
  }
  // Change gradually from the circle of the shaft to the slightly
  // concave square of the abacus. The steps stop inside the red slab.
  const rows=[
    [2.722,.189,2,.98],[2.731,.193,2,1.19],[2.739,.191,2,1.24],
    [2.749,.187,2,.96],[2.772,.19,2,.93],[2.813,.197,2,.86],
    [2.843,.203,2,.82],[2.883,.204,2.14,.82],[2.904,.215,2.17,.79],
    [2.935,.222,2.51,.89],[2.962,.224,2.75,.97],[2.984,.224,2.99,.97],
    [3.018,.223,3.92,.96],[3.038,.226,5.53,1],
    [3.045,.235,6.1,.89],[3.057,.243,7.02,1.02],
    [3.064,.243,8,1.08],[3.068,.234,7.4,.86],
    [3.084,.238,8,1.01],[3.102,.237,8,.79]]
  const orient=L?-.153:.063
  k.grid(mat,64,rows.length-1,(u,v)=>{
    const [y,r,n,gain]=rows[Math.round(v*(rows.length-1))]
    const a=2*pi*u,s=Math.sin(a),c=Math.cos(a),t=Math.max(0,(y-2.811)/.291)
    const l=r/(Math.abs(s)**n+Math.abs(c)**n)**(1/n)
    const ang=a-orient
    const shoulder=.009*Math.cos(4*a)*t
    const flute=.0034*Math.pow(Math.sin(8*ang),2)
    return face((l+shoulder-flute)*s+side*.013*t,y,(l-shoulder-flute)*c-.037*t,gain)
  })

  // Each leaf is continuous through its upright stem, rolled edge and
  // darker underside. The public sides preserve the slight rotation
  // of each capital relative to the overhanging corners.
  for(const second of [true,false]){
    const rows=second?[
      [2.781,.191,.101],[2.835,.206,.186],[2.874,.217,.234],
      [2.92,.232,.296],[2.943,.245,.311],[2.953,.263,.286],
      [2.946,.278,.259],[2.926,.285,.214],[2.905,.281,.171],
      [2.899,.266,.142],[2.903,.243,.079],[2.905,.202,.015]]:[
      [2.738,.186,.153],[2.762,.194,.238],[2.793,.21,.273],
      [2.812,.221,.285],[2.823,.242,.288],[2.82,.252,.254],
      [2.813,.259,.243],[2.799,.257,.225],[2.787,.25,.178],
      [2.785,.237,.107],[2.797,.218,.052],[2.792,.188,.021]]
    for(let j=0;j<8;j++){
      const a=(j+(second?0:.5))*pi/4+orient
      const jewel=(j%2===0&&second)?1:0
      const mesh=(u,v,inner=false)=>{
        const i=Math.round(v*(rows.length-1))
        const [height,r,w]=rows[i]
        const q=2*u-1,angle=a+q*w
        const tip=Math.sin(pi*v),rib=Math.cos(4*pi*q),corner=Math.sin(a*2)**4
        const edge=1-Math.abs(q)**2
        const stem=.0045*rib+.005*edge
        const thick=inner?-.024:.001
        const l=r+tip*(stem+thick+.011*corner+(second?.013:0)*edge)-
          (1-edge)*.025*Math.sin(pi*v)
        const y=height+tip*(.009*rib+.014*edge-.003-.005*corner+.016*jewel)
        const h=l*Math.cos(angle)-.012*tip
        const g=(inner?.74:1.056+.07*rib)*(.98+.129*Math.sin((v-.13)*pi*2))
        return face(l*Math.sin(angle),y,h,g)
      }
      k.grid(mat,12,rows.length-1,(u,v)=>mesh(u,v))
      k.grid(mat,4,rows.length-1,(u,v)=>mesh(u,v,true))
      for(const side of [0,1])k.grid(mat,1,rows.length-1,(t,v)=>mesh(side,v,t))
    }
  }
  // At the corners a round scroll unwinds into a narrow rib. The scroll
  // is attached along its full inner return to the upper bell.
  for(const a of [-1,1])for(const sign of [-1,1]){
    // Wide cheek behind the curled leaf. Close both sides into the
    // main bell and carry the outermost tangent under the top slab.
    const profile=[[2.847,.165,.167,.139,.032],[2.881,.169,.208,.159,.063],
      [2.905,.174,.242,.163,.066],[2.925,.178,.269,.162,.08],
      [2.957,.191,.293,.151,.084],[2.989,.176,.305,.152,.08],
      [3.019,.162,.299,.158,.075],[3.041,.165,.291,.154,.074],
      [3.061,.169,.27,.153,.072],[3.084,.172,.247,.152,.057],
      [3.099,.171,.222,.147,.028]]
    const offset=L?-.022:.009
    k.grid(mat,18,profile.length-1,(u,v)=>{
      const [y,lo,hi,z,r]=profile[Math.round(v*(profile.length-1))]
      const t=2*pi*u
      const skew=.019*Math.cos(t)*Math.sin(v*pi)
      const f=(hi+lo)*.5+.5*(hi-lo)*Math.sin(t)+skew
      return face(a*f+offset,y,sign*(z+r*Math.cos(t)),1.09-.18*Math.sin(t))
    })
    const roll=(u,v)=>{
      const t=v*7.65-2.65
      const radius=lerp(.084,.009,v)
      const y=2.987+radius*Math.sin(t)
      const f=.252+radius*Math.cos(t)
      const phi=2*pi*u
      const h=.181+.023*Math.sin(t*.46)+.044*Math.sin(phi)
      const width=.017*(1.24-.52*v)*Math.cos(phi)
      return face(a*(f+width*Math.cos(t))+offset,y+width*Math.sin(t),sign*h,
        1.091+.154*Math.sin(phi))
    }
    k.grid(mat,10,24,roll)
    // Two rosettes below the block on the left and inward-facing
    // scrolls at the corresponding points of the other support.
    if(L){
      k.grid(mat,30,6,(u,v)=>{
        const t=u*2*pi,R=.049*v
        const petal=(1+.2*Math.cos(t*5))
        const h=.201+.043*(1-v*v)+.022*Math.cos(t*5)*Math.sin(pi*v)
        return face(a*(.136+R*petal*Math.sin(t))-.025,3.04+R*petal*Math.cos(t),sign*h,
                    1+.27*Math.cos(t*5)*Math.sin(pi*v))
      })
    }else{
      k.grid(mat,22,5,(u,v)=>{
        const t=u*7.91-.8,R=.067-u*.056,off=.012*Math.cos(2*pi*v)
        return face(a*(.043+(R+off)*Math.cos(t)),2.987+(R+off)*Math.sin(t),
          sign*(.219+.014*Math.sin(2*pi*v)),1+.235*Math.sin(2*pi*v))
      })
    }
  }
}

// The inscription and both recessed edges are parts of a continuous
// slab. Each arris runs across the face then along the return to the wall.
export function viscontiCase(k,{point,at}){
  const oct=(rows,tag,start,end,top,n)=>{
    // Each row is [height, projection, half span, exposure, source v].
    const count=rows.length-1
    const pick=(j,s)=>{
      const [y,d,r,e,t]=rows[j]
      return [lerp(start,end,s)+(2*s-1)*r,y,d,e,t]
    }
    k.grid(mat,n,count,(u,v)=>{
      const [x,y,d,e,t]=pick(Math.round(v*count),u)
      return [...point(x,y,d),...viscontiUV(tag,u,t,e)]
    })
    for(const s of [0,1]){
      k.grid(mat,5,count,(u,v)=>{
        const [x,y,d,e,t]=pick(Math.round(v*count),s)
        return [...point(x,y,lerp(-.016,d,u)),...(top&&v<=1/count?
          viscontiUV('side',.18+.33*v,.04+.92*u,2.5):
          viscontiUV(tag,(s?.72:.28)+(u-.5)*.33,t,e*(.48+.37*u)))]
      })
    }
    if(!top)return
    k.grid(mat,2,1,(u,v)=>{
      const [x,y,d]=pick(0,u)
      return [...point(x,y,lerp(-.016,d,v)),...viscontiUV('side',.1+.8*u,.1+.7*v,1.92)]
    })
  }
  const [x0,y0]=at(83,240,.973),[x1]=at(418,240,.973)
  const [x2,y2]=at(83,133,.973),[x3]=at(418,133,.973)
  const y1=4.197
  oct([[y1,1.011,.044,2.12,.02],[4.082,1.011,.044,1.64,.11],
       [4.077,1.013,.043,2.81,.14],[4.072,1.012,.043,3.3,.22],
       [4.068,1.006,.039,2.82,.36],[4.067,1.,.036,1.6,.47],
       [4.065,.997,.031,1.1,.51],[4.062,.995,.028,1.71,.59],
       [4.06,.994,.022,2.19,.63],[4.056,.99,.015,2.51,.81],
       [4.054,.98,.007,2.35,.93],[y2,.973,0,1.87,.98]],
       'cornice',x2,x3,true,16)
  k.grid(mat,10,8,(u,v)=>[...point(...at(83+335*u,133+107*v,.973)),
    ...viscontiUV('letters',u,v,1.862)])
  for(const s of [0,1]){
    k.grid(mat,10,5,(u,v)=>{
      const [x,y]=at(s?418:83,133+107*v,.973)
      return [...point(x,y,lerp(-.018,.973,u)),...viscontiUV('side',
        v,.05+.9*Math.abs(((u*5)%2)-1),3.08*(.78+.23*u))]
    })
  }
  oct([[y0,.973,0,1.68,.003],[3.166,.976,.005,1.71,.037],
       [3.16,.983,.01,2.14,.152],[3.156,.986,.012,2.31,.24],
       [3.151,.987,.013,1.69,.345],[3.145,.985,.017,1.33,.48],
       [3.139,.984,.019,1.66,.52],[3.129,.992,.024,2.36,.66],
       [3.121,.991,.025,2.19,.79],[3.112,.984,.021,1.85,.89],
       [3.101,.972,.017,1.71,.992]],'footing',x0,x1,false,16)
  k.grid(mat,4,6,(u,v)=>[...point(lerp(x0-.017,x1+.017,u),3.101,.988*v-.016),
    ...viscontiUV('underside',u,1-v,6.78)])
  // The bar appears in 6927 as a brown-black strip with a distinct
  // top edge. Keep its centre line below the rectangular central joint.
  const metal=[[.013,-.015,.02],[.016,.01,.084],[.012,.016,.21],
    [.007,.016,.33],[-.009,.016,.6],[-.015,.01,.82],[-.015,-.012,.984],
    [-.011,-.016,.68],[.01,-.016,.17],[.013,-.015,.02]]
  k.grid(mat,12,metal.length-1,(u,v)=>{
    const [h,d,t]=metal[Math.round(v*(metal.length-1))]
    return [...point(lerp(supports[0][0],supports[1][0],u),3.085+h,rodDepth+d),
            ...viscontiUV('iron',u,t,5.81)]
  })
}

// Silver-coloured lower lip and red square block from IMG 6926. Carry
// the local grain round the unphotographed sides and underneath the torus.
export function viscontiPlinth(k,point,x,d,side,tag){
  const L=side<0
  const profile=[[.001,.332,.994,1.93],[.008,.337,.978,2.32],
    [.018,.337,.956,2.31],[.03,.334,.931,2.71],
    [.036,.329,.901,2.93],[.041,.314,.887,2.036],[.045,.305,.875,1.51],
    [.051,.302,.868,1.64],[.058,.304,.851,1.88],[.146,.303,.674,2.16],
    [.158,.302,.646,2.1],[.167,.295,.614,1.97],[.17,.29,.597,1.76]]
  const count=profile.length-1
  const face=(i,u,v)=>{
    const [y,r,t,g]=profile[Math.round(v*count)]
    const a=2*u-1
    const [w,h]=[[a,1],[1,-a],[-a,-1],[-1,a]][i]
    const l=r-(Math.abs(a)===1?.002:0)
    const b=L?.45:.479
    return [...point(x+w*l-.013*side,y,d+h*l),...viscontiUV(tag,
      b+.38*a*(r/.318),t,g*(i===0?1:.86))]
  }
  for(let i=0;i<4;i++)k.grid(mat,8,count,(u,v)=>face(i,u,v))
  k.grid(mat,4,4,(u,v)=>[...point(x+(u-.5)*.58-.013*side,.17,d+(v-.5)*.58),
    ...viscontiUV(tag,.09+.792*u,.595+.18*v,1.63)])
}
