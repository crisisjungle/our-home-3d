// The detached pair of scrolls below the lower flying arches. The visible
// outline follows Daniel Case's near curl, and the return, eye and long
// central leaf follow Moser d. Coordinates in metres along and across the
// pendent stalk. The depth of the grooves and hidden back are inferred.
import {TAU,marble,lintel,trim,CARVE,PENDANT} from './stone.js'
import stone from './ridge-tiles.json' with {type:'json'}
import {leafSurface} from './screen-relief.js'

const sin=Math.sin,cos=Math.cos,sides=[-1,1]
const shadow=0x938372,shell=0xc6b9aa,cream=0xddcdb9,vein=0xece3d9
const p=(a,w,h)=>[.75471*a+.65606*w,-.65606*a+.75471*w,h]
const root=.255,offset=.173
const lens=[[-1,.02],[-.818,.294],[-.393,.607],[-.147,.813],[0,.976],
  [.218,.682],[.628,.527],[.946,.29],[1,.02],[.536,-.398],[0,-.592],[-.706,-.28]]

// A blade has a central arris, a return lip, and a rounded free tip. Keep
// the thin, turned edge in profile when walking under the stone.
function vane(b,line,d,col){
  const sections=b.level===2?lens:[lens[0],lens[2],lens[4],lens[6],lens[8],lens[10]]
  if(b.level===2){
    const samples=[line[0]]
    for(let j=1;j<line.length;j++){
      const a=line[Math.max(0,j-2)],b=line[j-1],c=line[j],d=line[Math.min(j+1,line.length-1)]
      samples.push(b.map((v,k)=>.5625*(v+c[k])-.0625*(a[k]+d[k])),c)
    }
    line=samples
  }
  b.skin(line.map(([a,w,h,r,t],i)=>{
    const x=line[Math.max(0,i-1)],y=line[Math.min(i+1,line.length-1)]
    const v=y[1]-x[1],u=y[0]-x[0],k=r/(Math.hypot(v,u)||1)
    const row=sections.map(([l,z])=>p(a-v*k*l,w+u*k*l,d*(h+t*z)))
    return d<0?row.reverse():row
  }),col,CARVE)
}

function stalk(b){
  const n=b.level===2?30:12
  // A continuous neck inside the cusp. The open face of each whorl is
  // clear of this core. The return of the acorn falls below the two fans.
  const profile=[[-.251,.029,.09],[-.171,.049,.138],[-.081,.096,.146],[.044,.103,.168],
    [.109,.097,.176],[.198,.084,.18],[.307,.064,.177],[.368,.086,.151],
    [.43,.115,.129],[.516,.134,.128],[.591,.143,.123],[.689,.116,.096],
    [.754,.081,.068],[.794,.027,.024],[.801,0,0]]
  b.skin(profile.map(([a,w,h])=>Array.from({length:n},(_,i)=>{
    const t=-TAU*i/n,r=1+.036*cos(6*t+a*3)
    return p(a,w*cos(t)*r,h*sin(t)*r)
  })),shell,CARVE)
  for(const d of sides){
    for(let i=-1;i<=1;i++){
      const edge=i===0
      vane(b,[[.357,i*.053,.089,.011,.01],[.436,i*.068,.107,.041,.026],
        [.527,i*.086,.116,.053,.029],[.61,i*.092,.118,.061,.032],
        [.709,i*.068,.089,.051,.029],[.763,i*.047,.049,.031,.018],
        [.796,i*.01,.021,.005,.002]],d,edge?marble:cream)
      if(b.level!==2)continue
      for(const s of sides){
        const at=(a,w,h)=>p(a,i*w+s*.017,d*h)
        b.sweep([at(.467,.066,.125),at(.584,.094,.141),at(.65,.075,.128),
          at(.704,.063,.112),at(.754,.043,.079)],[.001,.006,.007,.004,.001],lintel,CARVE,5,1)
      }
    }
    for(const s of sides){
      const blade=rows=>vane(b,rows.map(([x,y,...v])=>[x,s*y,...v]),d,marble)
      blade([[-.058,.027,.132,.007,.009],[.007,.071,.153,.024,.018],
        [.102,.087,.181,.042,.028],[.179,.054,.19,.051,.032],
        [.205,.025,.175,.019,.011],[.194,.009,.144,.001,.002]])
      blade([[.14,.04,.164,.016,.006],[.219,.022,.197,.044,.032],
        [.315,.034,.214,.049,.037],[.364,.081,.215,.039,.028],
        [.392,.115,.173,.017,.017],[.376,.119,.161,.002,.002]])
    }
    vane(b,[[-.081,0,.132,.007,.003],[.073,0,.172,.028,.014],
      [.22,0,.202,.038,.026],[.326,0,.215,.034,.027],[.41,0,.182,.026,.02],
      [.438,0,.154,.005,.007]],d,trim)
  }
}

// Angular stations, radii and setbacks of the outer flange. The hanging
// end is broader than the turned lip just above the eye. A narrow slot
// remains open above the centre of the volute.
const fan=[[-1.789,.097],[-1.343,.116],[-.86,.162],[-.387,.218],[-.088,.242],
  [.271,.244],[.673,.227],[1.157,.193],[1.648,.168],[2.127,.147],
  [2.569,.131],[2.995,.11],[3.336,.093],[3.572,.071]]
function scroll(b,s,cut,north){
  const high=b.level===2
  const at=(t,r,z)=>[root+r*cos(t),s*(offset+r*sin(t)),z]
  const a=(t,r,z)=>p(...at(t,r,z))
  if(north){
    const n=high?18:10
    const eye=[]
    for(const [z,r] of [[-.103,.003],[-.1,.046],[-.062,.082],[0,.095],[.062,.082],[.1,.046],[.103,.003]])
      eye.push(Array.from({length:n},(_,i)=>a(i*TAU/n,r,z)))
    b.skin(eye,shadow,CARVE)
  }
  const depth=t=>.169+.023*cos(1.27*t-.41)
  const outer=t=>{
    const i=fan.findIndex(row=>row[0]>=t)
    if(i<1)return i?fan.at(-1)[1]:fan[0][1]
    const [l,x]=fan[i-1],[u,y]=fan[i]
    return x+(y-x)*(t-l)/(u-l)
  }
  const inner=t=>.078+.011*cos(t+1.02)
  const n=high?44:20
  // Carve a continuous inner wall and join the two faces of the scroll.
  // The lip rolls inwards at the far end, leaving a free curl below.
  const rows=Array.from({length:n+1},(_,j)=>{
    const t=fan[0][0]+(fan.at(-1)[0]-fan[0][0])*j/n
    const r=outer(t),h=depth(t),q=Math.min(inner(t),r-.011)
    const rim=d=>[[q-.003,.52],[q,.824],[q+(r-q)*.38,1],[r,.853],[r*1.028,.573],[r,.18]]
      .map(([l,v])=>a(t,l,d*v*h))
    return rim(-s).concat(rim(s).reverse())
  })
  b.skin(rows,shell,CARVE)
  for(const row of [rows[0],rows.at(-1)])for(let i=0;i<5;i++)
    b.face(row[i],row[i+1],row[10-i],row[11-i],marble,CARVE)
  for(const d of sides){
    const coil=(t,r,h)=>a(t,r,d*h)
    // The shadowed throat is stone with a drilled return. Keep the
    // deepest part of the eye recessed by the same amount on both faces.
    const spiral=[],radii=[]
    for(let j=0;j<=n;j++){
      const f=j/n,t=3.572-5.83*f,r=.085-.078*f
      spiral.push(coil(t,r,.091+.079*f))
      radii.push(.035-.01*f-.025*f**7)
    }
    b.sweep(spiral,radii,shadow,CARVE,high?10:6,1)
    const pts=high?22:11,lip=[],rad=[]
    for(let j=0;j<=pts;j++){
      const f=j/pts,t=-1.44+4.89*f
      lip.push(coil(t,inner(t)+.008,depth(t)*.766))
      rad.push(.001+.009*sin(f*TAU*.5))
    }
    b.sweep(lip,rad,cream,CARVE,high?7:4,1)
    const blades=cut?[-.744,-.381,-.083,.282,.607,.914,1.233,1.55,1.901,2.214,2.57,2.928,3.286]:
      [-.72,-.406,-.026,.312,.562,.827,1.141,1.453,1.78,2.048,2.327,2.633,2.912,3.222]
    for(const [j,t] of blades.entries()){
      const r=outer(t),m=depth(t),k=Math.min(1,r/.176),width=k*(cut?.052:.046)
      const turn=(h,f,v,w,z)=>[...at(t+h,r*f,m*v),width*w,z*k]
      const rows=[turn(-.62,.54,.854,.109,.002),turn(-.485,.621,1.041,.672,.017),
        turn(-.279,.75,1.135,.931,.028),turn(-.086,.931,1.116,1,.028),
        turn(.041,1.065,1.044,cut?.813:.889,.024),turn(.101,1.096,.967,.623,.023),
        turn(.134,cut?1.115:1.095,.894,.382,.017),turn(.15,1.078,.826,.102,.003)]
      vane(b,rows,d,j%3?marble:cream)
      if(!high)continue
      // A smaller lobe follows the same midrib, returning into the
      // concave bed at a different angle on the darker, worn examples.
      vane(b,[turn(-.462,.621,1.034,.023,.003),turn(-.32,.824,1.136,.476,.015),
        turn(-.287,1.004,1.039,.628,.024),turn(-.247,1.051,.97,.415,.021),
        turn(-.181,1.063,.91,.222,.008),turn(-.135,1.012,.881,.034,.002)],d,lintel)
      const line=rows.slice(0,6).map(([x,y,h,w,z])=>p(x,y,d*(h+.855*z)))
      b.sweep(line,[.001,.005,.006,.004,.003,.001],vein,CARVE,4,1)
    }
  }
}

function northScroll(b,cut){
  const key=cut?'firstCurl':'nextCurl'
  const [u,v]=stone.curl[key],[x0,y0,w,h]=stone.tags[key]
  const clip=t=>Math.max(0,Math.min(1,t))
  for(let j=0;j<b.p.length;j+=3){
    const x=b.p[j],y=b.p[j+1],z=Math.abs(b.p[j+2])
    const project=([c,l,r,d,q,s])=>c+x*l+y*r+z*(d+x*q+y*s)
    const a=project(u),t=project(v)
    const f=clip((z-.053)*9.6)*clip(16*Math.min(a,t,1-a,1-t))
    b.uv[j]=(x0+.5+(w-1)*clip(a))/2048
    b.uv[j+1]=(y0+.5+(h-1)*(1-clip(t)))/4096
    b.uv[j+2]=PENDANT+.38*f
    // Allow direct sunlight to reveal the projecting lip, retaining
    // only the dark material in the recessed eyes on the reverse.
    const k=(cut?.76:.36)+(cut?.24:.41)*f
    for(let n=j;n<j+3;n++)b.c[n]=Math.round(b.c[n]*k)
  }
}

export function hangingLeaf(b,cut=false,north=false){
  stalk(b)
  for(const s of sides)scroll(b,s,cut,north)
  if(north)northScroll(b,cut)
  else if(b.level===2)leafSurface(b)
}
