// Finestrone della Raza. Coordinates on the outside face, +X towards
// the north, Y from the sill, in metres. The inner and outer builders
// share the same centre lines. The profile and colour change by side.
// Measurements from the rectified Chor 4 and Chorrosette 1 negatives.
// See scripts/europe/ambulatory/viscontiExterior.py and CREDITS.txt.
import opening from '../inside/ambulatory/opening.json' with {type:'json'}
const turn=Math.PI*2,mix=(a,b,t)=>a+(b-a)*t
const steps=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
export const centre=18.228,half=opening.width/2,bottom=opening.sill,pitch=half/6
const cosine=(n,r,s)=>steps(n,t=>[r*Math.cos(t*turn),s*Math.sin(t*turn)])
const point=([x,y],c,s,u=0,v=0)=>[u+c*x-s*y,v+s*x+c*y]
const arc=(n,pts)=>{
  const a=[pts[0]]
  for(let k=0;k<pts.length-1;k+=3){
    const [p,q,r,s]=pts.slice(k,k+4)
    for(let j=1;j<=n;j++){
      const t=j/n,d=1-t
      a.push(p.map((x,i)=>x*d*d*d+3*q[i]*t*d*d+3*r[i]*d*t*t+s[i]*t*t*t))
    }
  }
  return a
}
// Circular lancet. Its two centres lie on the impost line.
function lance(n,r,h){
  const R=(h*h+r*r)/(2*r)
  return steps(n,t=>{
    const x=t*2-1
    return [r*x,Math.sqrt(Math.max(0,R*R-(Math.abs(x)*r+R-r)**2))]
  })
}
// V20 wheel, four equal quatrefoils and eight paired mouchettes.
// Each mouchette turns back into its own spandrel, short of the sun.
function wheel(rib,l){
  const N=[7,12,21][l],circle=(x,y,r,n=2*N)=>cosine(n,r,r).map(([u,v])=>[x+u,y+v])
  rib(circle(0,centre,3.862,6*N),.086,.216,2)
  rib(circle(0,centre,1.591,4*N),.086,.201,2)
  if(l){
    rib(circle(0,centre,1.498,4*N),.029,.121,0)
    rib(circle(0,centre,3.948,6*N),.034,.123,0)
  }
  for(let i=0;i<4;i++){
    const a=i*turn/4,c=Math.cos(a),s=Math.sin(a)
    const place=P=>P.map(p=>point(p,c,s,0,centre))
    const ring=(cx,cy,r,n)=>place(circle(cx,cy,r,n))
    rib(ring(0,2.704,1.123,4*N),.069,.19,2)
    if(!l)continue
    rib(ring(0,2.704,1.046,4*N),.022,.102,0)
    for(let j=0;j<4;j++){
      const b=turn*j/4,cb=Math.cos(b),sb=Math.sin(b)
      const path=arc(l===2?7:4,[
        [.032,-.019],[.037,.096],[.096,.126],[.177,.169],
        [.33,.281],[.367,.464],[.624,.464],
        [.862,.464],[1.053,.252],[1.053,0],
        [1.053,-.252],[.866,-.464],[.624,-.464],
        [.367,-.464],[.33,-.281],[.177,-.169],
        [.096,-.126],[.037,-.096],[.032,.019]])
      rib(place(path.map(p=>point(p,cb,sb,0,2.704))),.044,.138,1)
      if(l===2){
        const slit=arc(4,[[.049,0],[.076,-.055],[.154,-.074],[.223,0],[.154,.074],[.076,.055],[.049,0]])
        rib(place(slit.map(p=>point(p,cb,sb,0,2.704))),.019,.134,0)
      }
    }
    const stylus=coords=>arc(l===2?9:5,coords.map(([x,y])=>[(x-400)*.01,(400-y)*.01]))
    // The fourfold pattern across the diagonals is reflected, not rotated.
    for(const sign of [1,-1]){
      const mirrored=q=>place(sign===1?q:q.map(([x,y])=>[-y,-x]))
      const outer=stylus([[348,240],[287,265],[215,234],[194,171],
        [178,121],[202,64],[235,66],[288,68],[298,138],[252,150]])
      const inside=stylus([[285,171],[248,124],[191,173],[220,218]])
      rib(mirrored(outer),.043,.157,1)
      rib(mirrored(inside),.032,.121,1)
    }
    rib(ring(-2.448,2.448,.353,2*N),.035,.13,1)
  }
}
function cusps(rib,l){
  const n=l===2?8:5
  function arch(x,y,r,h,w,d,kind,trefoil=false){
    rib(lance(n*2,r,h).map(([u,v])=>[x+u,y+v]),w,d,kind)
    if(l&&trefoil)for(const s of [-1,1]){
      const P=arc(n,[[.995,.12],[.997,.37],[.693,.457],[.396,.416],
        [.54,.597],[.467,.751],[0,.957]])
      rib(P.map(([a,b])=>[x+s*r*a,y+h*b]),.024,d*.69,0)
    }
  }
  for(let i=0;i<12;i++){
    const x=(i-5.5)*pitch
    if(i<4||i>=8)arch(x,4.79,pitch/2,.721,.039,.133,1,true)
    arch(x,i<4||i>=8?12.902:12.,pitch/2,i<4||i>=8?.769:.912,.043,.129,1,true)
  }
  for(const s of [-1,1]){
    const path=a=>arc(n,a).map(([x,y])=>[s*x,y])
    // Two pointed openings beneath the lowest large roundel.
    const x=pitch*s
    arch(x,12.018,pitch,2.363,.052,.191,2)
    for(const sign of [-1,1]){
      const arm=arc(n,[[.789,.987],[.29,.674],[.003,1.13],[0,1.251],
        [0,1.13],[.29,.674],[.789,.987]])
      rib(arm.slice(0,n+1).map(([a,b])=>[x+sign*a,12+b]),.032,.121,1)
      rib(arc(n,[[.788,1.08],[.748,1.412],[.598,1.651],[.247,1.598],
        [.48,1.922],[.196,2.109],[0,2.246]]).map(([a,b])=>[x+sign*a,12+b]),.032,.14,1)
    }
    // Two outer bays contain the reliefs, including the Annunciation.
    for(const i of [3,5]){
      const x=i*s*pitch
      arch(x,13.438,pitch,i===3?1.824:3.41,.064,.201,2)
      const spring=arc(n,[[-1,.252],[-.37,-.068],[.37,-.068],[1,.252]])
      rib(spring.map(([u,v])=>[x+pitch*u,13.741+v]),.055,.168,1)
      if(!l)continue
      const dy=i===3?0:1.407
      for(const sign of [-1,1]){
        const dx=i===3?0:.376
        const q=arc(n,[[.724,.208-dx],[.672,.633],[.482,.891],[.235,.822],
          [.472,1.144],[.144,1.313],[0,1.489]])
        rib(q.map(([u,v])=>[x+sign*u,14.012+dy+v]),.034,.106,1)
        if(i===5){
          rib(arc(n,[[.013,.045],[.231,.373],[.636,.305],[.722,-.111]])
            .map(([u,v])=>[x+sign*u,15.914+v]),.03,.109,1)
        }
      }
    }
    if(!l)continue
    // The small roundel outside the diagonal scrolls does not repeat
    // above the angel. Its lower return tapers to a narrow pointed leaf.
    const side=path([[3.842,18.619],[4.136,18.569],[4.421,18.406],[4.436,17.902],
      [4.452,17.401],[4.341,17.154],[4.018,16.908]])
    rib(side,.045,.183,1)
    rib(path([[3.777,18.902],[4.069,18.752],[4.301,18.46],[4.358,18.117]]),.034,.138,1)
    rib(path([[1.788,21.954],[1.392,22.168],[.758,22.611],[.428,22.426],
      [.512,22.051],[1.021,22.149],[1.655,21.834]]),.046,.149,1)
    rib(path([[3.23,14.375],[3.172,15.382],[3.147,16.199],[3.978,16.913]]),.066,.211,2)
    rib(path([[2.459,15.25],[2.579,15.546],[2.945,15.68],[3.184,15.424]]),.034,.111,1)
  }
}
function gables(rib,l){
  const n=[4,7,11][l]
  for(const i of [-5,-3,3,5]){
    const x=i*pitch
    const member=(a,r,d,k)=>rib(a.map(([u,v])=>[x+u,v]),r,d,k)
    const crownHeight=6.198
    member(cosine(4*n,.566,.557).map(([u,v])=>[u,crownHeight+v]),.036,.113,1)
    for(const s of [-1,1]){
      const side=(a,r,d,k)=>member(a.map(([u,v])=>[u*s,v]),r,d,k)
      side(arc(n,[[pitch,4.811],[.799,5.942],[.306,7.317],[0,8.282]]),.065,.207,2)
      side(arc(n,[[.533,6.119],[.601,6.652],[.081,6.81],[0,7.193],
        [.003,7.553],[.237,7.457],[.169,7.288]]),.039,.127,1)
      if(!l)continue
      side(arc(n,[[.051,5.185],[.092,5.366],[.216,5.499],[.366,5.695]]),.024,.083,0)
      // Crockets grow out of the raking moulding and return towards it.
      for(const [a,b]of [[.592,6.35],[.403,6.944],[.221,7.553]]){
        side(arc(5,[[a-.017,b-.205],[a+.071,b-.113],[a+.255,b+.096],[a+.109,b+.119],
          [a-.012,b+.139],[a+.039,b+.062],[a+.087,b+.013]]),.031,.231,1)
      }
      side([[0,8.884],[.297,8.943]],.047,.176,1)
      side(arc(n,[[.059,8.759],[.17,8.841],[.415,8.943],[.279,9.051],
        [.246,9.075],[.19,9.024],[.216,8.978]]),.026,.19,1)
    }
    member([[0,8.158],[0,9.241]],.056,.159,1)
    if(!l)continue
    for(let j=0;j<4;j++){
      const a=turn*j/4,c=Math.cos(a),s=Math.sin(a)
      const q=arc(n,[[.067,0],[.161,.041],[.179,.177],[.297,.151],
        [.408,.169],[.501,.039],[.514,-.043],[.423,-.184],[.225,-.243],[.167,-.014]])
      member(q.map(p=>point(p,c,s,0,crownHeight)),.025,.104,0)
      const flower=cosine(6,.032,.042).map(([u,v])=>[u+.099,v])
      member(flower.map(p=>point(p,c,s,0,crownHeight)),.019,.119,0)
    }
    for(const h of [8.27,8.485,8.556,9.146])
      member([[-.103,h],[.103,h]],.042,.183,1)
  }
}
// Ten rays curl in the same direction. The middle ridge changes sides
// twice on the way to the rolled tip. Points on the crest and in the
// undercut from an orthorectification 700 px across (3.33 metres).
function star(sheet,rib,l){
  const step=[2,4,8][l]
  const left=arc(step,[
    [351,352,.17],[320,256,.18],[299,246,.16],[303,205,.163],
    [305,146,.157],[360,172,.14],[369,147,.146],
    [360,132,.168],[330,124,.14],[350,95,.141],
    [357,71,.15],[388,82,.156],[377,61,.166]])
  const back=arc(step,[
    [351,352,.17],[412,307,.12],[409,259,.106],[364,222,.095],
    [336,183,.085],[448,215,.098],[415,137,.105],
    [410,119,.101],[392,110,.092],[380,107,.092],
    [404,96,.098],[411,73,.111],[398,58,.129]])
  const ridge=arc(step,[
    [351,352,.19],[345,257,.21],[336,244,.22],[327,200,.225],
    [323,142,.24],[428,173,.217],[399,124,.205],
    [387,105,.208],[345,119,.2],[359,89,.201],
    [365,68,.199],[399,81,.204],[393,54,.197]])
  for(let j=0;j<10;j++){
    const a=j*turn/10,c=Math.cos(a),s=Math.sin(a)
    const place=([x,y,d])=>{
      const [u,v]=point([(x-351)*.004757,(352-y)*.004757],c,s,0,centre)
      return [u,v,d]
    }
    // Back and front halves do not have identical silhouettes. The
    // inner face leaves the pierced triangles of yellow glass open.
    const rows=left.map((p,i)=>{
      const r=ridge[i],q=back[i]
      const tap=row=>steps(l===2?3:1,t=>place(row.map((v,k)=>mix(v,r[k],k===2?Math.sin(t*turn*.25):t))))
      return [place([p[0],p[1],.009]),...tap(p),...tap(q).reverse().slice(1),place([q[0],q[1],.009])]
    })
    sheet(rows,'star')
    const coil=arc(step,[[378,61],[376,47],[401,38],[402,58],[405,80],[390,93],[373,98]])
    rib(coil.map(([x,y])=>place([x,y,.146]).slice(0,2)),.017,.181,0)
  }
}
// Stone profile widths are half-widths. Depth is measured from the
// glass. All positions, including the eight changing vents, share it.
export function tracery(l,sheet,inside=false){
  function rib(path,r,depth,kind){
    const n=path.length-1
    const closed=Math.hypot(path[0][0]-path[n][0],path[0][1]-path[n][1])<1e-5
    const smooth=(x,b=1)=>[x,b]
    const top=kind===2&&l===2?[[.79,.64],[.642,.569],[.5,.78],[.456,.895],[.27,.987]]:
      kind&&l>0?[[.79,.741],[.42,.938]]:[[.59,.957]]
    const half=[[1,.0],[1,.339],[.924,.551],...top]
    const section=l===0?[[1,0],[.57,.863],[-.57,.863],[-1,0]]:
      [...half,smooth(0),...half.slice().reverse().map(([x,z])=>[-x,z])]
    const rows=path.map(([x,y],i)=>{
      const a=path[i===0?closed?n-1:0:i-1],b=path[i===n?closed?1:n:i+1]
      const dx=b[0]-a[0],dy=b[1]-a[1],d=r/Math.max(.00001,Math.hypot(dx,dy))
      return section.map(([v,h])=>[x-d*dy*v,y+d*dx*v,.004+depth*h])
    })
    sheet(rows,kind)
  }
  // Large moulded mullions on each side of a group of four lights.
  for(let j=-6;j<=6;j++){
    const x=pitch*j,k=j%2?0:j%4?1:2
    const end=[13.12,12.037,13.464,4.848,13.453,4.848,13.453][Math.abs(j)]
    rib([[x,-.014],[x,end]],[.048,.081,.113][k],[.125,.164,.238][k],k)
    if(l&&end<5)rib([[x,end+.434],[x,12.949]],.031,.079,0)
    if(l&&k){
      for(const sign of [-1,1]){
        const u=x+sign*(k===1?.068:.089)
        rib([[u,.028],[u,end-.027]],.019,k===1?.128:.153,0)
      }
      rib([[x,-.029],[x,.149]],k===1?.098:.143,.226,1)
    }
  }
  if(l)gables(rib,l)
  cusps(rib,l)
  wheel(rib,l)
  star(sheet,rib,l)
}
