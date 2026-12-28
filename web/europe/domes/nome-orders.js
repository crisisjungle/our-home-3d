// SS Nome di Maria. The giant order straddles the joint between the
// sanctuary and each of the two diagonal chapels. Mattis 005 shows the
// three successive orders in one exposure. Keep their mouldings separate.
import { PI, tex } from './stonework.js'
import { pair } from './sanctuary.js'
import { relief } from './carved-relief.js'

const umber=0x58483e,ash=0x847669,pale=0xd1c9bd,bronze=0x735332
// Coordinates in the 500 x 750 registration of Mattis 005. Sample only
// the narrow strip of the *first* return. No lamp or rear order in it.
const strip=(l,t,r,d,gain=1)=>tex('sidelightN',0xffffff,(_,i)=>[
  ((i===0||i===3?l:r)-58)/78,1-((i<2?d:t)-279)/462],gain)

// Profile of the ledge under the blue spandrels. Each course has its own
// front face and a solid return. The undersides are in deep shade.
function returnCornice(b,x,z,s){
  const lip=(u,v)=>[x-u,s*(z-v*.5)]
  for(const [a,c,d,w,t,f] of [
    [7.08,7.164,.123,.43,368,376],[7.164,7.234,.156,.466,363,368],
    [7.234,7.421,.094,.411,353,363],[7.421,7.473,.136,.46,350,353],
    [7.473,7.962,.06,.402,322,348],[7.962,8.03,.12,.476,319,322],
    [8.03,8.101,.168,.514,315,319],[8.101,8.21,.243,.632,309,315],
    [8.21,8.279,.208,.591,304,309],[8.279,8.351,.312,.781,299,304],
    [8.351,8.459,.355,.856,292,299],[8.459,8.504,.398,.918,288,292],
    [8.504,8.592,.448,.989,281,288],
  ]){
    const [u,v]=lip(d,w),h=c-a
    const outer=Math.min(z+w*.5,2.854),span=outer-s*v
    b.box(x+.152-d*.5,(a+c)*.5,s*(outer-span*.5),.304+d,h,span,ash)
    b.wall(u-.002,a,s*(outer-span*.5),span,h,strip(69,t,84,f,.948))
    b.surface([[u,a,v],[.53,a,v],[.53,c,v],[u,c,v]],strip(69,t,84,f,.564))
  }
}

// The thin abacus, recessed shaft and paired volutes are readable on both
// sides of the main pier in Sixtus's wider image. The rear face is hidden.
function minorOrder(b,x,z,s){
  const shaft=strip(68,432,80,606,.507)
  b.box(x+.172,3.692,s*z,.342,5.012,.403,0x706f68)
  b.wall(x-.004,1.21,s*z,.408,4.985,shaft)
  for(const t of pair){
    const u=s*z+t*.204
    b.surface([[x-.004,1.21,u],[x+.421,1.21,u],[x+.421,6.195,u],
      [x-.004,6.195,u]],strip(68,432,80,606,.375))
  }
  b.box(x+.111,.594,s*z,.44,1.195,.484,ash)
  for(const [y,t,w,d,m] of [
    [1.148,.045,.565,.159,umber],[1.193,.052,.58,.147,pale],
    [1.245,.029,.484,.088,ash],[6.164,.045,.461,.04,umber],
    [6.209,.032,.49,.073,pale],[6.242,.773,.377,.02,bronze],
    [7.015,.084,.54,.111,ash]
  ])b.box(x+.133-d*.5,y+t*.5,s*z,.266+d,t,w,m)
  const levels=[[6.239,.426,.066,419],[6.393,.43,.107,411],
    [6.524,.481,.127,402],[6.721,.576,.177,391],[6.91,.595,.181,381],[7.041,.517,.125,375]]
  for(let j=1;j<levels.length;j++){
    const [lo,a,u,t]=levels[j-1],[hi,c,v,f]=levels[j]
    const row=(y,w,d)=>[[x+.246,y,s*z-w*.5],[x-d,y,s*z-w*.5],
      [x-d,y,s*z+w*.5],[x+.246,y,s*z+w*.5]]
    const A=row(lo,a,u),B=row(hi,c,v)
    for(let i=0;i<3;i++)b.surface([A[i],A[i+1],B[i+1],B[i]],
      i===1?strip(68,f,93,t,1.028):strip(73,f,84,t,.66))
  }
  for(const t of pair){
    const u=s*z+.171*t
    const scroll=tex('sidelightN',0xfff3da,([,v,w])=>[
      (26.7+(w-u)*53)/78,1-(106.8-(v-6.818)*54)/462])
    b.disc(x-.193,6.818,u,.113,.11,scroll,16)
  }
}

function eagle(b){
  const rows=[[132,116,123],[157,93,135],[177,102,118],[192,78,134],
    [203,45,199],[211,28,205],[231,35,223],[244,54,220],[254,93,181],
    [266,113,159],[277,100,166],[292,123,161],[319,132,149],[331,138,143]]
  relief(b,tex('eagleN'),[224,425],rows,[-.044,2.168,0],[126,331],.00525,.154,0x302522,.76,.18)
  const cross=[[43,131,139],[53,123,146],[58,111,153],[66,105,171],
    [74,100,176],[81,108,166],[88,117,158],[97,127,150],[104,134,144]]
  relief(b,tex('eagleN'),[224,425],cross,[-.027,3.288,0],[138,104],.00489,.035,bronze,.969)
}

export function nomePiers(b,s){
  // The faceted pilaster looks towards the crossing. Its two exposed
  // edges belong to the same stone, not two independent gilded frames.
  b.frame(-.586,s*3.432,s*PI/8,()=>{
    const z=0,base=1.236,top=10.735,w=1.141
    b.box(.302,6.549,z,.589,13.106,w,0x837465)
    const shaft=tex('redN',0xfffbff,([,,u],i)=>[.5+u/w,i<2?.006:.994])
    const rows=[[base,.423],[2.24,.529],[3.33,.641],[5.23,.857],[8.3,.996],[top,.878]]
    for(let i=1;i<rows.length;i++){
      const [lo,g]=rows[i-1],[hi,k]=rows[i]
      // Daylight falls from the high central drum. Attenuate at the foot
      // of the pier, behind the bronze eagles, and just below the abacus.
      const face=tex('redN',0xffffff,([,y,u])=>[.5+u/w,.006+.988*(y-base)/(top-base)])
      face.vertex=([,,u],j)=>{
        const value=(j<2?g:k)*(1-.05*s*u)
        return [value*.987,value*.974,value]
      }
      b.wall(-.004,lo,z,w,hi-lo,face)
    }
    for(const t of pair)b.frame(.139,t*(w/2+.002),t*PI/2,()=>{
      b.wall(0,base,0,.297,top-base,shaft,.473)
    })
    for(const [a,c,p,q,m] of [
      [-.01,.788,.054,1.177,umber],[.788,.891,.085,1.223,bronze],
      [.891,.981,.059,1.182,ash],[.981,1.048,.088,1.217,umber],
      [1.048,1.125,.109,1.236,bronze],[1.125,1.175,.141,1.334,ash],
      [1.175,1.236,.145,1.345,pale],[10.627,10.674,.034,1.169,umber],
      [10.674,10.736,.097,1.257,ash],[10.736,10.776,.081,1.212,0x524944],
      [12.179,12.253,.176,1.478,umber],[12.253,12.363,.193,1.516,pale],
      [12.363,12.447,.167,1.43,ash],[12.447,13.095,.082,1.28,0xc1b9aa]
    ])b.box(.163-p*.5,(a+c)*.5,z,.326+p,c-a,q,m)
    const cap=tex('pillarN',0xfffbff,null,.803)
    const capital=[[10.764,.564,.041,0],[10.943,.573,.071,.111],
      [11.214,.591,.169,.308],[11.42,.582,.139,.463],[11.73,.656,.198,.672],
      [11.896,.693,.223,.794],[12.107,.721,.178,.947],[12.191,.705,.159,.998]]
    const point=([y,r,d,v],t)=>{
      const s=t*2-1,lobes=Math.cos(PI*(v<.45?4:3)*s)
      return [[-d+(.074+.027*lobes)*s*s+.026*lobes,y,z+s*r],[t,v]]
    }
    for(let j=1;j<capital.length;j++){
      const a=capital[j-1],c=capital[j]
      for(let i=0;i<24;i++){
        const pts=[point(a,i/24),point(a,(i+1)/24),point(c,(i+1)/24),point(c,i/24)]
        b.surface(pts.map(p=>p[0]),cap,pts.map(p=>p[1]))
      }
      for(const k of [0,1]){
        const [p]=point(a,k),[q]=point(c,k)
        b.surface([p,q,[.232,q[1],q[2]],[.232,p[1],p[2]]],bronze)
      }
    }
    eagle(b)
  })
  minorOrder(b,-.362,2.697,s)
  returnCornice(b,-.243,2.682,s)
  b.box(-.164,8.859,s*2.726,.33,.54,.346,ash)
  b.wall(-.333,8.58,s*2.726,.349,.543,tex('redN',0xb4b9bd,null,.872))
}

export const choirOpening={radius:1.342,spring:5.276}
// A smaller arched front in front of the deeper, wider chapel vault.
export function choirScreen(b){
  const {radius:r,spring}=choirOpening
  const h=spring+r+.533
  const panel=tex('triumphN',0xf0eeff,([,y,z])=>[
    (249+z*154/r)/500,1-Math.max(124,257-131*(y-spring)/r)/333],.612)
  for(let i=0;i<36;i++){
    const p=k=>[-.242,spring+r*Math.sin(k*PI/36),r*Math.cos(k*PI/36)]
    const a=p(i),c=p(i+1)
    b.surface([a,c,[c[0],h,c[2]],[a[0],h,a[2]]],panel)
  }
  for(const [d,w,t,m] of [[.036,.045,.081,ash],[.09,.056,.091,pale],
    [.156,.071,.066,panel],[.213,.043,.054,bronze],[.266,.06,.053,panel]]){
    b.ring(-.245,spring,0,r+d,r+d,w,t,m,36,0,PI)
  }
  b.box(-.242,6.993,0,.118,.317,3.314,0x847b76)
  for(const s of pair){
    const z=s*(r+.21)
    b.wall(-.171,0,z,.43,spring,strip(67,430,77,549,.442))
    b.box(-.182,spring-.038,s*(r+.069),.178,.151,.183,ash)
    b.wall(-.248,spring,s*(r+.269),.544,h-spring,panel)
    minorOrder(b,-.349,r+.376,s)
  }
}

// The presence of both green flanks AND the gilt pendant between them is
// clear in Mattis 006 and in the strongly side-lit fc05. In plan this is
// a chamfer between two returns. Keep the lower order separate from the
// wider entablature above. Its exact depth is less certain than its width.
export function nomeReturn(b,s,r,cut,spring,impost){
  const x=1.745,z=2.474,w=1.462,a=1.118
  const end=w*.5,dx=end*Math.sin(a),dz=end*Math.cos(a)
  const outline=[[0,r],[x-dx,z+dz],[x+dx,z-dz],[cut,r]]
  for(let i=1;i<outline.length;i++){
    const [u,v]=outline[i-1],[q,t]=outline[i]
    const side=(lo,hi,l,p,m)=>{
      const pt=(j,h,k)=>[j?q:u,h,s*(k?r:j?t:v)]
      b.surface([pt(0,lo,l),pt(1,lo,l),pt(1,hi,p),pt(0,hi,p)],m)
    }
    // The return meets the back of the conch at its split courses.
    // Use the same seam vertices there even when their colour is alike.
    const beds=[-.012,0,1.264,5.568,6.929,impost]
    for(let j=1;j<beds.length;j++){
      side(beds[j-1],beds[j],false,false,tex('malachiteN',0xd7c8b7,null,.662))
    }
    side(impost,impost+.045,false,true,0x514436)
    side(impost+.045,spring+.101,true,true,tex('redN',0x847268,null,.59))
    // Projecting underside with a darker valley between the two cornices.
    for(const [y,t,d,m] of [[8.048,.043,.071,ash],[8.091,.054,.099,umber],
      [8.145,.141,.126,ash],[8.286,.036,.158,bronze],[8.322,.176,.176,0xae9681],
      [8.498,.082,.212,ash]]){
      b.box((u+q)/2,y+t*.5,s*(r-d/2),q-u+.003,t,d,m)
    }
  }
  b.frame(x,z*s,s*a,()=>{
    const marble=tex('malachiteN',0xe7e4e1,null,.88)
    const green=(l,r)=>tex('gloriaN',0xffffff,(_,i)=>[
      (i===0||i===3?l:r)/500,1-(i<2?403:291)/635])
    const stone=tex('redN',0xb29e81,null,.458)
    b.box(.097,2.681,0,.198,5.342,w,marble)
    // No people, hanging lights or flowers baked onto the sides.
    for(const t of pair){
      const outside=t*s>0
      b.box(-.026,2.687,.529*t,.044,5.21,.4,0x565644)
      b.wall(-.051,.246,.529*t,.401,5.041,outside?green(9,21):green(50,64),.935)
    }
    b.wall(-.017,.296,0,.664,5.013,stone)
    for(const t of pair){
      b.box(-.057,2.706,t*.321,.021,4.947,.018,0x655840)
    }
    const front=tex('gloriaN',0xffffff,([,,u],i)=>[
      (37-u*s*44.1)/500,1-(i<2?282:225)/635])
    b.wall(-.068,5.278,0,w,.744,front,1.102)
    // Raking steps follow the sides of the pilaster up to the conch.
    const profile=[[5.975,6.063,.089,226,218],[6.063,6.167,.104,218,211],
      [6.167,6.21,.148,211,208],[6.21,6.265,.154,208,203],
      [6.265,6.339,.11,203,197],[6.339,6.805,.054,197,160],
      [6.805,6.891,.111,161,154],[6.891,6.979,.169,154,148],
      [6.979,7.199,.251,148,131],[7.199,7.277,.294,131,125],
      [7.277,7.331,.327,125,121],[7.331,impost,.346,121,115]]
    for(const [y,h,d,v,f] of profile){
      const width=w+.23*d
      b.box(.056-d*.5,(h+y)/2,0,.112+d,h-y,width,0x655447)
      const face=tex('gloriaN',0xfffefb,([,,u],i)=>[
        (38-u*s*28)/500,1-(i<2?v:f)/635],1.028)
      b.wall(-d-.001,y,0,width,h-y,face)
    }
    // Small mask, hanging leaves and tip. The pendent is narrow at its
    // base and widens around the face. Give the flanks their own reveal.
    const rows=[[282,35,41],[285,30,46],[294,28,49],[303,27,48],
      [311,30,45],[316,34,42],[322,32,44],[327,29,47],[337,32,43],
      [343,30,47],[352,33,43],[361,30,46],[368,32,44],[377,31,45],
      [386,32,44],[396,34,43],[402,37,40]]
    const p=(row,t)=>{
      const [v,l,r]=row,u=l+(r-l)*t
      return [[-.024-.086*Math.sin(t*PI),5.247-(v-282)*.01291,(38-u)*.0221*s],[u/500,1-v/635]]
    }
    for(let j=1;j<rows.length;j++)for(let i=0;i<6;i++){
      const q=[p(rows[j-1],i/6),p(rows[j-1],(i+1)/6),p(rows[j],(i+1)/6),p(rows[j],i/6)]
      b.surface(q.map(t=>t[0]),tex('gloriaN'),q.map(t=>t[1]),1.158)
    }
  })
}
