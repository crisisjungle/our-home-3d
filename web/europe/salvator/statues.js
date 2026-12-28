import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {F,G,W,joints,pi,tau,palette as C,line,blend} from './frame.js'
import figures from './figures.bin'

function readCarvings(parent,materials){
  const raw=unzlibSync(figures)
  const [n,count]=new Uint32Array(raw.buffer,raw.byteOffset,2)
  const p=new Int16Array(raw.buffer,raw.byteOffset+8,n*3)
  const uv=new Uint16Array(raw.buffer,raw.byteOffset+8+n*6,n*2)
  const faces=new Uint16Array(raw.buffer,raw.byteOffset+8+n*10,count*3)
  const intensity=raw.subarray(8+n*10+count*6)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(Float32Array.from(p,(x,i)=>x/1500+(i%3===1?26:0)),3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2,true))
  const col=new Float32Array(n*3)
  for(let j=0;j<n;j++)col.fill(intensity[j]/160,j*3,j*3+3)
  g.setAttribute('color',new T.BufferAttribute(col,3))
  g.setIndex(new T.BufferAttribute(faces,1))
  g.computeVertexNormals()
  const m=new T.Mesh(g,materials.carvings)
  m.name='Salvátor · čtrnáct kamenných soch'
  parent.add(m)
}

function railing(main,k,materials){
  const {box,picture,course,grid}=k
  const h=G.railing
  const foot=h-1.019
  const top=G.cornice
  const vase=7.391
  const span=G.span-.114
  box(0,top+.024,F-.132,2*span,foot-top,.592,C.stone)
  box(0,foot-.063,F-.13,2*span+.14,.113,.627,C.stone)
  box(0,foot+.035,F-.131,2*span+.062,.061,.604,C.light)
  box(0,h-.184,F-.124,2*span+.093,.094,.554,C.shade)
  box(0,h-.092,F-.124,2*span+.236,.092,.668,C.stone)
  const sticks=[]
  const stations=[0,G.innerSaint,G.outerSaint,vase,G.flank]
  const count=[6,1,4,4]
  for(const sign of [-1,1]){
    for(let i=0;i<stations.length-1;i++){
      const left=stations[i]+.343,right=stations[i+1]-.345
      for(let j=0;j<count[i];j++){
        const t=(j+.5)/count[i]
        sticks.push(new T.Matrix4().makeTranslation(sign*blend(left,right,t),foot+.088,F-.113))
      }
    }
    // The masonry railing returns to the façade across each side.
    box(sign*10.141,top+.02,(W+F)/2,.524,.636,F-W,C.stone)
    box(sign*10.141,h-.185,(W+F)/2,.548,.181,F-W,C.stone)
    for(let a=1;a<=6;a++)sticks.push(new T.Matrix4().makeTranslation(sign*10.141,foot+.087,W+.184+a*.412))
    box(sign*10.141,foot,W+.298,.59,1.03,.607,C.stone)
  }
  for(const x of [...stations,...stations.slice(1).map(u=>-u)]){
    const urn=x===0||Math.abs(x)===vase,w=urn?.676:.809
    box(x,foot-.047,F-.069,w,.952,.709,urn?C.stone:C.trim)
    box(x,h-.076,F-.063,w+.147,.149,.832,C.ash)
    if(!urn)picture('roundel',x,foot+.032,F+.29,.747,.764)
    course(x,F+.226,.635,w,[[top+.036,.042,C.trim],[foot-.088,.042,C.light],
      [foot-.073,.078,C.ash],[foot+.036,.09,C.stone],[foot+.046,0]])
  }
  for(const s of [-1,1]){
    // The floodlights are visible as dark fittings just below the rail.
    const x=4.217*s
    box(x,top+.097,F+.261,.35,.41,.204,C.dark)
    box(x,top+.212,F+.406,.258,.249,.22,0x443e32)
    box(x,top+.401,F+.466,.231,.062,.164,C.shade)
  }
  const spindle=joints(materials,'balustráda')
  spindle.box(0,0,0,.213,.103,.231,C.stone)
  spindle.lathe(0,0,[[.091,.121],[.143,.129],[.173,.092],[.246,.095],[.338,.143],
    [.444,.13],[.581,.072],[.627,.079],[.662,.109],[.683,.111]],C.stone,9)
  spindle.box(0,.679,0,.222,.088,.217,C.light)
  spindle.done(main,sticks)
}

function urns(main,near,materials){
  const vase=joints(materials,'vázy')
  const {lathe,grid}=vase
  const shape=[[0,.286],[.178,.291],[.23,.151],[.27,.136],[.301,.173],
    [.356,.241],[.439,.294],[.543,.304],[.653,.261],[.742,.165],[.781,.18],[.816,.153]]
  const p=t=>{
    const i=t*(shape.length-1)
    const j=Math.min(shape.length-2,Math.floor(i))
    return shape[j].map((x,n)=>blend(x,shape[j+1][n],i-j))
  }
  grid('vase',24,shape.length-1,(u,v)=>{
    const [h,r]=p(v),a=u*tau
    return [r*Math.sin(a),h,r*Math.cos(a),.5+.487*Math.sin(a),h/.823]
  })
  lathe(0,0,[[.808,.183],[.851,.157],[.857,.021]],C.trim,12)
  const iron=joints(materials,'lilie')
  const {rib}=iron
  const gold=0xc8a46b
  rib([[0,.813,0],[0,1.595,0],[0,1.95,0]],[.032,.018,.006],C.bronze,5)
  // Openwork stem, leaf scrolls and star-shaped metal blossoms seen on
  // the 2017 and 2022 photographs. Thin wires have no opaque backing.
  for(const sign of [-1,1])for(let j=0;j<3;j++){
    const y=1.143+j*.226,w=.383-j*.077
    const stem=t=>[sign*w*(1-Math.cos(pi*t*.83))*.537,y-.144+t*.254,.021*Math.sin(2*pi*t)]
    rib(line(9,stem),.011,C.bronze,5)
    rib(line(12,t=>{
      const a=pi*(2*t-.23)
      return [sign*(w*.63+.085*Math.cos(a)),y+.084*Math.sin(a),-.013]
    }),.008,C.tarnish,4)
    for(let l=0;l<5;l++){
      const [x,h,z]=stem(.93)
      const a=l*tau/5
      rib([[x,h,z],[x+.047*Math.cos(a),h+.059*Math.sin(a),z+.02],
        [x+.073*Math.cos(a),h+.084*Math.sin(a),z+.01]],[.011,.026,.004],l%2?C.trim:gold,4)
    }
  }
  for(let i=0;i<12;i++){
    const a=tau*i/12
    rib([[0,1.856,0],[.097*Math.cos(a),1.856+.097*Math.sin(a),0],
      [.142*Math.cos(a),1.856+.142*Math.sin(a),0]],[.014,.016,.002],gold,4)
  }
  const m=[]
  for(const x of [0,-7.391,7.391])m.push(new T.Matrix4().makeTranslation(x,G.railing+.074,F-.052))
  for(const sign of [-1,1])m.push(new T.Matrix4().makeTranslation(sign*10.568,G.slope+.05,W-.24).scale(new T.Vector3(.913,1.018,.913)))
  vase.done(main,m)
  iron.done(near,m)
}

function attributes(k){
  const {rib}=k
  const brass=0xba944f
  // One patriarchal cross on each papal figure. The other croziers have
  // a real spiral crook, so their eyes stay transparent against the sky.
  for(const [x0,x1,y,z,h,pope] of [
    [-G.flank,-G.flank+.563,20.235,F+.399,2.176,true],
    [-G.outerSaint+.146,-G.outerSaint+.499,20.291,F+.41,2.201,false],
    [-G.innerSaint+.289,-G.innerSaint+.558,20.116,F+.341,2.384,true],
    [G.innerSaint+.04,G.innerSaint+.587,20.218,F+.396,2.29,false],
    [G.flank+.283,G.flank+.452,20.154,F+.371,2.266,false],
  ]){
    const point=t=>[blend(x0,x1,t),y+h*t,z-.21*(t-.52)**2]
    rib(line(6,point),.019,brass,6)
    if(pope){
      for(let i=0;i<3;i++){
        const [x,v,d]=point(.944-i*.069),r=.139+i*.028
        rib([[x-r,v+.028,d],[x+r,v-.028,d]],.014,brass,6)
      }
    }else{
      rib(line(21,t=>{
        const a=pi*(2.031*t+1)
        const r=.113-.067*t
        return [x1+.113+r*Math.cos(a),y+h-r*Math.sin(a),z-.054]
      }),.018,brass,5)
    }
  }
  for(const [x,y,z,n] of [
    [G.outerSaint-.049,G.top-.127,F+.014,4],
    [-G.jesuitX,G.jesuit+.085,W,11],[G.jesuitX-.114,G.jesuit+.098,W,11],
    [-G.evangel-.147,G.outerTop+.065,W,9],[G.evangel+.013,G.outerTop+.075,W,9],
    [-G.second,G.innerTop+.066,W,9],[G.second-.103,G.innerTop+.046,W,9]
  ]){
    rib(line(18,t=>[x+.121*Math.cos(t*tau),y+.061*Math.sin(t*tau),z+.137*Math.sin(t*tau)]),.016,C.bronze,5)
    for(let j=0;j<n;j++){
      const a=j*tau/n
      rib([[x,y-.087,z],[x+.117*Math.cos(a),y+.061*Math.sin(a),z+.117*Math.sin(a)],
        [x+.179*Math.cos(a),y+.069*Math.sin(a),z+.188*Math.sin(a)]],[.009,.019,.002],C.bronze,4)
    }
  }
  for(const base of [-.02,1.021,2.317]){
    for(let j=-2;j<=2;j++){
      const a=base+.084*j
      rib([[.189,34.56,W+.043],[.189+.404*Math.cos(a),34.56+.417*Math.sin(a),W+.069],
        [.189+.51*Math.cos(a),34.56+.552*Math.sin(a),W+.07]],[.014,.026,.003],brass,4)
    }
  }
}

export function statues(main,near,materials){
  readCarvings(main,materials)
  const k=joints(materials,'zábradlí')
  railing(main,k,materials)
  attributes(k)
  k.done(main)
  urns(main,near,materials)
}
