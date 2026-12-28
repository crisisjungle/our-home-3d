// Project the original plates onto the three entrances. Pixel coordinates
// refer to the individual agDoor/agSide crops, not to the overview, whose
// navona plate includes the curves, garlands and giant Corinthian orders.
import { PI, TAU, tex } from './stonework.js'
import { relief } from './carved-relief.js'

const both=[-1,1],base=1.44
function plate(b,s=0){
  const material=tex(s?'agSide':'agDoor',0xfffbf6,null,s?1.773:1.696)
  const [w,h,m,k]=s?[355,1402,182,97.3]:[570,1472,294,102.6]
  const at=(u,v,d)=>{
    const z=s*8.327+(u-m)/k
    const plane=s?.92-3.56*((Math.abs(z)-5.88)/7.13)**1.93:0
    return [plane-d,base+(h-v)/120,z]
  }
  const quad=(l,t,r,f,d,light=1)=>patch([[l,f,d],[r,f,d],[r,t,d],[l,t,d]],light)
  function patch(row,light=1){
    b.surface(row.map(c=>at(...c)),material,row.map(([u,v])=>[u/w,1-v/h]),light)
  }
  function rim(vectors,closed=false){
    let prev
    for(const row of vectors){
      if(prev){
        for(let i=0;i<row.length-(closed?0:1);i++){
          const j=(i+1)%row.length
          const delta=Math.abs(prev[i][2]-row[i][2])
          patch([prev[i],prev[j],row[j],row[i]],delta>.15?.731:1)
        }
      }
      prev=row
    }
  }
  function jamb(points,l,r){
    rim(points.map(([a,c,t,d])=>[[a,l,d],[a,t,d],[c,t,d],[c,r,d]]))
  }
  function timber(points,d){
    for(const [l,t,r,f]of points){
      rim([[-1,d],[1,d+.012],[4,d+.013],[7,d-.003]].map(([v,dx])=>
        [[l+v,t+v,dx],[r-v,t+v,dx],[r-v,f-v,dx],[l+v,f-v,dx]]),true)
    }
  }
  function ellipse(cu,cv,rows,angle=TAU){
    rim(rows.map(([u,v,d])=>Array.from({length:29},(_,i)=>{
      const a=angle*i/28
      return [cu+u*Math.cos(a),cv-v*Math.sin(a),d]
    })))
  }
  // The lateral portals lie on two concave bays. Divide even the flat
  // backdrop here, or its chord can protrude through mouldings at the jambs.
  const n=s?10:1
  for(let j=0;j<n;j++)quad(w*j/n,0,w*(j+1)/n,h,.053)
  if(!s){
    // The archivolt, interrupted cornice, jambs and the stepped block
    // beneath the central emblem are distinct from the projecting head.
    jamb([[50,532,469,.039],[59,522,475,.207],[76,505,486,.248],[91,492,493,.307],
      [112,475,514,.307],[121,468,523,.234],[134,459,535,.216],[141,452,544,.158],[144,450,552,.076]],1444,1444)
    quad(142,545,452,1444,.075,1.278)
    b.close(()=>{
      timber([[152,555,198,624],[214,555,300,624],[312,555,395,624],[411,555,455,624],
        [152,647,198,881],[214,647,298,881],[309,647,394,881],[411,647,453,881],
        [152,900,198,980],[214,900,298,980],[309,900,394,980],[411,900,453,980],
        [153,998,198,1329],[214,998,298,1062],[309,998,394,1062],[411,998,453,1329],
        [214,1088,298,1280],[309,1088,394,1280]],.082)
      b.box(-.107,5.369,.09,.038,7.35,.042,0x322e32)
    },2)
    // Arch above the lintel. The centre of curvature is below the spring.
    const crown=(r,v,d)=>Array.from({length:27},(_,i)=>{
      const a=1-i/13
      return [291+r*a,258-v*Math.sqrt(Math.max(0,1-a*a))*.38-v*(1-a*a)*.62,d]
    })
    rim([crown(237,179,.04),crown(232,172,.272),crown(222,165,.437),crown(208,149,.445),
      crown(190,134,.337),crown(179,119,.277),crown(166,107,.055)])
    for(const [l,r,t,f]of [[57,198,256,308],[198,385,264,313],[385,522,256,308]]){
      rim([[.07,t-1],[.533,t+3],[.527,t+9],[.404,f-7],[.245,f],[.052,f+6]].map(
        ([d,y])=>[[l,y,d],[r,y,d]]))
    }
    quad(111,309,472,469,.119)
    b.close(()=>emblem(b,m,k,h))
  }else{
    jamb([[5,350,755,.084],[16,342,734,.159],[24,331,742,.217],[45,317,751,.316],
      [55,310,762,.32],[69,300,774,.183],[83,291,792,.077]],h,h)
    // A thin raised strip, not a second door or lamp on the southern leaf.
    for(let k=0;k<8;k++)quad(83+26*k,785,83+26*(k+1),h,.096,1.216)
    b.close(()=>{
      timber([[89,846,125,989],[133,846,173,989],[190,846,225,989],[237,846,281,989],
        [91,999,124,1044],[134,999,173,1044],[190,999,225,1044],[236,999,277,1044],
        [89,1106,126,1289],[133,1106,172,1289],[191,1106,227,1289],[236,1106,280,1289]],.104)
    },2)
    for(const [l,r]of [[12,113],[244,347]])rim([[515,.05],[521,.331],[531,.309],[547,.284],
      [566,.096]].map(([v,d])=>[[l,v,d],[r,v,d]]))
    ellipse(180,562,[[96,201,.057],[90,191,.119],[84,185,.207],[70,168,.194],
      [61,139,.125],[49,115,.065]])
    // The shields under the two grilles bear different devices. The blue
    // shield comes from the unobstructed centre of the left-hand plaque.
    if(s<0){
      let prev
      const shield=tex('agShield',0xfffdfb,null,2.19)
      for(let j=0;j<=24;j++){
        const u=Math.cos(j*PI/12),v=Math.sin(j*PI/12)
        const edge=at(180+35*u,659+57*v,.22)
        if(prev)b.surface([at(180,659,.269),prev.edge,edge],shield,[[.5,.47],prev.uv,[.5+.46*u,.47-.436*v]])
        prev={edge,uv:[.5+.46*u,.47-.436*v]}
      }
    }
    // Raised, blind panel on the concave wall over each door.
    rim([[43,321,28,315,.049],[50,312,37,309,.155],[59,307,43,301,.189],
      [73,289,60,282,.196],[82,281,69,271,.1],[95,270,81,256,.06]].map(
        ([l,r,t,f,d])=>[[l,t,d],[r,t-6,d],[r,f-6,d],[l,f,d]]),true)
  }
}
function emblem(b,m,k,h){
  const art=tex('agDoor',0xffffff,null,1.922),stone=0x9e988d
  const slab=b.elevation([[base,base],[16,base+(16-base)*k/120]])
  const cast=(s,x,dep,light=1)=>relief(slab,art,[570,h],s,[x,base,0],[m,h],1/k,dep,stone,light)
  cast([[32,279,302],[41,262,324],[61,247,338],[91,237,344],[147,231,350],
    [201,239,339],[244,261,320],[271,281,305]],-.55,.141,1.075)
  cast([[329,292,307],[339,278,321],[354,270,326],[365,266,327],[382,273,321],
    [397,279,316],[414,292,305]],-.21,.198)
  cast([[326,176,182],[334,179,199],[354,185,227],[379,203,241],[397,215,264],
    [405,188,273],[421,194,279],[432,239,263]],-.183,.115)
  cast([[329,399,407],[335,384,407],[357,357,403],[379,351,388],[393,333,379],
    [406,323,402],[420,317,407],[430,348,367]],-.184,.111)
}
export function agoneEntrance(b){
  plate(b)
  for(const s of both){
    plate(b,s)
    // The projecting high base between the two clustered shafts ends at
    // the jamb. Keep it out of the small side doorway.
    const z=s*4.305
    const finish=tex('agStair',0xfff9ef,([,y,z])=>[.08+(y-base)*.533,.5+(z-s*4.305)*.234],1.497)
    b.box(-.096,2.116,z,1.669,1.352,3.295,finish)
    b.box(-.126,2.706,z,1.792,.138,3.391,0xd9d4cd)
    b.box(-.121,2.781,z,1.846,.063,3.416,0xe4e0d9)
    b.box(-.086,2.845,z,1.883,.079,3.443,0xefede7)
    b.box(-.105,1.556,z,1.793,.228,3.346,0xbcb7aa)
  }
}
