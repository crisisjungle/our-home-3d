// Both transept end walls. Vallardi's south elevation and scale bar
// (1871, digital leaf 53), plan (58) and the two contemporary interiors.
// The plate faces the nave. The exterior reverses U and exchanges the
// two flanking windows when we turn around to look at the chapel.
import wingGlass from '../inside/wingGlass.json' with {type:'json'}
import {TAU,arch,oval,curve,marble,trim,shade,lintel,CARVE,METAL,ROOF,WING} from './stone.js'
import {aedicule,bud,eaves,crest,finial,spout} from './carving.js'
import {figure} from './statues.js'

export const high={width:9.32,bottom:29.456,apex:40.016,rise:7.48,count:9}
export const low={width:2.91,bottom:5.46,apex:21.62,rise:2.02,count:3}
const pitch=high.width/high.count
const wall=25.18
const lip=0xe8dccd
const surface=0x483c35

function plate(b,key,opening){
  const {width,bottom,apex,rise,count}=opening
  const top=apex-rise,r=width*.5,wide=count===9
  const centre=key.startsWith('back')
  const [left,base,du,dv]=wingGlass[key]
  const start=centre?12.84:bottom
  const outline=arch(0,top,width,rise,b.level?count*3:count)
  const uv=(x,y)=>[left+du*(.5-x/width),base+dv*(y-start)/(apex-start)]
  const scene=(x,y)=>[x,y,.074]
  for(let i=1;i<outline.length;i++){
    const [x,y]=outline[i-1],[u,v]=outline[i]
    b.face(scene(x,start),scene(u,start),scene(u,v),scene(x,y),0xffffff,WING,
      [uv(x,start),uv(u,start),uv(u,v),uv(x,y)])
  }
  // The wall of the altar masks the lower half of this window on
  // the inside. Do not invent stained glass there or stretch the top.
  if(centre){
    b.box(0,(start+bottom)/2,.05,width,start-bottom,.058,0x282522,METAL)
    if(b.level)for(let j=1;j<=7;j++)b.box(0,bottom+(start-bottom)*j/7,.091,width,.031,.027,0x292627,METAL)
  }
  const frame=d=>[[-r-d,bottom],...arch(0,top,width+d*2,rise+d*1.16,b.level?13:5),[r+d,bottom]]
  b.band(frame(.035),.163,wide?.163:.105,.258,shade,CARVE)
  if(!b.level)return
  const d=wide?1:.766
  // Sloping reveal recessed between three mouldings.
  b.band(frame(.383*d),.069,.372*d,.124,surface,CARVE)
  b.band(frame(.324*d),.214,.106*d,.378,marble,CARVE)
  b.band(frame(.541*d),.156,.095*d,.279,lintel,CARVE)
  b.band(frame(.716*d),.119,.119*d,.28,marble,CARVE)
  b.box(0,bottom-.134,.191,width+1.648*d,.254,.482,lintel)
  b.box(0,bottom-.282,.154,width+1.541*d,.103,.415,trim)
  if(b.level===2){
    b.band(frame(.094*d),.269,.038,.171,trim,CARVE)
    b.band(frame(.347*d),.413,.052,.088,trim,CARVE)
    b.band(frame(.622*d),.228,.039,.161,trim,CARVE)
  }
}
function pointed(b,x,h,w,rise,z,rr=.053){
  b.band(arch(x,h,w,rise,b.level===2?6:3),z,rr,.151,marble,CARVE)
  if(b.level<2)return
  const span=w*.49
  for(const d of [-1,1]){
    b.band(arch(x+d*span*.513,h+.004,span,.212,3),z-.067,.032,.139,lintel,CARVE)
    b.pin(x+d*.133,h+.136,z+.077,.053,.039,.01,trim,5,CARVE)
  }
  b.band(arch(x,h+.119,w*.529,rise*.7,3),z+.032,.027,.132,lip,CARVE)
}
function bar(b,u,y,h,z,r){
  b.box(u,(y+h)*.5,z,r*2,h-y,.209,marble,CARVE)
  if(b.level===2){
    b.pin(u,y,z+.118,h-y,r*.481,r*.483,trim,6,CARVE)
    b.pin(u,y,z+.066,.27,r*1.247,r,lintel,6,CARVE)
  }
}
function rose(b,north){
  // The photographed crowns have eight outer coloured petals and
  // an eight-spoked inner ring, with a small quatrefoil at the apex.
  const y=north?37.399:37.568,r=north?1.894:1.872,k=b.level===2?48:24
  b.band(oval(0,y,r,r,k),.191,.108,.197,trim,CARVE)
  b.band(oval(0,y,.556,.556,k/2),.197,.061,.139,marble,CARVE)
  if(!b.level)return
  b.band(oval(0,y,r-.153,r-.153,k),.241,.054,.189,lintel,CARVE)
  for(let i=0;i<8;i++){
    const a=i*TAU/8,dx=Math.cos(a),dy=Math.sin(a)
    b.band(oval(1.317*dx,y+1.317*dy,.417,.417,b.level===2?14:7),.175,.055,.139,marble,CARVE)
    if(b.level!==2)continue
    const p=a+TAU/16
    b.band(oval(.858*Math.cos(p),y+.858*Math.sin(p),.291,.291,10),.132,.039,.112,lintel,CARVE)
    b.band(oval(1.591*Math.cos(p),y+1.591*Math.sin(p),.135,.135,8),.158,.042,.162,trim,CARVE)
  }
  for(const s of [-1,1]){
    const p=(x,h)=>[x*s,y+h],w=high.bottom+7.224-y
    b.band(curve(p(1.73,-.921),p(2.166,-.253),p(1.791,.592),p(2.313,1.008)),.224,.069,.137,marble,CARVE)
    b.band(curve(p(2.071,w-.383),p(2.171,w+.295),p(2.641,.223),p(3.163,-.196)),.207,.065,.123,trim,CARVE)
    b.band(curve(p(3.111,w-.457),p(3.146,w+.054),p(3.154,w+.207),p(3.364,w+.251)),.217,.067,.116,marble,CARVE)
    b.band(oval(s*2.279,y+.137,.281,.451,12),.192,.06,.198,trim,CARVE)
    if(b.level===2){
      b.band(oval(s*2.731,y-.184,.191,.221,9),.194,.052,.162,marble,CARVE)
      b.band(oval(s*.421,y+1.974,.125,.194,9),.174,.056,.121,trim,CARVE)
      b.band(oval(s*.159,y+2.055,.139,.209,9),.174,.045,.138,marble,CARVE)
    }
  }
}
function great(b,north){
  const key=north?'highN':'highS'
  plate(b,key,high)
  // A low horizontal band sits below the nine lights in three groups
  // of three. The two outer shoulders rise higher to flank the rose.
  const y=high.bottom
  for(let i=-4;i<=4;i++){
    const x=pitch*i,n=Math.abs(i)
    const first=y+(n%3===0?3.274:2.619)
    const upper=y+(n===4?5.149:n>=2?6.577:5.707)
    if(i<4){
      const H=[6.593,6.888,6.87,6.179,6.179,6.87,6.888,6.593][i+4]
      bar(b,x+pitch*.5,y,y+H,.19,i===-2||i===1?.109:.077)
    }
    if(!b.level)continue
    pointed(b,x,first,pitch,.6,.182)
    if(n<4)pointed(b,x,upper,pitch,.647,.182)
    if(n===4){
      const s=Math.sign(i)
      b.band(curve([x-s*.519,upper-.49],[x-s*.46,upper+.216],[x-s*.243,upper+.451],[x+.118*s,upper+.632]),.164,.069,.151,marble,CARVE)
    }
    b.band(arch(x,y+.636,pitch,.579,4),.143,.059,.152,lintel,CARVE)
    if(b.level===2){
      for(const d of [-1,1])b.band(arch(x+d*pitch*.251,y+.077,pitch*.504,.289,3),.229,.039,.114,trim,CARVE)
      if(n%3===0)b.band(oval(x,y+.796,.238,.294,10),.177,.047,.112,marble,CARVE)
      else b.band(oval(x,y+.845,.183,.203,8),.219,.038,.098,trim,CARVE)
    }
  }
  rose(b,north)
  if(!b.level)return
  for(const Y of [y+.565,y+1.496]){
    b.box(0,Y,.228,high.width+.07,.097,.225,marble,CARVE)
    b.box(0,Y+.073,.277,high.width+.126,.038,.181,trim,CARVE)
  }
  // Above the large ogee the wall is fluted. The vertical fillets run
  // around the window and stop at the corbelled band under the crest.
  for(let j=-4;j<=4;j++){
    const x=j*1.442,u=Math.abs(x)
    const start=u>=5.55?29.598:32.536+Math.sqrt(Math.max(0,9.382**2-(3.776+u)**2))-.131
    b.pin(x,start,.061,45.503-start,.124,.126,lintel,5)
    if(b.level===2)b.pin(x,start,.15,45.46-start,.058,.06,trim,6)
    b.band(arch(x+.719,44.415,1.43,1.047,5),.142,.092,.244,trim,CARVE)
  }
  if(b.level<2)return
  const outer=arch(0,high.apex-high.rise,11.077,8.507,18)
  for(let i=1;i<outer.length-1;i+=2){
    const [x,h]=outer[i]
    bud(b,x,h,.158,.103,lintel)
    if(i%4===1)b.band(oval(x,h,.151,.197,8),.127,.049,.217,trim,CARVE)
  }
}
function lancets(b,key){
  const centre=key.startsWith('back')
  plate(b,key,low)
  const y=low.bottom,top=low.apex-low.rise,w=low.width/3
  for(const d of [-1,1])bar(b,d*w*.5,y,top+.241,.182,.068)
  b.band(oval(0,top+1.111,.634,.634,b.level===2?22:11),.202,.078,.156,trim,CARVE)
  if(!b.level)return
  for(let j=-1;j<=1;j++){
    pointed(b,j*w,top-.284,w,.61,.183,.053)
    if(b.level===2)b.band(oval(j*w*.349,top+1.073+(j?-.106:.258),.207,.242,9),.167,.044,.129,lintel,CARVE)
  }
  for(const d of [-1,1]){
    const u=d*2.003
    for(let i=0;i<4;i++)aedicule(b,u,6.262+3.374*i,.236,.917)
    b.pin(u+d*.285,4.678,.15,15.861,.115,.124,lintel,5)
    b.pin(u+d*.419,4.678,.091,15.347,.078,.065,trim,6)
  }
  // The centre sill in Vallardi's elevation has a shallow raised arc.
  if(centre){
    const path=Array.from({length:15},(_,j)=>[j*.2-1.4,5.36+.772*Math.sin(j*Math.PI/14)])
    b.polygon(path,.156,.289,lintel)
    b.band(path,.237,.078,.294,trim,CARVE)
  }
  if(b.level===2)finial(b,0,22.214,.198,1.033,.183)
}
function tiledRoof(b,x,z,u,w){
  // The slabs on the subsidiary roof slope away from the window sill.
  const peak=[0,26.843,-.175]
  const a=[x,wall,z],c=[u,wall,w]
  const uv=([X,,Z])=>[X/.83,Z/1.639]
  b.face(a,c,peak,null,marble,ROOF,[uv(a),uv(c),uv(peak)])
  if(!b.level)return
  b.rod(a,peak,.117,trim,6,.099,CARVE)
  const d=Math.hypot(u-x,w-z)
  for(let j=1;j<d/1.507;j++){
    const y=j*1.507/d
    const at=h=>[x*(1-h)+u*h,wall,z*(1-h)+w*h]
    b.rod(at(y),peak,.023,lintel,4,.016,CARVE)
  }
}
const points=[[-6.973,0],[-3.68,5.1],[3.68,5.1],[6.973,0]]
function projectingFace(b,d,key){
  b.box(0,(wall-1)*.5,-.37,d+.028,wall+1,.74,marble)
  b.box(0,1.581,.148,d,5.084,.326,lintel)
  b.box(0,.43,.08,d,.269,.648,shade)
  eaves(b,0,4.464,.074,d,Math.round(d/.728))
  eaves(b,0,wall,.024,d,Math.round(d/1.147))
  crest(b,0,wall,0,d,3.057,Math.round(d/1.122))
  if(b.level){
    // Short blind gables below the open crest, clearly visible over
    // the waterspouts in the published G.25 photographs.
    const n=Math.round(d/1.122)
    for(let j=0;j<n;j++){
      const x=d*((j+.5)/n-.5)
      b.band(arch(x,23.274,d/n,.933,5),.098,.081,.229,lintel,CARVE)
      if(b.level===2){
        for(const side of [-1,1])b.band(arch(x+d/n*.247*side,23.463,d/n*.467,.331,3),.174,.063,.174,marble,CARVE)
        b.band(oval(x,23.871,.149,.166,9),.146,.041,.115,trim,CARVE)
        b.shaft(x,24.396,.344,[[0,.073],[.079,.138],[.201,.062],[.274,.09],[.301,.034]],6,trim)
      }
    }
  }
  lancets(b,key)
}
function corner(b,x,z){
  // Gigante G.25, at the south chapel. The adopted work is documented
  // at 190 x 67 x 69 cm. Only the hand and head pose of this one corner
  // can be individually attributed. Its neighbours use relief figures.
  const side=Math.sign(x),a=side*.494
  const y=19.327
  const front=z+.617
  const X=x+Math.sin(a)*.509
  b.at(X,y,front,a,t=>{
    t.shaft(0,-.307,-.087,[[0,.164],[.206,.411],[.236,.443],[.311,.442]],5,trim)
    t.pin(0,0,-.222,2.502,.408,.445,shade,6)
    t.shaft(0,2.045,-.123,[[0,.328],[.122,.427],[.219,.492],[.324,.408]],6,lintel)
    if(!t.level)return
    for(const f of [-1,1]){
      t.pin(f*.458,-.138,.051,2.749,.066,.069,marble,5)
      t.at(f*.533,0,-.186,f*.713,r=>{
        aedicule(r,0,-.104,.26,1.409)
        spout(r,0,1.98,.278,.9)
      })
    }
    t.band(arch(0,2.327,.951,.746,6),.106,.088,.172,trim,CARVE)
    finial(t,0,2.855,.102,.746,.083)
    if(side<0){
      // The numbered figure stands between the two projecting mouths,
      // with a short corbel immediately above its turned head.
      t.box(0,1.989,.018,.656,.176,.638,lintel)
      t.box(0,2.111,.045,.711,.091,.702,trim)
    }else aedicule(t,0,0,.203,1.357)
  })
  if(side<0)figure(b,X+Math.sin(a)*.211,y,front+Math.cos(a)*.211,1.90,a,'tunic','chin')
}
export function chapel(b,s){
  const north=s===-1,wing=north?'N':'S'
  b.repeat('横厅高窗 '+wing,0,0,0,0,t=>great(t,north))
  for(let j=0;j<3;j++){
    const [x,z]=points[j],[u,w]=points[j+1]
    const d=Math.hypot(u-x,z-w),a=Math.atan2(z-w,u-x)
    const key=['right','back','left'][j]+wing
    b.repeat('礼拜堂三联窗 '+key,(x+u)/2,0,(z+w)/2,a,t=>projectingFace(t,d,key))
    tiledRoof(b,x,z,u,w)
  }
  for(const [x,z] of points){
    const foreground=z>0
    b.box(x,12.134,z,1.197,26.084,1.086,lintel)
    b.box(x,1.476,z,1.721,5.065,1.637,marble)
    b.box(x,4.363,z,1.737,.28,1.709,trim)
    if(!b.level)continue
    for(const a of [-1,1]){
      b.pin(x+a*.373,4.401,z+.363,20.844,.161,.124,marble,6)
      if(b.level===2)b.pin(x+a*.47,4.405,z+.442,20.833,.079,.083,trim,6)
    }
    const turns=foreground&&!north
    for(const y of turns?[7.77,13.662]:[7.77,13.662,19.836])aedicule(b,x,y,z+.603,1.364)
    if(turns)corner(b,x,z)
    b.box(x,25.024,z,1.506,.421,1.611,trim)
    if(!north){
      b.pin(x,25.18,z,2.665,.541,.106,lintel,7)
      finial(b,x,27.197,z,.638,.107)
    }
  }
}
