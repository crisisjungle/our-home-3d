// Four small figures on the inner edge of the southern flight. Coordinates
// are metres from the upper face of each bracket. Only the two central
// figures are nearly frontal in Zairon's Strebewek 10. Keep the outer ones
// simple where the stone mullions or the edge of the picture intervene.
import {TAU,marble,lintel,trim,CARVE} from './stone.js'

const sides=[-1,1],warm=0xd6c6ae,relief=0xe9ddce
function solid(b,rows,c){
  b.skin(rows,c,CARVE)
  const top=rows.at(-1),base=rows[0]
  for(let j=2;j<base.length;j++){
    b.face(base[0],base[j-1],base[j],null,c,CARVE)
    b.face(top[0],top[j],top[j-1],null,c,CARVE)
  }
}
function loft(b,levels,c=marble,fold=0){
  const n=b.level<2?7:fold?24:12
  const rows=levels.map(([y,w,d,x=0,z=0],j)=>Array.from({length:n},(_,i)=>{
    const a=i*TAU/n
    const r=1+fold*(Math.sin(a*7+j*.21)+.45*Math.sin(a*4-j*.13))
    return [x+w*r*Math.cos(a),y,z+d*r*Math.sin(a)]
  }))
  solid(b,rows,c)
}
function stroke(b,pts,r,c=marble,n=7,smooth=2){
  // Close the end grain of the feet, hands and individual folds as well
  // as the visible outside of the carved stone.
  const v=Object.create(b)
  v.skin=rows=>solid(b,rows,c)
  v.sweep(pts,r,c,CARVE,b.level<2?5:n,b.level<2?1:smooth)
}
function bead(b,[x,y,z],[w,h,d],c=marble){
  loft(b,[-.984,-.61,0,.61,.984].map(t=>{
    const k=Math.sqrt(1-t*t)
    return [y+t*h,w*k,d*k,x,z]
  }),c)
}
function foot(b,x,z,turn){
  b.at(x,0,z,turn,q=>{
    loft(q,[[-.002,.026,.045,0,.014],[.008,.029,.05,0,.016],
      [.017,.027,.048,0,.015],[.025,.024,.031,0,.002],
      [.04,.021,.021,0,-.003],[.059,.02,.018,0,-.004]],warm)
  })
}

// The suspended cloth has a sharp edge, a folded return and a broad
// hollow. Keep a common surface around the hip instead of separate tubes.
function drapery(b,curve,depth=1,c=marble){
  const profile=[[-1,-.67],[-.67,-.94],[.04,-.89],[.86,-.09],[1,.34],
    [.85,.73],[.53,.29],[.08,.12],[-.31,.44],[-.69,1],[-.93,.63]]
  const rows=curve.map(([x,y,z,w,angle])=>{
    const a=angle*TAU/360
    return profile.map(([h,d])=>[x+d*depth*w*.72*Math.sin(a),y+h*w,z+d*depth*w*.72*Math.cos(a)]).reverse()
  })
  solid(b,rows,c)
}
function face(b,x,y,z,turn,h,bearded=false){
  b.at(x,y,z,turn,v=>{
    if(b.level<2){
      loft(v,[[-.112,.028,.021,0,-.008],[-.069,.024,.025,0,-.007],
      [-.045,.027,.033,0,.006],[-.023,.038,.039,0,.003],
      [.006,.043,.046],[.031,.040,.042],[.047,.029,.033],[.053,.012,.012]])
      return
    }
    // The photographs resolve the ridgeline of the face and the edge
    // of the hair, not the eyes, an expression or the sitter's identity.
    loft(v,[[-.112,.027,.026,0,-.008],[-.084,.024,.025,0,-.01],
      [-.058,.022,.023,0,-.011],[-.031,.025,.024,0,-.012],[-.012,.024,.029,0,-.011]])
    const profile=[[-.05,.009,.011,.024],[-.047,.019,.028,.012],[-.041,.027,.036,.006],
      [-.034,.032,.04,.003],[-.029,.034,.041,.003],[-.026,.035,.043,.003],
      [-.022,.036,.043,.002],[-.017,.037,.044,.001],[-.014,.038,.045,.001],
      [-.009,.039,.045,.001],[-.004,.04,.046,0],[.003,.041,.046,0],
      [.009,.041,.047,0],[.016,.041,.046,0],[.028,.039,.045,-.001],
      [.041,.032,.036,-.002],[.048,.021,.023,-.005],[.053,.01,.011,-.007]]
    const rings=profile.map(([h,w,d,z0])=>Array.from({length:24},(_,j)=>{
      const a=j*TAU/24,x=w*Math.cos(a),t=Math.sin(a)
      const deform=(u,v,r,s)=>Math.exp(-(((Math.abs(x)-u)/r)**2+((h-v)/s)**2))
      const nose=.012*deform(0,-.012,.007,.011)
      const cheek=.005*deform(.021,-.01,.01,.014)
      const brow=.003*deform(.015,.009,.013,.006)-.004*deform(.019,.002,.011,.005)
      const lip=.0015*deform(.005,-.028,.013,.006)-.002*deform(.006,-.029,.011,.002)
      return [x,h,z0+d*t+Math.max(t,0)*(nose+cheek+brow+lip)]
    }))
    solid(v,rings,marble)
    bead(v,[0,.029,-.014],[.044,.03,.038],relief)
    for(const s of sides){
      bead(v,[s*.039,-.008,-.003],[.006,.011,.008])
      stroke(v,[[s*.022,.044,-.011],[s*.038,.022,-.014],[s*.034,.001,-.029],
        [s*.026,-.023,-.027]],[.009,.008,.011,.006],lintel,5)
    }
    if(bearded)loft(v,[[-.075,.009,.01,0,.032],[-.062,.021,.016,0,.032],
      [-.044,.029,.022,0,.027],[-.031,.022,.013,0,.032]],lintel,.065)
  },h,h,h)
}

function bent(b){
  const hi=b.level===2
  for(const s of sides){
    const left=s<0
    const ankle=left?[-.033,.061,.012]:[.034,.067,.036]
    const knee=left?[-.062,.153,.047]:[.034,.19,.078]
    const hip=[-.029+.036*s,.291,-.005]
    stroke(b,[hip,[hip[0],.23,knee[2]*.55],knee,[knee[0],knee[1]-.05,knee[2]-.026],
      ankle,[ankle[0],.028,ankle[2]]],[.044,.042,.032,.034,.019,.023],marble,10,3)
    foot(b,ankle[0],ankle[2],s*.31)
  }
  // The heavy band passes behind the left hip, crosses the waist and
  // hangs over the upper part of the bent leg.
  loft(b,[[.206,.049,.053,-.04,0],[.256,.073,.07,-.032,.008],
    [.312,.082,.068,-.039,-.009],[.351,.057,.049,-.035,-.008]],lintel,.048)
  if(hi){
    drapery(b,[[-.058,.346,-.046,.019,-161],[-.107,.34,-.056,.037,-134],
      [-.136,.317,-.012,.043,-90],[-.121,.301,.047,.037,-57],
      [-.09,.284,.075,.037,-23],[-.04,.281,.086,.028,0],
      [.006,.294,.067,.018,19],[.027,.329,.042,.009,33]],1.11,relief)
    drapery(b,[[-.102,.277,-.01,.021,-100],[-.107,.253,.046,.026,-67],
      [-.093,.216,.067,.031,-40],[-.068,.211,.089,.018,-9],
      [-.022,.236,.077,.014,9],[.027,.281,.053,.009,26]],.89)
  }else{
    const bands=[
      [[-.072,.344,-.049],[-.123,.306,-.013],[-.109,.27,.061],[-.04,.272,.086],[.033,.329,.052]],
      [[-.07,.29,-.028],[-.091,.226,.071],[-.066,.205,.089],[-.016,.231,.079],[.029,.282,.05]]
    ]
    for(const band of bands)stroke(b,band,[.013,.028,.022,.017,.01])
  }
  loft(b,[[.29,.055,.052,-.033,-.012],[.323,.064,.054,-.032,-.01],
    [.384,.054,.045,-.015,-.003],[.426,.064,.055,-.009,.009],
    [.462,.081,.05,-.012,.013],[.487,.066,.037,-.012,.018],[.504,.031,.027,-.011,.025]])
  face(b,-.009,.559,.046,-.41,.91,true)
  // A thick, foreshortened oval object spans the two hands. Its use
  // cannot be inferred from the plate. Preserve the air below the rim.
  const n=hi?24:9
  const item=[[-.011,.86],[-.006,1],[.006,1],[.011,.86]].map(([dy,k])=>
    Array.from({length:n},(_,j)=>{
      const a=j*TAU/n,u=Math.cos(a)*k,v=Math.sin(a)*k
      return [.103+u*.068+v*.008,.396+u*.075+dy+v*.031,.106-u*.04+v*.036]
    }))
  solid(b,item,relief)
  // Near arm crosses in front of the waist. The other arm reaches the
  // far lip of the object and turns down over the edge.
  stroke(b,[[-.067,.463,.033],[-.062,.426,.072],[-.04,.409,.114],
    [.016,.413,.139],[.065,.423,.15],[.107,.429,.147]],
    [.037,.03,.032,.026,.018,.014])
  stroke(b,[[.032,.473,.008],[.073,.47,-.012],[.104,.47,.001],
    [.148,.477,.028],[.174,.476,.055],[.174,.451,.102]],
    [.035,.027,.024,.021,.018,.013])
  if(!hi)return
  for(let j=-1;j<=1;j++)stroke(b,[[.074,.425+.006*j,.146],
    [.102,.434+.006*j,.14],[.126,.447+.005*j,.125]],[.006,.005,.003],trim,5)
  stroke(b,[[.166,.48,.046],[.174,.467,.077],[.17,.451,.096],[.148,.442,.103]],
    [.014,.015,.011,.004],marble)
  stroke(b,[[-.045,.282,.073],[-.092,.285,.08],[-.111,.303,.065],
    [-.13,.328,.016]],[.004,.006,.007,.002],trim,5)
  stroke(b,[[.012,.382,.037],[.019,.404,.05],[.008,.442,.06],
    [-.02,.464,.058]],[.006,.008,.007,.003],relief,5)
}
function mantle(b){
  for(const s of sides)foot(b,s*.06,.006,s*.38)
  loft(b,[[.012,.082,.061],[.047,.104,.081,0,.002],[.144,.093,.067,.007,.004],
    [.291,.083,.071,.029,.01],[.394,.071,.068,.034,.009],[.469,.064,.056,.034,.008],
    [.524,.081,.063,.031,.006],[.573,.088,.067,.028,.002],[.601,.074,.062,.027,.002],
    [.618,.043,.044,.029,.008]],marble,.059)
  face(b,.032,.696,.024,.4,1.015)
  const folds=[
    [[-.031,.53,.025],[-.058,.444,.012],[-.051,.274,.028],[-.079,.079,.024]],
    [[.003,.534,.058],[.054,.428,.079],[.068,.354,.081],[.087,.121,.057]],
    [[.028,.511,.066],[.036,.342,.085],[-.006,.143,.076],[-.061,.127,.044]],
    [[-.071,.218,.017],[-.057,.127,.061],[.015,.07,.073],[.056,.057,.051]],
    [[.093,.437,.023],[.091,.287,.058],[.071,.209,.071],[.069,.092,.057]],
    [[.024,.384,.077],[.047,.269,.081],[.046,.117,.074],[.078,.038,.055]],
    [[.006,.088,.074],[.027,.057,.084],[.052,.038,.078],[.091,.05,.049]],
    [[-.014,.446,.04],[.009,.363,.081],[-.014,.249,.077],[-.043,.145,.066]]
  ]
  for(const [k,row] of folds.entries())if(b.level===2||k<2)
    stroke(b,row,[.006,.013,.01,.003],k%2?relief:marble,6)
  for(const s of sides){
    const p=s<0?[[-.041,.578,.004],[-.05,.532,.016],[-.033,.48,.039],
      [.018,.522,.096],[.051,.559,.115],[.086,.568,.116]]:
      [[.092,.596,.006],[.117,.578,.024],[.12,.549,.047],
        [.107,.56,.079],[.076,.581,.099],[.028,.574,.109]]
    stroke(b,p,[.042,.04,.037,.03,.019,.013],marble,9)
    if(b.level===2){
      const a=p[2]
      stroke(b,[p[0],[a[0]+s*.019,a[1]+.038,a[2]+.013],
        [a[0]+s*.018,a[1]+.006,a[2]+.027],p[3]],[.012,.018,.013,.007],relief,6)
    }
  }
  stroke(b,[[-.031,.596,0],[.013,.569,.069],[.076,.58,.054],[.094,.607,.009]],
    [.017,.015,.016,.01],relief)
  if(b.level===2)for(let j=0;j<3;j++){
    const y=.567+j*.006
    stroke(b,[[.064,y+.006,.107],[.03,y,.116],[.009,y-.003,.11]],[.006,.004,.002],trim,5)
  }
}

// Only the outline of the two return figures is resolved. In particular
// the left edge of the plate cuts across the hem and both hands.
function sideFigure(b,cropped){
  for(const s of sides){
    const x=s*.04
    const knee=[x-(cropped?.008:.04),cropped?.19:.216,.032+s*.03]
    stroke(b,[[x,.334,0],knee,[x-.014,.092,-.02],[x,.03,-.01]],
      [.048,.041,.024,.021])
    foot(b,x,-.01,s*.32)
  }
  const low=cropped?.154:.229
  loft(b,[[low,.089,.072],[low+.076,.081,.069,.006,-.01],[.327,.079,.068],
    [.399,.066,.057,-.009],[.471,.074,.057,-.011],[.51,.093,.063,-.008],
    [.546,.039,.034,-.012]],marble,cropped?.055:.023)
  for(const s of sides){
    const elbow=[s*.124-.014,.415+s*.012,.026]
    if(cropped){
      stroke(b,s>0?[[.063,.506,.001],[.099,.478,.009],[.112,.433,.047],
        [.063,.438,.081],[.011,.457,.093],[-.033,.461,.089],[-.047,.469,.074]]:
        [[-.076,.5,.004],[-.092,.465,.028],[-.086,.39,.044],
        [-.059,.399,.071],[-.021,.433,.079],[.023,.443,.087],[.04,.446,.078]],
      [.041,.037,.032,.024,.017,.014,.004])
    }else{
      const hand=s*.044+.004
      stroke(b,[[s*.068-.013,.503,.004],elbow,[s*.075-.015,.405+s*.014,.065],
        [hand,.422+s*.009,.092],[s*.004,.434+s*.007,.099],[-s*.024,.43+s*.009,.088]],
      [.035,.026,.023,.017,.017,.006])
    }
  }
  if(b.level===2){
    if(cropped){
      for(const s of sides)stroke(b,[[.012,.396,.061],[s*.043,.297,.065],[s*.039,.162,.061]],
        [.007,.013,.008],trim)
      stroke(b,[[.063,.507,.011],[.016,.492,.063],[-.06,.459,.067],[-.089,.418,.03]],
        [.013,.022,.019,.009],relief)
      stroke(b,[[-.072,.355,.011],[-.086,.241,.043],[-.079,.147,.056],[-.074,.136,.032]],
        [.021,.024,.023,.006],marble)
    }else for(let k=0;k<2;k++){
      const y=.365-.068*k
      drapery(b,[[-.065,y+.006,-.026,.015,-110],[-.087,y,.018,.031,-73],
        [-.061,y-.026,.057,.042,-42],[.001,y-.049,.067,.032,0],
        [.075,y-.042,.038,.027,52],[.082,y-.038,-.016,.013,90]],1,relief)
    }
  }
  face(b,-.011,.616,.009,cropped?-.5:.52,.94)
}

export function bracketFigure(b,id,side){
  if(id===61&&side===-1)bent(b)
  else if(id===62&&side===1)mantle(b)
  else sideFigure(b,id===62)
}

// Four fragments behind the front colonnettes. Only the bent lower limb,
// the long pleats and the folded sleeves show through in Strebewek 10.
// Keep the heads under the canopies as undifferentiated stone.
export function innerFigure(b,id,j){
  const bentLeg=id===61
  const shift=bentLeg?j===0?-.034:.017:j===0?.021:-.009
  b.shaft(0,0,0,[[-.007,0],[-.007,.126],[.055,.126],[.061,.115],[.061,0]],8,lintel,TAU/16,CARVE)
  const low=bentLeg?.246:.059
  loft(b,[[low,.098,.071,0,.006],[low+.057,.087,.073,-.016,.009],
    [.363,.078,.066,shift],[.446,.065,.051,shift],[.56,.081,.07,shift*.5,.014],
    [.603,.084,.067],[.649,.051,.049],[.697,.041,.044],[.747,.048,.046],
    [.781,.027,.032]],j===0?lintel:marble,.046)
  if(bentLeg){
    const knee=j===0?[-.046,.232,.062]:[.048,.201,.073]
    stroke(b,[[shift,.341,.007],knee,[-.017,.103,.014],[-.009,.083,.046]],
      [.057,.043,.032,.036],lintel)
    stroke(b,[[.018,.38,-.009],[-.027,.18,-.037],[.012,.059,-.027]],[.061,.033,.03],marble)
  }
  if(b.level<2)return
  if(j===0){
    stroke(b,[[.058,.593,.013],[.082,.47,.03],[.027,.45,.085],[-.039,.469,.081]],
      [.041,.036,.024,.017],marble)
    stroke(b,[[-.059,.587,.024],[-.092,.528,.034],[-.071,.487,.066],[.018,.48,.078]],
      [.04,.036,.032,.019],relief)
  }
  if(bentLeg){
    for(const s of sides)stroke(b,[[s*.063,.532,-.01],[s*.085,.399,.009],
      [s*.078,.309,.01],[s*.04,.267,.067]],[.022,.034,.027,.019],relief)
  }else for(const i of [-1,0,1]){
    const x=i*.043
    stroke(b,[[x,.486,.043],[x+shift,.326,.066],[x*.75-shift,.169,.069],
      [x*.95-shift,.082,.061]],[.006,.014,.012,.011],marble)
  }
}
