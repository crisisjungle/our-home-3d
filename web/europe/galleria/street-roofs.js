import {churchFrame} from './raffaele.js'
import {ShapeUtils,Vector2} from 'three'
import {LEAD,VENT,PAVERS,STONE,IRON,tone,cornice} from './stone.js'
import survey from './via.json' with {type:'json'}
import {picture,strip,pane,GRIT} from './street-stone.js'

// The Ciro block, Agnello corner, eastern return and Via Berchet are
// outside the existing DBT extraction. Retain the actual OSM rings
// including Berchet's inner court. Heights are photographic estimates
// except for the 26 m value on relation 2221145.
export function plate(b,rings,y,col,kind=PAVERS){
  const points=rings.flat(),[outline,...holes]=rings.map(loop=>loop.map(([x,z])=>new Vector2(x,z)))
  for(const t of ShapeUtils.triangulateShape(outline,holes)){
    const uv=t.map(i=>points[i])
    b.face(uv.map(([x,z])=>[x,y,z]),null,col,kind,uv)
  }
}

const gray=0xbab5aa,white=0xd5cfc5
function returning(f,h,c,bottom=0){
  f.panel(0,bottom,f.w,h,-.043,null,c,GRIT,[0,bottom,f.w,h])
  if(f.w>.98)cornice(f,h-.169,.218,.261,c)
}
function opening(f,x,w,y,h,sill=true){
  const l=x-w/2,r=x+w/2
  f.panel(l-.056,y-.045,r+.056,h+.051,-.01,null,0x625e57)
  picture(f,'blind',l,r,y,h,.018,0xbfb4a5)
  if(sill)f.block(l-.106,r+.106,y-.103,y+.034,-.068,.175,white)
  if(f.detail){
    f.block(l-.053,l+.025,y,h,-.042,.13,gray)
    f.block(r-.024,r+.057,y,h,-.064,.114,gray)
  }
}
function corner(f,height,n){
  returning(f,height,0xe2e1dc)
  const step=f.w/n
  for(let j=0;j<n;j++){
    const x=step*(j+.5)
    for(const y of [9.762,14.15,18.595,23.007])opening(f,x,1.386,y,y+2.632,j!==n-1)
    const l=x-1.643,r=x+1.643
    pane(f,l,r,.061,7.787,.021,2,2,.041,IRON,0x373536)
    f.block(l,r,4.546,5.017,.015,.144,0x47403a)
    if(f.detail){
      f.block(l,r,.027,.213,-.04,.318,0x827869)
      f.block(l,r,7.723,7.857,.006,.247,gray)
      for(const u of [l,r])f.block(u-.156,u+.155,.019,7.772,.021,.16,gray)
    }
  }
  for(const y of [8.292,12.683,17.136,21.571,26.166]){
    f.band(y-.113,.177,.208,.284,white,0,f.w-step*1.803)
    f.band(y-.009,.094,.091,.16,gray,f.w-step*1.8,f.w)
  }
  f.band(height-.18,.187,.317,.472,white)
  f.band(height-.702,.213,.401,.519,gray)
  // Photo c from the cathedral roof shows a planted setback, then a
  // sheet-metal penthouse. The backs are not visible in that photograph.
  f.block(.447,f.w-.462,height-.034,height+.649,-1.361,-.29,0x8e8478,true)
  const nH=Math.round(f.w/1.427)
  for(let j=0;j<nH;j++){
    const l=.658+(f.w-1.285)*j/nH
    const w=(f.w-1.285)/nH
    const y=height+1.883+.279*Math.sin(2.198*j)
    f.block(l,l+w+.021,height+.54,y,-1.533,-.443,j%3?0x6f794e:0x69734f,true)
    picture(f,'terrace',l,l+w,height+.612,y,-.435,0xabb375,[.009,.039,.558,.866])
  }
}
function tower(f,n,h,red=false,base=0){
  const col=red?0xce8663:0xdbd2c3
  f.panel(0,base,f.w,h,-.067,null,col)
  const pitch=f.w/n
  for(let i=0;i<n;i++){
    const c=(i+.5)*pitch,r=Math.min(1.321,pitch*.412)
    if(!base){
      const a=4.388-r
      f.panel(c-r-.113,.145,c+r+.113,4.559,.005,null,0x81715d)
      pane(f,c-r,c+r,.218,4.437,.035,2,2,.024,0x453f39,0x423a30)
      f.arch(c,a,r,r+.121,-.003,.179,gray)
      if(f.detail)f.block(c-r-.053,c+r+.053,2.791,2.946,.012,.135,IRON)
    }
    for(const y of [5.938,9.995,14.092,18.273,22.644]){
      if(y<base||y+2.556>h)continue
      opening(f,c,1.344,y,y+2.585)
      if(red&&(i%3===0&&y<13||i===2&&y===14.092)){
        f.block(c-.97,c+.97,y-.203,y+.011,-.019,.826,gray,true)
        f.block(c-.97,c+.97,y+.845,y+.928,.696,.768,IRON,true)
        if(f.detail)for(let j=-5;j<=5;j++)f.block(c+j*.172-.022,c+j*.172+.022,y,y+.849,.686,.735,IRON,true)
      }
    }
  }
  cornice(f,h-.192,.553,.397,col)
  if(!red)cornice(f,5.018,.276,.223,col)
}

function berchet(b){
  const [o,inner]=survey.berchet
  plate(b,survey.berchet,26,0xb2947c,LEAD)
  const a=b.frame(o[5],o[7])
  tower(a,7,26)
  tower(b.frame(o[7],o[9]),4,26)
  for(const ring of [inner,o])for(let j=0;j<ring.length;j++){
    if(ring===o&&j>=5&&j<9)continue
    const f=b.frame(ring[j],ring[(j+1)%ring.length])
    if(ring===o&&[2,10].includes(j))tower(f,j===2?3:4,26)
    else returning(f,26,0xd5c7b8)
  }
  // The old DBT subset ends at x=5 m. Cut the OSM building exactly
  // there so the digital Prague restoration mask stays local.
  const n=survey.north
  function clip(a,b){
    return [5,a[1]+(b[1]-a[1])*(5-a[0])/(b[0]-a[0])]
  }
  const rim=[clip(n[12],n[13]),...n.slice(13,22),clip(n[21],n[22])]
  plate(b,[rim],32,0xaea298,LEAD)
  for(let i=0;i<rim.length;i++){
    const f=b.frame(rim[(i+1)%rim.length],rim[i])
    if(i===1||i===8||i===9)tower(f,i===1?3:2,32)
    else returning(f,32,0xd1ccbd)
  }
}
function radegonda(b){
  const p=survey.radegonda,q=survey.pizza
  for(const [ring,h] of [[p,22.363],[q,20.53]]){
    plate(b,[ring],h,0xb98e72,LEAD)
    for(let j=0;j<ring.length;j++){
      const f=b.frame(ring[j],ring[(j+1)%ring.length])
      if(ring===p&&[4,5,8,9].includes(j))tower(f,3,h,true)
      else if(ring===q&&[1,2].includes(j))tower(f,j===1?3:2,h)
      else returning(f,h,0xe4d3bd)
    }
  }
  const back=survey.behind
  plate(b,[back],19.776,0xa38876,LEAD)
  // The OSM notch and San Raffaele share a party wall. Its plan line
  // cuts through the left canvas at chancel level. Keep the surveyed
  // upper outline but let the service wall meet the actual roof below.
  const frame=churchFrame(b),lower=back.slice()
  for(const j of [4,5]){
    const [x,z]=back[j]
    lower[j]=frame.base(-3.559,-(x-frame.x)*frame.az+(z-frame.z)*frame.ax)
  }
  for(let i=0;i<back.length;i++){
    const j=(i+1)%back.length
    returning(b.frame(back[j],back[i]),19.776,0xcbc2ae,i<3?0:11.876)
    if(i>=3){
      const f=b.frame(lower[j],lower[i])
      f.panel(0,0,f.w,11.876,-.043,null,0xcbc2ae,GRIT,[0,0,f.w,11.876])
      plate(b,[[lower[i],lower[j],back[j],back[i]].filter((p,k,a)=>a.indexOf(p)===k)],11.876,0xaa9481,LEAD)
    }
  }
}

export function streetEnd(b){
  const p=survey.agnello,h=27.991
  plate(b,[p],h,0x9a948b)
  const face=b.frame(p[0],p[1])
  corner(face,h,7)
  corner(b.frame(p[2],p[3]),h,6)
  corner(b.frame(p[3],p[4]),h,6)
  for(const i of [1,4,5])returning(b.frame(p[i],p[(i+1)%p.length]),h,0xd2cabc)
  const l=4.557,r=face.w-4.706
  face.block(l,r,h,h+2.969,-13.555,-4.287,0xaa9f93,true)
  face.floor(l-.017,r+.018,-13.576,-4.244,h+2.981,null,0x95a299,LEAD,
    [[l,4.244],[r,4.244],[r,13.576],[l,13.576]])
  strip(face,'copper',l,r,h+2.678,h+3.218,-4.161,5)
  berchet(b)
  radegonda(b)
}
