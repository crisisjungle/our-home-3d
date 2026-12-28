// The two nearer shafts in Zairon's Strebewek 10. The little figures
// stand OUTSIDE the lanterns in the intervals between them. Their scale
// and phase depend on the registration of the southern fourth bay.
// All Y coordinates below are cathedral elevations, in metres.
import {TAU,marble,trim,lintel,CARVE,METAL,WEATHER} from './stone.js'
import {stoneBracket,foliage} from './terrace-console.js'
import {labelled} from './terrace-marble.js'
import {bracketFigure,innerFigure} from './terrace-figures.js'

const step=TAU/8,sides=[-1,1]
const ivory=0xe8ddcc,warm=0xc6b59e,weathered=0xd7c8b3,iron=0x6b6059
export const seat=44.633,reach=1.147
export const bearing=id=>Math.PI+(id===61?-3:-9.5)*TAU/360
// The two observed axial kiosks stand farther out than the oblique
// returns. Fit those four to the post feet and springing lines. Keep
// the common first estimate elsewhere, where the shaft hides them.
export const kiosk={distance:.851,front:.979,oblique:.667,radius:.217,bed:44.078,spring:44.892,cap61:46.229,cap62:45.719}
export const angle=id=>bearing(id)+(id===61?1.743:-1.743)*TAU/360
export const distanceAt=(id,j)=>j===0?kiosk.front:j===(id===61?-1:1)?kiosk.oblique:kiosk.distance
function line(b,p,r,c=marble){
  const v=Object.create(b)
  v.skin=rows=>{
    b.skin(rows,c,CARVE)
    for(const row of [rows[0],rows.at(-1).reverse()])
      for(let j=2;j<row.length;j++)b.face(row[0],row[j-1],row[j],null,c,CARVE)
  }
  v.sweep(p,r,c,CARVE,6,1)
}

// Small hooked leaves on the projecting bed and the upper stops. The
// arrises fold away from the centre rib. Shadows belong inside the turn.
function hook(b,size,col){
  const full=size>.12
  const levels=full?[
    [0,.19,0,.17,.4],[.23,.39,.42,.15,.92],[.47,.48,.72,.132,.52],
    [.72,.54,.814,.135,-.13],[.895,.43,.716,.124,-.94],
    [.945,.31,.559,.102,-1.56],[.867,.194,.427,.092,-2.56],[.76,.127,.487,.046,-3.46]
  ]:[[0,.16,0,.18,0],[.32,.46,.21,.18,.63],[.68,.54,.49,.18,0],
    [.87,.41,.38,.136,-1.17],[.79,.22,.19,.087,-2.3]]
  const n=full?14:8
  const rows=levels.map(([y,w,d,r,turn])=>Array.from({length:n},(_,j)=>{
    const a=j*TAU/n
    const relief=r*(Math.sin(a)+.29*Math.cos(a*4))
    return [w*Math.cos(a)*size,(y-relief*Math.sin(turn))*size,(d+relief*Math.cos(turn))*size]
  }))
  b.skin(rows,col,CARVE)
  for(const row of [rows[0],rows.at(-1).reverse()]){
    for(let j=2;j<n;j++)b.face(row[0],row[j-1],row[j],null,col,CARVE)
  }
}
function cusp(b,foot,w,d,thickness,detail,col=marble){
  const h=detail?[[.5,0],[.289,0],[.286,.082],[.167,.089],[.178,.176],
    [.215,.233],[.195,.347],[.128,.417],[0,.445]]:[[.5,0],[.306,0],[0,.445]]
  const row=h.concat(h.slice(0,-1).reverse().map(([x,y])=>[-x,y])).map(([x,y])=>[x*w,foot+y*w])
  b.polygon([...row,[-w/2,foot+.596*w],[w/2,foot+.596*w]],d,thickness,col,CARVE)
  if(detail)b.band(row,d+thickness*.5,.023*w,.014,ivory,CARVE)
}

// The two dark circular bosses immediately above the side gable of 62
// are masks. At this size retain the outline, brow, nose and lower lip.
function mask(b,y,z,aged){
  b.shaft(0,y,z,[[-.047,0],[-.035,.023],[-.016,.031],[.011,.033],
    [.027,.027],[.04,.019],[.044,0]],8,aged?0xd9c4a6:trim,step/2,CARVE)
  const p=(x,h,d)=>[x,y+h,z+d]
  for(const s of sides)line(b,[p(.035*s,-.013,.004),p(.031*s,.01,.012),
    p(.023*s,.023,.019),p(.01*s,.019,.026)],[.009,.014,.012,.008],aged?warm:ivory)
  line(b,[p(0,.017,.023),p(0,-.005,.038),p(0,-.012,.026)],[.007,.009,.004],ivory)
}

function lantern(b,id,j,close){
  const hi=b.level===2&&close
  const aged=id===62&&j===1
  const {bed,spring,radius}=kiosk,cap=id===61?kiosk.cap61:kiosk.cap62
  const base=aged?weathered:lintel,roof=aged?0xe8d6c0:marble
  const edge=aged?0xdcc7ad:ivory,finish=aged?WEATHER:CARVE
  // Chamfered lower block, collar and the separate slab bearing the
  // eight colonnettes. The second arch is clear behind the front arch.
  b.shaft(0,0,0,[[42.702,0],[42.702,.165],[42.839,.217],[bed-.33,.219],[bed-.241,.25],
    [bed-.066,.25],[bed-.049,.231],[bed-.03,.25],[bed,.247],[bed,0]],
    8,base,step/2,CARVE)
  const count=hi?8:4
  for(let i=0;i<count;i++){
    const t=i*TAU/count
    b.at(0,0,0,t,v=>{
      const r=hi?radius*Math.cos(step/2):.166,w=2*r*Math.tan(Math.PI/count)
      const x=w*.5
      v.pin(x,bed-.003,r,spring-bed+.031,hi?.042:.053,hi?.036:.048,ivory,6,CARVE)
      cusp(v,spring,w+.002,r,.046,hi,roof)
      if(!hi||Math.cos(t)<-.1)return
      v.shaft(x,spring,r,[[-.029,.037],[-.013,.047],[.003,.047],[.018,.043],
        [.037,.039],[.376,.031],[.392,.043],[.411,.04],[.433,.027]],6,edge,0,CARVE)
      // Blind stone tympana above the open trefoil. On both visible
      // hoods the plate sits just behind the sloping arrises, not at
      // the back of the shafts. Do not fill the aperture underneath.
      const observed=(j===0||j===(id===61?-1:1))&&Math.cos(t)>.001
      if(observed){
        const lower=spring+.098
        v.polygon([[-x,lower],[x,lower],[x,spring+.199],[.004,spring+.369],
          [-.004,spring+.369],[-x,spring+.199]],r+.009,.022,roof,CARVE)
        v.band([[-.05,lower],[0,spring+.298],[.05,lower]],r+.022,.006,.012,ivory,CARVE)
        v.shaft(0,lower,r+.023,[[.018,.009],[.037,.021],[.091,.018],[.124,.013],
          [.148,0]],5,edge,0,CARVE)
      }
      v.band([[-x,spring+.093],[0,spring+.368],[x,spring+.093]],
        r+(observed?.022:.007),observed?.012:.017,observed?.023:.038,edge,CARVE)
      hookAt(v,x,spring+.38,r+.012,.055,edge)
      if(!observed&&i%2===0)v.pin(0,spring+.097,r+.012,.151,.025,.013,base,5,CARVE)
      if((j===0||j===(id===61?-1:1))&&(i===0||i===(id===61?1:7)))mask(v,spring+.388,r,aged)
    })
  }
  b.shaft(0,0,0,[[spring+.079,0],[spring+.092,.222],[spring+.392,.218],
    [spring+.421,.21],[cap-.224,.084],[cap-.186,.087],[cap-.176,.122],[cap-.139,.123],
    [cap-.128,.093],[cap-.048,.114],[cap-.018,.136],[cap,.129],[cap,0]],8,roof,step/2,finish)
  if(!hi)return
  for(let j=-2;j<=2;j++)b.at(0,0,0,j*step+step/2,v=>{
    v.rod([0,spring+.377,.212],[0,cap-.187,.084],.02,edge,5,.009,CARVE)
    if(id===62){
      // Shorter scalloped roof and broad cut top on the opposite tower.
      for(let n=0;n<3;n++)hookAt(v,0,spring+.418+.061*n,.192-.035*n,.046,edge)
    }
  })
  for(let j=0;j<12;j++)b.at(0,0,0,j*TAU/12,v=>
    v.box(0,cap-.087,.108,.032,.056,.029,id===61?lintel:edge,CARVE))
  for(let j=-2;j<=2;j++)b.at(0,0,0,j*step,v=>{
    const z=.206
    v.pin(0,42.856,z,bed-43.214,.034,.023,edge,5,CARVE)
    v.shaft(0,bed,z,[[-.407,.024],[-.36,.045],[-.347,.038],[-.324,.046],
      [-.285,.027],[-.271,.043],[-.253,.026]],6,base,0,CARVE)
  })
}
function hookAt(b,x,y,z,r,c=ivory){b.at(x,y,z,0,v=>hook(v,r,c))}

// Only three short ties can be picked out behind the shoulders. Model
// the alternating planes of their links, not a painted diagonal.
function tie(b,x,y){
  const d0=.881,d1=1.121
  b.rod([x,y,d0-.036],[x,y,d0+.024],.0065,iron,6,.005,METAL)
  b.rod([x,y,d1-.014],[x,y,d1+.036],.005,iron,6,.0065,METAL)
  for(let k=0;k<6;k++){
    const mid=d0+.018+k*(d1-d0-.036)/5
    const rings=Array.from({length:12},(_,i)=>{
      const a=TAU*i/12
      return Array.from({length:4},(_,j)=>{
        const t=j*TAU/4,r=.0029*Math.cos(t),s=.0029*Math.sin(t)
        const h=(.011+r)*Math.sin(a),z=mid+(.028+r)*Math.cos(a)
        return k%2?[x+h,y+s,z]:[x+s,y-h,z]
      })
    })
    b.skin([...rings,rings[0]],iron,METAL)
  }
}

function bracket(b,id,s){
  stoneBracket(b,id,s,seat,reach)
  if(b.level!==2)return
  if(id===62)tie(b,s===1?-.031:.035,seat+(s===1?.593:.521))
  else if(s===1)tie(b,-.034,seat+.487)
}

// The intervening piers carry the small figures. In Strebewek 01 and
// 04 the leaf-lined upper edge and the open arcade are distinct courses.
function divider(b,id,detail,side){
  const primary=side===(id===61?-1:1)
  // On the two exposed piers a straight joint separates the stem from
  // the blind gable. Keep the lower end and the iron anchors in place.
  const rise=primary?.087:0
  b.box(0,44.114+rise/2,.689,.244,2.599+rise,.407,marble,CARVE)
  if(detail)foliage(b,id,side)
  else b.shaft(0,0,.935,[[42.717,.189],[42.851,.231],[43.295,.174],
    [44.045,.113],[44.29,.077],[44.316,0]],6,id===61?warm:lintel,0,CARVE)
  b.shaft(0,0,.746,[[45.376+rise,.171],[45.414+rise,.181],[46.241,.077],
    [46.323,.059],[46.342,0]],6,lintel,0,CARVE)
  if(!detail)return
  if(primary){
    b.box(0,45.505,.758,.267,.019,.303,lintel,CARVE)
    b.polygon([[-.121,45.503],[.121,45.503],[0,45.843]],.878,.044,marble,CARVE)
    b.band([[-.094,45.524],[0,45.783],[.094,45.524]],.904,.009,.024,trim,CARVE)
    b.pin(0,45.53,.903,.186,.018,.01,lintel,6,CARVE)
    b.shaft(0,45.833,.853,[[-.034,.038],[-.019,.068],[.024,.066],[.038,.048]],6,trim,0,CARVE)
  }
  for(const s of sides){
    b.rod([s*.149,45.397+rise,.888],[0,45.832,primary?.904:.861],.021,trim,5,.014,CARVE)
    for(let k=0;k<4;k++){
      const x=.132-.034*k
      hookAt(b,x*s,45.454+rise+(.107-rise/4)*k,primary?.893:.872,.071,k%2?warm:ivory)
    }
  }
  for(let k=0;k<3;k++)hookAt(b,0,45.872+k*.114,.812-k*.016,.081,marble)
}

function crown(b,top){
  b.shaft(0,0,0,[[46.246,.639],[46.321,.608],[46.343,.676],[46.498,.674],
    [46.53,.704],[46.563,.698],[46.61,.498],[48.06,.459],[48.393,.487],
    [top-.364,.121],[top-.312,.223],[top-.243,.253],[top-.07,.316],
    [top,.313],[top,0]],8,lintel,step/2,CARVE)
  for(let k=0;k<8;k++)b.at(0,0,0,k*step,v=>{
    v.pin(0,46.542,.454,1.855,.078,.058,ivory,5,CARVE)
    v.rod([0,48.318,.449],[0,top-.29,.113],.048,trim,5,.024,CARVE)
    if(b.level!==2)return
    for(let j=-2;j<=2;j++)v.box(j*.098,46.409,.62,.058,.117,.046,marble,CARVE)
    v.pin(0,46.578,.565,.699,.076,.024,trim,6,CARVE)
    for(let j=0;j<5;j++)hookAt(v,0,48.356+j*.413,.451-j*.063,.097-j*.008)
  })
}

// Only the two front returns in the plate are visible below the foliage.
// Keep the undersides closed where the posts come forward of the drum.
export const support={61:4.706,62:-15.099,reach:1.179,half:.122,bed:40.498,spring:42.702}
function footArcade(b,id){
  const {reach:d,half:x,bed,spring}=support
  b.at(0,0,0,Math.PI+support[id]*TAU/360,v=>{
    // The bottom disappears behind the crest. Return into the shaft and
    // do not extend the visible free-standing part through the railing.
    v.box(0,bed-.057,.822,.353,.117,.847,lintel,CARVE)
    v.box(0,bed-.019,1.095,.378,.039,.319,marble,CARVE)
    for(const sign of sides){
      v.shaft(sign*x,bed,d,[[0,.081],[.043,.081],[.057,.067],[spring-bed-.032,.065],
        [spring-bed-.022,.075],[spring-bed-.009,.075],[spring-bed-.003,.068],[spring-bed+.024,.068]],
        4,trim,step,CARVE)
    }
    cusp(v,spring,.306,d,.089,b.level===2)
    v.box(0,spring+.148,1.037,.313,.104,.307,marble,CARVE)
    for(const sign of sides)v.box(sign*x,spring+.065,1.079,.093,.156,.217,lintel,CARVE)
  })
}

export function terraceNeedle(b,site,lower){
  const {id,x,z,a,base,scale,tip}=site
  b.repeat('南露台 '+id+' 尖塔',x,0,z,a,v=>{
    const top=tip-2.22
    v.at(0,base,0,0,lower,scale,(top-base)/16,scale)
    if(!v.level){
      // The skyline raster and the visible LODs must share a batch key.
      v.shaft(0,0,0,[[40.364,.8],[40.38,1.378],[45.83,1.378],[46.311,1.207],
        [46.54,.849],[47.31,.753],[48.399,.567],[top-.314,.181],[top,.343],[top,0]],8,lintel,step/2,CARVE)
      return
    }
    footArcade(v,id)
    v.at(0,0,0,bearing(id),t=>{
      labelled(t,id,6,()=>t.shaft(0,0,0,[[42.364,.636],[42.722,.781],[43.536,.778],[43.705,.804],
        [43.838,.749],[43.896,.606],[44.904,.594],[45.312,.601],[45.355,.757],
        [46.263,.633]],8,marble,step/2,CARVE))
      for(let j=-3;j<=4;j++)t.at(0,0,0,j*step,p=>{
        const detail=v.level===2&&Math.abs(j)<=1
        const oblique=id===61?-1:1
        p.at(0,0,0,angle(id)-bearing(id),a=>a.at(0,0,distanceAt(id,j),0,r=>{
          if(detail&&j!==0)cusp(r,42.752,.263,.177,.061,true)
          if(j===0||j===oblique){
            labelled(r,id,j===0?3:4,()=>lantern(r,id,j,detail))
            r.at(0,kiosk.bed,0,0,q=>innerFigure(q,id,j))
          }else lantern(r,id,j,detail)
        }))
        p.at(0,0,0,step/2,d=>{
          const visible=j===-1||j===0
          if(!visible)return divider(d,id,false)
          const side=j===-1?-1:1
          labelled(d,id,side===oblique?1:5,()=>{
            divider(d,id,v.level===2,side)
            bracket(d,id,side)
          })
          labelled(d,id,side===oblique?2:5,()=>d.at(0,seat,reach,0,q=>bracketFigure(q,id,side)))
        })
      })
      crown(t,top)
    })
  })
}
