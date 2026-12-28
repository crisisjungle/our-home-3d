// Staroměstské náměstí 604/14. The nine round heads form a shallow
// parapet in front of two red-tiled ridges, not the tiled ridge profile.
// Window, finial and arch targets come from scripts/europe/tyn/school.py.
import {PI,tex,frame} from '../domes/stonework.js'
import {mix,signs,pale,stone,iron,head,archivolt,interval} from './masonry.js'
import fit from './school.json'

const cornice=fit.cornice,lo=-14.241,hi=5.627
const plaster=0xc2a68b,sand=0xc4b091,shadow=0x91745b
// The edge of a pilaster, not an equally spaced step. Measured on the
// longer-lens frame from 2017. Central head spans two attic bays.
const joints=[-14.08,-12.219,-10.411,-8.746,-6.882,-3.036,-.927,1.188,3.29,5.456]
const springs=[21.963,23.70,25.142,23.71,21.97,23.673,25.417,23.7,21.996]
function shaft(b,z,top,start=cornice){
  b.box(-.162,(start+top)/2,z,.169,top-start,.276,pale)
  b.box(-.226,(start+top)/2,z,.09,top-start,.238,0xe3dac9)
  for(const [d,w,h] of [[-.174,.29,.084],[-.106,.345,.057],[-.038,.398,.078]]){
    b.box(-.193,top+d,z,.241,h,w,pale)
  }
}
function cap(b,z,y,r=.138){
  b.lathe(.009,z,[[y-.557,.236],[y-.483,.24],[y-.438,.196],[y-.397,.185],
    [y-.373,.149],[y-.31,.144],[y-.227,.081],[y-.185,.069]],pale,12)
  b.bead(.009,y,z,r,pale,14,.151)
}
function crests(b){
  for(const [i,[z,top]] of fit.finials.entries()){
    const a=joints[i],d=joints[i+1],mid=(a+d)*.5
    const spring=springs[i],r=(d-a)*.5,rise=top-spring-(i===4?.984:.52)
    const point=(s,t)=>{
      const angle=PI*(1-s)
      return [-.116,mix(cornice-.18,spring+rise*Math.sin(angle),t),mid+r*Math.cos(angle)]
    }
    // The photograph is projected on the curved silhouette. Faces have
    // thickness even when seen backwards from the church's twin towers.
    b.grid(20,3,point,'schoolLoft',(_,__,p)=>[(p[2]-lo)/(hi-lo),.008+(p[1]-cornice)/8.231],1.67)
    b.grid(20,1,(s,t)=>[mix(-.119,.398,t),...point(s,1).slice(1)],sand)
    b.grid(20,2,(s,t)=>[.399,...point(s,t).slice(1)],plaster)
    for(const [offset,depth,w,m]of [[0,.086,.228,0xe0d1ba],[.015,.129,.056,pale],[-.164,.095,.049,sand]]){
      b.ring(-.125,spring,mid,r+offset,rise+offset,w,depth,m,22,0,PI)
    }
    for(const [delta,h,w,m]of [[-.105,.094,.135,shadow],[-.031,.071,.169,pale],[.024,.029,.222,sand]]){
      b.box(-.172,spring+delta,mid,w,h,d-a+.097,m)
    }
    if(i===4){
      // Flat central pier with a spherical finial and two pairs of tie plates.
      b.box(-.138,21.377,-4.916,.293,4.489,.683,plaster)
      for(const z of [-5.457,-4.354])shaft(b,z,23.862)
      for(const y of [20.632,22.967])for(const k of signs){
        b.box(-.302,y+.1,z+.226*k,.042,.294,.078,iron)
        b.bead(-.324,y,z+.226*k,.073,iron,10,.086)
      }
      for(const [h,w] of [[23.851,1.183],[23.93,1.108],[24.034,.757],[24.161,.477]]){
        b.box(-.038,h,z,.48,.14,w,sand)
      }
    }
    cap(b,z,top)
  }
  for(const [j,z]of joints.entries()){
    const low=Math.min(springs[j-1]??22,springs[j]??22),high=Math.max(springs[j-1]??0,springs[j]??0)
    shaft(b,z,low)
    if(high>low+.15)shaft(b,z,high,low)
    if(low>22.24)for(const s of [-.129,-.041,.027]){
      b.box(-.187,21.97+s,z,.218,.074,.383,pale)
    }
  }
  for(const [z,w] of [[-11.232,.921],[-9.548,.876],[-7.83,.937],[-1.652,.937],[.263,.966],[2.212,1.264]]){
    const y=20.317
    frame(b,-.153,y,z,w,1.004,.057,.033,0x6b4c30)
    for(const s of signs){
      const u=z+s*(w*.236)
      if(w>1&&s===1)continue
      b.box(-.173,y+.5,u,.043,.933,w*.455,0x38291c)
      for(let i=0;i<12;i++){
        b.box(-.211,y+.082+.073*i,u,.049,.034,.411*w,0x74563c)
      }
    }
    b.box(-.199,y+.49,z,.057,.942,.048,0x926947)
  }
  for(const z of [lo+.086,hi-.066]){
    b.box(.077,20.505,z,.581,2.951,.193,plaster)
  }
}

// Fresco of the Virgin between the two groups of three windows. Clip the
// image along its arch and side returns, not at a rectangular plate edge.
function painting(b){
  const zl=-4.285,origin=13.918,W=3.255,H=4.962
  const at=(s,t)=>{
    const q=2*s-1
    const v=.803+.189*Math.sqrt(Math.max(0,1-(q/.742)**2))
    return [s,t*v]
  }
  b.grid(34,3,(s,t)=>{
    const [u,v]=at(s,t)
    return [-.15,origin+v*H,zl+(u-.5)*W]
  },tex('schoolMural',0xfefcf7,null,1.997),at)
  b.grid(34,1,(s,t)=>{
    const [u,v]=at(s,1)
    return [mix(-.226,-.083,t),origin+v*H,zl+W*(u-.5)]
  },shadow)
  b.ring(-.146,origin+.803*H,zl,1.236,.982,.052,.08,0xd8be9e,32,0,PI)
  for(const s of signs){
    b.box(-.19,origin+.801*H,zl+s*1.43,.131,.066,.415,0xd6b995)
    b.box(-.175,origin+.417*H,zl+s*1.639,.135,.776*H,.047,0xd8c5ad)
  }
  // Wrought lantern and the two bare flagpoles in the July 2017 record.
  b.box(-.216,14.116,zl,.216,.376,.108,iron)
  b.beam([-.196,14.058,zl],[-.825,14.25,zl],.053,iron)
  b.beam([-.196,14.259,zl],[-.825,14.25,zl],.047,iron)
  b.lathe(-.767,zl,[[14.187,.061],[14.231,.143],[14.336,.094],[14.631,.146],[14.724,.033]],iron,6)
  b.lathe(-.767,zl,[[14.325,.091],[14.633,.155]],0xedddbd,6)
  for(let i=0;i<6;i++){
    const x=Math.sin(PI*i/3),z=Math.cos(PI*i/3)
    b.beam([-.767+.095*x,14.323,zl+.095*z],[-.767+.161*x,14.647,zl+.161*z],.021,iron)
  }
  for(const z of [-8.327,-.303]){
    const start=[-.241,14.314,z],end=[-1.39,19.229,z]
    b.box(-.186,14.361,z,.139,.354,.219,0xaba096)
    b.beam(start,end,.034,stone)
    b.bead(...end,.037,pale,7)
    for(const s of signs)b.beam([-.186,17.667,z+.434*s],[-1.049,17.9,z],.024,stone)
  }
}

export function schoolFront(b){
  b.frame(-29.811,0,.01505,()=>{
    const strip=(a,c)=>interval(b,-.065,.884,7.13,fit.band+.04,a,c,0xbc9d80)
    let edge=lo
    for(const [i,[z,tip]] of fit.portals.entries()){
      const y=[10.57,10.631,10.591,10.693][i],r=[1.314,1.366,1.747,1.314][i]
      strip(edge,z-r)
      head(b,-.065,.884,y,z,r,tip-y-.116,fit.band+.04,plaster,.446)
      for(const s of signs){
        const u=z+s*(r+.067)
        b.box(-.097,(7.236+y)/2,u,.096,y-7.236,.133,0xd5bb9b)
        b.box(-.117,7.857,u,.112,.597,.196,0x827966)
      }
      archivolt(b,-.07,y,z,r,tip-y-.116,.128,.064,0xdcc4a4,.446)
      archivolt(b,-.07,y,z,r+.117,tip-y+.001,.03,.048,0xae9274,.446)
      edge=z+r
    }
    strip(edge,hi)
    const middle=(lo+hi)/2
    b.wall(-.075,fit.band-.025,middle,hi-lo+.008,cornice-fit.band+.09,'schoolFace',1.892)
    crests(b)
    for(const y of [fit.band,cornice]){
      for(const [d,h,t,m]of [[-.114,.052,.234,sand],[-.05,.077,.178,pale],[.053,.143,.313,pale],[.136,.055,.363,stone]]){
        b.box(-.09,y+d,middle,t,h,hi-lo+.045,m)
      }
    }
    const {sill,width,height}=fit
    for(const u of fit.windows){
      frame(b,-.081,sill,u,width,height,.247,.098,pale)
      b.box(-.156,sill+.124,u,.239,.052,width*.797,stone)
      frame(b,-.086,sill+.226,u,width-.467,height-.459,.057,.065,0x61442d)
      for(const s of signs)b.box(-.109,sill+height*.5,u+.024*s,.047,height-.483,.023,0x824d28)
      for(let i=1;i<=2;i++)b.box(-.111,sill+.23+i*(height-.46)/3,u,.034,.034,width-.47,0x7d5a34)
    }
    painting(b)
    // Conductor hopper, elbow and downpipe on the south edge.
    b.cylinder(-.21,5.094,7.58,18.36,.106,iron,10)
    b.beam([-.21,18.36,5.094],[-.287,18.73,4.938],.172,iron)
    b.lathe(-.287,4.938,[[18.62,.095],[18.956,.161],[19.376,.187],[19.476,.159]],iron,10)
    for(const h of [9.01,11.533,13.72,16.495,18.51])b.cylinder(-.21,5.094,h,h+.053,.133,0x424036,10)
    b.wall(-.117,12.364,3.642,2.384,.824,'lettering')
  })
}
