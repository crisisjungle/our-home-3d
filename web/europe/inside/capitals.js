// Different canopies are visible in the lateral photos of the nave and the
// axial view towards the choir. Reuse only within each documented family.
import * as T from 'three'
import {workshop,tau,crown,line} from './stone.js'
import {uv,mantle} from './reliefs.js'
import {choirCapitals} from './ambulatory/choirFigures.js'
import atlas from './capitals.json'
const figureRows={
  soldier:[[.019,.392,.531],[.08,.308,.612],[.145,.341,.612],[.171,.321,.782],[.26,.16,.86],[.38,.11,.799],[.474,.064,.776],[.573,.041,.822],[.624,.069,.84],[.78,.164,.796],[.969,.24,.656]],
  knight:[[.038,.33,.482],[.059,.247,.542],[.15,.37,.594],[.18,.253,.568],[.22,.062,.702],[.345,.236,.873],[.42,.17,.977],[.507,.109,.95],[.59,.081,.967],[.827,.02,.84],[.953,.1,.77]],
  drape:[[.09,.383,.51],[.124,.337,.584],[.18,.34,.61],[.226,.233,.8],[.34,.113,.909],[.62,.134,.872],[.767,.239,.76],[.949,.182,.574],[.987,.17,.654]],
  herald:[[.027,.414,.619],[.071,.351,.671],[.128,.36,.65],[.188,.331,.554],[.234,.166,.75],[.347,.245,.898],[.438,.105,.939],[.53,.021,.918],[.71,.26,.808],[.93,.29,.756],[.966,.237,.793]],
  wShield:[[.014,.4,.577],[.066,.29,.639],[.138,.289,.622],[.186,.254,.62],[.26,.08,.94],[.42,.004,.868],[.571,.163,.844],[.788,.21,.754],[.951,.227,.869]],
  wCope:[[.007,.45,.585],[.047,.366,.686],[.141,.297,.613],[.19,.214,.788],[.32,.046,.961],[.431,.083,.94],[.489,.174,.943],[.552,.186,.803],[.776,.18,.787],[.956,.181,.761]],
  wSouth:[[.033,.416,.571],[.103,.341,.66],[.19,.401,.656],[.232,.243,.856],[.276,.107,.842],[.463,.054,.807],[.572,.143,.847],[.814,.195,.698],[.959,.135,.73]],
  wNorth:[[.038,.381,.521],[.082,.306,.672],[.17,.289,.564],[.235,.164,.823],[.296,.134,.89],[.397,.101,.83],[.485,.2,.921],[.534,.13,.777],[.853,.177,.767],[.956,.304,.806]],
  teacher:[[.056,.406,.55],[.109,.269,.634],[.175,.28,.584],[.229,.193,.7],[.293,.087,.856],[.358,.045,.971],[.54,.053,.895],[.763,.121,.823],[.965,.071,.739]],
  book:[[.031,.24,.401],[.098,.14,.45],[.19,.265,.435],[.244,.048,.597],[.318,.022,.75],[.399,.053,.884],[.532,.169,.797],[.697,.217,.772],[.944,.11,.673]],
  latin:[[.014,.39,.536],[.079,.304,.633],[.161,.341,.571],[.203,.276,.729],[.313,.103,.904],[.418,.087,.91],[.631,.132,.893],[.95,.16,.772],[.988,.138,.746]],
  other:[[.044,.446,.563],[.106,.385,.623],[.187,.342,.649],[.232,.119,.868],[.356,.085,.914],[.497,.162,.798],[.64,.196,.821],[.707,.22,.744],[.961,.279,.623]],
  tome:[[.013,.423,.612],[.092,.362,.713],[.149,.343,.65],[.24,.275,.756],[.315,.064,.887],[.409,.077,.946],[.539,.206,.835],[.611,.127,.78],[.892,.22,.748],[.972,.25,.817]],
  hood:[[.026,.306,.453],[.07,.176,.452],[.137,.16,.47],[.175,.144,.576],[.272,.103,.74],[.373,.127,.854],[.567,.212,.928],[.779,.196,.936],[.959,.159,.967]],
  east:[[.012,.463,.58],[.073,.334,.674],[.143,.339,.6],[.184,.267,.752],[.29,.167,.78],[.477,.033,.849],[.565,.171,.852],[.7,.264,.839],[.904,.332,.721],[.968,.236,.801]],
  eastSide:[[.02,.585,.729],[.077,.489,.76],[.16,.453,.759],[.202,.292,.792],[.32,.242,.968],[.409,.117,.721],[.668,.166,.75],[.917,.228,.843],[.967,.208,.846]],
  west:[[.022,.403,.594],[.069,.325,.638],[.177,.246,.588],[.22,.171,.695],[.38,.107,.848],[.49,.138,.915],[.57,.082,.816],[.718,.212,.736],[.929,.28,.72],[.978,.196,.872]]
}
const forms={
  sharp:['wPeak','wMould','wSouth','wNorth','drape','teacher'],
  fluted:['wBower','wMould','wCope','wShield','knight','book'],
  west:['wNiche','wFoot','knight','herald','book','wCope'],
  nave:['tabernacle','flowers','soldier','drape','teacher','book'],
  crossing:['cupola','scrolled','latin','tome','hood','other'],
  choir:['trefoil','sprig','east','west','eastSide','latin']
}
const cream=0xd6c6ac,trim=0xb9a789,gray=0xa09b8d
function carver(k,style,axial=0){
  const east=style==='choir',wide=style==='crossing',needle=style==='sharp'||style==='nave'
  const R=wide?1.475:1.275,front=wide?1.744:1.467,bottom=wide?18.774:east?19.056:18.781
  const rise=wide?2.134:east?2.32:2.018
  const [crest,frieze,...icons]=forms[style]
  // The annular ledges and mouldings flare from the octagonal shaft.
  const lathe=rows=>k.lathe('stone',0,0,rows.map(([h,r,g])=>[h,front*r,g]),8,0xcbbaa0,Math.PI/8,true)
  lathe([[17.34,R/front,.49],[17.58,1.065,.73],[17.927,1.17,.52],[18.073,1.158,.7],[18.159,1.173,.46],[18.422,1.21,.64],[18.49,1.244],[18.585,1.245],[18.73,1.09,.45],[18.78,1.037,.29],[23.253,1.026,.37],[23.408,1.17,.61],[23.587,1.205,.96],[23.696,1.128,.81],[23.851,1.19,.91],[24.003,1.138,.86],[24.035,.824,.51]])
  for(let i=0;i<8;i++){
    if(axial&&(i===4||i===4+axial))continue
    const a=i*tau/8,C=Math.cos(a),S=Math.sin(a)
    const p=(left,y,d)=>[C*d+S*left,y,S*d-C*left]
    const h=rise+[.05,-.02,.035,-.04][i%4]
    const cap=bottom+h+.11,span=.387*front
    const image=(key,y,H,r1,r2,b=span,tint=0xffffff)=>{
      k.grid('capitals',6,3,(u,v)=>{
        const d=r1+(r2-r1)*v+.022*Math.sin(u*Math.PI)
        return [...p(2*(u-.5)*b,y+H*v,d),...uv(atlas,key,u,v),.73+.25*Math.sin(u*Math.PI)]
      },tint)
    }
    image(frieze,17.613,.811,front*1.036,front*1.132,front*.449)
    image(east?'sprig':'leaf',23.219,.334,front,front*1.139,front*.452)
    const name=icons[(i+(style==='fluted'?1:0))%icons.length]
    const icon=(u,v,z)=>p(u*h,bottom+v*h,front*1.059+z*h)
    mantle(k,'capitals',atlas,name,figureRows[name],icon,
      {ratio:(wide?.398:.358)*(name==='east'||name==='west'?1.13:1),sides:8,tint:0xe9e5d9})
    k.lathe('stone',1.048*front*C,1.048*front*S,[[18.288,.064],[bottom-.12,.386],[bottom-.095,.402],[bottom,.405],[bottom,.015]],8,trim)
    if(east)image('shelf',18.591,.456,front*1.112,front*1.33,.418)
    const archHeight=east?1.25:needle?1.58:.893
    const shoulder=cap-(needle?.04:.156)
    const ogive=(u,r)=>p(u*span,shoulder+crown(u,span,archHeight),r)
    k.rib('stone',line(12,u=>ogive(2*u-1,front*1.122)),.085,cream,6)
    if(needle||east){
      k.grid('capitals',12,3,(u,v)=>{
        const b=u*2-1,t=1-Math.abs(b),y=shoulder+Math.max(.01,t)*(archHeight+.27)*v
        return [...p(b*span,y,front*1.153),...uv(atlas,crest,u,t*v)]
      },0xeee8d8)
      const t=cap+archHeight+.146
      k.lathe('stone',front*1.149*C,front*1.149*S,[[t-.2,.067],[t+.04,.152],[t+.119,.061],[t+.29,.105],[t+.45,.025]],6,cream)
      if(east)image('ogee',t-.233,.782,front*1.195,front*1.2,.229)
    }else{
      const top=wide?22.415:22.034
      for(const j of [-1,1]){
        k.grid('capitals',4,4,(u,v)=>{
          const t=(u-(j===1?0:1))*.985
          const depth=front*1.04+.372*Math.cos(t*1.46)+v*.051
          return [...p(t*span,cap+v*(top-cap)-.159*Math.cos(t*5)*(1-v),depth),...uv(atlas,wide&&i%2?'canopy':crest,.5+t*.5,v)]
        })
      }
      k.lathe('stone',front*C,front*S,[[cap+.115,.01],[cap+.155,.49],[top-.132,.53],[top+.02,.572],[top+.112,.469],[top+.16,.054]],6,gray,a)
      image(crest,top-.143,.226,front+.492,front+.562,.53,0xbaaf97)
    }
    // Narrow buttressing shafts at the arrises. The pinacles are separate
    // profiles, so they create parallax against the recessed figure.
    const t=a+Math.PI/8,x=1.117*front*Math.cos(t),z=1.117*front*Math.sin(t)
    k.lathe('stone',x,z,[[18.48,.118],[18.708,.151],[20.224,.121],[20.271,.17],[20.378,.153],[20.437,.117],[21.901,.086],[22.054,.142],[22.24,.119],[23.082,.034],[23.35,.001]],6,cream)
    const fin=east?'jamb':needle?'pin':wide?'point':'wFinial'
    const origin=wide?21.05:east?18.7:21.33,height=east?3.034:1.86
    k.grid('capitals',3,2,(u,v)=>[x+Math.cos(t)*.143+(u-.5)*Math.sin(t)*.199,origin+v*height,
      z+Math.sin(t)*.143-(u-.5)*Math.cos(t)*.199,...uv(atlas,fin,u,v)],0xd7c8ab)
    if(needle||wide)for(const dy of [22.38,22.73,22.957]){
      k.lathe('stone',x,z,[[dy-.082,.05],[dy,.114],[dy+.046,.044]],5,cream)
    }
  }
}
export function capitals(group,mats,piers){
  const styles=new Map()
  for(const [x,z,type] of piers){
    if(type==='side')continue
    if(x===140){
      const k=workshop(mats,'后殿柱头 · 侧壁')
      carver(k,'choir',Math.sign(z))
      k.finish(group,[new T.Matrix4().makeTranslation(x,0,z)])
      continue
    }
    const style=type==='cross'?'crossing':x>=134?'choir':x<14?'sharp':x<25?'fluted':x<36?'west':'nave'
    if(!styles.has(style))styles.set(style,[])
    const angle=(z>0?0:1)*tau/8+((x>23&&x<134)?Math.round((x-1.6)/9.6)%4*tau/8:0)
    const basis=new T.Matrix4().makeRotationY(angle)
    // 72–73 show the upper lip well below the lights on these two
    // piers. Keep the foot and the full-height shaft at survey levels.
    const drop=z===9.6?(x===107.2?.99:x===116.8?.508:0):0
    const scale=1-drop/(24.035-17.34)
    basis.scale(new T.Vector3(1,scale,1))
    styles.get(style).push(basis.setPosition(x,(1-scale)*17.34,z))
  }
  choirCapitals(group,mats)
  for(const [type,list] of styles){
    const k=workshop(mats,'大理石柱头 · '+type)
    carver(k,type)
    k.finish(group,list)
  }
}

// The four attached half piers do not count as free-standing supports.
// The west pair has unoccupied niches, as seen in im56L and mn53L.
export function halfPiers(k){
  for(const s of [-1,1])for(const outer of [false,true]){
    const z=(outer?19.2:9.6)*s,x=outer?1.409:1.465
    const low=outer?15.45:17.56,top=outer?16.89:23.885
    const col=outer?0xd6c4b6:0xf3ebe6
    k.lathe('stone',x,z,[[0,1.644],[.342,1.644],[.411,1.575],[.493,1.606],[.861,1.461],[1.032,1.517],[1.147,1.42],[1.212,1.191],[1.212,0]],12,col,0,true)
    k.lathe('stone',x,z,[[1.09,1.053],[low,1.053],[low+.19,1.3],[top-.274,1.27],[top,1.54],[top,1.102]],16,col)
    for(let i=-2;i<=2;i++){
      const a=i*tau/8,C=Math.cos(a),S=Math.sin(a)
      const post=(d,rows,n=9,c=col)=>k.lathe('stone',x+d*C,z+d*S,rows,n,c)
      post(.995,[[1.158,.306],[low-.13,.289],[low+.12,.352],[low+.356,.387]])
      if(outer)continue
      const b=1.35
      k.grid('capitals',8,4,(u,v)=>{
        const t=a+(u-.5)*tau/8,d=b+.125*v+.08*Math.cos(3*Math.PI*v)
        return [x+d*Math.cos(t),low+.242+v*5.513,z+d*Math.sin(t),...uv(atlas,s===1?'return':'returnR',1-u,v)]
      },0xfffcee)
      const T=a+Math.PI/8,X=x+b*Math.cos(T),Z=z+b*Math.sin(T)
      k.lathe('stone',X,Z,[[17.47,.056],[17.871,.27],[18.316,.249],[18.519,.155],[20.62,.127],[20.734,.22],[20.978,.119],[22.466,.109],[23.122,.035]],8,col)
      k.rib('stone',line(14,u=>{
        const t=a+(u-.5)*.581
        return [x+1.524*Math.cos(t),20.57+crown(u*2-1,.416,.918),z+1.524*Math.sin(t)]
      }),.064,col)
      post(1.435,[[21.44,.072],[21.65,.167],[21.86,.097],[22.3,.011]],6,col)
      post(.991,[[23.754,.237],[30.75,.235],[31.125,.461],[31.164,.451]])
    }
    for(const [q,r,rr,h] of [[low+.05,1.38,1.541,.181],[top-.45,1.487,1.621,.13],[top-.28,1.582,1.797,.177],[top-.095,1.641,1.751,.094]]){
      k.lathe('stone',x,z,[[q,r],[q+h,rr],[q+h,.098]],12,col,Math.PI/12,true)
    }
    if(!outer){
      k.lathe('stone',x,z,[[23.42,.985],[30.78,.985],[31.28,1.43],[31.29,0]],12,cream)
      k.lathe('lit',2.766,z-.33*s,[[31.135,.06],[31.289,.148],[31.44,.087]],7)
    }
  }
}
