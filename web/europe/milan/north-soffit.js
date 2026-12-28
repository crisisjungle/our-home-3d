// Moser c. The silhouettes of the closer shoulder and the arris of
// the opening are NOT parallel offsets. In the first arch on the right
// they are separated by up to 0.7 m in height. Coordinates are fractions
// of the local span and of the clearance above the inclined wall.
import {curve,TAU,marble,lintel,trim,CUSP,CARVE} from './stone.js'

const front=[
  [[.037,0],[.059,.077],[.064,.111],[.0822,.1936]],
  [[.0822,.1936],[.1154,.3817],[.0889,.4014],[.25,.6372]],
  [[.25,.6372],[.3058,.7901],[.4814,.6867],[.5511,.6133]],
  [[.5511,.6133],[.433,.8789],[.5941,.9398],[.7666,.81]],
  [[.7666,.81],[.7805,.8895],[.9353,.8357],[.993,.8232]]
]
export const budPoint=[.705,.48]
const inner=[
  [[.129,0],[.147,.067],[.157,.139],[.159,.1662]],
  [[.159,.1662],[.1686,.3015],[.033,.634],[.41,.435]],
  [[.41,.435],[.426,.686],[.5894,.6614],budPoint],
  [budPoint,[.527,.8762],[.7527,.8491],[.873,.717]],
  [[.873,.717],[.8693,.7722],[.9508,.7614],[.993,.7361]]
]
// Half depths at the two sharp cusps follow the lengths of their
// horizontal reveals. The back face is not in this plate.
const span=[.154,.151,.144,.131,.095,.098]
const outside=.175

export function northVault(b,point,n,outer){
  const a=[],c=[],depth=[]
  for(let i=0;i<front.length;i++){
    const m=i===0?3:i===3?n+4:n
    a.push(...curve(...front[i],m).slice(i?1:0).map(point))
    c.push(...curve(...inner[i],m).slice(i?1:0).map(point))
    for(let j=i?1:0;j<=m;j++)depth.push(span[i]+(span[i+1]-span[i])*j/m)
  }
  const crest=[...outer,...a.slice().reverse()]
  for(const s of [-1,1])b.polygon(crest,s*outside,0,marble,CARVE)
  for(let k=0;k<outer.length-1;k++){
    const p=outer[k],q=outer[k+1]
    b.face([...p,outside],[...q,outside],[...q,-outside],[...p,-outside],lintel,CARVE)
  }
  // Slight convex arris and concave chamfer. The stone joints travel
  // from the visible face around the hollow to the opposite arch.
  const roll=b.level===2?[[0,0],[.06,.108],[.219,.442],[.564,.567],[.91,.886],[1,1]]:
    [[0,0],[.26,.46],[1,1]]
  const section=s=>roll.map(([t,u])=>[t,u,s])
  const prof=[...section(1),...[...section(-1)].reverse()]
  const rows=[],arcs=[0]
  for(let k=0;k<a.length;k++){
    const [x,y]=a[k],dx=c[k][0]-x,dy=c[k][1]-y
    rows.push(prof.map(([t,u,s])=>[x+t*dx,y+t*dy,s*(outside+(depth[k]-outside)*u)]))
    if(k)arcs.push(arcs[k-1]+Math.hypot(x-a[k-1][0],y-a[k-1][1]))
  }
  const first=b.uv.length
  b.skin(rows,marble,CUSP,false)
  for(let k=0;k<a.length;k++)for(let j=0;j<prof.length;j++){
    const at=first+3*(k*prof.length+j)
    b.uv[at]=arcs[k]/.54+.035
    b.uv[at+1]=(j/(prof.length-1)-.5)*2.42
  }
}

// Under the first hanging cusp the round bud is offset towards the
// upper walk. The visible edge of the acanthus turns back in two fans.
// The surface behind the bud and the return of each leaf are inferred.
export function northBud(b){
  const close=b.level===2,n=close?30:10,cos=Math.cos,sin=Math.sin
  const at=(t,w,d)=>{
    const a=.206+1.478*t
    return [(sin(a)-sin(.206))/1.478+sin(a)*w,(cos(a)-cos(.206))/1.478+cos(a)*w,d]
  }
  const radial=(t,r,a)=>at(t,r*cos(a),r*sin(a))
  const core=(rows,col)=>b.skin(rows.map(([t,r])=>Array.from({length:n},(_,k)=>{
    const a=k*TAU/n
    return radial(t,r*(1+.042*cos(6*a+3*t)+.033*sin(4*a-1.2)),a)
  })),col,CARVE)
  core([[-.163,.064],[-.109,.131],[-.023,.156],[.06,.172],[.103,.188],
    [.134,.185],[.16,.17],[.19,.129],[.22,.117],[.258,.069],[.259,0]],lintel)
  core([[.218,0],[.249,.067],[.272,.107],[.316,.122],[.368,.121],[.408,.101],
    [.446,.072],[.466,.049],[.482,.018],[.484,0]],marble)
  const blade=(angle,width,profile,index,colour)=>{
    const count=close?10:4
    b.skin(profile.map(([t,r,w],i)=>{
      const back=[],row=[]
      for(let j=0;j<=count;j++){
        const u=2*j/count-1,v=1-Math.abs(u)**1.8
        const angle1=angle+width*w*u+.13*sin(i*.71+index)
        const ridge=.032*v-.011*Math.cos(TAU*u)*v
        const point=t-.023*w*(1-v)+.007*cos(4.71*u+index)*w
        row.push(radial(point,r+w*ridge,angle1))
        back.push(radial(point-.003,r-.008-.023*w,angle1))
      }
      return row.concat(back.reverse())
    }),colour,CARVE)
  }
  for(let k=0;k<10;k++){
    const a=TAU*k/10+.09+.046*sin(k*4.82)
    const s=.019*sin(a*3.2)
    blade(a,.389,[[-.116,.123,.119],[-.057,.157,.53],[.024,.182,.896],
      [.081+s,.207,1],[.119+s,.224,.831],[.156+s,.203,.631],[.18+s,.167,.129]],
      k,k%3?marble:trim)
    if(!close)continue
    blade(a+.313,.288,[[.064,.172,.112],[.127,.181,.58],[.185,.173,.91],
      [.224+s,.151,.997],[.237+s,.119,.628],[.214+s,.083,.125]],-k,marble)
    blade(a+.14,.32,[[.248,.06,.17],[.278,.109,.77],[.33,.12,1],
      [.38,.119,.942],[.441+s,.081,.57],[.463+s,.052,.048]],k*.411,lintel)
    const tail=a+.39
    blade(tail,.363,[[.319,.117,.22],[.357,.126,.68],[.391,.115,1],
      [.414,.113,.79],[.439,.108,.568],[.455,.092,.19],[.446,.082,.073]],k*.773,marble)
    for(const s of [-1,1]){
      const line=[[.018,.189],[.054,.208],[.092,.223],[.115,.229],[.134,.212]]
        .map(([t,r],i)=>radial(t,r,a+s*(.062+i*.059)+.077*sin(i*.523+k)))
      b.sweep(line,[.001,.011,.016,.012,.001],marble,CARVE,5,1)
    }
  }
}
