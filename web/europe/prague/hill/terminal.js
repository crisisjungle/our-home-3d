// The exposed end of Ludwig's wing tapers out on all three sides below
// the gallery sill. Keep the measured south and west projections separate.
import {frames} from './mask.js'
import {mix} from '../vitus/mesh.js'
import {sand,iron} from './plate.js'

const low=57.15,high=88.15
const frontY=h=>Math.max(0,74.644-h)
const grey=[.214,.194,.167],brown=[.176,.108,.058]
function section(f,x,y,v){
  const t=frontY(y)
  return f(x,y,mix(-.791+.106*t,-.923+.087*t,v))
}
function sectionFace(b,s,name,point,courses,tint) {
  for(let j=1;j<courses.length;j++){
    const bottom=courses[j-1],top=courses[j]
    const u=(h)=>(high-h)/(high-low)
    s.place(name,[point(0,top),point(1,top),point(1,bottom),point(0,bottom)],tint,
      [[0,u(top)],[1,u(top)],[1,u(bottom)],[0,u(bottom)]])
  }
}

function endWall(b,s) {
  const f=frames.L0
  const pt=(x,y)=>{
    const q=frontY(y),u=mix(.788-.0982*q,f.w-.735+.093*q,x)
    return section(f,u,y,x)
  }
  sectionFace(b,s,'ludwigEnd',pt,[low,61.64,67.068,74.644,82.139,high],.88)
  const actual=(u,y,d=0)=>{
    const a=pt(0,y),c=pt(1,y)
    return [mix(a[0],c[0],u)-d*f.dz,y,mix(a[2],c[2],u)+d*f.dx]
  }
  b.prism('work',f,-.02,f.w+.047,87.938,88.14,-1.132,.031,[.299,.238,.163])
  for(const [y,l]of [[74.55,.237],[81.975,.17],[87.52,.174]]){
    b.prism('work',actual,-.013,1.013,y,y+.114,-.045,l,sand)
    b.prism('work',actual,-.022,1.022,y+.092,y+.146,.021,l+.056,grey)
  }
  // Three lights per tier. Preserve the scanned openings behind each
  // stone bar instead of borrowing the double windows on the east face.
  for(const [bottom,top,cent,span]of [[82.201,85.603,.508,.359],[74.817,78.149,.501,.344],[67.963,70.681,.504,.241]]){
    const a=cent-span/2,c=cent+span/2
    b.prism('work',actual,a-.072,c+.072,top+.331,top+.509,-.024,.359,sand)
    b.prism('work',actual,a-.093,c+.093,top+.492,top+.58,.018,.465,grey)
    b.prism('work',actual,a-.034,c+.033,bottom-.122,bottom+.02,-.064,.226,grey)
    for(const x of [a,a+span/3,c-span/3,c]){
      b.prism('work',actual,x-.008,x+.008,bottom,top+.068,-.04,.084,[.385,.298,.2])
    }
    b.prism('work',actual,a,c,top-1.063,top-.917,-.034,.09,[.416,.344,.245])
  }
  // Join the sloping corner to the separately projected east return.
  for(const [a,c]of [[low,74.644],[74.644,88.15]]){
    const side=(h,d)=>frames.L1(1.003,h,d)
    const edge=pt(1,a),top=pt(1,c),reach=a===low?-.366:-.738
    s.place(a===low?'rubble':'masonry',[top,side(c,reach),side(a,reach),edge],.808)
    b.face('work',top,side(c,-.904),side(a,-.904),edge,grey)
  }
}
export function terminal(b,s){
  endWall(b,s)
  const west=frames.LW,d=-.723
  const edge=(u,h)=>{
    if(u){
      const l=.788-.0982*frontY(h)
      return section(frames.L0,l,h,0)
    }
    return west(-.013,h,d)
  }
  sectionFace(b,s,'ludwigWest',edge,[low,64.9,74.644,high],1.079)
  b.prism('work',west,0,west.w,87.954,88.139,-.955,.042,grey)
  b.face('work',edge(0,low),west(0,low,.017),west(0,high,.017),edge(0,high),brown)
  for(const h of [74.674,81.964,87.847])b.prism('work',west,0,west.w-.562,h-.071,h+.092,d-.101,d+.251,grey)
  for(const [x,y,w,h]of [[9.165,81.989,2.136,3.542],[13.99,82.004,2.241,3.54],
    [9.178,74.789,2.109,3.433],[9.258,68.079,1.904,2.712]]){
    b.prism('work',west,x-w*.726,x+w*.726,y+h+.324,y+h+.477,d-.158,d+.266,grey)
    b.prism('work',west,x-w*.778,x+w*.778,y+h+.467,y+h+.546,d-.158,d+.399,brown)
    b.prism('work',west,x-.071,x+.071,y,y+h,d-.151,d+.052,sand)
    b.prism('work',west,x-w*.537,x+w*.537,y+h-1.177,y+h-1.033,d-.115,d+.067,sand)
  }
  b.line('work',west(.083,88.168,.013),west(west.w,88.168,.013),.101,7,iron)
}
