// Seven three-light windows viewed from the north square. The spacing
// of the outer faces is read from ZN49, ZN48, ZN20 and SV1. Keep the
// independently rectified Fonte glass and its measured centres at V38–39.
import fonte from '../fonte/lights.json' with {type:'json'}

// Step, radius to centre of rose rim, centre below apex, Y of lower
// centre and side lancet points. These are image measurements in metres.
const north={
  33:[.811,.851,.917,13.321,12.131],
  34:[.817,.849,.966,13.197,12.032],
  35:[.813,.833,.975,13.179,12.021],
  36:[.822,.859,1.014,13.223,12.024],
  37:[.829,.837,.931,13.438,12.316],
  38:[fonte[38].step,.714,.895,13.264,12.079],
  39:[fonte[39].step,.722,.901,13.272,12.094]
}

export function northLight(b){
  const {n}=b
  const spec=north[n]
  if(!spec)return
  const [step]=spec,f=fonte[n]
  const width=f?step*2+f.clear+.08:3*step
  return {...b,step,width,north:spec}
}

// The interior originals are rectified photographs of the whole window.
// Remap each horizontal course continuously across all three panes so that
// a scene crossing a mullion cannot get three different vertical scales.
const fields={
  33:[.072,.166,.577,.665],
  34:[.081,.163,.595,.683],
  35:[.054,.134,.492,.569],
  36:[.054,.133,.51,.588],
  37:[.081,.156,.49,.568]
}
export function courses(b){
  if(!fields[b.n])return
  const [,,top,mid,side]=b.north
  const [c,m,y,p]=fields[b.n]
  return [[b.bottom,0],[side,1-p],[mid,1-y],[b.apex-2.025,1-m],[b.apex-top,1-c],[b.apex,1]]
}
export function paneFraction(b,y){
  const lines=b.alignment
  if(!lines)return (y-b.bottom)/b.height
  for(let j=1;j<lines.length;j++){
    const [v,bottom]=lines[j-1],[w,top]=lines[j]
    if(y<=w)return bottom+(top-bottom)*(y-v)/(w-v)
  }
  return 1
}

const tau=Math.PI*2
function wheel(b,ring,stone,iron,level){
  const [a,r,h]=b.north
  const y=b.apex-h,n=b.n
  stone(ring(0,y,r,level>1?44:24),.108,n>=38?.05:.033,1)
  if(level>1)stone(ring(0,y,r+.052,48),.157,.018,2)
  const axis=(q,t)=>[r*q*Math.sin(t),y+r*q*Math.cos(t)]
  const stroke=(fn,count=24,rad=.014,heavy=false)=>{
    const p=Array.from({length:count+1},(_,j)=>fn(j/count))
    if(heavy)stone(p,.116,rad,1)
    // The fine pattern inside the stone rim is dark even on the
    // backlit plate. Give it a lead profile, distinct from the stone.
    else iron(p,.067,rad*(level===1?1.34:1.12))
  }
  if(n===35){
    // Eight points, with re-entrant curved edges.
    for(let i=0;i<8;i++)stroke(u=>axis(.591+.389*(2*u-1)**2,(i+u)*tau/8),12,.013)
  }else if(n===37){
    // Four overlapping bows form a small, open, concave diamond in the middle.
    for(let j=0;j<4;j++){
      const t=j*tau/4
      stroke(u=>axis(.394+.57*Math.pow(Math.abs(2*u-1),2.4),t+(u-.5)*Math.PI),34,.016)
      stroke(u=>axis(.208+.123*(2*u-1)**2,t+u*tau/4),10,.013)
    }
    stroke(u=>axis(.762+.175*(Math.abs((u*4)%1-.5)*2)**2,Math.PI/4+u*tau),48,.012)
  }else if(n===39){
    for(let j=0;j<4;j++)
      stroke(u=>axis(.488+.433*(2*u-1)**2,(j+u)*Math.PI/2),16,.052,true)
  }else if(n===38){
    for(const [u,v] of [[0,22.5],[-20.5,-10.5],[20.5,-10.5]]){
      const radius=a*21.1/58
      stone(ring(a*u/58,y+v*b.height/1024,radius,28),.101,.048,1)
      if(level===2)stone(ring(a*u/58,y+v*b.height/1024,radius+.033,28),.158,.019,2)
    }
  }else if(n===34){
    for(let j=0;j<4;j++){
      const t=j*tau/4
      const xy=(u,v)=>[r*(u*Math.cos(t)+v*Math.sin(t)),y+r*(v*Math.cos(t)-u*Math.sin(t))]
      for(const s of [-1,1]){
        stroke(u=>xy(s*(.216+.218*Math.sin(u*Math.PI)),.288+u*.428),15)
        stroke(u=>xy(s*(.217-.22*u*u),.716+.186*Math.sin(u*2.46)),13)
        stroke(u=>xy(s*.207*Math.sin(u*Math.PI),.142+.548*u),13,.012)
      }
    }
  }else{
    // The main leaves on V33 and V36 turn in opposite directions.
    const count=n===33?4:3
    for(let j=0;j<count;j++){
      const t=j*tau/count+(n===33?Math.PI/4:0)
      const [x,z]=axis(n===33?.563:.515,t)
      const R=n===33?.379:.425
      stroke(u=>[x+r*R*Math.sin(t+tau*u),z+r*R*Math.cos(t+tau*u)],26,.013)
      stroke(u=>axis(.158+.459*Math.sin(Math.PI*u),t+(u-.5)*1.43),18,.011)
    }
  }
}

// The three finials remain legible from the far side of the square.
// A separate dark neck holds two paired leaf fans above a horizontal lip.
// X and Y follow the visible profile, the returns are interpolated.
function fleur(b,stone,x,y,level){
  const tall=b.n>=37
  const h=tall?.701:.548
  const collar=tall?.364:.289
  const stem=(a,c,d,e,r,t=1,z=.133)=>stone([[x+a,y+c],[x+d,y+e]],z,r,t)
  stem(0,-.025,0,collar,.054)
  stem(0,collar,0,h,.032,0,.115)
  stem(-.172,collar,.172,collar,.033,2,.147)
  stem(-.09,h,.09,h,.041,1,.123)
  for(const s of [-1,1]){
    const p=(u,v)=>[x+s*u,y+v]
    stone([p(.018,.038),p(.109,.129),p(.153,.069)],.126,.034,1)
    stone([p(.161,-.078),p(.235,.037),p(.302,-.016)],.118,.028,1)
    for(const k of [-1,1])
      stone([p(.056,h),p(.139,h+.043*k),p(.211,h+.049*k)],.141,.034,2)
    if(level===2){
      stem(.068*s,collar,.133*s,collar-.064,.029,0)
      stone([p(.028,.132),p(.099,.097),p(.127,.173)],.168,.027,2)
      stone([p(.201,-.028),p(.27,.008),p(.314,.076)],.107,.019,2)
      stem(.153*s,h-.045,.153*s,h+.049,.027,1)
      stem(.075*s,h-.058,.058*s,h+.067,.018,2)
      // The two small cusps below the main arch run to the mullions.
      const w=b.north[0]*.441
      stone([p(.008,-.117),p(w*.221,-.168),p(w*.512,-.284),p(w*.502,-.417),
        p(w*.817,-.441),p(w,-.583)],.087,.022,0)
    }
  }
  return h
}

export function northTracery(b,stone,iron,level,arch,loop){
  const [a,,h,mid,side]=b.north
  const {width:w,bottom,apex,rise}=b
  const r=w/2,top=apex-rise
  const rim=d=>[[-r-d,bottom],...arch(0,top,w+2*d,rise+d*1.03,level?16:6),[r+d,bottom]]
  stone(rim(.049),.1,.082,1)
  if(level)stone(rim(.101),.202,.042,2)
  const inner=apex-h-b.north[1]
  const shoulder=inner-.55
  for(const s of [-1,1]){
    const x=s*a/2
    const leg=[[x,bottom],[x,shoulder],[x+s*.014,shoulder+.303],[x+s*.051,shoulder+.466],
      [x+s*.137,shoulder+.65],[x+s*.306,shoulder+.893]]
    stone(leg,.098,.039,1)
    if(level>1)stone(leg,.178,.023,2)
  }
  if(!level)return
  wheel(b,loop,stone,iron,level)
  for(const col of [-1,0,1]){
    const x=col*a
    const y=col?side:mid
    const spring=col?inner+.302:inner-.022
    stone(arch(x,spring-.476,a*.959,.476,8),.106,.035,1)
    const up=b.n>=37?.578:.456
    stone(arch(x,y-up,a*.959,up,8),.102,.031,1)
    const high=fleur(b,stone,x,y,level)
    if(level<2)continue
    stone(arch(x,y-up-.015,a*.876,up-.042,10),.155,.018,2)
    const bars=fonte[b.n]?.bars.map(t=>apex-b.height*t/1024)||
      Array.from({length:11},(_,k)=>bottom+(k+1)*(shoulder-bottom)/11)
    for(const v of bars)if(v<y-.42||v>y+high+.031)
      iron([[x-.41*a,v],[x+.41*a,v]],.041,.015)
  }
}
