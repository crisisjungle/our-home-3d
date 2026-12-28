// Two structures sit beyond the arch. The clear lane at no. 14 is almost
// 1.4 metres north of the axis of the passage. SN Týn 4 and 5 locate
// opposite corners of the awnings and the row of street-side planters.
import { PI,TAU,tex,frame,lit } from '../domes/stonework.js'
import { signs,mix,iron,oak,dark,pale } from './masonry.js'
import { tables,chairs,level } from './cafe.js'
import { pavingY } from './paving.js'

const front=0x222734,metal=0x292526,leaf=0x304929
const frac=x=>x-Math.floor(x)
const noise=i=>frac(Math.sin(i*21.523+.391)*6241.381)
const planters=[
  [-37.38,-10.684,1.088],[-37.296,-8.23,1.104],[-37.392,-4.53,1.046],
  [-37.544,-3.32,.71],[-37.708,.097,.701],
  [-37.69,1.34,1.086],[-37.748,4.545,1.068],
]
const canopies=[
  // post, back hem, outer edge, left, right, ridge, upper lip, outer lip
  [-33.912,-34.763,-36.847,-13.706,-3.024,11.035,10.508,9.936],
  [-33.416,-34.342,-36.564,.411,5.631,11.213,10.646,10.104]
]
const boards=[[-38.19,-3.642],[-38.403,.214]]
// The same list is used to make geometry and to protect the walkable gap.
export function furniture(x,z){
  if(x> -1.849&&x< -1.128&&Math.abs(Math.abs(z+.087)-1.239)<.382)return true
  if(x< -39.08||x> -30.301||z< -14.426||z>6.51)return false
  for(const [d,u,w]of planters)if(Math.abs(x-d)<.511&&Math.abs(z-u)<w*.5+.247)return true
  for(const [d,u]of boards)if(Math.abs(x-d)<.408&&Math.abs(z-u)<.606)return true
  for(const [d,u]of tables)if(Math.abs(x-d)<.725&&Math.abs(z-u)<1.093)return true
  for(const [d,,,l,r]of canopies)if(Math.abs(x-d)<.356&&Math.min(Math.abs(z-l),Math.abs(z-r))<.374)return true
  return false
}

function shrubs(b,x,y,z,left,scale=1){
  const leaf1=left?'leaf':'leafRight'
  const h=1.396*scale,r=.499*scale
  b.cylinder(x,z,y+.121,y+h,.032*scale,0x64452c,7,.018*scale)
  // Branches and small leaf clusters distributed over the volume of the
  // actual crown. Alternating samples come from the two trees on the steps.
  const cy=y+h
  for(let i=0;i<13;i++){
    const a=i*2.4
    b.beam([x,cy-.572*scale,z],[x+r*.627*Math.cos(a),cy+.116*scale*Math.sin(i),
      z+r*.68*Math.sin(a)],.014*scale,0x745139)
  }
  const n=112
  for(let i=0;i<n;i++){
    const a=i*2.39996,v=2*(i+.5)/n-1,u=Math.sqrt(1-v*v)
    const t=.712+.196*noise(i+32)
    const k=x+t*r*Math.cos(a)*u,l=z+t*r*Math.sin(a)*u
    const s=scale*(.124+.091*noise(i+166))
    const level=cy+v*(left?.589:.565)*scale*t
    b.frame(k,l,a+PI,()=>{
      const dx=.07*(.5-noise(i+4))
      b.surface([[0,level-s,-s],[dx,level-s*.747,s],[-dx,level+s,s*.64],[0,level+s*.8,-s*.873]],
        tex(leaf1,0xa4bf89,null,.793+.43*noise(i)),[[.298,.261],[.663,.233],[.686,.738],[.3,.737]])
    })
    b.beam([k-.061,level-.058,l-.047],[k+.057,level+.115,l+.021],.089*scale,
      i%3===0?0x41562c:leaf,.091*scale)
  }
}

export function pottedTrees(b){
  for(const s of signs){
    const x=-1.378,z=-.087+1.239*s,y=8.613
    b.lathe(x,z,[[y,.201],[y+.034,.235],[y+.057,.212],[y+.079,.136],
      [y+.312,.176],[y+.326,.201],[y+.367,.199],[y+.378,.173]],0x995f46,14)
    b.cylinder(x,z,y+.365,y+.374,.172,dark,14)
    b.wall(x-.186,y+.064,z,.201,.282,'pot')
    shrubs(b,x,y,z,s<0,1.217)
  }
}

function menu(b,x,z){
  const y=pavingY(x,z)
  b.box(x,y+.019,z,.372,.044,.574,metal)
  b.box(x,y+.542,z,.096,1.055,.126,metal)
  b.frame(x,z,z>0?-.22:.086,()=>{
    const plaque=(v,s,dt=0)=>[-.137+.226*v+dt,y+1.075+.529*v,.298*s]
    b.surface([plaque(0,-1),plaque(0,1),plaque(1,1),plaque(1,-1)],'menuBoard')
    b.surface([plaque(0,1,.025),plaque(0,-1,.025),plaque(1,-1,.025),plaque(1,1,.025)],metal)
    for(const s of signs){
      b.beam(plaque(0,s),plaque(1,s),.022,metal)
      b.beam(plaque(.5-.5*s,-1),plaque(.5-.5*s,1),.023,metal)
    }
  })
}

// The clipped box trees have dense, rounded centres and a much finer
// silhouette. Sample the leaves from each photographed crown separately.
function buxus(b,x,y,z,j){
  const seed=182*j,mat=j?'buxusLight':'buxus'
  const centre=y+1.673,r=.49
  b.cylinder(x,z,y+.445,centre,.036,oak,9,.027)
  for(let i=0;i<9;i++){
    const a=2.39996*i
    b.beam([x,centre-.632,z],[x+.324*Math.cos(a),centre+.05*Math.sin(a),z+.324*Math.sin(a)],.019,oak)
  }
  const place=(theta,v,scale=1)=>{
    const q=Math.sqrt(1-v*v)*scale*r
    return [x+q*Math.cos(theta),centre+v*scale*r,z+q*Math.sin(theta)]
  }
  for(let j=0;j<8;j++){
    const at=(s,t)=>{
      const az=(j+s)*TAU/8,v=Math.sin((t-.5)*PI)
      const n=.911+.021*Math.cos(11*az+v*12)+.029*Math.cos(5*az-10*v)
      return place(az,v,n)
    }
    b.grid(6,13,at,tex(mat,0xd6dfba,null,1.28),(s,t)=>[s,t])
  }
  for(let i=0;i<498;i++){
    const u=2.399963*i,v=2*(i+.5)/498-1,n=i+seed
    const [a,h,c]=place(u,v,.906+.081*noise(n))
    const size=.021+.044*noise(n+13),angle=u+.8*(noise(n+142)-.5)
    const dx=Math.cos(angle)*size,dz=Math.sin(angle)*size
    const at=(horizontal,vertical)=>{
      const t=(.16-v)*vertical
      return [a+t*dx+horizontal*dz,h+size*vertical,c+t*dz-horizontal*dx]
    }
    const l=noise(n+34)*.721,d=noise(n+68)*.723
    b.surface([at(-1,-.5),at(.198,-1),at(.88,.09),at(-.08,1),at(-.885,.684)],
      tex(mat,0xd8e4b8,null,1.34+.39*v+.41*noise(n+398)),
      [[l,d+.046],[l+.145,d],[l+.24,d+.149],[l+.126,d+.24],[l+.013,d+.175]])
  }
}
function containers(b){
  let tree=0
  for(const [x,z,width]of planters){
    const y=pavingY(x,z),tall=width<1,h=tall?.663:.407,depth=tall?.637:.49
    const face=x-depth*.5
    b.box(x,y+.5*h-.045,z,depth,h+.084,width,front)
    b.box(x,y+h-.023,z,depth+.03,.057,width+.045,metal)
    b.box(x,y+h+.005,z,depth-.066,.026,width-.066,0x211a12)
    b.wall(face-.004,y+.018,z,width,h-.062,tall?'planter':'flowerbox',1.289)
    frame(b,face-.01,y+.036,z,width-.03,h-.066,.042,.026,metal)
    const seed=Math.round(Math.abs(x*21+z*17))
    // Five small lobes on the flowers, folded leaves and a visible
    // stem when looking over the box from a table or from the street.
    const petals=tall?'bloom':'tulips'
    for(let i=0;i<67*width;i++){
      const id=seed+i*13
      const q=y+h+.057+noise(id+234)*.124,a=x+(noise(id+33)-.5)*depth*.887
      const c=z+width*(noise(id+52)-.5)*.932
      const dir=i*2.399963+seed,dx=Math.cos(dir),dz=Math.sin(dir)
      const rg=.064+.052*noise(41+id)
      const tip=[a+dx*rg*.734,q,c+dz*rg*.734]
      b.beam([a,y+h-.012,c],tip,.006,0x446024)
      for(let j=0;j<3;j++){
        const angle=dir+j*2.27,l=rg*(.75+noise(id+j)*.331)
        const u=Math.cos(angle)*l,v=Math.sin(angle)*l
        const t=q-.028-.026*j
        const shade=[0x32421b,0x4e6723,0x283c20,0x657534][(id+j)%4]
        const p=[a,t,c],r=[a+u,t-.036,c+v],k=[a+u*.59,t+.017,c+v*.59]
        const shape=(x,h,z)=>[a+.47*u+x*v,t+h,c+.47*v+z*u]
        for(const s of signs)b.surface([p,shape(.36*s,.014,-.36*s),r,k],shade)
      }
      if(i%4!==0){
        const tint=[0x9f1635,0xcc4253,0xe3b6ab,0x8d1733,0xd1728b][id%5]
        const [px,py,pz]=tip
        const spread=.024+.019*noise(id+12)
        for(let j=0;j<5;j++){
          const t=dir+j*TAU/5,u=Math.cos(t)*spread,v=Math.sin(t)*spread
          const point=(s,w,ht)=>[px+u*s-v*w,py+ht+.009*s+.49*(u*s-v*w)*dx,pz+v*s+u*w]
          const l=noise(id*7+j)*.67
          b.surface([tip,point(.655,.552,.01),point(1.,.311,.015),
            point(1.,-.347,.017),point(.653,-.549,.013)],
            tex(petals,tint,null,2.16),[[l,.38],[l,.83],[l+.18,.87],[l+.25,.44],[l+.11,.15]])
        }
        b.bead(px,py+.006,pz,.0082,0xd7a655,5,.009)
      }
    }
    if(tall)buxus(b,x+.029,y,z,tree++)
  }
  for(const [x,z]of boards)menu(b,x,z)
}

function sunshades(b){
  for(const [j,row]of canopies.entries()){
    const [x,lip,end,l,r,high,top,edge]=row
    const mid=(r+l)/2,width=r-l
    // Curved roof rising above the frame, with an inclined cloth falling
    // away from either side. Seen from above, neither cloth touches the
    // building. The gap beside the main arch is open right through.
    const roof=(s,t)=>{
      const a=PI*s
      return [x+(lip-x)*Math.cos(a),top+(high-top)*Math.sin(a),mix(l,r,t)]
    }
    b.grid(20,2,roof,tex('shadeRoll',0xf5e8d0),(u,v)=>[v,u],.923)
    const left=j?1:3
    for(let i=0;i<=left;i++){
      b.rail(23,t=>roof(t,i/left),.018,0xb9a488)
    }
    const side=(k,s,t)=>[mix(k===1?lip:x+(x-lip),k===1?end:x+2.659,t),mix(top,edge,t),mix(l,r,s)]
    for(const k of signs){
      const cloth=[side(k,0,1),side(k,1,1),side(k,1,0),side(k,0,0)]
      b.surface(cloth,k===1?j?'shadeRight':'shadeLeft':0xc6b599,null,.968)
      b.beam(cloth[0],cloth[1],.035,0x7c7563)
      for(const a of [0,1]){
        b.beam(side(k,a,1),[x,edge-.171,a?r:l],.042,metal)
        b.beam(side(k,a,.033),[x,edge-.098,a?r:l],.033,iron)
      }
    }
    for(const z of [l,r]){
      b.box(x,(top+7.252)/2,z,.074,top-7.252,.073,metal)
      b.cylinder(x,z,pavingY(x,z)-.076,pavingY(x,z)+.191,.108,metal,8)
      b.beam([lip,top,z],[x+(x-lip),top,z],.065,metal)
    }
    b.wall(end-.012,edge-.241,mid,width,.24,j?'cafeRight':'cafeLeft',1.074)
    b.box(end-.003,edge+.013,mid,.032,.027,width,0xdccbb2)
    b.box(end-.003,edge-.223,mid,.022,.021,width,0xb4947e)
    for(let i=0;i<left;i++)b.disc(end-.019,edge-.205,l+width*(i+.5)/left,.213,.104,
       0xdbc6a8,12,PI,TAU)
  }
}

// The dark cane chairs and square linen are visible at the right of
// the 2017 view of the Stone Bell. Each corner of the cloth hangs below
// the sides. Keep the central post clear of the guests' feet.
function table(b,row,ground){
  const [x,z]=row,base=level(ground,x,z)
  b.cylinder(x,z,base-.057,base+.021,.185,iron,12)
  b.cylinder(x,z,base+.02,base+.756,.036,iron,9)
  b.box(x,base+.761,z,.749,.047,.694,0x66432b)
  const cloth=0xb69779,tuck=0xa1846a
  b.box(x,base+.788,z,.75,.011,.696,cloth)
  for(const side of signs){
    b.grid(18,4,(u,v)=>{
      const q=(u-.5)*.703
      const crease=Math.sin(u*TAU*7)*v*.018
      return [x+(.375+.042*v+crease)*side,base+.793-v*(.228+.21*(Math.abs(q)*2.844)**5),z+q*(1.+.13*v)]
    },cloth)
    b.grid(12,2,(u,v)=>{
      const q=(u-.5)*.752
      const bend=Math.abs(2*u-1)**6
      return [x+q*(1.+v*.114),base+.793-v*(.088+.344*bend),z+side*(.348+.048*v)]
    },tuck)
  }
  const cane=0x806044
  for(const {z:a,y:h,side,scan}of chairs(row,ground)){
    b.box(x,h+.452,a,.46,.034,.423,0x48332e)
    b.grid(9,4,(u,v)=>[x+.48*(u-.5),h+.643+.26*v,
      a+side*(.253+.041*v-.021*(2*u-1)**2)],0x573830)
    for(const k of signs){
      const back=a+side*.241
      b.beam([x+k*.218,h-.049,back],[x+k*.242,h+.902,back+.034*side],.018,cane)
      b.beam([x+k*.225,h-.049,a-.202*side],[x+k*.261,h+.611,a-.182*side],.018,cane)
      b.beam([x+k*.261,h+.611,a-.182*side],[x+k*.264,h+.604,back],.017,cane)
      b.beam([x+k*.235,h+.897,back+.027*side],[x,h+.908,back+.05*side],.016,cane)
    }
    if(scan!=null){
      const cup=x+.173*side,place=z+.162*side
      b.lathe(cup,place,[[base+.793,.056],[base+.802,.069],[base+.809,.072]],pale,12)
      b.lathe(cup,place,[[base+.806,.028],[base+.843,.035],[base+.887,.039]],0xf6e8d9,12)
      b.cylinder(cup,place,base+.887,base+.889,.035,0x512716,12)
      b.bead(cup+.037,base+.853,place,.018,pale,8,.021)
    }
  }
  // Frosted shade over the small votive on the table.
  b.lathe(x, z,[[base+.793,.044],[base+.866,.046],[base+.902,.042]],0xe3d6c2,10)
  b.cylinder(x,z,base+.902,base+.908,.038,0xffecba,10)
  b.bead(x,base+.917,z,.012,lit(0xffd196),7,.024)
}

// Hotel Páv, walk guide p.3. Five dark-framed repeats across 6.75 m.
// The paired edging runs parallel to the route. The much larger square
// paving slabs start immediately in front of the screens.
function mosaic(b){
  const run=1.35,pitch=run/24,x0=-36.627
  const axis=x=>-.795-.01265*(x-x0)
  const near=x=>7.682+(x+29.82)*.0146
  const tile=(x,z,dx,dz,tint,shade,height=.017)=>{
    const p=(u,v)=>{
      const a=x+u*dx,c=axis(a)+z+v*dz
      const floor=near(a)+.0243*c
      return [a,floor+height,c]
    }
    b.surface([p(0,0),p(0,1),p(1,1),p(1,0)],tint,null,shade)
  }
  // Lime joints, then the cut setts. Vary elevation by millimetres.
  for(let row=0;row<5;row++){
    tile(x0+row*run,-14*pitch,run,28*pitch,0x625e5b,.87,.01)
    for(let i=0;i<24;i++)for(let j=-14;j<14;j++){
      const a=j<0?-1-j:j,p=i-10,k=row*24+i
      const corner=a>=8&&a<=13&&(i>=18)
      const cross=(Math.abs(p-.5)<1.8&&a<2)||(Math.abs(Math.abs(p-.5)-3)<1&&a>=2&&a<=3)
      const seam=(a===8||a===9||a===12||a===13||i===0||i===1||i===18||i===19)
      const color=corner&&seam?0x705356:cross?a<2?0x895e5a:0x484345:seam?0x49464b:0xb9b2ab
      tile(x0+k*pitch+.0018,j*pitch+.0015,pitch-.0033,pitch-.0032,color,
        .867+.254*noise(k*31+j),.017+.0022*(noise(k*74+j)-.5))
    }
  }
  for(let i=0;i<14;i++)for(let j=-9;j<9;j++){
    tile(x0-(i+1)*.12,j*.119,.116,.115,0x716f73,.785+noise(i*23+j)*.297)
  }
}
export function terrace(b,ground){
  mosaic(b)
  sunshades(b)
  containers(b)
  for(const row of tables)table(b,row,ground)
  b.frame(-28.812,.814,PI*.424,()=>{
    b.wall(-.069,9.656,0,.648,.294,'streetNo')
  })
}
